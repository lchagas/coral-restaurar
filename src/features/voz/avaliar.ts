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
  dicas: Dica[];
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
export function avaliar(tentativas: Tentativa[], volumeFala: number, clipados = 0): Avaliacao {
  const porNota = tentativas
    .filter((t) => t.cantado.length >= 4)
    .map((t) => {
      // ignora o "ataque" (começo da nota) e usa a mediana
      const corpo = t.cantado.slice(Math.floor(t.cantado.length * 0.25));
      // desvio pela classe da nota: quem canta uma oitava abaixo (homem com nota de mulher) não está errado
      let d = (percentil(corpo, 0.5) - t.alvo) * 100;
      d = ((((d + 600) % 1200) + 1200) % 1200) - 600;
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
  const notaAfinacao = Math.round(Math.max(0, Math.min(100, 100 - erroMedio * 2 - Math.max(0, instabilidade - 40) * 0.3)));

  const todosRms = tentativas.flatMap((t) => t.rms);
  const vol = percentil(todosRms, 0.8);
  const razao = volumeFala > 0 ? vol / volumeFala : 1;
  const volume: Avaliacao['volume'] =
    clipados > 5 || razao > 6 ? 'gritando' : razao > 3.5 ? 'alto' : razao < 0.7 ? 'baixo' : 'bom';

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
  if (!dicas.length || notaAfinacao >= 85)
    dicas.push({ titulo: 'Muito bem!', texto: 'Afinação firme. Você pode ajudar a segurar o naipe ficando ao lado de quem tem mais dificuldade.' });

  return { notaAfinacao, desvioMedio, instabilidade, volume, porNota: porNota.map(({ alvo, desvio, ok }) => ({ alvo, desvio, ok })), dicas };
}
