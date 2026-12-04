import { midiParaHz } from './pitch';

let ctx: AudioContext | null = null;
function audio(): AudioContext {
  ctx ??= new AudioContext();
  void ctx.resume();
  return ctx;
}

/** Toca uma nota com timbre suave de "piano elétrico". Devolve quando termina. */
export function tocarNota(midi: number, dur = 0.8, quando = 0): Promise<void> {
  const c = audio();
  const t0 = c.currentTime + quando;
  const ganho = c.createGain();
  ganho.gain.setValueAtTime(0, t0);
  ganho.gain.linearRampToValueAtTime(0.35, t0 + 0.02);
  ganho.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  ganho.connect(c.destination);
  for (const [mult, vol] of [[1, 1], [2, 0.35], [3, 0.12]] as const) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = midiParaHz(midi) * mult;
    g.gain.value = vol;
    o.connect(g).connect(ganho);
    o.start(t0);
    o.stop(t0 + dur);
  }
  return new Promise((r) => setTimeout(r, (quando + dur) * 1000));
}

/** Toca uma sequência de notas (vocalize). */
export async function tocarSequencia(midis: number[], dur = 0.45): Promise<void> {
  await Promise.all(midis.map((m, i) => tocarNota(m, dur * 1.3, i * dur)));
}

/** Toca um acorde (todas as notas juntas). */
export function tocarAcorde(midis: number[], dur = 1.2): Promise<void> {
  return Promise.all(midis.map((m) => tocarNota(m, dur))).then(() => undefined);
}
