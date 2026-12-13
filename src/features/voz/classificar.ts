import type { Folego } from './medidas';
import { limpar, midiParaHz, percentil } from './pitch';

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
  versao?: number; // versão do cálculo (ver VERSAO_TESTE)
}

/** Notas possíveis no canto (MIDI). Fora disso é erro do celular (ronco, estalo, eco), nunca a voz. */
export const FAIXA_POSSIVEL: Record<Genero, { min: number; max: number }> = {
  feminino: { min: 50, max: 96 }, // Ré2 (D3) até Dó6 (C7)
  masculino: { min: 35, max: 84 }, // Si0 (B1) até Dó5 (C6)
};

/** Versão do cálculo: 2 = extremos "sustentados", sem notas impossíveis, mais peso no agudo das mulheres. */
export const VERSAO_TESTE = 2;

/** Medianas de cada janela de `k` notas seguidas que ficaram firmes (variação de até 1,5 semitom). */
function janelasFirmes(xs: number[], k: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + k <= xs.length; i++) {
    const j = xs.slice(i, i + k);
    if (Math.max(...j) - Math.min(...j) <= 1.5) out.push(percentil(j, 0.5));
  }
  return out;
}

/**
 * Nota mais aguda (ou mais grave) que a pessoa SEGUROU por um instante (~0,15 s).
 * Antes usávamos o "97% de tudo que foi cantado": quem chega no agudo só um instante, no fim da sirene,
 * ficava com o agudo cortado. E o "ronquinho" do fim da sirene descendo virava nota grave impossível.
 */
export function extremoSustentado(xs: number[], lado: 'agudo' | 'grave', k = 6): number | undefined {
  const j = janelasFirmes(xs, k);
  if (!j.length) return undefined;
  return lado === 'agudo' ? Math.max(...j) : Math.min(...j);
}

export function medir(a: Amostras, genero?: Genero): Medidas {
  const faixa = genero ? FAIXA_POSSIVEL[genero] : { min: 0, max: 200 };
  // tira oitavas trocadas e estalos (as notas antigas foram guardadas sem essa limpeza) e o que é impossível
  const ok = (xs: number[]) => (genero ? limpar(xs) : xs).filter((x) => x >= faixa.min && x <= faixa.max);
  const musica = ok(a.musica), subir = ok(a.subir), descer = ok(a.descer);
  const todasCanto = [...musica, ...subir, ...descer];
  // percentis em vez de mín/máx: ignoram um ou outro erro isolado
  const p03 = percentil(todasCanto, 0.03);
  const p97 = percentil(todasCanto, 0.97);
  let grave = p03, agudo = p97;
  // "virada" para o falsete só faz sentido no homem e numa faixa possível (Lá#2 a Lá#3);
  // fora disso foi um tropeço da voz no meio da sirene, não a virada
  const passagem = genero === 'masculino' && a.passagem !== undefined && a.passagem >= 58 && a.passagem <= 70 ? a.passagem : genero ? undefined : a.passagem;
  if (genero) {
    // grave: a nota mais grave SEGURADA (o ronco do fim da sirene não segura nota, então sai da conta)
    const gs = [extremoSustentado(descer, 'grave'), extremoSustentado(musica, 'grave'), extremoSustentado(subir, 'grave')].filter((x): x is number => x !== undefined);
    if (gs.length) grave = Math.min(...gs);
    if (genero === 'feminino') {
      // agudo: a nota mais aguda segurada, mesmo que só um instante no fim da sirene ("voz fininha" vale)
      const as = [extremoSustentado(subir, 'agudo'), extremoSustentado(musica, 'agudo')].filter((x): x is number => x !== undefined);
      if (as.length) agudo = Math.max(...as);
    } else if (passagem !== undefined) {
      // homem: acima da "virada" é falsete, que não conta como voz do naipe
      agudo = Math.min(p97, passagem + 2);
    }
  }
  if (Number.isNaN(grave) || Number.isNaN(agudo)) {
    grave = p03;
    agudo = p97;
  }
  const centro = musica.length >= 5 ? percentil(musica, 0.5) : (grave + agudo) / 2;
  const tessitura = musica.length >= 5 ? { baixa: percentil(musica, 0.25), alta: percentil(musica, 0.75) } : { baixa: centro - 2, alta: centro + 2 };
  const fala = a.fala.length >= 5 ? percentil(a.fala, 0.5) : NaN;
  const util = a.escalaUtil ? { ...a.escalaUtil, extensao: a.escalaUtil.agudo - a.escalaUtil.grave } : undefined;
  return { grave, agudo, centro, tessitura, fala, falaHz: midiParaHz(fala), extensao: agudo - grave, util, passagem, folego: a.folego, versao: genero ? VERSAO_TESTE : undefined };
}

export interface Resultado {
  medidas: Medidas;
  tipo: TipoVoz; // classificação fina (6 tipos)
  naipe: Naipe; // naipe para o coro a 4 vozes
  confianca: number; // 0..1
  fronteira: TipoVoz | null; // tipo vizinho quando a voz está "no meio"
  ranking: { tipo: TipoVoz; prob: number }[];
  avisos: string[];
  /**
   * Etapas que não mediram o que deviam (ex.: na "sirene" a pessoa segurou uma nota só, sem subir).
   * Sem elas a voz fica "no chute": o app pede para refazer só essas etapas.
   */
  refazer?: ('musica' | 'subir' | 'descer')[];
}

/**
 * Extremos usados na classificação: o mais largo entre a sirene e a escala guiada.
 * A escala só AUMENTA a extensão: quem não acertou as notas da escala (comum em quem não estudou canto)
 * não pode ficar com a voz "encolhida" por isso. Ela pesa mais só quando foi bem feita (8+ semitons).
 */
export function extremos(m: Medidas): { grave: number; agudo: number; escalaBoa: boolean } {
  const escalaBoa = !!m.util && m.util.extensao >= 8;
  if (!m.util) return { grave: m.grave, agudo: m.agudo, escalaBoa };
  if (m.versao === undefined) return { grave: m.util.grave, agudo: m.util.agudo, escalaBoa: true }; // cálculo antigo
  return { grave: Math.min(m.grave, m.util.grave), agudo: Math.max(m.agudo, m.util.agudo), escalaBoa };
}

/** Pesos de cada medida (quanto maior, mais ela decide a voz). */
const PESOS = {
  // Homens: o canto confortável é confiável (homem canta o louvor na voz do próprio naipe).
  masculino: { centro: 2.0, faltaAgudo: 0.4, passaAgudo: 1.0, faltaGrave: 0.4, passaGrave: 1.0, fala: 0.6 },
  // Mulheres sem treino cantam no peito, então o canto confortável diz pouco; o que separa soprano
  // de contralto é até onde a voz sobe (mesmo fininha) e se o grave é firme.
  feminino: { centro: 1.0, faltaAgudo: 0.6, passaAgudo: 1.5, faltaGrave: 0.4, passaGrave: 0.5, fala: 0.5 },
};

function pontuar(m: Medidas, r: Referencia): number {
  // Extremos pesam de forma assimétrica: quem não tem treino costuma não alcançar o agudo/grave
  // do próprio naipe, então "faltar" extensão pune pouco; "passar" do esperado indica outro naipe.
  const w = m.versao === undefined ? PESOS.masculino : PESOS[r.genero];
  const { grave: g, agudo: a, escalaBoa } = extremos(m);
  const peso = escalaBoa ? 1.4 : 1;
  const dCentro = Math.abs(m.centro - r.centro);
  const faltaAgudo = Math.max(0, r.agudo - a);
  const passaAgudo = Math.max(0, a - r.agudo);
  const faltaGrave = Math.max(0, g - r.grave);
  const passaGrave = Math.max(0, r.grave - g);
  let s = w.centro * dCentro + peso * (w.faltaAgudo * faltaAgudo + w.passaAgudo * passaAgudo + w.faltaGrave * faltaGrave + w.passaGrave * passaGrave);
  // fala bem acima do canto confortável é erro do celular (oitava acima), não a voz: fica de fora
  if (!Number.isNaN(m.fala) && m.fala <= m.centro + 3) s += w.fala * Math.abs(m.fala - r.fala);
  if (m.passagem !== undefined && r.passagem !== undefined) s += 1.0 * Math.abs(m.passagem - r.passagem);
  return s;
}

export function classificar(a: Amostras, genero: Genero): Resultado {
  const medidas = medir(a, genero);
  const avisos: string[] = [];
  const estranho = genero === 'feminino' ? medidas.centro < 52 : medidas.centro < 43;
  if (estranho) avisos.push('O celular pode ter se confundido com esta voz (canto grave demais para ser real). Vale refazer o canto num lugar silencioso, com o celular mais perto.');
  const nCanto = a.musica.length + a.subir.length + a.descer.length;
  if (nCanto < 30) avisos.push('Pouco canto captado. Vale repetir num lugar mais silencioso.');
  if (medidas.extensao < 10) avisos.push('Extensão curta (menos de uma oitava). Pode ser timidez: tente de novo depois do aquecimento.');
  if (a.fala.length < 5) avisos.push('Não deu para medir a fala.');

  // a subida tem que passar uns 5 semitons do canto confortável; a descida, uns 3 abaixo
  const refazer: ('musica' | 'subir' | 'descer')[] = [];
  // louvor com menos de ~1,5 s de notas firmes: o "canto confortável" foi medido em cima de quase nada
  if (a.musica.length < 65) refazer.push('musica');
  const topo = extremoSustentado(limpar(a.subir), 'agudo');
  const fundo = extremoSustentado(limpar(a.descer), 'grave');
  if (topo === undefined || topo < medidas.centro + 5) refazer.push('subir');
  if (fundo === undefined || fundo > medidas.centro - 3) refazer.push('descer');
  if (refazer.length)
    avisos.push(`Resultado provisório: ${refazer.map((e) => ({ musica: 'o louvor captou pouca voz', subir: 'a subida não foi até o fim da voz', descer: 'a descida não foi até o fim da voz' })[e]).join('; ')}. Refaça só ${refazer.length > 1 ? 'essas etapas' : 'essa etapa'}.`);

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
    ...(refazer.length ? { refazer } : {}),
  };
}

/** Mezzo e barítono vão para o naipe vizinho mais provável (coro a 4 vozes). */
function paraNaipe(tipo: TipoVoz, ranking: { tipo: TipoVoz; prob: number }[]): Naipe {
  const p = (t: TipoVoz) => ranking.find((r) => r.tipo === t)?.prob ?? 0;
  if (tipo === 'mezzo') return p('soprano') > p('contralto') ? 'soprano' : 'contralto';
  if (tipo === 'baritono') return p('tenor') > p('baixo') ? 'tenor' : 'baixo';
  return tipo;
}
