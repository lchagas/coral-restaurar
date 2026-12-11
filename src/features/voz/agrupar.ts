import type { Naipe, Resultado, TipoVoz } from './classificar';

/** O coral trabalha com 6 vozes (decisão do Luciano, 2026-12-06). */
export type Voz = TipoVoz;

export interface Membro {
  id: string;
  nome: string;
  genero: 'feminino' | 'masculino';
  idade?: number;
  timbre?: import('./timbre').Timbre;
  resultado?: Resultado;
  naipeConfirmado?: Naipe; // decisão do regente (vale mais que a sugestão)
  vozEscolhida?: Voz; // voz (das 6) corrigida pelo regente; vale até o próximo teste completo
  coral?: string; // id do coral da pessoa (vários corais no mesmo app)
  posFila?: number; // lugar na fila do grupo, acertado pelo regente no ensaio (0 = mais à esquerda, vista da plateia)
  /** 0..100 vindo do teste de desempenho (afinação). Sem teste = indefinido. */
  notaAfinacao?: number;
  volumeFala?: number; // régua de volume medida na leitura do texto
  /** Dados brutos de cada etapa do teste de voz (permite refazer uma etapa só e recalcular). */
  coleta?: Coleta;
  avaliacao?: import('./avaliar').Avaliacao; // último teste de desempenho
  criadoEm?: string;
  testadoEm?: string; // data do último teste de voz completo
  temAcesso?: boolean; // já criou usuário e senha (só o regente vê)
  login?: string; // nome de usuário (só o regente vê)
}

/** Ordem no palco, da esquerda para a direita de quem olha o coro. */
export const ORDEM_PALCO: Voz[] = ['soprano', 'mezzo', 'contralto', 'tenor', 'baritono', 'baixo'];
export const NOME_NAIPE: Record<Voz, string> = {
  soprano: 'Sopranos',
  mezzo: 'Mezzos',
  contralto: 'Contraltos',
  tenor: 'Tenores',
  baritono: 'Barítonos',
  baixo: 'Baixos',
};

export interface Coleta {
  leitura?: number[];
  musica?: number[];
  subir?: number[];
  descer?: number[];
  escalaUtil?: { grave: number; agudo: number } | null;
  passagem?: number | null;
  folego?: import('./medidas').Folego | null;
  /** Subida/descida feitas com a escada guiada (teste novo, dez/2026). Sem isso, foi a sirene livre antiga. */
  guiada?: { subir?: boolean; descer?: boolean };
}

/** Arredonda as alturas para guardar pouco no banco (0,05 semitom = 5 cents, bem abaixo do que o ouvido percebe). */
export const compactar = (xs: number[]) => xs.map((x) => Math.round(x * 20) / 20);

export const NAIPE_SINGULAR: Record<Voz, string> = { soprano: 'Soprano', mezzo: 'Mezzo-soprano', contralto: 'Contralto', tenor: 'Tenor', baritono: 'Barítono', baixo: 'Baixo' };

/** A voz da pessoa (uma das 6). */
/** Naipe do coro a 4 vozes que combina com uma das 6 vozes (mezzo e barítono puxam para o vizinho). */
export function naipe4(v: Voz, atual?: Naipe): Naipe {
  if (v === 'mezzo') return atual === 'soprano' || atual === 'contralto' ? atual : 'contralto';
  if (v === 'baritono') return atual === 'tenor' || atual === 'baixo' ? atual : 'baixo';
  return v as Naipe;
}

export const naipeDe = (m: Membro): Voz | undefined => m.resultado?.tipo;

export interface Grupo {
  naipe: Voz;
  membros: Membro[]; // já na ordem sugerida para ficarem lado a lado
  subdivisao?: { primeira: Membro[]; segunda: Membro[] }; // 1ª (mais aguda) e 2ª (mais grave)
}

export interface Alerta {
  tipo: 'afastar' | 'juntar' | 'info';
  texto: string;
}

const ANCORA = 75; // nota de afinação a partir da qual a pessoa "segura" o naipe
const INSEGURO = 50;

export function agrupar(membros: Membro[]): { grupos: Grupo[]; alertas: Alerta[] } {
  const alertas: Alerta[] = [];
  const grupos: Grupo[] = [];

  for (const naipe of ORDEM_PALCO) {
    const doNaipe = membros.filter((m) => naipeDe(m) === naipe);
    if (doNaipe.length === 0) continue;
    // mais agudos primeiro: 1ª voz em cima, 2ª voz embaixo
    const porAltura = [...doNaipe].sort((a, b) => (b.resultado?.medidas.centro ?? 0) - (a.resultado?.medidas.centro ?? 0));

    const grupo: Grupo = { naipe, membros: ordenarLadoALado(porAltura, naipe, alertas) };
    if (porAltura.length >= 4) {
      const meio = Math.ceil(porAltura.length / 2);
      grupo.subdivisao = { primeira: porAltura.slice(0, meio), segunda: porAltura.slice(meio) };
    }
    grupos.push(grupo);

    if (doNaipe.length > 1) {
      alertas.push({ tipo: 'juntar', texto: `${lista(doNaipe)} cantam juntos: ${NOME_NAIPE[naipe].toLowerCase()}.` });
    }
  }

  // equilíbrio entre os naipes
  const total = grupos.reduce((s, g) => s + g.membros.length, 0);
  for (const naipe of ORDEM_PALCO) {
    const n = grupos.find((g) => g.naipe === naipe)?.membros.length ?? 0;
    if (total >= 8 && n < total * 0.12)
      alertas.push({ tipo: 'info', texto: `Poucas vozes em ${NOME_NAIPE[naipe].toLowerCase()} (${n} de ${total}). Vale reforçar esse naipe.` });
  }
  const semTeste = membros.filter((m) => !naipeDe(m));
  if (semTeste.length) alertas.push({ tipo: 'info', texto: `Ainda sem teste de voz: ${lista(semTeste)}.` });

  return { grupos, alertas };
}

/**
 * Ordem lado a lado dentro do naipe:
 * - quem está "na fronteira" com o naipe vizinho fica longe da divisa, para não ser puxado;
 * - quem ainda tem afinação insegura fica entre duas pessoas firmes (âncoras), nunca ao lado de outro inseguro.
 */
function ordenarLadoALado(ms: Membro[], naipe: Voz, alertas: Alerta[]): Membro[] {
  const i = ORDEM_PALCO.indexOf(naipe);
  const esquerda = ORDEM_PALCO[i - 1];
  const direita = ORDEM_PALCO[i + 1];

  const ancoras = ms.filter((m) => (m.notaAfinacao ?? -1) >= ANCORA);
  const inseguros = ms.filter((m) => m.notaAfinacao !== undefined && m.notaAfinacao < INSEGURO);
  const outros = ms.filter((m) => !ancoras.includes(m) && !inseguros.includes(m));

  // intercala firmes e inseguros (âncoras primeiro), começando pelo grupo maior
  const firmes = [...ancoras, ...outros];
  const f = [...firmes], b = [...inseguros];
  const final: Membro[] = [];
  let vezDoInseguro = b.length > f.length;
  while (f.length || b.length) {
    const prox = vezDoInseguro ? (b.shift() ?? f.shift()) : (f.shift() ?? b.shift());
    final.push(prox!);
    vezDoInseguro = !vezDoInseguro;
  }

  for (let k = 1; k < final.length; k++) {
    const x = final[k - 1]!, y = final[k]!;
    if (inseguros.includes(x) && inseguros.includes(y))
      alertas.push({ tipo: 'afastar', texto: `${x.nome} e ${y.nome} ainda estão ganhando segurança na afinação: fica melhor cada um ao lado de alguém firme.` });
  }
  for (const m of inseguros) {
    const par = ancoras[0];
    if (par) alertas.push({ tipo: 'juntar', texto: `${m.nome} deve ficar ao lado de ${vizinhoFirme(final, m, ancoras) ?? par.nome}, que segura bem a afinação.` });
  }

  // fronteira: afasta da divisa com o naipe vizinho
  const fronteiraEsq = final.filter((m) => fronteiraCom(m, esquerda));
  const fronteiraDir = final.filter((m) => fronteiraCom(m, direita));
  for (const m of fronteiraEsq)
    alertas.push({ tipo: 'afastar', texto: `${m.nome} tem voz entre ${NOME_NAIPE[naipe].toLowerCase()} e ${NOME_NAIPE[esquerda!].toLowerCase()}: fica melhor no meio dos ${NOME_NAIPE[naipe].toLowerCase()}, para firmar a própria linha.` });
  for (const m of fronteiraDir)
    alertas.push({ tipo: 'afastar', texto: `${m.nome} tem voz entre ${NOME_NAIPE[naipe].toLowerCase()} e ${NOME_NAIPE[direita!].toLowerCase()}: fica melhor no meio dos ${NOME_NAIPE[naipe].toLowerCase()}, para firmar a própria linha.` });
  const meio = final.filter((m) => !fronteiraEsq.includes(m) && !fronteiraDir.includes(m));
  // quem é "fronteira à esquerda" vai para a direita do naipe, e vice-versa
  return [...fronteiraDir, ...meio, ...fronteiraEsq];
}

function fronteiraCom(m: Membro, vizinho: Voz | undefined): boolean {
  return !!vizinho && m.resultado?.fronteira === vizinho;
}

function vizinhoFirme(fila: Membro[], m: Membro, ancoras: Membro[]): string | undefined {
  const i = fila.indexOf(m);
  return [fila[i - 1], fila[i + 1]].find((x) => x && ancoras.includes(x))?.nome;
}

function lista(ms: Membro[]): string {
  const n = ms.map((m) => m.nome);
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`;
}
