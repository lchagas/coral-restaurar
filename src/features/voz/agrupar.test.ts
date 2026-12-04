import { describe, expect, it } from 'vitest';
import { agrupar, type Membro } from './agrupar';
import { avaliar } from './avaliar';
import { classificar } from './classificar';

const am = (fala: number, centro: number, grave: number, agudo: number) => {
  const r = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i).flatMap((m) => [m, m, m]);
  return { fala: Array(20).fill(fala), musica: r(centro - 3, centro + 3), subir: r(centro, agudo), descer: r(grave, centro) };
};
const m = (nome: string, g: 'feminino' | 'masculino', a: ReturnType<typeof am>, nota?: number): Membro => ({
  id: nome, nome, genero: g, resultado: classificar(a, g), notaAfinacao: nota,
});

describe('agrupar', () => {
  const coro = [
    m('Marta', 'feminino', am(58, 70, 60, 81), 90),
    m('Maria', 'feminino', am(53, 62, 53, 72), 40),
    m('Ana', 'feminino', am(53, 63, 54, 73), 35),
    m('Joana', 'feminino', am(53, 62, 53, 72), 85),
    m('Nelson', 'masculino', am(47, 59, 48, 69)),
    m('Carlos', 'masculino', am(47, 58, 48, 68)),
    m('Pedro', 'masculino', am(42, 50, 40, 62)),
  ];
  const { grupos, alertas } = agrupar(coro);
  it('separa por naipe', () => {
    expect(grupos.map((g) => [g.naipe, g.membros.map((x) => x.nome).sort()])).toEqual([
      ['soprano', ['Marta']],
      ['contralto', ['Ana', 'Joana', 'Maria']],
      ['tenor', ['Carlos', 'Nelson']],
      ['baixo', ['Pedro']],
    ]);
  });
  it('não põe dois inseguros lado a lado', () => {
    const c = grupos.find((g) => g.naipe === 'contralto')!.membros.map((x) => x.nome);
    expect(Math.abs(c.indexOf('Maria') - c.indexOf('Ana'))).toBeGreaterThan(1);
  });
  it('diz quem canta junto', () => expect(alertas.some((a) => a.texto.includes('Nelson') && a.texto.includes('Carlos'))).toBe(true));
});

describe('avaliar', () => {
  const t = (alvo: number, off: number) => ({ alvo, cantado: Array(20).fill(alvo + off), rms: Array(20).fill(0.1) });
  it('detecta calante', () => {
    const a = avaliar([t(60, -0.4), t(62, -0.4), t(64, -0.4)], 0.05);
    expect(a.desvioMedio).toBeCloseTo(-40, 0);
    expect(a.dicas[0]!.exercicio).toBe('sirene');
  });
  it('afinado e volume bom', () => {
    const a = avaliar([t(60, 0), t(62, 0.05)], 0.05);
    expect(a.notaAfinacao).toBeGreaterThan(90);
    expect(a.volume).toBe('bom');
  });
  it('homem cantando uma oitava abaixo não é erro', () => expect(avaliar([t(60, -12)], 0.05).notaAfinacao).toBe(100));
  it('gritando', () => expect(avaliar([{ alvo: 60, cantado: Array(9).fill(60), rms: Array(9).fill(0.5) }], 0.05).volume).toBe('gritando'));
});

describe('avaliar: outra nota', () => {
  it('nota muito longe não vira "calante"', () => {
    const t = (alvo: number, off: number) => ({ alvo, cantado: Array(20).fill(alvo + off), rms: Array(20).fill(0.1) });
    const a = avaliar([t(60, -4), t(62, 3), t(64, 0)], 0.05);
    expect(a.dicas[0]!.exercicio).toBe('escala');
    expect(a.dicas.some((d) => d.exercicio === 'sirene')).toBe(false);
  });
});
