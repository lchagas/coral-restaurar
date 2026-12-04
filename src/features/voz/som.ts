import { midiParaHz } from './pitch';

let ctx: AudioContext | null = null;
let saida: AudioNode | null = null;

/**
 * Áudio com "volume de celular": um compressor segura os picos e um ganho final deixa tudo mais alto,
 * sem distorcer.
 */
function audio(): { c: AudioContext; out: AudioNode } {
  if (!ctx) {
    ctx = new AudioContext();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.knee.value = 12;
    comp.ratio.value = 8;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    const master = ctx.createGain();
    master.gain.value = 1.8;
    comp.connect(master).connect(ctx.destination);
    saida = comp;
  }
  void ctx.resume();
  return { c: ctx, out: saida! };
}

/**
 * Toca uma nota sustentada (som de órgão suave), bem audível no alto-falante do celular.
 * O alto-falante do celular quase não reproduz graves (abaixo de ~250 Hz), então as notas graves
 * levam mais harmônicos: o ouvido "completa" a nota certa mesmo assim.
 */
export function tocarNota(midi: number, dur = 0.8, quando = 0): Promise<void> {
  const { c, out } = audio();
  const t0 = c.currentTime + quando;
  const f = midiParaHz(midi);
  const ganho = c.createGain();
  ganho.gain.setValueAtTime(0, t0);
  ganho.gain.linearRampToValueAtTime(0.5, t0 + 0.03);
  ganho.gain.setValueAtTime(0.5, t0 + Math.max(0.05, dur - 0.12));
  ganho.gain.linearRampToValueAtTime(0, t0 + dur);
  ganho.connect(out);
  const grave = f < 250;
  const harmonicos: [number, number][] = grave
    ? [[1, 0.6], [2, 0.8], [3, 0.6], [4, 0.4], [5, 0.25], [6, 0.15]]
    : [[1, 1], [2, 0.45], [3, 0.2], [4, 0.1]];
  const total = harmonicos.reduce((s, [, v]) => s + v, 0);
  for (const [mult, vol] of harmonicos) {
    if (f * mult > 8000) continue;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = f * mult;
    g.gain.value = vol / total;
    o.connect(g).connect(ganho);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
  return new Promise((r) => setTimeout(r, (quando + dur) * 1000));
}

/** Toca uma sequência de notas (vocalize). */
export async function tocarSequencia(midis: number[], dur = 0.45): Promise<void> {
  await Promise.all(midis.map((m, i) => tocarNota(m, dur * 0.95, i * dur)));
}

/** Toca um acorde (todas as notas juntas). */
export function tocarAcorde(midis: number[], dur = 1.2): Promise<void> {
  return Promise.all(midis.map((m) => tocarNota(m, dur))).then(() => undefined); // o compressor evita estourar
}
