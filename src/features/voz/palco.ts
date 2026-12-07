import { type Voz, naipeDe, ORDEM_PALCO, type Membro } from './agrupar';
import { MATCH, PARECIDA, VOZ_GEMEA, compararVozes, MATCH_RARO, SUPER_MATCH } from './matching';

/**
 * Mapa do palco: todo mundo canta junto, mas cada pessoa fica ao lado das vozes
 * mais parecidas do seu naipe. Os naipes ficam da esquerda para a direita
 * (sopranos, contraltos, tenores, baixos) e, dentro de cada um, a ordem é escolhida
 * para somar o máximo de afinidade entre vizinhos.
 */

export const PODE_PERTO = MATCH;

export interface Nivel {
  icone: string;
  texto: string;
  classe: 'tem' | 'pode' | 'conjunto';
}

export function nivelProximidade(pontos: number | null | undefined): Nivel {
  const p = pontos ?? 0;
  if (p >= MATCH_RARO) return { icone: '💎', texto: 'Match Raro: vozes quase iguais', classe: 'tem' };
  if (p >= SUPER_MATCH) return { icone: '⭐', texto: 'Super Match: cantam bem perto', classe: 'tem' };
  if (p >= PODE_PERTO) return { icone: '👍', texto: 'Match: ficam perto', classe: 'pode' };
  return { icone: '🎵', texto: p >= PARECIDA ? 'Vozes parecidas' : 'Cantam bem no conjunto', classe: 'conjunto' };
}

export interface Lugar {
  membro: Membro;
  naipe: Voz;
  coluna: number; // 0 = esquerda do palco (vista da plateia)
  fileira: number; // 0 = fileira de trás
}

export interface Vizinhos {
  a: Membro;
  b: Membro;
  pontos: number;
  nivel: Nivel;
}

export interface Palco {
  lugares: Lugar[];
  colunas: number;
  fileiras: number;
  vizinhos: Vizinhos[]; // pares lado a lado, dentro do mesmo naipe
}

const INSEGURO = 50;
const ANCORA = 75;

/** Pontos de afinidade entre duas pessoas do mesmo naipe (0..100). */
function tabela(ms: Membro[]): number[][] {
  return ms.map((a, i) => ms.map((b, j) => (i === j ? 0 : (compararVozes(a, b)?.pontos ?? 0))));
}

/** Altura confortável da voz (para ordenar do mais agudo ao mais grave). */
const centroDe = (m: Membro) => m.resultado?.medidas.centro ?? 0;

const FEMININAS: Voz[] = ['soprano', 'mezzo', 'contralto'];
const MASCULINAS: Voz[] = ['tenor', 'baritono', 'baixo'];
const DO_MEIO: Partial<Record<Voz, true>> = { mezzo: true, baritono: true };

/**
 * Em que grupo cada pessoa fica no palco. Mezzos e barítonos têm o seu próprio grupo,
 * entre os dois vizinhos; se forem só 1 ou 2, ficam colados no grupo vizinho
 * mais parecido com a voz deles (o mesmo das músicas a 4 vozes).
 */
export function gruposNoPalco(membros: Membro[]): Map<string, Voz> {
  const ms = membros.filter((m) => naipeDe(m) && m.resultado);
  const conta = (v: Voz) => ms.filter((m) => naipeDe(m) === v).length;
  const out = new Map<string, Voz>();
  for (const m of ms) {
    const v = naipeDe(m)!;
    const lado = m.resultado!.naipe as Voz;
    out.set(m.id, DO_MEIO[v] && conta(v) <= 2 && lado !== v && conta(lado) > 0 ? lado : v);
  }
  return out;
}

/**
 * Ordem dentro do naipe. Nota da sequência:
 *  + afinidade entre vizinhos (vozes parecidas lado a lado; Super Match vale mais);
 *  + quem ainda está inseguro na afinação fica ao lado de quem segura bem;
 *  + da esquerda para a direita, do mais agudo ao mais grave: quem é mais grave fica do lado do grupo mais grave.
 */
export function ordenarNaipe(ms: Membro[]): Membro[] {
  const n = ms.length;
  if (n <= 2) return [...ms].sort((a, b) => centroDe(b) - centroDe(a));
  const p = tabela(ms);
  const alt = ms.map(centroDe);
  const inseguro = ms.map((m) => m.notaAfinacao !== undefined && m.notaAfinacao < INSEGURO);
  const ancora = ms.map((m) => (m.notaAfinacao ?? -1) >= ANCORA);

  const nota = (o: number[]) => {
    let s = 0;
    for (let k = 1; k < n; k++) {
      const a = o[k - 1]!, b = o[k]!;
      const v = p[a]![b]!;
      s += v + (v >= SUPER_MATCH ? 60 : 0); // Super Match quase sempre lado a lado
      if (inseguro[a] && inseguro[b]) s -= 40;
      if ((inseguro[a] && ancora[b]) || (inseguro[b] && ancora[a])) s += 10;
      // da esquerda para a direita, do mais agudo para o mais grave (perto do grupo mais parecido)
      const sobe = alt[b]! - alt[a]!;
      if (sobe > 0) s -= 6 * sobe;
    }
    return s;
  };

  let melhor: number[] = [], melhorNota = -Infinity;
  for (let ini = 0; ini < n; ini++) {
    // vizinho mais parecido primeiro (guloso), depois melhora invertendo trechos (2-opt)
    const o = [ini];
    const usado = new Set(o);
    while (o.length < n) {
      const u = o[o.length - 1]!;
      let best = -1;
      for (let j = 0; j < n; j++) if (!usado.has(j) && (best < 0 || p[u]![j]! > p[u]![best]!)) best = j;
      o.push(best);
      usado.add(best);
    }
    let atual = nota(o);
    for (let melhorou = true; melhorou; ) {
      melhorou = false;
      for (let i = 0; i < n - 1; i++)
        for (let j = i + 1; j < n; j++) {
          const c = [...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)];
          const v = nota(c);
          if (v > atual + 1e-9) {
            o.splice(0, n, ...c);
            atual = v;
            melhorou = true;
          }
        }
    }
    if (atual > melhorNota) [melhor, melhorNota] = [o, atual];
  }
  return melhor.map((k) => ms[k]!);
}

/** Quantas fileiras sugerir para o tamanho do coral. */
export const fileirasSugeridas = (total: number) => (total <= 8 ? 1 : total <= 20 ? 2 : 3);

/**
 * Monta o palco: cada naipe ocupa um bloco de colunas; dentro do bloco a sequência
 * anda em "zigue-zague" (desce uma coluna, sobe a próxima), assim quem é vizinho na
 * sequência fica sempre encostado no palco.
 */
export function montarPalco(membros: Membro[], fileiras = fileirasSugeridas(membros.filter((m) => naipeDe(m)).length)): Palco {
  const R = Math.max(1, Math.floor(fileiras));
  const lugares: Lugar[] = [];
  const vizinhos: Vizinhos[] = [];
  let coluna0 = 0;
  const grupo = gruposNoPalco(membros);
  for (const naipe of ORDEM_PALCO) {
    const ms = membros.filter((m) => grupo.get(m.id) === naipe);
    if (!ms.length) continue;
    const ordem = ordenarNaipe(ms);
    const r = Math.min(R, ordem.length);
    ordem.forEach((m, k) => {
      const c = Math.floor(k / r);
      const f0 = k % r;
      // fileira de trás = 0; com menos gente que fileiras, ocupa as da frente
      const fileira = R - r + (c % 2 === 0 ? f0 : r - 1 - f0);
      lugares.push({ membro: m, naipe, coluna: coluna0 + c, fileira });
    });
    for (let k = 1; k < ordem.length; k++) {
      const a = ordem[k - 1]!, b = ordem[k]!;
      const pts = compararVozes(a, b)?.pontos ?? 0;
      vizinhos.push({ a, b, pontos: pts, nivel: nivelProximidade(pts) });
    }
    coluna0 += Math.ceil(ordem.length / r);
  }
  return { lugares, colunas: coluna0, fileiras: R, vizinhos };
}

/** Quem fica encostado em uma pessoa no palco (lado, frente e trás), do mesmo naipe ou não. */
export function vizinhosDe(palco: Palco, m: Membro): Lugar[] {
  const eu = palco.lugares.find((l) => l.membro.id === m.id);
  if (!eu) return [];
  return palco.lugares.filter((l) => l !== eu && Math.abs(l.coluna - eu.coluna) + Math.abs(l.fileira - eu.fileira) === 1);
}

const juntos = (a: Membro, b: Membro, f: string, m: string) => (a.genero === 'feminino' && b.genero === 'feminino' ? f : m);

/** Frase do mapa: "Maria e Paula têm que cantar juntas". */
export function frasePar(v: Vizinhos): string {
  const nomes = `${v.a.nome} e ${v.b.nome}`;
  if (v.nivel.classe === 'tem') return `${nomes} têm que cantar ${juntos(v.a, v.b, 'juntas', 'juntos')}`;
  if (v.nivel.classe === 'pode') return `${nomes} podem ficar ${juntos(v.a, v.b, 'próximas', 'próximos')}`;
  return `${nomes} ficam lado a lado`;
}


/**
 * A fila do coral, da esquerda para a direita (vista da plateia): as mulheres numa fila
 * (sopranos, mezzos, contraltos) e os homens noutra (tenores, barítonos, baixos).
 * Cada grupo já vem na ordem certinha, e quem fica na ponta encosta no grupo vizinho.
 */
export function filasDoCoral(membros: Membro[]): { grupo: Voz; ordem: Membro[] }[][] {
  const grupo = gruposNoPalco(membros);
  return [FEMININAS, MASCULINAS].map((vs) =>
    vs
      .map((v) => ({ grupo: v, ordem: ordenarNaipe(membros.filter((m) => grupo.get(m.id) === v)) }))
      .filter((g) => g.ordem.length > 0),
  );
}

/**
 * Dupla principal ("estrela vermelha"): cada pessoa tem UMA vizinha de fila com quem fica colada
 * em primeiro lugar. Escolhe duplas de vizinhos que não se repetem, somando a maior afinidade
 * (Super Match vale mais). Quem sobra (grupo ímpar) fica colado na vizinha mais parecida.
 */
export function duplasPrincipais(ordem: Membro[]): Map<string, string> {
  const n = ordem.length;
  const out = new Map<string, string>();
  if (n < 2) return out;
  const p = (i: number) => compararVozes(ordem[i]!, ordem[i + 1]!)?.pontos ?? 0;
  const w = (i: number) => p(i) + (p(i) >= SUPER_MATCH ? 40 : 0);
  // dp[i] = melhor soma usando as i primeiras pessoas
  const dp = Array<number>(n + 1).fill(0);
  for (let i = 2; i <= n; i++) dp[i] = Math.max(dp[i - 1]!, dp[i - 2]! + w(i - 2));
  for (let i = n; i >= 2; ) {
    if (dp[i] === dp[i - 2]! + w(i - 2) && dp[i]! > dp[i - 1]! - 1e-9) {
      out.set(ordem[i - 2]!.id, ordem[i - 1]!.id);
      out.set(ordem[i - 1]!.id, ordem[i - 2]!.id);
      i -= 2;
    } else i -= 1;
  }
  ordem.forEach((m, i) => {
    if (out.has(m.id)) return;
    const esq = i > 0 ? p(i - 1) : -1, dir = i < n - 1 ? p(i) : -1;
    const v = esq >= dir ? ordem[i - 1] : ordem[i + 1];
    if (v) out.set(m.id, v.id);
  });
  return out;
}

/** Só vira ❤️ Voz Gêmea quem, além de ser a dupla principal, tem a voz muito parecida (Super Match ou mais). */
export const VOZ_GEMEA_MIN = VOZ_GEMEA;

/** Voz Gêmea: dupla principal, 80%+ e recíproca (um é a voz mais parecida do outro; empate vale). */
export function principaisDoCoral(membros: Membro[]): Map<string, string> {
  const out = new Map<string, string>();
  const porId = new Map(membros.map((m) => [m.id, m]));
  // recíproca: cada um tem que ser a voz mais parecida do outro no coral inteiro
  const melhor = new Map<string, { id: string; p: number }>();
  for (const x of membros)
    for (const y of membros) {
      if (x.id === y.id) continue;
      const p = compararVozes(x, y)?.pontos ?? 0;
      if (p > (melhor.get(x.id)?.p ?? -1)) melhor.set(x.id, { id: y.id, p });
    }
  for (const g of filasDoCoral(membros).flat())
    for (const [a, b] of duplasPrincipais(g.ordem)) {
      const p = compararVozes(porId.get(a)!, porId.get(b)!)?.pontos ?? 0;
      const mutuo = (melhor.get(a)?.p ?? 0) <= p && (melhor.get(b)?.p ?? 0) <= p;
      if (p >= VOZ_GEMEA_MIN && mutuo) out.set(a, b);
    }
  return out;
}

/** As duas pessoas formam a dupla principal uma da outra (ou uma delas)? */
export const ehPrincipal = (pr: Map<string, string>, a: string, b: string) => pr.get(a) === b || pr.get(b) === a;

export interface LugarNaFila {
  antes?: Membro; // à esquerda de quem olha da plateia (à DIREITA de quem está cantando)
  depois?: Membro; // à direita de quem olha da plateia (à ESQUERDA de quem está cantando)
  grupo: Voz; // grupo onde fica no palco
  colado: boolean; // voz do meio que, por serem poucos, fica colada no grupo vizinho
  principal?: Membro; // com quem fica colado em primeiro lugar (estrela vermelha)
}

export function lugarNaFila(membros: Membro[], m: Membro): LugarNaFila | null {
  for (const fila of filasDoCoral(membros)) {
    const seq = fila.flatMap((g) => g.ordem.map((x) => ({ x, g: g.grupo })));
    const i = seq.findIndex((e) => e.x.id === m.id);
    if (i < 0) continue;
    const pr = principaisDoCoral(membros).get(m.id);
    return { antes: seq[i - 1]?.x, depois: seq[i + 1]?.x, grupo: seq[i]!.g, colado: seq[i]!.g !== naipeDe(m), principal: membros.find((x) => x.id === pr) };
  }
  return null;
}
