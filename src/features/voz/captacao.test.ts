import { describe, expect, it } from 'vitest';
import { estaveis, hzParaMidi, serieAlturas } from './pitch';

/** Voz "de verdade" sintética: vibrato, fundamental fraca (microfone de celular), chiado de ar e de fundo. */
function vozReal(hz: number, seg: number, sr = 48000, { ar = 0.08, fundamental = 0.3 } = {}) {
  const out = new Float32Array(Math.round(seg * sr));
  let fase = 0;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = hz * 2 ** ((0.5 * Math.sin(2 * Math.PI * 5.5 * t)) / 12); // vibrato de meio semitom
    fase += (2 * Math.PI * f) / sr;
    const env = 0.6 + 0.4 * Math.sin(2 * Math.PI * 0.7 * t) ** 2; // volume vai e vem, como num louvor
    out[i] = env * (fundamental * Math.sin(fase) + 0.35 * Math.sin(2 * fase) + 0.2 * Math.sin(3 * fase) + 0.1 * Math.sin(4 * fase)) * 0.3 + ar * rnd() * 0.3;
  }
  return out;
}

describe('captação de canto real', () => {
  for (const [nome, hz, opts] of [
    ['homem grave, celular corta o grave', 110, { fundamental: 0.1 }],
    ['mulher com voz soprosa', 330, { ar: 0.25 }],
    ['mulher no agudo fraquinho', 660, { ar: 0.15 }],
  ] as const)
    it(nome, () => {
      const sr = 48000;
      const s = serieAlturas(vozReal(hz, 5, sr, opts), sr);
      const firmes = estaveis(s.midis);
      expect(firmes.length / s.midis.length).toBeGreaterThan(0.6); // a maior parte do canto conta
      const med = [...firmes].sort((a, b) => a - b)[Math.floor(firmes.length / 2)]!;
      expect(Math.abs(med - hzParaMidi(hz))).toBeLessThan(0.5); // e na nota certa (sem erro de oitava)
    });
});
