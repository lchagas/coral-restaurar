import type { TipoVoz } from './classificar';

/**
 * Conteúdo de saúde vocal (higiene vocal), baseado nas orientações usuais de fonoaudiologia.
 * Onde a evidência é mais de experiência de cantores do que de estudo, o texto diz isso.
 */
export interface Cuidado {
  icone: string;
  titulo: string;
  texto: string;
}

export const ANTES_DE_CANTAR: Cuidado[] = [
  { icone: '💧', titulo: 'Beba água o dia todo', texto: 'As pregas vocais precisam estar hidratadas, e a água leva horas para chegar lá. Beba aos golinhos durante o dia (uns 2 litros) e não só na hora de cantar. Prefira água em temperatura ambiente.' },
  { icone: '🍎', titulo: 'Maçã antes de cantar', texto: 'Muitos cantores comem uma maçã antes de cantar: ela limpa a boca e deixa a saliva mais fina. É mais uma dica prática do que uma regra, mas ajuda bastante gente.' },
  { icone: '🥛', titulo: 'Evite leite e derivados logo antes', texto: 'Algumas pessoas sentem a saliva mais grossa e vontade de pigarrear depois de leite, queijo e chocolate. Se for o seu caso, deixe para depois do canto.' },
  { icone: '☕', titulo: 'Cuidado com café, álcool e refrigerante', texto: 'Café em excesso e álcool ressecam. Gelado e gás logo antes de cantar podem incomodar. Água é sempre a melhor escolha.' },
  { icone: '🍽️', titulo: 'Refeição leve 1 a 2 horas antes', texto: 'Comida pesada ou frituras atrapalham a respiração pela barriga e podem causar refluxo, que irrita a garganta.' },
  { icone: '😴', titulo: 'Durma bem', texto: 'Voz cansada é voz desafinada. Uma boa noite de sono faz diferença no dia da apresentação.' },
];

export const NO_DIA_A_DIA: Cuidado[] = [
  { icone: '🔥', titulo: 'Sempre aqueça antes', texto: 'Uns 10 minutos de aquecimento (boca fechada "mmm", sirene, vibrar os lábios) antes de ensaiar ou cantar. Voz fria se machuca mais fácil.' },
  { icone: '🤫', titulo: 'Não grite e não pigarreie', texto: 'Gritar e "limpar a garganta" com força batem uma prega na outra. Prefira engolir em seco ou tomar um gole de água.' },
  { icone: '🌫️', titulo: 'Vapor ajuda', texto: 'Respirar o vapor do banho quente ou de uma bacia de água quente por alguns minutos hidrata a garganta por dentro.' },
  { icone: '🚭', titulo: 'Fumo e ambientes secos', texto: 'Cigarro e ar-condicionado muito forte ressecam e inflamam as pregas vocais.' },
  { icone: '🩺', titulo: 'Rouquidão por mais de 15 dias', texto: 'Rouquidão que não passa em duas semanas, dor ou falha na voz merecem consulta com otorrino ou fonoaudiólogo.' },
];

export const DIA_DA_APRESENTACAO: Cuidado[] = [
  { icone: '💧', titulo: 'Água desde cedo', texto: 'Comece a beber água de manhã e leve uma garrafinha. Entre uma música e outra, um golinho.' },
  { icone: '🍎', titulo: 'Uma maçã uns 30 minutos antes', texto: 'Limpa a boca e deixa a saliva mais fina. Simples e barato.' },
  { icone: '🍽️', titulo: 'Coma leve, 2 horas antes', texto: 'Nada de feijoada ou fritura antes de cantar. Um lanche leve dá energia sem pesar.' },
  { icone: '🧊', titulo: 'Deixe para depois', texto: 'Gelado, leite, chocolate, refrigerante e café forte ficam para depois da apresentação.' },
  { icone: '🔥', titulo: 'Aqueça antes de cantar', texto: 'Faça o aquecimento rápido (5 a 10 minutos) da aba de exercícios, em casa ou em grupo no local.' },
  { icone: '🤐', titulo: 'Poupe a voz', texto: 'Evite falar alto e gritar no dia, principalmente na viagem e na espera.' },
  { icone: '🙏', titulo: 'Respire e confie', texto: 'Ansiedade aperta a garganta. Respire fundo pela barriga, sorria e lembre: é para Deus e para quem vai ouvir.' },
];

export interface DicaNaipe {
  como: string;
  ondeManter: string;
  cuidados: string[];
  papel: string;
}

export const DICAS_TIPO: Record<TipoVoz, DicaNaipe> = {
  soprano: {
    como: 'Voz feminina mais aguda do coro. Normalmente leva a melodia principal, que é a parte que o público mais escuta.',
    ondeManter: 'Mantenha a voz leve e "na cabeça" nos agudos, sem empurrar com força do peito. Agudo bonito é agudo solto, não gritado.',
    cuidados: ['Não aperte a garganta para subir: pense a nota "em cima" e deixe o ar levar.', 'Nos graves, não force: a melodia grave pode ficar mais suave.', 'Cuidado para não sobressair: ouça as outras sopranos.'],
    papel: 'Melodia principal.',
  },
  mezzo: {
    como: 'Voz feminina intermediária, entre a soprano e a contralto. Tem cor mais quente que a soprano.',
    ondeManter: 'Sua região mais bonita é a média. Pode ajudar as sopranos ou as contraltos conforme a música, sem forçar os extremos.',
    cuidados: ['Quando a voz for trocar de "marcha" (do peito para a cabeça), cante mais leve para ela não "quebrar".', 'Não tente soar como soprano nos agudos: use sua cor natural.'],
    papel: 'Coringa: reforça sopranos ou contraltos.',
  },
  contralto: {
    como: 'Voz feminina mais grave do coro, quente e encorpada. É a "cama" que segura a harmonia das vozes femininas.',
    ondeManter: 'Mantenha a voz na região média-grave, com som cheio, mas sem engrossar artificialmente. Quando a música subir, cante mais leve em vez de empurrar o peito.',
    cuidados: ['Não "afunde" o som tentando parecer mais grave: deixe natural.', 'Sua linha muitas vezes não é a melodia: firmeza de afinação é seu superpoder.', 'Escute as sopranos para encaixar a harmonia.'],
    papel: 'Harmonia e sustentação das vozes femininas.',
  },
  tenor: {
    como: 'Voz masculina mais aguda do coro. Brilhante, aparece com facilidade.',
    ondeManter: 'Use a região média-aguda com voz leve e aberta. Nos agudos, misture com a voz de cabeça (voz mista) em vez de gritar com o peito.',
    cuidados: ['Quando a música sobe e a voz quer "virar", cante mais leve e com a boca mais redonda.', 'Tenor alto demais domina o coro: ouça os baixos e as contraltos.', 'Nunca force agudo frio: aqueça bem antes.'],
    papel: 'Harmonia masculina aguda; às vezes dobra a melodia.',
  },
  baritono: {
    como: 'Voz masculina intermediária, a mais comum entre os homens. Som cheio e confortável.',
    ondeManter: 'Sua região de ouro é a média. Conforme a necessidade do coral, pode cantar com os tenores (mais leve) ou com os baixos (mais apoiado).',
    cuidados: ['Não empurre para soar como tenor nem engrosse para soar como baixo.', 'Quando a voz começar a apertar no agudo, diminua o volume.'],
    papel: 'Coringa masculino: reforça tenores ou baixos.',
  },
  baixo: {
    como: 'Voz masculina mais grave do coro. É o alicerce: segura a afinação de todo mundo.',
    ondeManter: 'Mantenha a voz no grave com som redondo e apoiado na respiração, sem "rosnar" e sem abaixar o queixo à força.',
    cuidados: ['Nos agudos do baixo, cante mais leve em vez de forçar.', 'Baixo firme deixa o coro inteiro afinado: capriche na afinação das notas longas.', 'Não cante atrás do tempo: o grave demora a "aparecer", então ataque no tempo certo.'],
    papel: 'Base harmônica do coro.',
  },
};

export const COMIDA_AMIGA: Cuidado[] = [
  { icone: '🍉', titulo: 'Frutas cheias de água', texto: 'Melancia, melão, pera, laranja e uva ajudam a hidratar. São ótimas no lanche antes do ensaio.' },
  { icone: '🍵', titulo: 'Chá morno (não quente)', texto: 'Chá de camomila, erva-doce ou hortelã, morninho, acalma a garganta. Evite chá preto e mate perto de cantar: eles ressecam um pouco, como o café.' },
  { icone: '🍯', titulo: 'Mel: um carinho, não um remédio', texto: 'Uma colher de mel ou mel no chá morno dá uma sensação boa na garganta. Ajuda no conforto, mas não substitui água nem aquecimento.' },
  { icone: '🥗', titulo: 'Comida de verdade', texto: 'Arroz, feijão, legumes, verduras e frutas dão energia para cantar. Cantar gasta energia: não vá ao ensaio de estômago vazio.' },
  { icone: '🌶️', titulo: 'Pegue leve no picante e no ácido', texto: 'Pimenta, comidas muito temperadas e muito ácidas podem dar azia e refluxo, que irritam a garganta, principalmente à noite.' },
];

export const GRIPADO: Cuidado[] = [
  { icone: '🤧', titulo: 'Resfriado leve', texto: 'Pode cantar baixinho e por pouco tempo, se não doer. Beba ainda mais água e faça vapor.' },
  { icone: '🛑', titulo: 'Rouco ou com dor: descanse', texto: 'Se a voz está rouca ou dói, não cante. Falar pouco e beber água é o melhor remédio. Ela volta mais rápido.' },
  { icone: '🙊', titulo: 'Não cochiche', texto: 'Parece que cochichar descansa a voz, mas força mais do que falar baixinho. Fale baixo e calmo, sem sussurrar.' },
  { icone: '🍬', titulo: 'Cuidado com pastilhas que "adormecem"', texto: 'Pastilhas que anestesiam a garganta escondem a dor, e aí a pessoa força sem perceber. Prefira água e descanso.' },
];

export const MITOS: Cuidado[] = [
  { icone: '🧊', titulo: '"Gelado estraga a voz"', texto: 'Mais ou menos. Um gole gelado não estraga a voz, mas logo antes de cantar pode dar desconforto. Na dúvida, prefira água natural.' },
  { icone: '🥚', titulo: '"Gema de ovo deixa a voz bonita"', texto: 'Mito. O que você engole não passa pelas pregas vocais (as cordinhas da voz). Quem deixa a voz bonita é o treino!' },
  { icone: '🍋', titulo: '"Limão com sal limpa a voz"', texto: 'Mito. Pode até ressecar e irritar. Água é melhor.' },
  { icone: '🎤', titulo: '"Quem canta bem nasceu pronto"', texto: 'Mito! Afinação e voz se treinam como um músculo. Com 5 minutinhos por dia você nota a diferença em poucas semanas.' },
  { icone: '😮‍💨', titulo: '"Cantar alto é cantar bem"', texto: 'Mito. No coral, o bonito é soar junto. Cantar ouvindo quem está do lado vale mais do que cantar forte.' },
];
