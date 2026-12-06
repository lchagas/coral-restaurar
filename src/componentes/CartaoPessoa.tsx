import { naipeDe, NAIPE_SINGULAR, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { compararVozes, nivelMatch } from '../features/voz/matching';
import { ehPrincipal, filasDoCoral, principaisDoCoral } from '../features/voz/palco';
import { INSTRUMENTO, SOBRE_O_TIPO } from '../features/voz/simples';

const primeiro = (n: string) => n.split(' ')[0]!;

/** O que dizer sobre a ligação entre a minha voz e a da outra pessoa (sempre positivo). */
function ligacao(eu: Membro | undefined, ele: Membro, todos: Membro[]): { classe: string; titulo: string; texto: string } {
  if (!eu?.resultado) return { classe: 'neutra', titulo: '🎤 Faça o seu teste', texto: 'Depois do seu teste de voz, aparece aqui se vocês dão Match!' };
  const nome = primeiro(ele.nome);
  if (ehPrincipal(principaisDoCoral(todos), eu.id, ele.id))
    return { classe: 'gemea', titulo: '❤️ Sua Voz Gêmea!', texto: `Você e ${nome} são a dupla principal: não podem cantar ${eu.genero === 'feminino' && ele.genero === 'feminino' ? 'separadas' : 'separados'} de jeito nenhum.` };
  const nv = nivelMatch(compararVozes(eu, ele)?.pontos);
  if (nv === 'raro') return { classe: 'raro', titulo: '💎 Match Raro com você', texto: `Suas vozes são quase iguais. Isso é difícil de achar! Cantem coladinhos.` };
  if (nv === 'super') return { classe: 'super', titulo: '⭐ Super Match com você', texto: 'Vozes muito parecidas. Cantando perto, uma segura a outra.' };
  if (nv === 'match') return { classe: 'match', titulo: '👍 Match com você', texto: 'Vozes parecidas: ficam bem juntas, perto uma da outra.' };
  if (nv === 'parecida') return { classe: 'parecida', titulo: '🎵 Vozes parecidas', texto: 'Vocês têm algo em comum na voz e podem ficar próximos.' };
  return { classe: 'neutra', titulo: '🎶 Cada um na sua parte', texto: 'Vocês cantam partes diferentes da música e, juntas, elas formam a harmonia do coral.' };
}

/** Cartãozinho de outra pessoa do coral: só o que é de todos (voz, lugar no palco), nunca a ficha completa. */
export function CartaoPessoa({ pessoa, eu, todos, aoFechar }: { pessoa: Membro; eu?: Membro; todos: Membro[]; aoFechar: () => void }) {
  const v = naipeDe(pessoa);
  let lugar: { pos: number; total: number; grupo: string; antes?: Membro; depois?: Membro } | null = null;
  for (const g of filasDoCoral(todos).flat()) {
    const i = g.ordem.findIndex((m) => m.id === pessoa.id);
    if (i >= 0) lugar = { pos: i + 1, total: g.ordem.length, grupo: `${['soprano', 'mezzo', 'contralto'].includes(g.grupo) ? 'das' : 'dos'} ${NOME_NAIPE[g.grupo]} ${INSTRUMENTO[g.grupo].icone}`, antes: g.ordem[i - 1], depois: g.ordem[i + 1] };
  }
  const lig = ligacao(eu, pessoa, todos);
  return (
    <div className="modal-fundo" onClick={aoFechar}>
      <div className={`modal folha cartao-pessoa ${v ?? ''}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className={`cp-topo ${v ?? ''}`}>
          <span className="cp-icone">{v ? INSTRUMENTO[v].icone : '🎤'}</span>
          <div>
            <h3>{pessoa.nome}</h3>
            <p>{v ? NAIPE_SINGULAR[v] : 'Ainda sem teste de voz'}</p>
          </div>
        </div>
        {v && <p className="cp-sobre">{SOBRE_O_TIPO[v].curto}.</p>}
        {v && <div className={`cp-ligacao ${lig.classe}`}><strong>{lig.titulo}</strong><span>{lig.texto}</span></div>}
        {lugar && (
          <div className="cp-lugar">
            <strong>📍 No palco</strong>
            <span>
              {lugar.pos}º de {lugar.total} no grupo {lugar.grupo} (contando da esquerda, olhando da plateia).
            </span>
            {(lugar.antes || lugar.depois) && (
              <span>
                Fica entre {[lugar.antes, lugar.depois].filter((x): x is Membro => !!x).map((m) => (m.id === eu?.id ? 'você' : primeiro(m.nome))).join(' e ')}.
              </span>
            )}
          </div>
        )}
        <button className="btn" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </div>
  );
}
