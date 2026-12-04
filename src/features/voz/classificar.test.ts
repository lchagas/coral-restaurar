import { describe, expect, it } from 'vitest';
import { classificar, type Amostras } from './classificar';
import { analisarAudio, hzParaMidi, midiParaHz, nomeNota } from './pitch';

/** Gera um "canto" sintético: notas de min a max com harmônicos, como uma voz. */
function onda(midis: number[], sr = 44100, durNota = 0.4): Float32Array {
  const out = new Float32Array(Math.round(midis.length * durNota * sr));
  let fase = 0;
  for (let i = 0; i < out.length; i++) {
    const m = midis[Math.floor(i / (durNota * sr))]!;
    fase += (2 * Math.PI * midiParaHz(m)) / sr;
    out[i] = 0.3 * Math.sin(fase) + 0.15 * Math.sin(2 * fase) + 0.08 * Math.sin(3 * fase);
  }
  return out;
}
const faixa = (a: number, b: number) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => (a < b ? a + i : a - i));

function amostras(fala: number, centro: number, grave: number, agudo: number): Amostras {
  return {
    fala: Array(20).fill(fala),
    musica: faixa(centro - 3, centro + 3).flatMap((m) => Array(5).fill(m)),
    subir: faixa(centro, agudo).flatMap((m) => Array(3).fill(m)),
    descer: faixa(centro, grave).flatMap((m) => Array(3).fill(m)),
  };
}

describe('detecção de altura', () => {
  it('acha a nota certa num som sintético', () => {
    const alturas = analisarAudio(onda([57, 64, 69]), 44100);
    expect(alturas.length).toBeGreaterThan(20);
    for (const m of alturas) expect([57, 64, 69].some((n) => Math.abs(n - m) < 0.3)).toBe(true);
  });
  it('funciona em vozes graves de baixo (Mi1, ~82 Hz)', () => {
    const alturas = analisarAudio(onda([40, 43], 48000), 48000);
    expect(Math.min(...alturas)).toBeCloseTo(40, 0);
  });
  it('nomeia notas no padrão brasileiro', () => {
    expect(nomeNota(60)).toBe('Dó3 (C4)');
    expect(nomeNota(hzParaMidi(440))).toBe('Lá3 (A4)');
  });
});

describe('classificação', () => {
  it('soprano', () => expect(classificar(amostras(58, 70, 60, 81), 'feminino').naipe).toBe('soprano'));
  it('contralto', () => expect(classificar(amostras(53, 62, 53, 72), 'feminino').naipe).toBe('contralto'));
  it('tenor', () => expect(classificar(amostras(47, 59, 48, 69), 'masculino').naipe).toBe('tenor'));
  it('baixo', () => expect(classificar(amostras(42, 50, 40, 62), 'masculino').naipe).toBe('baixo'));
  it('soprano sem treino (não alcança o agudo) ainda é soprano', () =>
    expect(classificar(amostras(57, 69, 61, 75), 'feminino').naipe).toBe('soprano'));
  it('avisa quando a extensão é curta', () =>
    expect(classificar(amostras(55, 64, 61, 67), 'feminino').avisos.join()).toMatch(/Extensão curta/));
});
