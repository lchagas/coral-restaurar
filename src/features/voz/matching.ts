import { type Voz, naipeDe, NOME_NAIPE, ORDEM_PALCO, type Membro } from './agrupar';

/**
 * "Match" de vozes: quanto duas pessoas soam parecidas.
 * Só faz sentido dentro do mesmo naipe (quem canta a mesma linha da música).
 * Critérios, do mais ao menos importante:
 *  - região confortável (tessitura) parecida
 *  - extensão parecida (as duas alcançam as mesmas notas)
 *  - timbre parecido (claro/escuro)
 *  - jeito de sustentar a nota (vibrato/voz reta) e voz falada parecidos
 */
export interface Match {
  a: Membro;
  b: Membro;
  pontos: number; // 0..100
  motivos: string[];
}

/** A partir desta afinidade, as vozes são quase iguais: "Super Match". */
export const SUPER_MATCH = 60;
export const ehSuper = (pontos: number | null | undefined) => (pontos ?? 0) >= SUPER_MATCH;
/** A partir desta afinidade, as vozes são praticamente iguais e difíceis de achar: "Match Raro". */
export const MATCH_RARO = 70;
/** Escada combinada com o Luciano (2026-12-07): coral amador, então faixas mais largas. */
export const PARECIDA = 40;
export const MATCH = 50;
/** ❤️ Voz Gêmea: 80% ou mais E a dupla principal da pessoa (no máximo 1). */
export const VOZ_GEMEA = 80;
export const ehRaro = (pontos: number | null | undefined) => (pontos ?? 0) >= MATCH_RARO;

/**
 * Escada de ligações entre duas vozes (do mais fraco ao mais forte):
 * 🎵 parecidas (40+) · 👍 Match (50+) · ⭐ Super Match (60+) · 💎 Match Raro (70+) · ❤️ Voz Gêmea (80+, a dupla principal).
 * O topo, ❤️ Voz Gêmea, não é por porcentagem: é a dupla principal de cada pessoa (no máximo 1).
 */
export type NivelMatch = 'raro' | 'super' | 'match' | 'parecida';
export function nivelMatch(pontos: number | null | undefined): NivelMatch | null {
  const p = pontos ?? 0;
  if (p >= MATCH_RARO) return 'raro';
  if (p >= SUPER_MATCH) return 'super';
  if (p >= MATCH) return 'match';
  if (p >= PARECIDA) return 'parecida';
  return null;
}
export const ICONE_NIVEL: Record<NivelMatch, string> = { raro: '💎', super: '⭐', match: '👍', parecida: '🎵' };
export const NOME_NIVEL: Record<NivelMatch, string> = { raro: 'Match Raro', super: 'Super Match', match: 'Match', parecida: 'Vozes parecidas' };

const PESOS = { tessitura: 40, extensao: 20, timbre: 20, sustentacao: 10, fala: 10 };

function proximidade(d: number, limite: number): number {
  return Math.max(0, 1 - Math.abs(d) / limite);
}

export function compararVozes(a: Membro, b: Membro): Match | null {
  const na = naipeDe(a), nb = naipeDe(b);
  // mesma voz ou vozes vizinhas do mesmo gênero (ex.: mezzo e contralto) podem dar match
  if (!na || !nb || a.genero !== b.genero || !a.resultado || !b.resultado) return null;
  const ma = a.resultado.medidas, mb = b.resultado.medidas;
  const motivos: string[] = [];
  let pts = 0, max = 0;

  const dCentro = ma.centro - mb.centro;
  const pt = proximidade(dCentro, 5);
  pts += PESOS.tessitura * pt;
  max += PESOS.tessitura;
  if (Math.abs(dCentro) <= 1.5) motivos.push('cantam à vontade na mesma altura');
  else if (Math.abs(dCentro) <= 3) motivos.push('cantam à vontade em alturas parecidas');

  const ga = ma.util?.grave ?? ma.grave, aa = ma.util?.agudo ?? ma.agudo;
  const gb = mb.util?.grave ?? mb.grave, ab = mb.util?.agudo ?? mb.agudo;
  const comum = Math.min(aa, ab) - Math.max(ga, gb);
  const uniao = Math.max(aa, ab) - Math.min(ga, gb);
  const sobrep = uniao > 0 ? Math.max(0, comum) / uniao : 0;
  pts += PESOS.extensao * sobrep;
  max += PESOS.extensao;
  if (sobrep >= 0.75) motivos.push('alcançam quase as mesmas notas');

  if (a.timbre && b.timbre) {
    const pti = proximidade(a.timbre.brilho - b.timbre.brilho, 1.6);
    pts += PESOS.timbre * pti;
    max += PESOS.timbre;
    if (a.timbre.descricao === b.timbre.descricao) motivos.push(`mesmo som de voz (${{ escuro: 'aveludado', equilibrado: 'equilibrado', claro: 'brilhante' }[a.timbre.descricao]})`);
  }

  const fa = ma.folego, fb = mb.folego;
  if (fa && fb) {
    const va = !!fa.vibratoHz, vb = !!fb.vibratoHz;
    const ps = va === vb ? 1 - Math.min(1, Math.abs(fa.estabilidade - fb.estabilidade) / 30) * 0.5 : 0.3;
    pts += PESOS.sustentacao * ps;
    max += PESOS.sustentacao;
    if (va === vb) motivos.push(va ? 'as duas vozes têm uma ondinha natural' : 'as duas vozes são bem retas');
  }

  // fala salva no banco sem medida vira null (JSON não guarda NaN): só compara quando as duas existem
  if (Number.isFinite(ma.fala) && Number.isFinite(mb.fala)) {
    pts += PESOS.fala * proximidade(ma.fala - mb.fala, 4);
    max += PESOS.fala;
  }

  return { a, b, pontos: Math.round((pts / max) * 100), motivos };
}

/** Os melhores pares de uma pessoa, do mais parecido para o menos. */
export function matchesDe(m: Membro, todos: Membro[], minimo = PARECIDA): Match[] {
  return todos
    .filter((x) => x.id !== m.id)
    .map((x) => compararVozes(m, x))
    .filter((x): x is Match => !!x && x.pontos >= minimo)
    .sort((x, y) => y.pontos - x.pontos);
}

export interface GrupoParecido {
  naipe: Voz;
  membros: Membro[];
  afinidade: number; // média dos pontos entre os pares do grupo
  motivo: string;
}

/**
 * Agrupa as vozes parecidas dentro de cada naipe (agrupamento hierárquico por "ligação média"):
 * junta os dois grupos mais parecidos enquanto a afinidade média passar do limite.
 * Grupos de 2 a 5 pessoas, como as "duplas/trios" que ficam lado a lado no palco.
 */
export function gruposParecidos(membros: Membro[], limite = 70, maxTam = 5): GrupoParecido[] {
  const out: GrupoParecido[] = [];
  for (const naipe of ORDEM_PALCO) {
    const ms = membros.filter((m) => naipeDe(m) === naipe && m.resultado);
    const pontos = new Map<string, number>();
    const chave = (x: Membro, y: Membro) => (x.id < y.id ? `${x.id}|${y.id}` : `${y.id}|${x.id}`);
    for (let i = 0; i < ms.length; i++)
      for (let j = i + 1; j < ms.length; j++) pontos.set(chave(ms[i]!, ms[j]!), compararVozes(ms[i]!, ms[j]!)?.pontos ?? 0);
    const afin = (g1: Membro[], g2: Membro[]) => {
      let s = 0;
      for (const x of g1) for (const y of g2) s += pontos.get(chave(x, y)) ?? 0;
      return s / (g1.length * g2.length);
    };

    let grupos = ms.map((m) => [m]);
    for (;;) {
      let melhor = -1, bi = -1, bj = -1;
      for (let i = 0; i < grupos.length; i++)
        for (let j = i + 1; j < grupos.length; j++) {
          if (grupos[i]!.length + grupos[j]!.length > maxTam) continue;
          const v = afin(grupos[i]!, grupos[j]!);
          if (v > melhor) [melhor, bi, bj] = [v, i, j];
        }
      if (melhor < limite) break;
      const novo = [...grupos[bi]!, ...grupos[bj]!];
      grupos = grupos.filter((_, k) => k !== bi && k !== bj);
      grupos.push(novo);
    }

    for (const g of grupos.filter((g) => g.length >= 2)) {
      let s = 0, n = 0;
      const contagem = new Map<string, number>();
      for (let i = 0; i < g.length; i++)
        for (let j = i + 1; j < g.length; j++) {
          const mt = compararVozes(g[i]!, g[j]!)!;
          s += mt.pontos;
          n++;
          for (const mo of mt.motivos) contagem.set(mo, (contagem.get(mo) ?? 0) + 1);
        }
      // motivos que valem para a maioria dos pares do grupo
      const motivos = [...contagem.entries()].filter(([, c]) => c >= n / 2).map(([m]) => m.replace('as duas vozes', 'as vozes'));
      out.push({
        naipe,
        membros: g.sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')),
        afinidade: Math.round(s / n),
        motivo: motivos.length ? `Vozes parecidas: ${motivos.join(', ')}.` : 'Vozes parecidas no conjunto.',
      });
    }
  }
  return out.sort((x, y) => ORDEM_PALCO.indexOf(x.naipe) - ORDEM_PALCO.indexOf(y.naipe) || y.afinidade - x.afinidade);
}

export const tituloGrupo = (g: GrupoParecido) => `${NOME_NAIPE[g.naipe]} · ${g.afinidade}% de afinidade`;

export interface Dupla {
  a: Membro;
  b: Membro;
  pontos: number | null; // null = naipes diferentes (não cantam a mesma linha)
  rotulo: string;
  motivos: string[];
}

/** Todas as duplas possíveis, para mostrar o match mesmo com poucas pessoas. */
export function todasAsDuplas(membros: Membro[]): Dupla[] {
  const ms = membros.filter((m) => m.resultado);
  const out: Dupla[] = [];
  for (let i = 0; i < ms.length; i++)
    for (let j = i + 1; j < ms.length; j++) {
      const a = ms[i]!, b = ms[j]!;
      const mt = compararVozes(a, b);
      if (!mt) {
        out.push({ a, b, pontos: null, rotulo: 'Naipes diferentes', motivos: [`${a.nome}: ${NOME_NAIPE[naipeDe(a)!].toLowerCase()} · ${b.nome}: ${NOME_NAIPE[naipeDe(b)!].toLowerCase()}`] });
        continue;
      }
      const rotulo = mt.pontos >= MATCH_RARO ? '💎 Match Raro: vozes quase iguais' : mt.pontos >= SUPER_MATCH ? '⭐ Super Match: têm que cantar perto' : mt.pontos >= MATCH ? '👍 Match: podem cantar perto' : 'Mesmo naipe, vozes diferentes';
      const motivos = mt.motivos.length ? mt.motivos : mt.pontos < 60 ? ['regiões confortáveis ou timbres diferentes'] : [];
      out.push({ a, b, pontos: mt.pontos, rotulo, motivos });
    }
  return out.sort((x, y) => (y.pontos ?? -1) - (x.pontos ?? -1));
}
