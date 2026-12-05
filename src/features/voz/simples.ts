import type { Membro } from './agrupar';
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
