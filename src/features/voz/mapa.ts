import { naipeDe, ORDEM_PALCO, type Membro } from './agrupar';
import type { Naipe } from './classificar';
import { compararVozes, SUPER_MATCH } from './matching';
import { PODE_PERTO } from './palco';

/**
 * Mapa de concerto: cada pessoa é uma bolinha dentro do setor do seu naipe.
 * Vozes parecidas se atraem (ficam coladas) e vozes diferentes ficam mais longe,
 * com uma simulação de "molas" bem leve e determinística (a mesma entrada dá o mesmo mapa).
 */

export type Formacao = 'frente-tras' | 'blocos';
export const NOME_FORMACAO: Record<Formacao, string> = {
  'frente-tras': 'Mulheres na frente, homens atrás',
  blocos: 'Naipes lado a lado',
};

export interface Bolinha {
  membro: Membro;
  naipe: Naipe;
  x: number;
  y: number;
}
export interface Ligacao {
  a: Membro;
  b: Membro;
  pontos: number;
  super: boolean;
}
export interface Setor {
  naipe: Naipe;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Mapa {
  largura: number;
  altura: number;
  raio: number;
  bolinhas: Bolinha[];
  ligacoes: Ligacao[];
  setores: Setor[];
}

export const RAIO = 19;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

const AREA = (2.9 * RAIO) ** 2; // espaço de cada pessoa no palco
const TOPO = 16; // espaço do nome do naipe

/** Divide o palco em setores com área proporcional ao número de pessoas. */
function setores(contagem: Record<Naipe, number>, formacao: Formacao): { sets: Setor[]; W: number; H: number } {
  const total = ORDEM_PALCO.reduce((s, n) => s + contagem[n], 0);
  const faixa = (naipes: Naipe[], y: number, h: number, W: number): Setor[] => {
    const ns = naipes.filter((n) => contagem[n] > 0);
    const larg = ns.map((n) => Math.max(2.8 * RAIO, (contagem[n] * AREA) / (h - TOPO)));
    const soma = larg.reduce((s, w) => s + w, 0);
    const f = soma < W ? W / soma : 1;
    let x = 0;
    return ns.map((n, i) => {
      const w = larg[i]! * f;
      const s = { naipe: n, x, y, w, h };
      x += w;
      return s;
    });
  };
  const W = 360;
  const tras: Naipe[] = ['tenor', 'baixo'], frente: Naipe[] = ['soprano', 'contralto'];
  const nT = tras.reduce((s, n) => s + contagem[n], 0), nF = frente.reduce((s, n) => s + contagem[n], 0);
  if (formacao === 'frente-tras' && nT > 0 && nF > 0) {
    const hT = Math.max(3.4 * RAIO + TOPO, (nT * AREA) / W + TOPO);
    const hF = Math.max(3.4 * RAIO + TOPO, (nF * AREA) / W + TOPO);
    const sets = [...faixa(tras, 0, hT, W), ...faixa(frente, hT, hF, W)];
    return { sets, W: Math.max(...sets.map((s) => s.x + s.w)), H: hT + hF };
  }
  const H = Math.max(3.4 * RAIO + TOPO, (total * AREA) / W + TOPO);
  const sets = faixa(ORDEM_PALCO, 0, H, W);
  return { sets, W: Math.max(...sets.map((s) => s.x + s.w)), H };
}

export function montarMapa(membros: Membro[], formacao: Formacao = 'frente-tras'): Mapa {
  const ms = membros.filter((m) => naipeDe(m) && m.resultado);
  const n = ms.length;
  const r = RAIO;
  const contagem = Object.fromEntries(ORDEM_PALCO.map((x) => [x, ms.filter((m) => naipeDe(m) === x).length])) as Record<Naipe, number>;
  const { sets, W, H } = setores(contagem, formacao);
  const setorDe = new Map(sets.map((s) => [s.naipe, s]));

  // pontos de afinidade entre pessoas do mesmo naipe
  const pts: number[][] = ms.map(() => Array<number>(n).fill(-1));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const v = compararVozes(ms[i]!, ms[j]!)?.pontos;
      if (v !== undefined) pts[i]![j] = pts[j]![i] = v;
    }

  const pos = ms.map((m) => {
    const s = setorDe.get(naipeDe(m)!)!;
    return { x: s.x + s.w * (0.2 + 0.6 * hash(m.id)), y: s.y + TOPO + (s.h - TOPO) * (0.2 + 0.6 * hash(m.id + '#')) };
  });
  const limitar = (i: number) => {
    const s = setorDe.get(naipeDe(ms[i]!)!)!;
    const p = pos[i]!;
    const mx = Math.min(r + 4, s.w / 2), my = Math.min(r + 4, (s.h - TOPO) / 2);
    p.x = Math.min(s.x + s.w - mx, Math.max(s.x + mx, p.x));
    p.y = Math.min(s.y + s.h - my, Math.max(s.y + TOPO + my, p.y));
  };

  for (let it = 0; it < 350; it++) {
    const passo = 0.5 * (1 - it / 350) + 0.05;
    const d = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let dx = pos[j]!.x - pos[i]!.x, dy = pos[j]!.y - pos[i]!.y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) [dx, dy, dist] = [hash(ms[i]!.id + ms[j]!.id) - 0.5, 0.3, 0.6];
        const ux = dx / dist, uy = dy / dist;
        let f = 0;
        const p = pts[i]![j]!;
        if (p >= 0) {
          // mola: quanto mais parecido, mais perto (Super Match quase encostado)
          const alvo = 2 * r + 3 + (100 - p) * 1.1;
          const peso = p >= SUPER_MATCH ? 0.09 : p >= PODE_PERTO ? 0.05 : 0.015;
          f += peso * (dist - alvo);
        }
        const min = 2 * r + 4;
        if (dist < min) f -= 0.6 * (min - dist); // não deixa uma bolinha em cima da outra
        d[i]!.x += f * ux; d[i]!.y += f * uy;
        d[j]!.x -= f * ux; d[j]!.y -= f * uy;
      }
    for (let i = 0; i < n; i++) {
      pos[i]!.x += Math.max(-12, Math.min(12, d[i]!.x * passo));
      pos[i]!.y += Math.max(-12, Math.min(12, d[i]!.y * passo));
      limitar(i);
    }
  }

  // acabamento: separa bolinhas que ainda se encostam
  for (let it = 0; it < 150; it++) {
    let mexeu = false;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = pos[j]!.x - pos[i]!.x, dy = pos[j]!.y - pos[i]!.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const min = 2 * r + 3;
        if (dist >= min) continue;
        const k = (min - dist) / 2 / dist;
        pos[i]!.x -= dx * k; pos[i]!.y -= dy * k;
        pos[j]!.x += dx * k; pos[j]!.y += dy * k;
        mexeu = true;
      }
    for (let i = 0; i < n; i++) limitar(i);
    if (!mexeu) break;
  }

  // ligações: para cada pessoa, até 2 melhores matches (65%+) do mesmo naipe
  const lig = new Map<string, Ligacao>();
  for (let i = 0; i < n; i++) {
    const melhores = ms
      .map((_, j) => j)
      .filter((j) => j !== i && pts[i]![j]! >= PODE_PERTO)
      .sort((a, b) => pts[i]![b]! - pts[i]![a]!)
      .slice(0, 2);
    for (const j of melhores) {
      const [a, b] = i < j ? [i, j] : [j, i];
      const p = pts[a]![b]!;
      lig.set(`${a}|${b}`, { a: ms[a]!, b: ms[b]!, pontos: p, super: p >= SUPER_MATCH });
    }
  }

  return {
    largura: W,
    altura: H,
    raio: r,
    bolinhas: ms.map((m, i) => ({ membro: m, naipe: naipeDe(m)!, x: pos[i]!.x, y: pos[i]!.y })),
    ligacoes: [...lig.values()].sort((x, y) => Number(x.super) - Number(y.super)),
    setores: sets,
  };
}
