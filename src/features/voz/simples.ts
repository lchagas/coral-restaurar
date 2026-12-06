import { NOME_NAIPE, type Membro } from './agrupar';
import { NOME_TIPO } from './classificar';
import type { Genero, TipoVoz } from './classificar';

/**
 * A voz explicada em palavras do dia a dia, para quem nunca estudou música.
 * Nada de nome de nota, Hz ou cents: só comparações simples e o que isso significa para a pessoa.
 */

export interface Explicacao {
  icone: string;
  titulo: string;
  valor: string; // resposta curta e animadora
  texto: string; // explicação com comparação do dia a dia
  nivel?: 'bom' | 'medio' | 'atencao';
}

export const SOBRE_O_TIPO: Record<TipoVoz, { curto: string; texto: string; dica: string }> = {
  soprano: {
    curto: 'A voz mais aguda das mulheres',
    texto: 'No coral, é quem costuma cantar a melodia: aquela parte que todo mundo reconhece e sai cantarolando.',
    dica: 'Nas notas altas, pense leve, como se a voz flutuasse. Agudo bonito é agudo solto, não gritado.',
  },
  mezzo: {
    curto: 'A voz do meio entre as mulheres',
    texto: 'Uma voz versátil, que ajuda as sopranos ou as contraltos, conforme a música precisar. Uma coringa!',
    dica: 'Cante na sua cor natural e não force nem os agudos nem os graves.',
  },
  contralto: {
    curto: 'A voz mais grave e quentinha das mulheres',
    texto: 'É a voz que dá o abraço na harmonia: sem ela a música fica "magrinha". Firmeza é o seu superpoder.',
    dica: 'Não engrosse a voz de propósito. Deixe sair natural, e quando a música subir, cante mais leve.',
  },
  tenor: {
    curto: 'A voz mais aguda dos homens',
    texto: 'Voz brilhante, que aparece fácil e dá vida às músicas. Às vezes canta a melodia junto com as sopranos.',
    dica: 'Quando subir, cante mais leve, sem gritar. Aqueça sempre antes de cantar.',
  },
  baritono: {
    curto: 'A voz do meio entre os homens',
    texto: 'A voz masculina mais comum e confortável. Pode ajudar os tenores ou os baixos: um coringa do coral!',
    dica: 'Use a sua região confortável e não force para parecer mais agudo ou mais grave.',
  },
  baixo: {
    curto: 'A voz mais grave dos homens',
    texto: 'É o alicerce do coral, como o chão de uma casa: segura todo mundo afinado.',
    dica: 'Som redondo e apoiado na respiração, sem "rosnar". Nas notas altas, alivie.',
  },
};

export interface Conheca {
  definicao: string;
  caracteristicas: [string, string][];
  curiosidade: string;
  paraVoce: string;
  fecho: string;
}

/** "Conheça sua voz": explicação carinhosa de cada tipo, para quem nunca estudou música. */
export const CONHECA: Record<TipoVoz, Conheca> = {
  soprano: {
    definicao: 'é o tipo de voz feminina mais aguda.',
    caracteristicas: [
      ['Voz mais aguda', 'alcança as notas altas com facilidade.'],
      ['Timbre leve e brilhante', 'uma voz clara, que ilumina a música.'],
      ['Região aguda confortável', 'canta lá em cima sem precisar gritar.'],
      ['Leva a melodia', 'quase sempre canta a parte que todo mundo conhece.'],
    ],
    curiosidade: 'as sopranos são as vozes que o público mais escuta: quando alguém sai cantarolando uma música, quase sempre é a parte delas.',
    paraVoce: 'você tem facilidade para cantar as partes mais altas da música e vai ajudar a levar a melodia do coral.',
    fecho: 'É uma voz linda, que enche o ambiente de luz!',
  },
  mezzo: {
    definicao: 'é a voz feminina do meio, entre a soprano e a contralto.',
    caracteristicas: [
      ['Voz intermediária', 'nem tão aguda, nem tão grave.'],
      ['Timbre quente', 'mais encorpada que a soprano, mais leve que a contralto.'],
      ['Região média confortável', 'canta à vontade nas notas do meio.'],
      ['Versátil', 'pode ajudar as sopranos ou as contraltos.'],
    ],
    curiosidade: 'a mezzo é a voz feminina mais comum. No coral, ela é uma coringa preciosa, que reforça o naipe que estiver precisando.',
    paraVoce: 'você se sente bem no meio da música e pode ajudar onde o coral mais precisar.',
    fecho: 'É uma voz calorosa e muito especial!',
  },
  contralto: {
    definicao: 'é o tipo de voz feminina mais grave.',
    caracteristicas: [
      ['Voz mais grave', 'consegue cantar notas baixas com facilidade.'],
      ['Timbre encorpado', 'uma voz mais cheia, profunda e marcante.'],
      ['Região grave confortável', 'não precisa fazer esforço para as notas baixas.'],
      ['Sonoridade aveludada', 'muitas vezes uma voz mais escura e intensa.'],
    ],
    curiosidade: 'contraltos de verdade são relativamente raras! No coral, elas dão profundidade e sustentação à harmonia.',
    paraVoce: 'você tem facilidade para cantar as partes mais graves da música e vai dar firmeza para as vozes femininas.',
    fecho: 'É uma voz muito bonita e especial!',
  },
  tenor: {
    definicao: 'é o tipo de voz masculina mais aguda.',
    caracteristicas: [
      ['Voz mais aguda', 'alcança as notas altas dos homens com facilidade.'],
      ['Timbre brilhante', 'uma voz que aparece e dá vida à música.'],
      ['Região aguda confortável', 'canta no alto sem esforço.'],
      ['Faz brilhar a harmonia', 'às vezes canta a melodia junto com as sopranos.'],
    ],
    curiosidade: 'tenores são procurados por todo coral, porque são mais raros que os barítonos. Uma boa voz de tenor faz o coral inteiro brilhar.',
    paraVoce: 'você tem facilidade para as partes mais altas dos homens e vai dar brilho ao som do coral.',
    fecho: 'É uma voz muito bonita e especial!',
  },
  baritono: {
    definicao: 'é a voz masculina do meio, entre o tenor e o baixo.',
    caracteristicas: [
      ['Voz intermediária', 'nem tão aguda, nem tão grave.'],
      ['Timbre cheio', 'uma voz confortável e agradável de ouvir.'],
      ['Região média confortável', 'canta à vontade nas notas do meio.'],
      ['Versátil', 'pode ajudar os tenores ou os baixos.'],
    ],
    curiosidade: 'o barítono é a voz masculina mais comum. No coral, ele é o coringa que deixa o som dos homens equilibrado.',
    paraVoce: 'você se sente bem no meio da música e pode reforçar os tenores ou os baixos.',
    fecho: 'É uma voz calorosa e muito especial!',
  },
  baixo: {
    definicao: 'é o tipo de voz masculina mais grave.',
    caracteristicas: [
      ['Voz mais grave', 'consegue cantar notas bem baixas com facilidade.'],
      ['Timbre profundo', 'uma voz forte, cheia e marcante.'],
      ['Região grave confortável', 'não precisa de esforço para as notas baixas.'],
      ['Alicerce do coral', 'é o chão em que todas as outras vozes se apoiam.'],
    ],
    curiosidade: 'baixos de verdade são raros! Mesmo cantando sem aparecer tanto, são eles que seguram a afinação de todo o coral.',
    paraVoce: 'você tem facilidade para as partes mais graves da música e vai dar base e segurança ao coral.',
    fecho: 'É uma voz muito bonita e especial!',
  },
};

export const TABELA_VOZES: Record<Genero, { tipo: TipoVoz; nome: string; texto: string }[]> = {
  feminino: [
    { tipo: 'soprano', nome: 'Soprano', texto: 'Voz feminina mais aguda' },
    { tipo: 'mezzo', nome: 'Mezzo-soprano', texto: 'Voz intermediária' },
    { tipo: 'contralto', nome: 'Contralto', texto: 'Voz feminina mais grave' },
  ],
  masculino: [
    { tipo: 'tenor', nome: 'Tenor', texto: 'Voz masculina mais aguda' },
    { tipo: 'baritono', nome: 'Barítono', texto: 'Voz intermediária' },
    { tipo: 'baixo', nome: 'Baixo', texto: 'Voz masculina mais grave' },
  ],
};

/** Faixa de cada voz (feminina e masculina), para dizer em palavras onde a voz "mora". */
const FAIXA: Record<Genero, [number, number]> = { feminino: [55, 75], masculino: [43, 63] };

/** Posição da região confortável entre grave (0) e agudo (1). */
export function posicaoDaVoz(m: Membro): number {
  const md = m.resultado!.medidas;
  const [a, b] = FAIXA[m.genero];
  return Math.max(0.04, Math.min(0.96, (md.centro - a) / (b - a)));
}

function regiaoEmPalavras(p: number): string {
  if (p < 0.2) return 'bem no grave';
  if (p < 0.4) return 'no médio-grave';
  if (p < 0.6) return 'no meio';
  if (p < 0.8) return 'no médio-agudo';
  return 'bem no agudo';
}

export const COR_DA_VOZ: Record<'escuro' | 'equilibrado' | 'claro', { valor: string; texto: string }> = {
  escuro: { valor: 'Aveludada e quentinha', texto: 'Uma voz "redonda" e cheia, como um chocolate quente ☕. Dá corpo ao naipe.' },
  equilibrado: { valor: 'Equilibrada', texto: 'Nem escura nem brilhante demais: mistura fácil com as outras vozes 🤝.' },
  claro: { valor: 'Brilhante', texto: 'Uma voz que aparece fácil, como uma luz acesa 💡. Lembre de ouvir quem está do lado para não sobressair.' },
};

/** Explicações simples, uma por informação do teste. */
export function explicarVoz(m: Membro): Explicacao[] {
  const r = m.resultado;
  if (!r) return [];
  const md = r.medidas;
  const out: Explicacao[] = [];
  const pos = posicaoDaVoz(m);

  out.push({
    icone: '🏠',
    titulo: 'Onde sua voz fica à vontade',
    valor: `${regiaoEmPalavras(pos).replace(/^./, (c) => c.toUpperCase())}`,
    texto: 'É a parte da música onde você canta sem esforço, como andar no próprio bairro. Foi isso que mais pesou para descobrir seu naipe.',
  });

  const ext = Math.round(md.util?.extensao ?? md.extensao);
  out.push({
    icone: '🪜',
    titulo: 'Até onde sua voz vai',
    valor: `${ext + 1} notas`,
    texto: `Pense numa escada em que cada degrau é uma nota (contando as teclas brancas e pretas do piano). ${
      ext >= 19 ? 'Ótimo: dá e sobra para as músicas do coral!' : ext >= 12 ? 'Bom: dá para a maioria das músicas do coral.' : 'Ainda curtinha, e tudo bem: com os exercícios ela cresce. Às vezes é só timidez no dia do teste.'
    }`,
    nivel: ext >= 19 ? 'bom' : ext >= 12 ? 'medio' : 'atencao',
  });

  if (m.timbre) {
    const c = COR_DA_VOZ[m.timbre.descricao];
    out.push({ icone: '🎨', titulo: 'A cor da sua voz', valor: c.valor, texto: c.texto });
  }

  if (md.passagem !== undefined) {
    out.push({
      icone: '⚙️',
      titulo: 'A troca de marcha da voz',
      valor: 'Todo mundo tem',
      texto: 'Como a marcha de um carro: numa certa altura a voz troca de "voz de peito" para "voz de cabeça" (mais leve). Todo mundo tem! Perto dessa troca, cante mais leve para a voz não falhar.',
    });
  }

  const f = md.folego;
  if (f) {
    const [bom, ok] = m.genero === 'feminino' ? [15, 10] : [20, 12];
    const s = Math.round(f.segundos);
    out.push({
      icone: '🌬️',
      titulo: 'Seu fôlego',
      valor: `${s} segundos`,
      texto: `Foi quanto tempo você segurou uma nota num fôlego só. É o tamanho do seu "tanque de ar" para as frases longas. ${
        s >= bom ? 'Muito bom!' : s >= ok ? 'Bom! Dá para crescer mais com o exercício "Soprar a vela".' : 'Dá para melhorar bastante com os exercícios de respiração pela barriga.'
      }`,
      nivel: s >= bom ? 'bom' : s >= ok ? 'medio' : 'atencao',
    });
    const firme = f.estabilidade <= 15 ? 'bom' : f.estabilidade <= 30 ? 'medio' : 'atencao';
    out.push({
      icone: '📏',
      titulo: 'Firmeza da nota',
      valor: firme === 'bom' ? 'Bem firme' : firme === 'medio' ? 'Quase firme' : 'Balançando',
      texto: `${
        firme === 'bom' ? 'Sua nota ficou reta como uma régua. Isso ajuda o naipe inteiro a ficar afinado.' : firme === 'medio' ? 'A nota balançou um pouquinho. O exercício "Nota longa e reta" deixa ela firme.' : 'A nota balançou bastante, o que é normal no começo. O exercício "Nota longa e reta" ajuda muito.'
      }${f.vibratoHz ? ' Sua voz também tem uma ondinha natural bonita (o vibrato).' : ''}`,
      nivel: firme,
    });
  }
  return out;
}

/** Pontos fortes e o que treinar, em linguagem simples. */
export function fortesETreinar(m: Membro): { fortes: string[]; treinar: { texto: string; exercicio: string }[] } {
  const fortes: string[] = [];
  const treinar: { texto: string; exercicio: string }[] = [];
  const md = m.resultado?.medidas;
  if (!md) return { fortes, treinar };
  const ext = md.util?.extensao ?? md.extensao;
  if (ext >= 15) fortes.push('Sua voz alcança muitas notas');
  else treinar.push({ texto: 'Abrir mais a voz para o grave e o agudo', exercicio: 'sirene' });
  const f = md.folego;
  if (f) {
    const bom = m.genero === 'feminino' ? 15 : 20;
    if (f.segundos >= bom) fortes.push('Fôlego muito bom para frases longas');
    else treinar.push({ texto: 'Ganhar mais fôlego', exercicio: 'vela' });
    if (f.estabilidade <= 15) fortes.push('Nota firme e estável');
    else treinar.push({ texto: 'Deixar a nota mais firme', exercicio: 'nota-longa' });
    if (!f.vibratoHz) fortes.push('Voz reta, que mistura fácil no coral');
  }
  if (m.timbre?.descricao === 'equilibrado') fortes.push('Timbre que combina com todo mundo');
  if (m.timbre?.descricao === 'escuro') fortes.push('Voz cheia, que dá corpo ao naipe');
  if (m.timbre?.descricao === 'claro') fortes.push('Voz brilhante, que dá vida à música');
  if (m.notaAfinacao !== undefined) {
    if (m.notaAfinacao >= 80) fortes.push('Afinação muito boa');
    else treinar.push({ texto: 'Melhorar a afinação', exercicio: 'escala-3' });
  }
  if (!treinar.length) treinar.push({ texto: 'Manter a voz aquecida e saudável', exercicio: 'humming' });
  return { fortes: fortes.slice(0, 4), treinar: treinar.slice(0, 3) };
}

/**
 * O app descobre 6 tipos de voz, mas o coral canta em 4 naipes.
 * Quando o tipo não tem naipe próprio (mezzo, barítono), explica com quem a pessoa canta.
 */
export function ondeCanta(m: Membro): { curto: string; texto: string } | null {
  const r = m.resultado;
  if (!r || (r.tipo as string) === r.naipe) return null;
  const tipo = NOME_TIPO[r.tipo];
  const grupo = NOME_NAIPE[r.naipe].toLowerCase();
  const masc = r.naipe === 'baixo' || r.naipe === 'tenor';
  const art = masc ? 'os' : 'as';
  const outro = r.tipo === 'baritono' ? (r.naipe === 'baixo' ? 'tenores' : 'baixos') : r.naipe === 'soprano' ? 'contraltos' : 'sopranos';
  return {
    curto: `Nas músicas a 4 vozes, você canta com ${art} ${grupo}`,
    texto: `Muitas músicas de coral são escritas para 4 vozes: soprano, contralto, tenor e baixo. ${tipo} é uma voz do meio: nessas músicas, você reforça ${art} ${grupo}, porque sua voz ficou mais perto ${masc ? 'deles' : 'delas'}. Se precisar, também pode ajudar ${art} ${outro}.`,
  };
}
