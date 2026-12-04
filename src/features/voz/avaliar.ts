import { percentil } from './pitch';

/** Uma nota-alvo tocada pelo app e o que a pessoa cantou em cima dela. */
export interface Tentativa {
  alvo: number; // MIDI da nota pedida
  cantado: number[]; // alturas captadas (MIDI)
  rms: number[]; // volume de cada pedaço
}

export interface Avaliacao {
  notaAfinacao: number; // 0..100
  desvioMedio: number; // cents (+ = acima / "sustenido", - = abaixo / "calante")
  instabilidade: number; // cents de oscilação dentro da nota
  volume: 'baixo' | 'bom' | 'alto' | 'gritando';
  porNota: { alvo: number; desvio: number; ok: boolean }[];
  /** Notas de cada parte do teste (0..100), quando a parte foi feita. */
  partes: { rotulo: string; nota: number; detalhe: string }[];
  ataqueMedio?: number; // segundos até chegar na nota
  intervalos?: { nome: string; erro: number }[]; // erro em cents de cada salto
  melodia?: { alvo: number[]; cantado: (number | null)[] };
  dicas: Dica[];
}

/** Partes extras do teste de afinação. */
export interface Extras {
  ataques?: number[]; // segundos até afinar, uma por nota isolada
  intervalos?: { nome: string; semitons: number; cantado: number[] }[]; // notas cantadas (segmentadas) em cada salto
  melodia?: { alvo: number[]; cantado: number[] };
}

/** Distância em cents ignorando oitava (homem cantando nota de mulher uma oitava abaixo não é erro). */
export function centsSemOitava(a: number, b: number): number {
  const d = (a - b) * 100;
  return ((((d + 600) % 1200) + 1200) % 1200) - 600;
}

const notaDeErro = (cents: number) => Math.round(Math.max(0, Math.min(100, 100 - Math.abs(cents))));

/**
 * Alinha a melodia cantada com a esperada (programação dinâmica, como um "diff"):
 * nota esquecida ou nota a mais custa 150 cents.
 */
export function alinharMelodia(alvo: number[], cantado: number[]): (number | null)[] {
  const n = alvo.length, m = cantado.length, GAP = 150;
  const D: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i + j) * GAP));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      D[i]![j] = Math.min(
        D[i - 1]![j - 1]! + Math.abs(centsSemOitava(cantado[j - 1]!, alvo[i - 1]!)),
        D[i - 1]![j]! + GAP,
        D[i]![j - 1]! + GAP,
      );
  const res: (number | null)[] = Array(n).fill(null);
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const diag = D[i - 1]![j - 1]! + Math.abs(centsSemOitava(cantado[j - 1]!, alvo[i - 1]!));
    if (D[i]![j] === diag) {
      res[i - 1] = cantado[j - 1]!;
      i--;
      j--;
    } else if (D[i]![j] === D[i - 1]![j]! + GAP) i--;
    else j--;
  }
  return res;
}

export interface Dica {
  titulo: string;
  texto: string;
  exercicio?: string; // id do exercício recomendado (ver exercicios.ts)
}

/**
 * Compara o canto com as notas pedidas.
 * volumeFala: volume médio da pessoa lendo o texto (serve de régua, porque cada celular capta diferente).
 */
export function avaliar(tentativas: Tentativa[], volumeFala: number, clipados = 0, extras: Extras = {}): Avaliacao {
  const porNota = tentativas
    .filter((t) => t.cantado.length >= 4)
    .map((t) => {
      // ignora o "ataque" (começo da nota) e usa a mediana
      const corpo = t.cantado.slice(Math.floor(t.cantado.length * 0.25));
      // desvio pela classe da nota: quem canta uma oitava abaixo (homem com nota de mulher) não está errado
      const d = centsSemOitava(percentil(corpo, 0.5), t.alvo);
      const osc = (percentil(corpo, 0.9) - percentil(corpo, 0.1)) * 100;
      return { alvo: t.alvo, desvio: d, osc, ok: Math.abs(d) <= 30 };
    });

  // notas muito longe (mais de 1,5 semitom) contam como "outra nota", não como desafinação
  const perto = porNota.filter((n) => Math.abs(n.desvio) <= 150);
  const outraNota = porNota.length - perto.length;
  const desvioMedio = perto.length ? perto.reduce((s, n) => s + n.desvio, 0) / perto.length : 0;
  const erroMedio = porNota.length ? porNota.reduce((s, n) => s + Math.abs(n.desvio), 0) / porNota.length : 100;
  const instabilidade = porNota.length ? percentil(porNota.map((n) => n.osc), 0.5) : 0;
  // 0 cents = 100 pontos; 50 cents (meio semitom) = 0 pontos; oscilação tira um pouco
  const notaAfinacaoNotas = (e: number) => Math.round(Math.max(0, Math.min(100, 100 - e * 2 - Math.max(0, instabilidade - 40) * 0.3)));

  const todosRms = tentativas.flatMap((t) => t.rms);
  const vol = percentil(todosRms, 0.8);
  const razao = volumeFala > 0 ? vol / volumeFala : 1;
  const volume: Avaliacao['volume'] =
    clipados > 5 || razao > 6 ? 'gritando' : razao > 3.5 ? 'alto' : razao < 0.7 ? 'baixo' : 'bom';

  const partes: Avaliacao['partes'] = [
    { rotulo: 'Notas isoladas', nota: notaAfinacaoNotas(erroMedio), detalhe: `erro médio de ${Math.round(erroMedio)} cents` },
  ];
  let ataqueMedio: number | undefined;
  if (extras.ataques?.length) {
    ataqueMedio = extras.ataques.reduce((a, b) => a + b, 0) / extras.ataques.length;
    partes.push({ rotulo: 'Ataque (rapidez para achar a nota)', nota: Math.round(Math.max(0, Math.min(100, 100 - (ataqueMedio - 0.2) * 100))), detalhe: `${ataqueMedio.toFixed(2).replace('.', ',')} s em média` });
  }
  let intervalos: Avaliacao['intervalos'];
  if (extras.intervalos?.length) {
    intervalos = extras.intervalos.map((iv) => {
      if (iv.cantado.length < 2) return { nome: iv.nome, erro: 200 };
      const salto = (iv.cantado[iv.cantado.length - 1]! - iv.cantado[0]!) * 100;
      return { nome: iv.nome, erro: Math.round(salto - iv.semitons * 100) };
    });
    const e = intervalos.reduce((s, x) => s + Math.abs(x.erro), 0) / intervalos.length;
    partes.push({ rotulo: 'Saltos (intervalos)', nota: notaDeErro(e), detalhe: `erro médio de ${Math.round(e)} cents por salto` });
  }
  let melodia: Avaliacao['melodia'];
  if (extras.melodia) {
    const al = alinharMelodia(extras.melodia.alvo, extras.melodia.cantado);
    melodia = { alvo: extras.melodia.alvo, cantado: al };
    const e = al.reduce<number>((s, c, i) => s + (c === null ? 150 : Math.abs(centsSemOitava(c, extras.melodia!.alvo[i]!))), 0) / al.length;
    partes.push({ rotulo: 'Repetir melodia (ouvido)', nota: notaDeErro(e), detalhe: `${al.filter((c, i) => c !== null && Math.abs(centsSemOitava(c, extras.melodia!.alvo[i]!)) <= 50).length} de ${al.length} notas certas` });
  }
  partes.push({ rotulo: 'Firmeza da nota', nota: Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, instabilidade - 20)))), detalhe: `oscila ${Math.round(instabilidade)} cents` });
  const notaVolume = { bom: 100, alto: 65, baixo: 65, gritando: 25 }[volume];
  partes.push({ rotulo: 'Controle de volume', nota: notaVolume, detalhe: { bom: 'volume equilibrado', alto: 'um pouco alto', baixo: 'baixo', gritando: 'gritando' }[volume] });
  const geral = Math.round(partes.reduce((s, p) => s + p.nota, 0) / partes.length);

  const dicas: Dica[] = [];
  if (outraNota >= 2)
    dicas.push({ titulo: 'Algumas notas saíram diferentes da pedida', texto: 'Antes de cantar, escute a nota com atenção e "cantarole por dentro". Comece baixinho e ajuste até encaixar.', exercicio: 'escala' });
  if (porNota.length < tentativas.length / 2)
    dicas.push({ titulo: 'Não deu para ouvir bem', texto: 'Muitas notas não foram captadas. Grave num lugar mais silencioso, com o celular a um palmo da boca.' });
  if (desvioMedio < -20)
    dicas.push({ titulo: 'Você está cantando um pouco abaixo da nota (calante)', texto: 'É o mais comum. Pense a nota "em cima", sorria levemente por dentro e mantenha o ar firme até o fim da frase.', exercicio: 'sirene' });
  else if (desvioMedio > 20)
    dicas.push({ titulo: 'Você está cantando um pouco acima da nota', texto: 'Geralmente é tensão ou empurrar a voz. Solte o queixo, respire mais baixo (barriga) e cante mais leve.', exercicio: 'humming' });
  if (instabilidade > 60)
    dicas.push({ titulo: 'A nota está balançando', texto: 'Falta apoio de ar. Treine segurar uma nota reta, sem vibrato, contando até 8.', exercicio: 'nota-longa' });
  if (volume === 'gritando')
    dicas.push({ titulo: 'Você está gritando', texto: 'Diminua bastante a voz. No coro ninguém deve se destacar: você precisa ouvir quem está do seu lado.', exercicio: 'messa-di-voce' });
  else if (volume === 'alto')
    dicas.push({ titulo: 'Volume um pouco alto', texto: 'Cante um pouco mais baixo, pensando em misturar sua voz com o naipe.', exercicio: 'messa-di-voce' });
  else if (volume === 'baixo')
    dicas.push({ titulo: 'Volume baixo', texto: 'Pode soltar mais a voz! Respire fundo pela barriga e projete sem forçar a garganta.', exercicio: 'respiracao' });
  if (ataqueMedio !== undefined && ataqueMedio > 0.6)
    dicas.push({ titulo: 'Demora para achar a nota', texto: 'A voz começa fora e "escorrega" até a nota. Pense a nota antes de abrir a boca e ataque direto, sem deslizar.', exercicio: 'ataque' });
  if (intervalos && intervalos.some((x) => Math.abs(x.erro) > 50))
    dicas.push({ titulo: 'Os saltos estão saindo curtos ou longos', texto: 'Treine os intervalos devagar, ouvindo a primeira nota e "medindo" o salto antes de cantar.', exercicio: 'arpejo' });
  if (melodia && melodia.cantado.filter((c) => c === null).length >= 2)
    dicas.push({ titulo: 'Algumas notas da melodia se perderam', texto: 'Ouvido musical se treina! Ouça a frase duas vezes, cantarole por dentro e depois cante.', exercicio: 'escala' });
  const notaAfinacao = geral;
  if (!dicas.length || notaAfinacao >= 85)
    dicas.push({ titulo: 'Muito bem!', texto: 'Afinação firme. Você pode ajudar a segurar o naipe ficando ao lado de quem tem mais dificuldade.' });

  return { notaAfinacao, desvioMedio, instabilidade, volume, porNota: porNota.map(({ alvo, desvio, ok }) => ({ alvo, desvio, ok })), partes, ataqueMedio, intervalos, melodia, dicas };
}
