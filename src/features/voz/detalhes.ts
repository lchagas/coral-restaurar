import type { Membro } from './agrupar';
import { extremos, NOME_TIPO, REFERENCIAS } from './classificar';
import { perfilDaVoz, type Info } from './perfil';
import { nomeNota } from './pitch';

export interface DetalheEtapa {
  titulo: string;
  feita: boolean;
  itens: Info[];
}

const PASSO_S = 0.023; // segundos por medida (pedaços de ~46 ms com metade sobreposta)
const seg = (n?: number) => (n ? `${Math.round(n * PASSO_S)} s de voz captada` : '');

/** Todos os detalhes do teste de voz, organizados por etapa. */
export function detalhesDoTeste(m: Membro): DetalheEtapa[] {
  const r = m.resultado;
  if (!r) return [];
  const md = r.medidas;
  const perfil = perfilDaVoz(md, m.genero);
  const pega = (rotulo: string) => perfil.filter((i) => i.rotulo.startsWith(rotulo));
  const c = m.coleta;
  const out: DetalheEtapa[] = [];

  out.push({
    titulo: '1. Leitura (voz falada)',
    feita: !Number.isNaN(md.fala),
    itens: [...pega('Voz falada'), ...(c?.leitura ? [{ rotulo: 'Gravação', valor: seg(c.leitura.length), explicacao: 'Quanto da leitura teve voz clara para medir.' }] : [])],
  });
  out.push({
    titulo: '2. Canto de um louvor',
    feita: (c?.musica?.length ?? 1) > 0,
    itens: [
      ...pega('Região confortável'),
      { rotulo: 'Nota central', valor: nomeNota(md.centro), explicacao: m.genero === 'masculino' ? 'A nota do meio do canto confortável. É o dado que mais pesa na escolha do naipe.' : 'A nota do meio do canto confortável. Nas mulheres pesa menos: sem treino, quase toda mulher canta o louvor na voz de peito.' },
      ...(m.timbre ? [{ rotulo: 'Timbre', valor: m.timbre.descricao, explicacao: m.timbre.texto }] : []),
    ],
  });
  out.push({
    titulo: c?.guiada?.subir ? '3. Subindo a escada' : '3. Sirene subindo (teste antigo)',
    feita: (c?.subir?.length ?? 1) > 0,
    itens: [
      { rotulo: 'Nota mais aguda', valor: nomeNota(md.agudo), explicacao: 'A nota mais aguda que a voz SEGUROU (mesmo fininha), sem contar estalos.' },
      ...pega('Quebra de registro'),
    ],
  });
  out.push({
    titulo: c?.guiada?.descer ? '4. Descendo a escada' : '4. Sirene descendo (teste antigo)',
    feita: (c?.descer?.length ?? 1) > 0,
    itens: [{ rotulo: 'Nota mais grave', valor: nomeNota(md.grave), explicacao: 'A nota mais grave que a voz SEGUROU, sem contar o "ronquinho" do fim.' }, ...pega('Extensão total')],
  });
  if (md.util) out.push({ titulo: 'Escala guiada (teste antigo)', feita: true, itens: pega('Extensão útil') });
  out.push({ titulo: '5. Fôlego', feita: !!md.folego, itens: [...pega('Fôlego'), ...pega('Estabilidade'), ...pega('Vibrato')] });
  return out;
}

/** Explica em palavras por que o app sugeriu este tipo de voz. */
export function porQue(m: Membro): string[] {
  const r = m.resultado;
  if (!r) return [];
  const md = r.medidas;
  const ref = REFERENCIAS.find((x) => x.tipo === r.tipo)!;
  const motivos = [
    `A região confortável (${nomeNota(md.centro).split(' ')[0]}) é ${Math.abs(md.centro - ref.centro) <= 2 ? 'típica' : 'próxima da típica'} de ${NOME_TIPO[r.tipo].toLowerCase()} (perto de ${nomeNota(ref.centro).split(' ')[0]}).`,
    `A voz foi de ${nomeNota(extremos(md).grave).split(' ')[0]} a ${nomeNota(extremos(md).agudo).split(' ')[0]}; a extensão típica de ${NOME_TIPO[r.tipo].toLowerCase()} num coro é de ${nomeNota(ref.grave).split(' ')[0]} a ${nomeNota(ref.agudo).split(' ')[0]}.`,
  ];
  if (!Number.isNaN(md.fala)) motivos.push(`A voz falada (${nomeNota(md.fala).split(' ')[0]}) combina com essa classificação.`);
  if (md.passagem !== undefined && ref.passagem !== undefined)
    motivos.push(`A voz virou para o falsete em ${nomeNota(md.passagem).split(' ')[0]}; em ${NOME_TIPO[r.tipo].toLowerCase()} isso costuma acontecer perto de ${nomeNota(ref.passagem).split(' ')[0]}.`);
  if (r.fronteira) motivos.push(`Ficou perto de ${NOME_TIPO[r.fronteira].toLowerCase()} também: é uma voz "de fronteira", que pode ajudar os dois naipes.`);
  const faltam = detalhesDoTeste(m).filter((e) => !e.feita).map((e) => e.titulo.split('. ')[1]);
  if (faltam.length) motivos.push(`Etapas que não foram feitas (o resultado fica menos preciso): ${faltam.join(', ')}.`);
  return motivos;
}
