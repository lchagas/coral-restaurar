import type { Naipe } from './classificar';

export interface Exercicio {
  id: string;
  nome: string;
  objetivo: string;
  como: string;
  /** Padrão em semitons a partir da nota base; vazio = exercício sem som do app. */
  padrao: number[];
  /** Quantas vezes sobe meio tom. */
  repeticoes: number;
}

/** Nota onde cada naipe começa os vocalizes (confortável, região média-grave). */
export const BASE_NAIPE: Record<Naipe, number> = { soprano: 62, contralto: 57, tenor: 50, baixo: 45 };

export const EXERCICIOS: Exercicio[] = [
  { id: 'respiracao', nome: 'Respiração pela barriga', objetivo: 'Apoio do ar e volume sem forçar.', como: 'Mão na barriga. Inspire pelo nariz em 4 tempos enchendo a barriga (não os ombros). Solte o ar em "sss" por 8, depois 12, depois 16 tempos, bem constante.', padrao: [], repeticoes: 0 },
  { id: 'humming', nome: 'Boca fechada (humming)', objetivo: 'Aquecer sem esforço e soltar tensão.', como: 'Com a boca fechada e os dentes soltos, faça "mmm" seguindo as notas. Sinta vibrar nos lábios e no nariz.', padrao: [0, 2, 4, 2, 0], repeticoes: 5 },
  { id: 'sirene', nome: 'Sirene', objetivo: 'Afinação e passagem entre grave e agudo.', como: 'Com "uuu" ou vibrando os lábios (brrr), deslize suave do grave ao agudo e volte, como uma sirene, acompanhando as notas.', padrao: [0, 7, 12, 7, 0], repeticoes: 4 },
  { id: 'nota-longa', nome: 'Nota longa e reta', objetivo: 'Estabilidade: a nota não pode balançar.', como: 'Ouça a nota e cante "ôôô" contando até 8, sem tremer e sem mudar o volume.', padrao: [0], repeticoes: 5 },
  { id: 'messa-di-voce', nome: 'Cresce e diminui', objetivo: 'Controlar o volume e não gritar.', como: 'Na mesma nota, comece bem baixinho, cresça até o médio (nunca forte) e volte ao baixinho, em 8 tempos.', padrao: [0], repeticoes: 4 },
  { id: 'arpejo', nome: 'Arpejo "Mi-mê-má-mô-mu"', objetivo: 'Articulação e afinação dos intervalos.', como: 'Cante as sílabas mi, mê, má, mô, mu nas notas do arpejo, bem ligadas.', padrao: [0, 4, 7, 12, 7, 4, 0], repeticoes: 5 },
  { id: 'escala', nome: 'Escala de 5 notas', objetivo: 'Afinação passo a passo.', como: 'Cante "lá" subindo e descendo as 5 notas. Escute a nota do app antes.', padrao: [0, 2, 4, 5, 7, 5, 4, 2, 0], repeticoes: 5 },
  { id: 'ataque', nome: 'Ataque preciso ("pá pá pá")', objetivo: 'Acertar a nota logo de cara, sem escorregar.', como: 'Ouça a nota e cante "pá" curtinho, 3 vezes em cada nota, bem no centro. Pense a nota antes de abrir a boca.', padrao: [0, 0, 0, 4, 4, 4, 7, 7, 7], repeticoes: 4 },
  { id: 'vibrar-labios', nome: 'Vibrar os lábios (brrr)', objetivo: 'Aquecer e soltar a voz com pouco esforço.', como: 'Lábios soltos, faça "brrr" como motorzinho, seguindo as notas. Se não conseguir, apoie os dedos nas bochechas.', padrao: [0, 4, 7, 12, 7, 4, 0], repeticoes: 4 },
  { id: 'acorde', nome: 'Ouvir o acorde', objetivo: 'Cantar junto com os outros naipes.', como: 'O app toca um acorde. Cada naipe sustenta sua nota: soprano a mais aguda, baixo a mais grave. Escutem uns aos outros.', padrao: [], repeticoes: 0 },
];

export const exercicioPorId = (id: string) => EXERCICIOS.find((e) => e.id === id);
