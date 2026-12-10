import { type Voz, naipeDe, ORDEM_PALCO, type Membro } from './agrupar';
import { compararVozes, MATCH_RARO, SUPER_MATCH } from './matching';
import { ehPrincipal, filasDoCoral, gruposNoPalco, PODE_PERTO, principaisDoCoral } from './palco';

/**
 * Mapa de concerto: cada pessoa é uma bolinha dentro do setor do seu grupo de voz.
 * Os grupos ficam do mais agudo (esquerda) ao mais grave (direita) e, dentro de cada um,
 * as pessoas seguem a ordem do palco: vozes parecidas lado a lado e quem é mais grave
 * do lado do grupo mais grave.
 */

export type Formacao = 'frente-tras' | 'blocos';
export const NOME_FORMACAO: Record<Formacao, string> = {
  'frente-tras': 'Mulheres na frente, homens atrás',
  blocos: 'Naipes lado a lado',
};

export interface Bolinha {
  membro: Membro;
  naipe: Voz; // voz da pessoa (cor)
  setor: Voz; // grupo onde fica no palco
  x: number;
  y: number;
}
export interface Ligacao {
  a: Membro;
  b: Membro;
  pontos: number;
  super: boolean;
  nivel: 'raro' | 'super' | 'match' | 'parecida';
  principal: boolean; // ❤️ Voz Gêmea: dupla principal (linha vermelha)
}

/** A partir daqui as vozes já são parecidas (linha fininha tracejada). */
export { PARECIDA } from './matching';
import { PARECIDA } from './matching';
export interface Setor {
  naipe: Voz;
  x: number;
  y: number;
  w: number;
  h: number;
  colados?: Voz; // mezzos/barítonos (poucos) colados neste grupo
}
export interface Mapa {
  largura: number;
  altura: number;
  raio: number;
  bolinhas: Bolinha[];
  ligacoes: Ligacao[];
  setores: Setor[];
  filas: string[][]; // ordem da esquerda para a direita, uma fila por gênero
}

export const RAIO = 19;

const AREA = (2.9 * RAIO) ** 2; // espaço de cada pessoa no palco
const TOPO = 16; // espaço do nome do naipe

/** Divide o palco em setores com área proporcional ao número de pessoas. */
function setores(contagem: Record<Voz, number>, formacao: Formacao, largo = false): { sets: Setor[]; W: number; H: number } {
  const total = ORDEM_PALCO.reduce((s, n) => s + contagem[n], 0);
  // linhas de bolinhas que cabem num setor e a largura mínima para não encostar
  const linhas = (h: number, k: number) => Math.max(1, Math.min(k, Math.floor((h - TOPO) / (2 * RAIO + 10))));
  const minimo = (h: number, k: number) => Math.max(2.8 * RAIO, Math.ceil(k / linhas(h, k)) * (2 * RAIO + 8));
  /** Altura da faixa: cresce até todo mundo caber na largura do palco. */
  const alturaQueCabe = (naipes: Voz[], h0: number, W: number) => {
    let h = h0;
    while (naipes.reduce((s, n) => s + (contagem[n] ? minimo(h, contagem[n]) : 0), 0) > W && h < 2000) h += 4;
    return h;
  };
  const faixa = (naipes: Voz[], y: number, h: number, W: number): Setor[] => {
    const ns = naipes.filter((n) => contagem[n] > 0);
    const larg = ns.map((n) => Math.max(minimo(h, contagem[n]), (contagem[n] * AREA) / (h - TOPO)));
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
  const W = largo ? 560 : 360; // largo: palco deitado (tela cheia), bem mais largo que alto
  const tras: Voz[] = ['tenor', 'baritono', 'baixo'], frente: Voz[] = ['soprano', 'mezzo', 'contralto'];
  const nT = tras.reduce((s, n) => s + contagem[n], 0), nF = frente.reduce((s, n) => s + contagem[n], 0);
  if (formacao === 'frente-tras' && nT > 0 && nF > 0) {
    const hT = alturaQueCabe(tras, Math.max(3.4 * RAIO + TOPO, (nT * AREA) / W + TOPO), W);
    const hF = alturaQueCabe(frente, Math.max(3.4 * RAIO + TOPO, (nF * AREA) / W + TOPO), W);
    const sets = [...faixa(tras, 0, hT, W), ...faixa(frente, hT, hF, W)];
    return { sets, W: Math.max(...sets.map((s) => s.x + s.w)), H: hT + hF };
  }
  const H = alturaQueCabe(ORDEM_PALCO, Math.max(3.4 * RAIO + TOPO, (total * AREA) / W + TOPO), W);
  const sets = faixa(ORDEM_PALCO, 0, H, W);
  return { sets, W: Math.max(...sets.map((s) => s.x + s.w)), H };
}

export function montarMapa(membros: Membro[], formacao: Formacao = 'frente-tras', largo = false): Mapa {
  const ms = membros.filter((m) => naipeDe(m) && m.resultado);
  const n = ms.length;
  const r = RAIO;
  const grupo = gruposNoPalco(ms);
  const contagem = Object.fromEntries(ORDEM_PALCO.map((x) => [x, ms.filter((m) => grupo.get(m.id) === x).length])) as Record<Voz, number>;
  const st = setores(contagem, formacao, largo);
  const { sets, H } = st;
  // palco deitado: mais espaço entre vizinhos da mesma fileira, para a % caber entre eles
  const ESTICA = largo ? 1.35 : 1;
  if (largo) for (const s of sets) (s.x *= ESTICA), (s.w *= ESTICA);
  const W = st.W * ESTICA;
  for (const s of sets) {
    const de = ms.filter((m) => grupo.get(m.id) === s.naipe);
    const outros = de.filter((m) => naipeDe(m) !== s.naipe);
    if (outros.length) s.colados = naipeDe(outros[0]!);
  }
  const setorDe = new Map(sets.map((s) => [s.naipe, s]));

  // pontos de afinidade entre pessoas
  const pts: number[][] = ms.map(() => Array<number>(n).fill(-1));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const v = compararVozes(ms[i]!, ms[j]!)?.pontos;
      if (v !== undefined) pts[i]![j] = pts[j]![i] = v;
    }

  // cada grupo na ordem certinha, em "zigue-zague" (desce uma coluna, sobe a próxima),
  // assim quem é vizinho na fila fica sempre encostado no mapa
  const posDe = new Map<string, { x: number; y: number }>();
  const filas: string[][] = [];
  for (const fila of filasDoCoral(ms)) {
    const ids: string[] = [];
    for (const g of fila) {
      const s = setorDe.get(g.grupo)!;
      const k = g.ordem.length;
      const alto = s.h - TOPO;
      const rr = Math.max(1, Math.min(k, Math.floor(alto / (2 * r + 10))));
      const cols = Math.ceil(k / rr);
      g.ordem.forEach((m, i) => {
        const c = Math.floor(i / rr);
        const naCol = c === cols - 1 ? k - c * rr : rr; // a última coluna pode ter menos gente
        const f0 = i % rr;
        const f = c % 2 === 0 ? f0 : naCol - 1 - f0;
        posDe.set(m.id, { x: s.x + ((c + 0.5) * s.w) / cols, y: s.y + TOPO + ((f + 0.5) * alto) / naCol });
        ids.push(m.id);
      });
    }
    filas.push(ids);
  }
  const pos = ms.map((m) => posDe.get(m.id)!);

  // ligações: cada pessoa liga só com a voz mais parecida com a dela (30%+); sem ninguém, fica sem linha
  const lig = new Map<string, Ligacao>();
  for (let i = 0; i < n; i++) {
    const melhores = ms
      .map((_, j) => j)
      .filter((j) => j !== i && pts[i]![j]! >= PARECIDA)
      .sort((a, b) => pts[i]![b]! - pts[i]![a]!)
      .filter((_, k) => k < 1); // só a ligação mais forte de cada pessoa (com quem ela mais combina): mapa limpo
    for (const j of melhores) {
      const [a, b] = i < j ? [i, j] : [j, i];
      const p = pts[a]![b]!;
      lig.set(`${a}|${b}`, { a: ms[a]!, b: ms[b]!, pontos: p, super: p >= SUPER_MATCH, nivel: p >= MATCH_RARO ? 'raro' : p >= SUPER_MATCH ? 'super' : p >= PODE_PERTO ? 'match' : 'parecida', principal: false });
    }
  }
  // dupla principal de cada pessoa: sempre aparece, em vermelho
  const pr = principaisDoCoral(ms);
  const idx = new Map(ms.map((m, i) => [m.id, i]));
  for (const [x, y] of pr) {
    const i = idx.get(x)!, j = idx.get(y)!;
    const [a, b] = i < j ? [i, j] : [j, i];
    const p = Math.max(0, pts[a]![b]!);
    const k = `${a}|${b}`;
    const nivel: Ligacao['nivel'] = p >= MATCH_RARO ? 'raro' : p >= SUPER_MATCH ? 'super' : p >= PODE_PERTO ? 'match' : 'parecida';
    lig.set(k, { ...(lig.get(k) ?? { a: ms[a]!, b: ms[b]!, pontos: p, super: p >= SUPER_MATCH, nivel }), principal: ehPrincipal(pr, ms[a]!.id, ms[b]!.id) });
  }

  return {
    largura: W,
    altura: H,
    raio: r,
    bolinhas: ms.map((m, i) => ({ membro: m, naipe: naipeDe(m)!, setor: grupo.get(m.id)!, x: pos[i]!.x, y: pos[i]!.y })),
    filas,
    ligacoes: [...lig.values()].sort((x, y) => Number(x.principal) - Number(y.principal) || x.pontos - y.pontos),
    setores: sets,
  };
}
