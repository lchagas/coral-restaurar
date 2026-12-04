import type { Folego } from './medidas';
import { midiParaHz, percentil } from './pitch';

export type Genero = 'feminino' | 'masculino';
export type TipoVoz = 'soprano' | 'mezzo' | 'contralto' | 'tenor' | 'baritono' | 'baixo';
export type Naipe = 'soprano' | 'contralto' | 'tenor' | 'baixo';

interface Referencia {
  tipo: TipoVoz;
  genero: Genero;
  grave: number; // nota mais grave típica (MIDI)
  agudo: number; // nota mais aguda típica (MIDI)
  centro: number; // centro da tessitura (região confortável)
  fala: number; // altura média típica da fala
  passagem?: number; // onde a voz costuma "virar" para o falsete (só vozes masculinas: é o dado mais confiável)
}

/** Extensões típicas de coro amador (MIDI: 60 = Dó central). */
export const REFERENCIAS: Referencia[] = [
  { tipo: 'soprano', genero: 'feminino', grave: 60, agudo: 81, centro: 70, fala: 57 },
  { tipo: 'mezzo', genero: 'feminino', grave: 57, agudo: 77, centro: 66, fala: 55 },
  { tipo: 'contralto', genero: 'feminino', grave: 53, agudo: 74, centro: 63, fala: 53 },
  { tipo: 'tenor', genero: 'masculino', grave: 48, agudo: 69, centro: 58, fala: 47, passagem: 67 },
  { tipo: 'baritono', genero: 'masculino', grave: 45, agudo: 65, centro: 54, fala: 45, passagem: 64 },
  { tipo: 'baixo', genero: 'masculino', grave: 40, agudo: 62, centro: 50, fala: 42, passagem: 61 },
];

export const NOME_TIPO: Record<TipoVoz, string> = {
  soprano: 'Soprano',
  mezzo: 'Mezzo-soprano',
  contralto: 'Contralto',
  tenor: 'Tenor',
  baritono: 'Barítono',
  baixo: 'Baixo',
};

/** Alturas (MIDI) colhidas em cada etapa da gravação. */
export interface Amostras {
  fala: number[]; // lendo o texto
  musica: number[]; // cantando o trecho confortável
  subir: number[]; // sirene/escala subindo até o mais agudo
  descer: number[]; // descendo até o mais grave
  /** Escala guiada: notas tocadas pelo app que a pessoa conseguiu repetir afinada. */
  escalaUtil?: { grave: number; agudo: number };
  passagem?: number; // quebra de registro detectada na sirene
  folego?: Folego; // nota sustentada o máximo possível
}

export interface Medidas {
  grave: number; // nota mais grave alcançada (sirene)
  agudo: number; // nota mais aguda alcançada (sirene)
  centro: number; // mediana do canto confortável
  tessitura: { baixa: number; alta: number }; // onde a voz passa a maior parte do canto (25%–75%)
  fala: number; // mediana da fala
  falaHz: number;
  extensao: number; // semitons entre grave e agudo
  util?: { grave: number; agudo: number; extensao: number }; // extensão útil (afinada, na escala guiada)
  passagem?: number;
  folego?: Folego;
}

export function medir(a: Amostras): Medidas {
  const todasCanto = [...a.musica, ...a.subir, ...a.descer];
  // percentis em vez de mín/máx: ignoram um ou outro erro isolado
  const grave = percentil(todasCanto, 0.03);
  const agudo = percentil(todasCanto, 0.97);
  const centro = a.musica.length >= 5 ? percentil(a.musica, 0.5) : (grave + agudo) / 2;
  const tessitura = a.musica.length >= 5 ? { baixa: percentil(a.musica, 0.25), alta: percentil(a.musica, 0.75) } : { baixa: centro - 2, alta: centro + 2 };
  const fala = a.fala.length >= 5 ? percentil(a.fala, 0.5) : NaN;
  const util = a.escalaUtil ? { ...a.escalaUtil, extensao: a.escalaUtil.agudo - a.escalaUtil.grave } : undefined;
  return { grave, agudo, centro, tessitura, fala, falaHz: midiParaHz(fala), extensao: agudo - grave, util, passagem: a.passagem, folego: a.folego };
}

export interface Resultado {
  medidas: Medidas;
  tipo: TipoVoz; // classificação fina (6 tipos)
  naipe: Naipe; // naipe para o coro a 4 vozes
  confianca: number; // 0..1
  fronteira: TipoVoz | null; // tipo vizinho quando a voz está "no meio"
  ranking: { tipo: TipoVoz; prob: number }[];
  avisos: string[];
}

function pontuar(m: Medidas, r: Referencia): number {
  // A região confortável pesa mais. Extremos pesam menos e de forma assimétrica:
  // quem não tem treino costuma não alcançar o agudo/grave do próprio naipe,
  // então "faltar" extensão pune pouco; "passar" do esperado indica outro naipe.
  // Com a escala guiada (notas afinadas de verdade), os extremos ficam mais confiáveis e pesam mais.
  const g = m.util?.grave ?? m.grave;
  const a = m.util?.agudo ?? m.agudo;
  const peso = m.util ? 1.4 : 1;
  const dCentro = Math.abs(m.centro - r.centro);
  const faltaAgudo = Math.max(0, r.agudo - a);
  const passaAgudo = Math.max(0, a - r.agudo);
  const faltaGrave = Math.max(0, g - r.grave);
  const passaGrave = Math.max(0, r.grave - g);
  let s = 2.0 * dCentro + peso * (0.4 * faltaAgudo + 1.0 * passaAgudo + 0.4 * faltaGrave + 1.0 * passaGrave);
  if (!Number.isNaN(m.fala)) s += 0.6 * Math.abs(m.fala - r.fala);
  if (m.passagem !== undefined && r.passagem !== undefined) s += 1.0 * Math.abs(m.passagem - r.passagem);
  return s;
}

export function classificar(a: Amostras, genero: Genero): Resultado {
  const medidas = medir(a);
  const avisos: string[] = [];
  const nCanto = a.musica.length + a.subir.length + a.descer.length;
  if (nCanto < 30) avisos.push('Pouco canto captado. Vale repetir num lugar mais silencioso.');
  if (medidas.extensao < 10) avisos.push('Extensão curta (menos de uma oitava). Pode ser timidez: tente de novo depois do aquecimento.');
  if (a.fala.length < 5) avisos.push('Não deu para medir a fala.');

  const refs = REFERENCIAS.filter((r) => r.genero === genero);
  const T = 6; // "temperatura": quanto maior, mais espalhadas as probabilidades
  const pts = refs.map((r) => ({ tipo: r.tipo, s: pontuar(medidas, r) }));
  const min = Math.min(...pts.map((p) => p.s));
  const exps = pts.map((p) => ({ tipo: p.tipo, e: Math.exp(-(p.s - min) / T) }));
  const tot = exps.reduce((s, p) => s + p.e, 0);
  const ranking = exps.map((p) => ({ tipo: p.tipo, prob: p.e / tot })).sort((x, y) => y.prob - x.prob);

  const [primeiro, segundo] = ranking as [{ tipo: TipoVoz; prob: number }, { tipo: TipoVoz; prob: number }];
  const fronteira = primeiro.prob - segundo.prob < 0.15 ? segundo.tipo : null;
  return {
    medidas,
    tipo: primeiro.tipo,
    naipe: paraNaipe(primeiro.tipo, ranking),
    confianca: primeiro.prob,
    fronteira,
    ranking,
    avisos,
  };
}

/** Mezzo e barítono vão para o naipe vizinho mais provável (coro a 4 vozes). */
function paraNaipe(tipo: TipoVoz, ranking: { tipo: TipoVoz; prob: number }[]): Naipe {
  const p = (t: TipoVoz) => ranking.find((r) => r.tipo === t)?.prob ?? 0;
  if (tipo === 'mezzo') return p('soprano') > p('contralto') ? 'soprano' : 'contralto';
  if (tipo === 'baritono') return p('tenor') > p('baixo') ? 'tenor' : 'baixo';
  return tipo;
}
