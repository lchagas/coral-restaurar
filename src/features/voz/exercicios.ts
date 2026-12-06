import type { TipoVoz as Naipe } from './classificar';

export interface Exercicio {
  id: string;
  nome: string;
  objetivo: string;
  /** Passo a passo em linguagem simples. */
  passos: string[];
  /** Como a pessoa sabe que está fazendo certo. */
  certo: string;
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
export const BASE_NAIPE: Record<Naipe, number> = { soprano: 62, mezzo: 59, contralto: 57, tenor: 50, baritono: 47, baixo: 45 };

export const EXERCICIOS: Exercicio[] = [
  { id: 'alongar', nome: 'Soltar pescoço e ombros', objetivo: 'Tirar a tensão do corpo. Corpo duro deixa a voz dura.', passos: ['Gire os ombros para trás, devagar, 5 vezes.', 'Deite a cabeça para um lado, conte até 5, e depois para o outro.', 'Com as pontas dos dedos, massageie as bochechas e perto da orelha, onde a boca abre.'], certo: 'Você sente o pescoço e o rosto mais leves.', padrao: [], repeticoes: 0, grupo: 'relaxar' },
  { id: 'bocejo', nome: 'Bocejo com suspiro', objetivo: 'Abrir a garganta e relaxar a voz.', passos: ['Boceje de verdade, com a boca bem aberta.', 'No fim do bocejo, solte um "aaah" bem relaxado, começando lá em cima e descendo.', 'Repita 3 vezes.'], certo: 'A garganta fica aberta, como quando o médico pede para dizer "aaa".', padrao: [], repeticoes: 0, grupo: 'relaxar' },
  { id: 'respiracao', nome: 'Respirar pela barriga', objetivo: 'Ter ar para cantar sem cansar e sem forçar a garganta.', passos: ['Coloque uma mão na barriga.', 'Puxe o ar pelo nariz contando 1, 2, 3, 4. A barriga enche como um balão (os ombros não sobem).', 'Solte o ar fazendo "sssss", bem devagar, contando até 8.', 'Na próxima vez tente até 12, depois até 16.'], certo: 'A mão na barriga vai para a frente quando o ar entra.', padrao: [], repeticoes: 0, grupo: 'respirar' },
  { id: 'cachorrinho', nome: 'Respiração do cachorrinho', objetivo: 'Sentir a barriga ajudando a voz.', passos: ['Mão na barriga.', 'Faça "tss, tss, tss" curtinho e rápido, como um cachorrinho cansado.', 'Faça 10 vezes, descanse, e repita mais 2 vezes.'], certo: 'A barriga pula a cada "tss" e os ombros ficam parados.', padrao: [], repeticoes: 0, grupo: 'respirar' },
  { id: 'vela', nome: 'Soprar a vela sem apagar', objetivo: 'Fazer o ar durar nas frases longas da música.', passos: ['Imagine uma vela acesa na frente do seu rosto.', 'Puxe o ar pela barriga.', 'Sopre bem devagarinho, só para a chama balançar, sem apagar.', 'Conte quantos segundos aguenta. Tente chegar a 15.'], certo: 'O sopro sai igual do começo ao fim, sem acabar de repente.', padrao: [], repeticoes: 0, grupo: 'respirar' },
  { id: 'messa-di-voce', nome: 'Cresce e diminui', objetivo: 'Controlar o volume, sem precisar gritar.', passos: ['Toque no botão e escute a nota.', 'Cante "ôôô" nessa nota começando bem baixinho.', 'Vá aumentando até um volume médio (nunca forte).', 'Volte devagar até o baixinho de novo.'], certo: 'A nota não muda de altura, só o volume.', padrao: [0], repeticoes: 4, grupo: 'respirar' },
  { id: 'humming', nome: 'Cantar de boca fechada (mmm)', objetivo: 'Aquecer a voz sem esforço nenhum.', passos: ['Feche a boca, sem apertar os dentes.', 'Toque no botão e faça "mmm" seguindo as notas, como quem acha uma comida gostosa.', 'O app sobe um pouquinho a cada vez. Acompanhe.'], certo: 'Você sente cócegas nos lábios e no nariz.', padrao: [0, 2, 4, 2, 0], repeticoes: 5, grupo: 'aquecer' },
  { id: 'vibrar-labios', nome: 'Motorzinho com os lábios (brrr)', objetivo: 'Aquecer e soltar a voz, quase sem esforço.', passos: ['Deixe os lábios bem soltos.', 'Sopre fazendo "brrr", como criança imitando um carrinho.', 'Toque no botão e faça o "brrr" seguindo as notas.', 'Se os lábios não vibrarem, apoie um dedo em cada bochecha.'], certo: 'Os lábios vibram sem parar e a voz sai junto.', padrao: [0, 4, 7, 12, 7, 4, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'lingua', nome: 'Vibrar a língua (trrr)', objetivo: 'Soltar a língua e aquecer a voz.', passos: ['Faça "trrr" como o barulho de um telefone antigo.', 'Toque no botão e siga as notas com o "trrr".', 'Se não conseguir vibrar a língua, use o "brrr" dos lábios. Vale igual!'], certo: 'O som sai contínuo, sem parar no meio.', padrao: [0, 2, 4, 5, 7, 5, 4, 2, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'sirene', nome: 'Sirene (escorregar a voz)', objetivo: 'Ligar o grave ao agudo sem a voz falhar.', passos: ['Faça "uuu" com a boca em biquinho (ou o "brrr" dos lábios).', 'Imite uma sirene de ambulância: comece grave e vá escorregando a voz para cima, sem pular.', 'Lá em cima, escorregue de volta para baixo.', 'Toque no botão para ouvir até onde subir. Não precisa acertar as notas, só escorregar.'], certo: 'A voz sobe e desce como um escorregador, sem "quebrar".', padrao: [0, 7, 12, 7, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'canudo', nome: 'Canudo no copo d\'água', objetivo: 'Aquecer a voz sem cansar. Fonoaudiólogos adoram este!', passos: ['Pegue um copo com um pouco de água e um canudo.', 'Faça "uuu" dentro do canudo, fazendo bolhinhas na água.', 'Toque no botão e siga as notas, sempre com bolhinhas iguais.', 'Sem canudo? Faça "uuu" com os lábios bem fechadinhos.'], certo: 'As bolhinhas saem sem parar e a voz fica leve.', padrao: [0, 4, 7, 4, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'mastigar', nome: 'Mastigar o som (nham nham)', objetivo: 'Soltar o queixo e deixar a voz mais solta.', passos: ['Finja que está mastigando um chiclete bem grande.', 'Enquanto mastiga, cante "nham nham nham".', 'Toque no botão e siga as notas, mastigando sempre.'], certo: 'O queixo fica solto e mexe à vontade.', padrao: [0, 2, 4, 2, 0], repeticoes: 4, grupo: 'aquecer' },
  { id: 'escala-3', nome: 'Escadinha de 3 notas', objetivo: 'O primeiro passo da afinação: bem fácil.', passos: ['Toque no botão e escute as 3 notas.', 'Cante "mã" junto: sobe, sobe, e desce, desce.', 'Devagar, sem pressa. Quando ficar fácil, passe para a escadinha de 5.'], certo: 'Sua voz e a do celular soam como uma só.', padrao: [0, 2, 4, 2, 0], repeticoes: 5, grupo: 'afinar' },
  { id: 'escala', nome: 'Escadinha de 5 notas', objetivo: 'Afinar um degrau de cada vez.', passos: ['Toque no botão e escute.', 'Cante "lá" subindo os 5 degraus e descendo de novo.', 'O app começa de novo um pouquinho mais alto. Acompanhe.'], certo: 'Cada degrau bate certinho com o som do celular.', padrao: [0, 2, 4, 5, 7, 5, 4, 2, 0], repeticoes: 5, grupo: 'afinar' },
  { id: 'nota-longa', nome: 'Nota longa e reta', objetivo: 'Deixar a nota firme, sem tremer.', passos: ['Toque no botão e escute a nota.', 'Cante "ôôô" nessa nota contando até 8 na cabeça.', 'Imagine a voz como uma linha reta, sem balançar.'], certo: 'A nota fica igualzinha do começo ao fim.', padrao: [0], repeticoes: 5, grupo: 'afinar' },
  { id: 'ataque', nome: 'Acertar de primeira (pá pá pá)', objetivo: 'Começar a nota já no lugar certo, sem escorregar.', passos: ['Toque no botão e escute a nota.', 'Pense a nota na cabeça antes de abrir a boca.', 'Cante "pá" curtinho, 3 vezes em cada nota.'], certo: 'Cada "pá" já sai na nota certa, sem subir ou descer depois.', padrao: [0, 0, 0, 4, 4, 4, 7, 7, 7], repeticoes: 4, grupo: 'afinar' },
  { id: 'arpejo', nome: 'Escadinha do mi-mê-má', objetivo: 'Afinar os pulos entre as notas.', passos: ['Toque no botão e escute.', 'Cante "mi, mê, má, mô, mu" uma sílaba em cada nota, subindo e descendo.', 'Bem ligado, como se fosse uma palavra só.'], certo: 'Os pulos de nota caem certinho no som do celular.', padrao: [0, 4, 7, 12, 7, 4, 0], repeticoes: 5, grupo: 'afinar' },
  { id: 'unissono', nome: 'Todos na mesma nota', objetivo: 'Soar como uma voz só.', passos: ['Todo o seu grupo de vozes junto. Toque no botão.', 'Todos cantam "ô" na nota do celular.', 'Escute: se você está ouvindo só a sua voz, cante mais baixo.'], certo: 'Parece que só uma pessoa está cantando.', padrao: [0], repeticoes: 3, grupo: 'juntos' },
  { id: 'acorde', nome: 'Cada grupo na sua nota', objetivo: 'Cantar junto com os outros grupos de vozes.', passos: ['Todo o coral junto. Toque no botão.', 'Cada grupo de vozes segura a sua nota: sopranos a mais alta, baixos a mais grave.', 'Escutem uns aos outros até o som ficar bonito e "redondo".'], certo: 'O acorde fica bonito, sem nenhuma voz sobrando.', padrao: [], repeticoes: 0, grupo: 'juntos' },
];

export const exercicioPorId = (id: string) => EXERCICIOS.find((e) => e.id === id);
