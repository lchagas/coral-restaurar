import { estaveis, percentil, type Serie } from './pitch';

/** Trechos contínuos de voz (sem buracos maiores que ~0,15 s). */
export function trechos(serie: Serie): number[][] {
  const out: number[][] = [];
  let atual: number[] = [];
  let buraco = 0;
  const maxBuraco = Math.ceil(0.15 / serie.passo);
  for (const m of serie.midis) {
    if (Number.isNaN(m)) {
      buraco++;
      if (buraco > maxBuraco && atual.length) {
        out.push(atual);
        atual = [];
      }
    } else {
      buraco = 0;
      atual.push(m);
    }
  }
  if (atual.length) out.push(atual);
  return out;
}

export interface Folego {
  segundos: number; // tempo máximo de fonação (nota sustentada mais longa)
  estabilidade: number; // cents de oscilação (desvio padrão, sem o vibrato lento)
  vibratoHz: number | null; // velocidade do vibrato, se houver
  vibratoCents: number | null; // amplitude do vibrato
  desvioCentral: number; // MIDI médio da nota sustentada
}

/** Analisa um "aaa" sustentado o máximo possível. */
export function analisarFolego(serie: Serie): Folego | undefined {
  const t = trechos(serie).sort((a, b) => b.length - a.length)[0];
  if (!t || t.length < 10) return undefined;
  const segundos = t.length * serie.passo;
  // usa o miolo (tira começo e fim, onde a nota "entra" e "cai")
  const miolo = t.slice(Math.floor(t.length * 0.15), Math.ceil(t.length * 0.85));
  const med = percentil(miolo, 0.5);
  const cents = miolo.map((m) => (m - med) * 100);
  // tendência lenta (média móvel de ~0,5 s) = a nota "caindo"; o resto = oscilação
  const jan = Math.max(3, Math.round(0.5 / serie.passo));
  const lenta = cents.map((_, i) => {
    const a = Math.max(0, i - jan), b = Math.min(cents.length, i + jan + 1);
    let s = 0;
    for (let k = a; k < b; k++) s += cents[k]!;
    return s / (b - a);
  });
  const resto = cents.map((c, i) => c - lenta[i]!);
  const dp = Math.sqrt(resto.reduce((s, x) => s + x * x, 0) / resto.length);
  // vibrato: cruzamentos por zero do resto (cada ciclo = 2 cruzamentos)
  let cruz = 0;
  for (let i = 1; i < resto.length; i++) if (Math.sign(resto[i]!) !== Math.sign(resto[i - 1]!)) cruz++;
  const hz = cruz / 2 / (resto.length * serie.passo);
  const extensao = (percentil(resto, 0.9) - percentil(resto, 0.1)) / 2;
  const temVibrato = hz >= 4 && hz <= 8 && extensao >= 15;
  return {
    segundos,
    estabilidade: dp,
    vibratoHz: temVibrato ? hz : null,
    vibratoCents: temVibrato ? extensao : null,
    desvioCentral: med,
  };
}

/**
 * Quebra de registro (a "virada" da voz para o falsete/voz de cabeça) numa sirene subindo:
 * um salto brusco para cima de 2 a 7 semitons entre pedaços vizinhos.
 */
export function detectarPassagem(serie: Serie): number | undefined {
  const quebras: number[] = [];
  for (const t of trechos(serie)) {
    const e = estaveis([NaN, ...t, NaN]);
    for (let i = 1; i < t.length; i++) {
      const salto = t[i]! - t[i - 1]!;
      if (salto >= 2 && salto <= 7 && e.length > 10) quebras.push(t[i - 1]!);
    }
  }
  if (!quebras.length) return undefined;
  return percentil(quebras, 0.5);
}

/** Tempo (s) até a voz chegar a menos de 30 cents da nota-alvo. */
export function tempoDeAtaque(serie: Serie, alvo: number): number | undefined {
  let inicio = -1;
  for (let i = 0; i < serie.midis.length; i++) {
    const m = serie.midis[i]!;
    if (Number.isNaN(m)) continue;
    if (inicio < 0) inicio = i;
    let d = (m - alvo) * 100;
    d = ((((d + 600) % 1200) + 1200) % 1200) - 600;
    if (Math.abs(d) <= 30) return (i - inicio) * serie.passo;
  }
  return undefined;
}

/** Divide o canto em notas (segmentos estáveis), na ordem em que foram cantadas. */
export function segmentarNotas(serie: Serie, minSeg = 0.12): number[] {
  const minPed = Math.max(3, Math.round(minSeg / serie.passo));
  const notas: number[] = [];
  for (const t of trechos(serie)) {
    let seg: number[] = [];
    const fecha = () => {
      if (seg.length >= minPed) notas.push(percentil(seg.slice(Math.floor(seg.length * 0.2)), 0.5));
      seg = [];
    };
    for (const m of t) {
      if (seg.length && Math.abs(m - percentil(seg, 0.5)) > 0.7) fecha();
      seg.push(m);
    }
    fecha();
  }
  // junta notas vizinhas iguais (respiração no meio da mesma nota)
  return notas.filter((n, i) => i === 0 || Math.abs(n - notas[i - 1]!) > 0.5);
}
