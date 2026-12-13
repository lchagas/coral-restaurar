import { describe, expect, it } from 'vitest';
import type { Membro } from './agrupar';
import { classificar } from './classificar';
import { montarPalco, nivelProximidade, vizinhosDe } from './palco';

const am = (centro: number, grave: number, agudo: number, fala: number) => {
  const r = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i).flatMap((m) => [m, m, m]);
  return { fala: Array(20).fill(fala), musica: r(centro - 3, centro + 3), subir: r(centro, agudo), descer: r(grave, centro) };
};
const pessoa = (nome: string, centro: number, brilho: number, g: 'feminino' | 'masculino' = 'feminino', nota?: number): Membro => ({
  id: nome, nome, genero: g, notaAfinacao: nota,
  resultado: classificar(g === 'feminino' ? am(centro, centro - 9, centro + 10, centro - 9) : am(centro, centro - 10, centro + 10, centro - 11), g),
  timbre: { brilho, descricao: brilho < 2.6 ? 'escuro' : brilho > 4.2 ? 'claro' : 'equilibrado', texto: '' },
});

// coral de 40 pessoas com vozes variadas (gerador determinístico)
function coral40(): Membro[] {
  const out: Membro[] = [];
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 24; i++) out.push(pessoa(`F${i}`, 57 + Math.round(rnd() * 14), 2 + rnd() * 3, 'feminino', Math.round(30 + rnd() * 70)));
  for (let i = 0; i < 16; i++) out.push(pessoa(`M${i}`, 45 + Math.round(rnd() * 14), 2 + rnd() * 3, 'masculino', Math.round(30 + rnd() * 70)));
  return out;
}

describe('mapa do palco', () => {
  it('coloca as 40 pessoas, cada uma num lugar diferente', () => {
    const p = montarPalco(coral40(), 3);
    expect(p.lugares).toHaveLength(40);
    const pos = new Set(p.lugares.map((l) => `${l.coluna},${l.fileira}`));
    expect(pos.size).toBe(40);
    expect(Math.max(...p.lugares.map((l) => l.fileira))).toBe(2);
  });
  it('vozes quase iguais ficam lado a lado', () => {
    const coro = [pessoa('Maria', 63, 2.3), pessoa('Ana', 69, 4.6), pessoa('Paula', 63, 2.35), pessoa('Rita', 66, 3.5), pessoa('Lia', 69, 4.5)];
    const p = montarPalco(coro, 1);
    const pares = p.vizinhos.map((v) => [v.a.nome, v.b.nome].sort().join('+'));
    expect(pares).toContain('Maria+Paula');
    expect(pares).toContain('Ana+Lia');
    const mp = p.vizinhos.find((v) => [v.a.nome, v.b.nome].sort().join('+') === 'Maria+Paula')!;
    expect(mp.nivel.classe).toBe('tem');
  });
  it('vizinhos na sequência ficam encostados no palco', () => {
    const p = montarPalco(coral40(), 3);
    for (const v of p.vizinhos) expect(vizinhosDe(p, v.a).map((l) => l.membro.id)).toContain(v.b.id);
  });
  it('níveis sem linguagem negativa', () => {
    expect(nivelProximidade(65).texto).toBe('Muito parecidas: cantam bem perto');
    expect(nivelProximidade(50).texto).toBe('Combinam: ficam perto');
    expect(nivelProximidade(20).texto).not.toMatch(/não/i);
  });
  it('é rápido para 40 pessoas', () => {
    const t = performance.now();
    montarPalco(coral40(), 3);
    expect(performance.now() - t).toBeLessThan(1500);
  });
});

import { montarMapa } from './mapa';
describe('mapa de bolinhas', () => {
  it('ninguém fica em cima de ninguém e cada um fica no setor do seu grupo', () => {
    for (const f of ['frente-tras', 'blocos'] as const) {
      const m = montarMapa(coral40(), f);
      expect(m.bolinhas).toHaveLength(40);
      for (let i = 0; i < m.bolinhas.length; i++) {
        const b = m.bolinhas[i]!;
        const s = m.setores.find((x) => x.naipe === b.setor)!;
        expect(b.x).toBeGreaterThanOrEqual(s.x);
        expect(b.x).toBeLessThanOrEqual(s.x + s.w);
        for (let j = i + 1; j < m.bolinhas.length; j++) {
          const c = m.bolinhas[j]!;
          expect(Math.hypot(b.x - c.x, b.y - c.y)).toBeGreaterThan(2 * m.raio - 2);
        }
      }
    }
  });
  it('Super Match fica mais perto que vozes diferentes', () => {
    const coro = [pessoa('Maria', 63, 2.3), pessoa('Paula', 63, 2.35), pessoa('Ana', 69, 4.6), pessoa('Rita', 60, 4.4)];
    const m = montarMapa(coro);
    const p = (n: string) => m.bolinhas.find((b) => b.membro.nome === n)!;
    const d = (a: string, b: string) => Math.hypot(p(a).x - p(b).x, p(a).y - p(b).y);
    expect(d('Maria', 'Paula')).toBeLessThan(d('Maria', 'Ana'));
    expect(m.ligacoes.some((l) => l.super)).toBe(true);
  });
});

import { filasDoCoral, lugarNaFila } from './palco';
describe('ordem no palco', () => {
  it('dentro do grupo, do mais agudo (esquerda) ao mais grave (direita)', () => {
    for (const fila of filasDoCoral(coral40()))
      for (const g of fila) {
        const c = g.ordem.map((m) => m.resultado!.medidas.centro);
        expect(c[0]!).toBeGreaterThanOrEqual(c[c.length - 1]!);
      }
  });
  it('barítono sozinho fica colado no grupo mais parecido e entre duas pessoas', () => {
    const coro = [pessoa('Tiago', 59, 3, 'masculino'), pessoa('Tomé', 60, 3, 'masculino'), pessoa('Beto', 47, 3, 'masculino'), pessoa('Bruno', 46, 3, 'masculino')];
    const bar = pessoa('Pedro', 54, 3, 'masculino');
    expect(bar.resultado!.tipo).toBe('baritono');
    const l = lugarNaFila([...coro, bar], bar)!;
    expect(l.colado).toBe(true);
    expect(l.grupo).toBe(bar.resultado!.naipe);
    expect(l.antes && l.depois).toBeTruthy();
  });
});

describe('Voz Gêmea (dupla principal)', () => {
  it('cada pessoa tem no máximo 1 dupla principal, sempre vizinha de fila e do mesmo grupo', async () => {
    const { filasDoCoral, duplasPrincipais } = await import('./palco');
    for (const g of filasDoCoral(coral40()).flat()) {
      const pr = duplasPrincipais(g.ordem);
      const idx = new Map(g.ordem.map((m, i) => [m.id, i]));
      for (const [a, b] of pr) {
        expect(Math.abs(idx.get(a)! - idx.get(b)!)).toBe(1);
        expect(a).not.toBe(b);
      }
      if (g.ordem.length > 1) expect(pr.size).toBe(g.ordem.length); // ninguém fica sem
    }
  });
});

describe('Voz Gêmea recíproca', () => {
  it('a dupla mais parecida (75%+, uma é a melhor da outra) sempre ganha o ❤️, mesmo com vizinhas que também combinam', async () => {
    const { principaisDoCoral, filasDoCoral } = await import('./palco');
    const { compararVozes, VOZ_GEMEA } = await import('./matching');
    const coro = [pessoa('Ana', 64, 3.0), pessoa('Bia', 64, 3.05), pessoa('Cris', 63, 3.2), pessoa('Duda', 65, 2.9)];
    const pr = principaisDoCoral(coro);
    const ordem = filasDoCoral(coro).flat()[0]!.ordem.map((m) => m.id);
    for (const [a, b] of pr) {
      expect(Math.abs(ordem.indexOf(a) - ordem.indexOf(b))).toBe(1);
      expect(compararVozes(coro.find((m) => m.id === a)!, coro.find((m) => m.id === b)!)!.pontos).toBeGreaterThanOrEqual(VOZ_GEMEA);
    }
    // a dupla com a maior % do grupo é Voz Gêmea
    let best = { a: '', b: '', p: -1 };
    for (const x of coro) for (const y of coro) if (x.id < y.id) { const p = compararVozes(x, y)!.pontos; if (p > best.p) best = { a: x.id, b: y.id, p }; }
    if (best.p >= VOZ_GEMEA) expect(pr.get(best.a)).toBe(best.b);
  });
});

describe('ligações do mapa', () => {
  it('só ligam vizinhos de fila (quem canta grudado), nunca alguém longe', async () => {
    const { montarMapa } = await import('./mapa');
    const { filasDoCoral } = await import('./palco');
    const coro = coral40();
    const mapa = montarMapa(coro);
    const viz = new Set<string>();
    for (const g of filasDoCoral(coro).flat()) for (let k = 1; k < g.ordem.length; k++) viz.add([g.ordem[k - 1]!.id, g.ordem[k]!.id].sort().join('|'));
    expect(mapa.ligacoes.length).toBeGreaterThan(0);
    for (const l of mapa.ligacoes) expect(viz.has([l.a.id, l.b.id].sort().join('|'))).toBe(true);
  });
});

describe('escada de níveis e correção de voz', () => {
  it('3 níveis: abaixo de 40 nada, Combinam 40-59, Muito parecidas 60+', async () => {
    const { nivelMatch } = await import('./matching');
    expect([39, 40, 59, 60, 74, 100].map(nivelMatch)).toEqual([null, 'match', 'match', 'super', 'super', 'super']);
  });
  it('a ordem do grupo é a melhor possível (confere com todas as ordens)', async () => {
    const { ordenarNaipe } = await import('./palco');
    const { compararVozes } = await import('./matching');
    const grupo = coral40().filter((m) => m.resultado?.tipo === 'contralto').slice(0, 7);
    const o = ordenarNaipe(grupo);
    expect(new Set(o.map((m) => m.id)).size).toBe(grupo.length);
    // soma das afinidades entre vizinhos: nenhuma outra ordem com a mesma direção (agudo → grave) ganha por muito
    const soma = (x: typeof grupo) => x.slice(1).reduce((s, m, i) => s + (compararVozes(x[i]!, m)?.pontos ?? 0), 0);
    const perms = (a: typeof grupo): (typeof grupo)[] => (a.length <= 1 ? [a] : a.flatMap((m, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [m, ...r])));
    const melhorSoma = Math.max(...perms(grupo).map(soma));
    expect(soma(o)).toBeGreaterThanOrEqual(melhorSoma - 40);
  });
  it('a ordem acertada pelo regente manda, e quem é novo entra no melhor lugar', async () => {
    const { ordenarNaipe } = await import('./palco');
    const grupo = coral40().filter((m) => m.resultado?.tipo === 'contralto').slice(0, 6);
    const auto = ordenarNaipe(grupo);
    const invertida = [...auto].reverse().map((m, i) => ({ ...m, posFila: i }));
    expect(ordenarNaipe(invertida).map((m) => m.id)).toEqual(invertida.map((m) => m.id));
    const comNovo = [...invertida.slice(0, 5), { ...invertida[5]!, posFila: undefined }];
    const r = ordenarNaipe(comNovo).map((m) => m.id);
    expect(r).toHaveLength(6);
    expect(r.filter((id) => id !== invertida[5]!.id)).toEqual(invertida.slice(0, 5).map((m) => m.id));
  });
  it('voz escolhida pelo regente vira o naipe certo do coro a 4 vozes', async () => {
    const { naipe4 } = await import('./agrupar');
    expect(naipe4('mezzo', 'soprano')).toBe('soprano');
    expect(naipe4('mezzo', 'tenor')).toBe('contralto');
    expect(naipe4('baritono')).toBe('baixo');
    expect(naipe4('tenor', 'baixo')).toBe('tenor');
  });
});
