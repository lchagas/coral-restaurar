/**
 * Detecção de altura (pitch) pelo algoritmo YIN (de Cheveigné & Kawahara, 2002).
 * Recebe um pedaço curto do áudio (~40 ms) e devolve a frequência fundamental em Hz.
 */
export interface PitchFrame {
  freq: number; // Hz
  clareza: number; // 0..1 (1 = som bem afinado/periódico)
  rms: number; // volume do pedaço
}

export const VOZ_MIN_HZ = 60; // ~B1, abaixo do baixo mais grave
export const VOZ_MAX_HZ = 1400; // ~F6, acima da soprano mais aguda

export function rms(buf: Float32Array): number {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i]! * buf[i]!;
  return Math.sqrt(s / buf.length);
}

export function detectarPitch(
  buf: Float32Array,
  sampleRate: number,
  opts: { limiar?: number; rmsMin?: number } = {},
): PitchFrame | null {
  // 0,15: um pouco mais tolerante com voz rouca/soprosa e microfone de celular (0,12 perdia muito canto real)
  const limiar = opts.limiar ?? 0.15;
  const rmsMin = opts.rmsMin ?? 0.01;
  const volume = rms(buf);
  if (volume < rmsMin) return null;

  const tauMin = Math.floor(sampleRate / VOZ_MAX_HZ);
  const tauMax = Math.min(Math.floor(sampleRate / VOZ_MIN_HZ), Math.floor(buf.length / 2));
  const w = buf.length - tauMax;
  if (w <= 0 || tauMax <= tauMin) return null;

  // 1) diferença quadrática  2) média normalizada acumulada
  const d = new Float32Array(tauMax + 1);
  d[0] = 1;
  let soma = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let i = 0; i < w; i++) {
      const diff = buf[i]! - buf[i + tau]!;
      s += diff * diff;
    }
    soma += s;
    d[tau] = soma === 0 ? 1 : (s * tau) / soma;
  }

  // 3) primeiro vale abaixo do limiar
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (d[t]! < limiar) {
      while (t + 1 <= tauMax && d[t + 1]! < d[t]!) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;

  // 4) interpolação parabólica para mais precisão
  let tauFino = tau;
  if (tau > 1 && tau < tauMax) {
    const a = d[tau - 1]!, b = d[tau]!, c = d[tau + 1]!;
    const den = a + c - 2 * b;
    if (den !== 0) tauFino = tau + (a - c) / (2 * den);
  }
  const freq = sampleRate / tauFino;
  if (freq < VOZ_MIN_HZ || freq > VOZ_MAX_HZ) return null;
  return { freq, clareza: 1 - d[tau]!, rms: volume };
}

/**
 * Filtro passa-baixa (Butterworth de 2ª ordem): tira o chiado de ar e o ruído agudo do ambiente,
 * que não carregam a nota (a nota mais aguda de soprano fica abaixo de 1,4 kHz). Com ele, voz soprosa
 * e microfone ruim de celular passam a ser medidos em vez de virarem "captei pouca voz".
 */
export function passaBaixa(x: Float32Array, sr: number, corte: number): Float32Array {
  const w = Math.tan((Math.PI * corte) / sr);
  const q = Math.SQRT1_2;
  const n = 1 / (1 + w / q + w * w);
  const b0 = w * w * n, b1 = 2 * b0, b2 = b0;
  const a1 = 2 * (w * w - 1) * n, a2 = (1 - w / q + w * w) * n;
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i]! + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]!; y2 = y1; y1 = v;
    y[i] = v;
  }
  return y;
}

/** Altura (MIDI) de cada pedaço do áudio, com NaN onde não há voz. `passo` = segundos entre pedaços. */
export interface Serie {
  midis: number[];
  passo: number;
}

export function serieAlturas(samples: Float32Array, sampleRate: number): Serie {
  samples = passaBaixa(samples, sampleRate, 1800);
  const tam = Math.round(sampleRate * 0.046); // ~46 ms (cobre 2 períodos de ~43 Hz)
  const passo = Math.round(tam / 2);
  // volume mínimo relativo ao trecho mais alto (ignora respiração/ruído de fundo)
  let pico = 0;
  for (let i = 0; i + tam <= samples.length; i += passo) pico = Math.max(pico, rms(samples.subarray(i, i + tam)));
  // limite baixo (5% do pico): a "voz fininha" do agudo sai bem mais fraca que a voz de peito
  // e antes era jogada fora. O ruído continua de fora porque o YIN exige som periódico (nota de verdade).
  const rmsMin = Math.max(0.004, pico * 0.05);
  const midis: number[] = [];
  for (let i = 0; i + tam <= samples.length; i += passo) {
    const f = detectarPitch(samples.subarray(i, i + tam), sampleRate, { rmsMin });
    midis.push(f && f.clareza > 0.75 ? hzParaMidi(f.freq) : NaN);
  }
  return { midis: limpar(midis), passo: passo / sampleRate };
}

/**
 * Conserta os erros típicos do celular numa série de alturas (na ordem em que foram cantadas):
 * - "erro de oitava": um pedacinho lido 12 semitons acima/abaixo dos vizinhos volta para o lugar;
 * - nota solta, longe de tudo em volta (estalo, ronco, ruído), vira buraco (NaN).
 * A voz de verdade desliza devagar; ela nunca pula uma oitava e volta em menos de meio segundo.
 */
export function limpar(midis: number[], raio = 10): number[] {
  return midis.map((m, i) => {
    if (Number.isNaN(m)) return m;
    const viz: number[] = [];
    for (let k = Math.max(0, i - raio); k <= Math.min(midis.length - 1, i + raio); k++)
      if (k !== i && !Number.isNaN(midis[k]!)) viz.push(midis[k]!);
    if (viz.length < 4) return m; // pouco contexto: deixa como está
    const med = percentil(viz, 0.5);
    const d = m - med;
    if (Math.abs(d) <= 4) return m;
    if (Math.abs(Math.abs(d) - 12) <= 1.5) return m - Math.sign(d) * 12;
    return NaN;
  });
}

/** Analisa um áudio inteiro e devolve as alturas (em MIDI) dos trechos com voz estável. */
export function analisarAudio(samples: Float32Array, sampleRate: number): number[] {
  return estaveis(serieAlturas(samples, sampleRate).midis);
}

/**
 * Mantém só notas "estáveis": 3 pedaços seguidos a menos de 1 semitom de distância.
 * Isso descarta saltos de oitava e ruídos isolados.
 */
export function estaveis(midis: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < midis.length - 1; i++) {
    const a = midis[i - 1]!, b = midis[i]!, c = midis[i + 1]!;
    if ([a, b, c].some(Number.isNaN)) continue;
    if (Math.abs(a - b) < 1 && Math.abs(b - c) < 1) out.push(b);
  }
  return out;
}

export function hzParaMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440);
}
export function midiParaHz(m: number): number {
  return 440 * 2 ** ((m - 69) / 12);
}

const NOMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
const NOMES_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Ex.: 60 -> "Dó3 (C4)" — no Brasil o Dó central costuma ser chamado de Dó3. */
export function nomeNota(midi: number): string {
  const m = Math.round(midi);
  const i = ((m % 12) + 12) % 12;
  const oit = Math.floor(m / 12) - 1;
  return `${NOMES[i]}${oit - 1} (${NOMES_EN[i]}${oit})`;
}

export function percentil(valores: number[], p: number): number {
  if (valores.length === 0) return NaN;
  const v = [...valores].sort((a, b) => a - b);
  const pos = (v.length - 1) * p;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return v[lo]! + (v[hi]! - v[lo]!) * (pos - lo);
}
