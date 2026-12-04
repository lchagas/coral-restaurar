import { percentil } from './pitch';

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
}

/** Extensões típicas de coro amador (MIDI: 60 = Dó central). */
export const REFERENCIAS: Referencia[] = [
  { tipo: 'soprano', genero: 'feminino', grave: 60, agudo: 81, centro: 70, fala: 57 },
  { tipo: 'mezzo', genero: 'feminino', grave: 57, agudo: 77, centro: 66, fala: 55 },
  { tipo: 'contralto', genero: 'feminino', grave: 53, agudo: 74, centro: 63, fala: 53 },
  { tipo: 'tenor', genero: 'masculino', grave: 48, agudo: 69, centro: 58, fala: 47 },
  { tipo: 'baritono', genero: 'masculino', grave: 45, agudo: 65, centro: 54, fala: 45 },
  { tipo: 'baixo', genero: 'masculino', grave: 40, agudo: 62, centro: 50, fala: 42 },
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
}

export interface Medidas {
  grave: number;
  agudo: number;
  centro: number; // mediana do canto confortável
  fala: number; // mediana da fala
  extensao: number; // semitons entre grave e agudo
}

export function medir(a: Amostras): Medidas {
  const todasCanto = [...a.musica, ...a.subir, ...a.descer];
  // percentis em vez de mín/máx: ignoram um ou outro erro isolado
  const grave = percentil(todasCanto, 0.03);
  const agudo = percentil(todasCanto, 0.97);
  const centro = a.musica.length >= 5 ? percentil(a.musica, 0.5) : (grave + agudo) / 2;
  const fala = a.fala.length >= 5 ? percentil(a.fala, 0.5) : NaN;
  return { grave, agudo, centro, fala, extensao: agudo - grave };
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
  const dCentro = Math.abs(m.centro - r.centro);
  const faltaAgudo = Math.max(0, r.agudo - m.agudo);
  const passaAgudo = Math.max(0, m.agudo - r.agudo);
  const faltaGrave = Math.max(0, m.grave - r.grave);
  const passaGrave = Math.max(0, r.grave - m.grave);
  let s = 2.0 * dCentro + 0.4 * faltaAgudo + 1.0 * passaAgudo + 0.4 * faltaGrave + 1.0 * passaGrave;
  if (!Number.isNaN(m.fala)) s += 0.6 * Math.abs(m.fala - r.fala);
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
