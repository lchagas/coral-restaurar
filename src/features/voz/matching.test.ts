import { describe, expect, it } from 'vitest';
import type { Membro } from './agrupar';
import { classificar } from './classificar';
import { gruposParecidos, matchesDe, todasAsDuplas } from './matching';

const am = (centro: number, grave: number, agudo: number, fala: number) => {
  const r = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i).flatMap((m) => [m, m, m]);
  return { fala: Array(20).fill(fala), musica: r(centro - 3, centro + 3), subir: r(centro, agudo), descer: r(grave, centro) };
};
const pessoa = (nome: string, centro: number, brilho: number, g: 'feminino' | 'masculino' = 'feminino'): Membro => ({
  id: nome, nome, genero: g,
  resultado: classificar(g === 'feminino' ? am(centro, centro - 9, centro + 10, centro - 9) : am(centro, centro - 10, centro + 10, centro - 11), g),
  timbre: { brilho, descricao: brilho < 2.6 ? 'escuro' : brilho > 4.2 ? 'claro' : 'equilibrado', texto: '' },
});

describe('matching', () => {
  const coro = [
    pessoa('Juliana', 63, 2.3), pessoa('Maria', 63, 2.4), pessoa('Patrícia', 62, 2.2),
    pessoa('Ana', 65, 4.6), pessoa('Rita', 65, 4.5),
    pessoa('Marta', 71, 3.5),
    pessoa('Nelson', 58, 3, 'masculino'), pessoa('Carlos', 58, 3.1, 'masculino'),
  ];
  it('junta quem é parecido e explica o motivo', () => {
    const g = gruposParecidos(coro);
    const nomes = g.map((x) => x.membros.map((m) => m.nome).join(','));
    expect(nomes).toContain('Juliana,Maria,Patrícia');
    expect(nomes).toContain('Carlos,Nelson');
    const jmp = g.find((x) => x.membros.length === 3)!;
    expect(jmp.motivo).toMatch(/mesmo som de voz \(aveludado\)/);
  });
  it('não junta naipes diferentes', () => {
    expect(matchesDe(coro[0]!, coro).some((m) => m.b.nome === 'Nelson')).toBe(false);
  });
  it('melhor match vem primeiro', () => {
    expect(matchesDe(coro[0]!, coro)[0]!.b.nome).toMatch(/Maria|Patrícia/);
  });
});

describe('todas as duplas', () => {
  it('mostra também naipes diferentes, sem porcentagem', () => {
    const a = pessoa('Ana', 63, 2.3), n = pessoa('Nelson', 58, 3, 'masculino');
    const d = todasAsDuplas([a, n]);
    expect(d).toHaveLength(1);
    expect(d[0]!.pontos).toBeNull();
    expect(d[0]!.rotulo).toBe('Naipes diferentes');
  });
});
