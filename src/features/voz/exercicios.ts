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
  grupo: Grupo;
}

export type Grupo = 'relaxar' | 'respirar' | 'aquecer' | 'afinar' | 'juntos';
export const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: 'relaxar', nome: '🧘 Soltar o corpo' },
  { id: 'respirar', nome: '🌬️ Respiração' },
  { id: 'aquecer', nome: '🔥 Aquecer a voz' },
  { id: 'afinar', nome: '🎯 Afinação' },
  { id: 'juntos', nome: '👥 Cantar em grupo' },
];

/** Sequência curtinha sugerida antes de todo ensaio ou apresentação. */
export const AQUECIMENTO_RAPIDO = ['alongar', 'respiracao', 'humming', 'vibrar-labios', 'sirene', 'escala-3'];

/** Nota onde cada naipe começa os vocalizes (confortável, região média-grave). */
export const BASE_NAIPE: Record<Naipe, number> = { soprano: 62, contralto: 57, tenor: 50, baixo: 45 };

export const EXERCICIOS: Exercicio[] = [
  { id: 'alongar', nome: 'Soltar pescoço e ombros', objetivo: 'Tirar a tensão do corpo antes de cantar.', como: 'Gire os ombros para trás 5 vezes. Incline a cabeça devagar para um lado e para o outro. Massageie as bochechas e o maxilar com as pontas dos dedos.', padrao: [], repeticoes: 0, grupo: 'relaxar' },
  { id: 'bocejo', nome: 'Bocejo e suspiro', objetivo: 'Abrir a garganta e relaxar.', como: 'Boceje de verdade, bem aberto, e solte o ar num suspiro "aaah" do agudo para o grave, sem esforço. Repita 3 vezes.', padrao: [], repeticoes: 0, grupo: 'relaxar' },
  { id: 'cachorrinho', nome: 'Respiração do cachorrinho', objetivo: 'Sentir a barriga trabalhar no apoio.', como: 'Mão na barriga. Solte "tss, tss, tss" curtinho e rápido, como um cachorrinho cansado. A barriga deve pular a cada som, os ombros ficam parados. Faça 3 séries de 10.', padrao: [], repeticoes: 0, grupo: 'respirar' },
  { id: 'vela', nome: 'Soprar a vela sem apagar', objetivo: 'Controlar a saída do ar para as frases longas.', como: 'Imagine uma vela na frente do rosto. Inspire e sopre bem devagar e constante, só fazendo a chama balançar, sem apagar. Tente chegar a 15 segundos.', padrao: [], repeticoes: 0, grupo: 'respirar' },
  { id: 'canudo', nome: 'Canudo no copo d\'água', objetivo: 'Aquecer a voz sem cansar (muito usado por fonoaudiólogos).', como: 'Coloque um canudo num copo com um pouco de água. Faça "uuu" pelo canudo, fazendo bolhinhas constantes, e siga as notas. Se não tiver canudo, faça "uuu" com os lábios bem fechadinhos.', padrao: [0, 4, 7, 4, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'lingua', nome: 'Vibrar a língua (trrr)', objetivo: 'Soltar a língua e aquecer.', como: 'Faça "trrr" como um telefone antigo, seguindo as notas. Se não conseguir vibrar a língua, use o "brrr" dos lábios.', padrao: [0, 2, 4, 5, 7, 5, 4, 2, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'mastigar', nome: 'Mastigar o som ("nham nham")', objetivo: 'Soltar o maxilar e deixar a voz mais solta.', como: 'Finja que está mastigando um chiclete grande enquanto faz "nham nham nham" nas notas. Exagere o movimento da boca.', padrao: [0, 2, 4, 2, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'escala-3', nome: 'Escala de 3 notas', objetivo: 'O primeiro passo da afinação: bem fácil.', como: 'Ouça e cante "mã" subindo e descendo só 3 notas. Devagar, sem pressa. Quando ficar fácil, passe para a escala de 5 notas.', padrao: [0, 2, 4, 2, 0], repeticoes: 5, grupo: 'afinar' },
  { id: 'unissono', nome: 'Todos na mesma nota', objetivo: 'Soar como uma voz só.', como: 'O app toca uma nota. Todos do naipe cantam "ô" juntos e escutam: quem estiver mais forte abaixa, até ninguém sobressair.', padrao: [0], repeticoes: 3, grupo: 'juntos' },
  { id: 'respiracao', nome: 'Respiração pela barriga', objetivo: 'Apoio do ar e volume sem forçar.', como: 'Mão na barriga. Inspire pelo nariz em 4 tempos enchendo a barriga (não os ombros). Solte o ar em "sss" por 8, depois 12, depois 16 tempos, bem constante.', padrao: [], repeticoes: 0, grupo: 'respirar' },
  { id: 'humming', nome: 'Boca fechada (humming)', objetivo: 'Aquecer sem esforço e soltar tensão.', como: 'Com a boca fechada e os dentes soltos, faça "mmm" seguindo as notas. Sinta vibrar nos lábios e no nariz.', padrao: [0, 2, 4, 2, 0], repeticoes: 5, grupo: 'aquecer' },
  { id: 'sirene', nome: 'Sirene', objetivo: 'Afinação e passagem entre grave e agudo.', como: 'Com "uuu" ou vibrando os lábios (brrr), deslize suave do grave ao agudo e volte, como uma sirene, acompanhando as notas.', padrao: [0, 7, 12, 7, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'nota-longa', nome: 'Nota longa e reta', objetivo: 'Estabilidade: a nota não pode balançar.', como: 'Ouça a nota e cante "ôôô" contando até 8, sem tremer e sem mudar o volume.', padrao: [0], repeticoes: 5, grupo: 'afinar' },
  { id: 'messa-di-voce', nome: 'Cresce e diminui', objetivo: 'Controlar o volume e não gritar.', como: 'Na mesma nota, comece bem baixinho, cresça até o médio (nunca forte) e volte ao baixinho, em 8 tempos.', padrao: [0], repeticoes: 4, grupo: 'respirar' },
  { id: 'arpejo', nome: 'Arpejo "Mi-mê-má-mô-mu"', objetivo: 'Articulação e afinação dos intervalos.', como: 'Cante as sílabas mi, mê, má, mô, mu nas notas do arpejo, bem ligadas.', padrao: [0, 4, 7, 12, 7, 4, 0], repeticoes: 5, grupo: 'afinar' },
  { id: 'escala', nome: 'Escala de 5 notas', objetivo: 'Afinação passo a passo.', como: 'Cante "lá" subindo e descendo as 5 notas. Escute a nota do app antes.', padrao: [0, 2, 4, 5, 7, 5, 4, 2, 0], repeticoes: 5, grupo: 'afinar' },
  { id: 'ataque', nome: 'Ataque preciso ("pá pá pá")', objetivo: 'Acertar a nota logo de cara, sem escorregar.', como: 'Ouça a nota e cante "pá" curtinho, 3 vezes em cada nota, bem no centro. Pense a nota antes de abrir a boca.', padrao: [0, 0, 0, 4, 4, 4, 7, 7, 7], repeticoes: 4, grupo: 'afinar' },
  { id: 'vibrar-labios', nome: 'Vibrar os lábios (brrr)', objetivo: 'Aquecer e soltar a voz com pouco esforço.', como: 'Lábios soltos, faça "brrr" como motorzinho, seguindo as notas. Se não conseguir, apoie os dedos nas bochechas.', padrao: [0, 4, 7, 12, 7, 4, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'acorde', nome: 'Ouvir o acorde', objetivo: 'Cantar junto com os outros naipes.', como: 'O app toca um acorde. Cada naipe sustenta sua nota: soprano a mais aguda, baixo a mais grave. Escutem uns aos outros.', padrao: [], repeticoes: 0, grupo: 'juntos' },
];

export const exercicioPorId = (id: string) => EXERCICIOS.find((e) => e.id === id);
