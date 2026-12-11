import { describe, expect, it } from 'vitest';
import { classificar, medir, type Amostras } from './classificar';
import { limpar } from './pitch';

const faixa = (a: number, b: number, rep = 4) => {
  const out: number[] = [];
  const passo = a < b ? 0.25 : -0.25;
  for (let m = a; a < b ? m <= b : m >= b; m += passo) for (let k = 0; k < rep; k++) out.push(m);
  return out;
};
const nota = (m: number, n = 30) => Array(n).fill(m) as number[];
const ruidoso = (m: number, n: number, amp: number) => Array.from({ length: n }, (_, i) => m + ((i * 7919) % 13) / 12 * amp - amp / 2);

function mulher(o: { fala: number; centro: number; grave: number; agudo: number }): Amostras {
  return {
    fala: nota(o.fala, 40),
    musica: [...faixa(o.centro - 3, o.centro + 3, 6), ...faixa(o.centro + 3, o.centro - 3, 6)],
    subir: faixa(o.centro, o.agudo),
    descer: faixa(o.centro, o.grave),
  };
}

describe('limpeza das notas', () => {
  it('conserta um pedaço lido uma oitava abaixo', () => {
    const xs = [...nota(62, 12), ...nota(50, 3), ...nota(62, 12)];
    expect(limpar(xs).every((x) => Math.abs(x - 62) < 0.01)).toBe(true);
  });
  it('joga fora um estalo solto', () => {
    const xs = [...nota(60, 12), 41, ...nota(60, 12)];
    expect(limpar(xs).filter(Number.isNaN)).toHaveLength(1);
  });
});

describe('medidas mais justas', () => {
  it('o "ronquinho" do fim da descida não vira nota grave impossível', () => {
    const a = mulher({ fala: 54, centro: 60, grave: 53, agudo: 72 });
    a.descer = [...a.descer, ...ruidoso(41, 25, 6)]; // ronco irregular lá embaixo
    expect(medir(a, 'feminino').grave).toBeGreaterThan(52);
  });
  it('o agudo alcançado só um instante no fim da subida conta (antes era cortado)', () => {
    const a = mulher({ fala: 55, centro: 62, grave: 55, agudo: 72 });
    a.subir = [...a.subir, ...faixa(72, 80, 1), ...nota(80, 8)]; // ~0,2 s lá em cima, voz fininha
    expect(medir(a, 'feminino').agudo).toBeGreaterThan(79);
  });
  it('a escala antiga mal feita não encolhe a voz', () => {
    const sem = mulher({ fala: 56, centro: 64, grave: 57, agudo: 82 });
    const com = { ...sem, escalaUtil: { grave: 63, agudo: 63 } };
    expect(classificar(sem, 'feminino').tipo).toBe('soprano');
    expect(classificar(com, 'feminino').tipo).toBe('soprano');
  });
  it('pede para refazer a subida quando a pessoa só segurou uma nota', () => {
    const a = mulher({ fala: 54, centro: 58, grave: 52, agudo: 70 });
    a.subir = nota(54, 150);
    expect(classificar(a, 'feminino').refazer).toContain('subir');
  });
});

describe('sem puxar para nenhum lado', () => {
  it('soprano que canta o louvor baixinho no peito, mas sobe até o alto', () =>
    expect(classificar(mulher({ fala: 56, centro: 62, grave: 57, agudo: 83 }), 'feminino').tipo).toBe('soprano'));
  it('mezzo', () => expect(classificar(mulher({ fala: 55, centro: 64, grave: 56, agudo: 77 }), 'feminino').tipo).toBe('mezzo'));
  it('contralto de verdade (grave firme, agudo curto)', () =>
    expect(classificar(mulher({ fala: 52, centro: 60, grave: 51, agudo: 73 }), 'feminino').tipo).toBe('contralto'));
  it('contralto não vira soprano só por cantar o louvor um pouco alto', () =>
    expect(classificar(mulher({ fala: 53, centro: 65, grave: 52, agudo: 74 }), 'feminino').tipo).not.toBe('soprano'));
});
