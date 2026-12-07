import { CONHECA, explicarVoz, fortesETreinar, fraseLugar, INSTRUMENTO, ondeCanta, TABELA_VOZES } from '../features/voz/simples';
import { exercicioPorId } from '../features/voz/exercicios';
import { lugarNaFila, nivelProximidade } from '../features/voz/palco';
import { useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO } from '../features/voz/classificar';
import { ehRaro, ehSuper, matchesDe } from '../features/voz/matching';
import { detalhesDoTeste, porQue } from '../features/voz/detalhes';
import { CartaoVoz } from '../componentes/CartaoVoz';
import { Confirmar } from '../componentes/Confirmar';
import { Teclado } from '../componentes/Teclado';
import { ReguaVozes } from '../componentes/ReguaVozes';
import { ETAPAS } from './etapas';
import { removerMembro } from '../lib/dados';
import { useAcesso } from '../lib/acesso';
import { AcessoDaPessoa } from '../componentes/Acessos';
import { EditarDados } from '../componentes/EditarDados';
import { Curiosidades, DesafioDaSemana, OucaSuaVoz, ProximoTeste, Superpoderes } from '../componentes/FichaViva';
import { CorrenteDoCoral } from '../componentes/Corrente';

export function CartaoResultado({ membro, todos = [] }: { membro: Membro; todos?: Membro[] }) {
  const r = membro.resultado;
  if (!r) return <div className="cartao">Ainda sem teste de voz.</div>;
  const n = naipeDe(membro)!;
  const md = r.medidas;
  return (
    <div className={`cartao resultado ${n}`}>
      <h3>📍 Sua voz no coral</h3>
      {fraseLugar(membro, todos) ? <SeuLugar membro={membro} todos={todos} /> : ondeCanta(membro) && <p className="onde-canta">📍 {ondeCanta(membro)!.curto}</p>}
      {todos.length > 1 && lugarNaFila(todos, membro) && (
        <details className="minha-corrente" open>
          <summary>🔗 Seu grupo, na ordem do palco</summary>
          <CorrenteDoCoral membros={todos} destaque={membro.id} so={lugarNaFila(todos, membro)!.grupo} />
        </details>
      )}
      {r.fronteira && (
        <p className="aviso">
          🤝 Sua voz fica entre {NOME_TIPO[r.tipo].toLowerCase()} e {NOME_TIPO[r.fronteira].toLowerCase()}: pode ajudar os dois grupos, conforme o coral precisar.
        </p>
      )}
      <ReguaVozes
        genero={membro.genero}
        grave={md.grave}
        agudo={md.agudo}
        conforto={md.tessitura ? [md.tessitura.baixa, md.tessitura.alta] : [md.centro - 2, md.centro + 2]}
        tipo={r.tipo}
      />
    </div>
  );
}

/** A voz explicada para quem não é músico: o que é, o que significa e o que treinar. */
export function VozExplicada({ membro, ir }: { membro: Membro; ir: (t: Tela) => void }) {
  const itens = explicarVoz(membro);
  if (!itens.length) return null;
  const { fortes, treinar } = fortesETreinar(membro);
  const r = membro.resultado!;
  const k = CONHECA[r.tipo];
  const nomeTipo = NOME_TIPO[r.tipo];
  const fem = membro.genero === 'feminino';
  return (
    <>
      <Superpoderes membro={membro} />
      <OucaSuaVoz membro={membro} />
      <div className={`cartao conheca ${naipeDe(membro) ?? ''}`}>
        <h3>🎶 Conheça sua voz</h3>
        <p className="conheca-def">
          <strong>{nomeTipo}</strong> {k.definicao}
        </p>
        <p className="instrumento">
          <span>{INSTRUMENTO[r.tipo].icone}</span> Sua voz lembra {INSTRUMENTO[r.tipo].nome}: {INSTRUMENTO[r.tipo].frase}.
        </p>
        <p>{fem ? 'Uma mulher' : 'Um homem'} {nomeTipo.toLowerCase()} geralmente tem:</p>
        <ul className="conheca-lista">
          {k.caracteristicas.map(([t, d]) => (
            <li key={t}>
              <strong>{t}:</strong> {d}
            </li>
          ))}
        </ul>
        <p className="conheca-sub">Vozes {fem ? 'femininas' : 'masculinas'}</p>
        <table className="tabela-vozes">
          <tbody>
            {TABELA_VOZES[membro.genero].map((l) => (
              <tr key={l.tipo} className={l.tipo === r.tipo ? 'eu' : ''}>
                <td>
                  {INSTRUMENTO[l.tipo].icone} {l.nome}
                </td>
                <td>{l.texto}</td>
                <td>{l.tipo === r.tipo ? '👈 você' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Curiosidades membro={membro} />
        <p>
          <strong>Para você, isso quer dizer que</strong> {k.paraVoce}
        </p>
        <p className="conheca-fecho">{k.fecho} ❤️</p>
      </div>
      <div className="cartao fortes">
        <h3>💪 Seus pontos fortes</h3>
        {fortes.length ? (
          <ul>
            {fortes.map((f) => (
              <li key={f}>✅ {f}</li>
            ))}
          </ul>
        ) : (
          <p className="sub">Todo começo é assim! Com os exercícios, eles aparecem rapidinho.</p>
        )}
        <h3>🌱 Para crescer</h3>
        {treinar.map((t) => (
          <button key={t.texto} className="treinar" onClick={() => ir({ nome: 'exercicios', destaque: t.exercicio })}>
            <span>{t.texto}</span>
            <small>Exercício: {exercicioPorId(t.exercicio)?.nome} ›</small>
          </button>
        ))}
        {membro.notaAfinacao === undefined && <p className="sub">🎯 Próximo passo: fazer o teste de afinação.</p>}
      </div>
    </>
  );
}

/** Números e termos técnicos do teste, para o regente (fica fechado). */
export function DetalhesTeste({ membro }: { membro: Membro }) {
  const etapas = detalhesDoTeste(membro);
  const r = membro.resultado;
  if (!etapas.length || !r) return null;
  return (
    <details className="cartao tecnico">
      <summary>🔧 Detalhes técnicos (para o regente)</summary>
      <Teclado
        grave={r.medidas.grave}
        agudo={r.medidas.agudo}
        conforto={r.medidas.tessitura ? [r.medidas.tessitura.baixa, r.medidas.tessitura.alta] : [r.medidas.centro - 2, r.medidas.centro + 2]}
        naipe={r.tipo}
      />
      <p className="sub">Confiança da análise: {Math.round(r.confianca * 100)}%{r.tipo !== naipeDe(membro) && ` · tipo de voz: ${NOME_TIPO[r.tipo]}`}</p>
      <div className="por-que">
        <strong>Por que {NOME_TIPO[r.tipo].toLowerCase()}?</strong>
        <ul>
          {porQue(membro).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <div className="ranking">
        {r.ranking.map((x) => (
          <div key={x.tipo} className="rank-linha">
            <span>{NOME_TIPO[x.tipo]}</span>
            <div className="rank-barra">
              <div style={{ width: `${Math.round(x.prob * 100)}%` }} />
            </div>
            <small>{Math.round(x.prob * 100)}%</small>
          </div>
        ))}
      </div>
      {r.avisos.map((a) => (
        <p key={a} className="aviso">
          ⚠️ {a}
        </p>
      ))}
      {etapas.map((e) => (
        <div key={e.titulo} className={`etapa-det ${e.feita ? '' : 'pulada'}`}>
          <div className="etapa-titulo">
            <strong>{e.titulo}</strong>
            <span>{e.feita ? '✔ feita' : 'não feita'}</span>
          </div>
          {e.itens.map((i) => (
            <div key={i.rotulo} className={`info-voz ${i.nivel ?? ''}`}>
              <div className="info-linha">
                <span>{i.rotulo}</span>
                <strong>{i.valor}</strong>
              </div>
              <p>{i.explicacao}</p>
            </div>
          ))}
        </div>
      ))}
      <p className="rodape-cartao">A análise é uma sugestão. A palavra final é do regente.</p>
    </details>
  );
}

function SeuLugar({ membro, todos }: { membro: Membro; todos: Membro[] }) {
  const l = fraseLugar(membro, todos);
  if (!l) return null;
  return (
    <div className="seu-lugar">
      <strong>
        <span className="estrela-vermelha">{l.gemea ? '❤️' : '📍'}</span> {l.titulo}
      </strong>
      <span>{l.lado}</span>
      {l.outro && <span>{l.outro}</span>}
      {l.texto && <span className="lugar-grupo">{l.texto}</span>}
    </div>
  );
}

export function CombinaCom({ membro, todos, ir }: { membro: Membro; todos: Membro[]; ir: (t: Tela) => void }) {
  const ms = matchesDe(membro, todos).slice(0, 5);
  const lugar = lugarNaFila(todos, membro);
  const perto = [lugar?.antes, lugar?.depois].filter((x): x is Membro => !!x);
  return (
    <div className="cartao">
      <h3>💞 Quem canta perto de {membro.nome.split(' ')[0]}</h3>
      {ms.length === 0 ? (
        <p className="sub">Ainda ninguém com voz parecida no mesmo naipe. Conforme mais pessoas fizerem o teste, os pares aparecem aqui.</p>
      ) : (
        ms.map((m) => {
          const nv = nivelProximidade(m.pontos);
          return (
            <button key={m.b.id} className={`match ${ehRaro(m.pontos) ? 'raro' : ehSuper(m.pontos) ? 'super' : ''}`} onClick={() => ir({ nome: 'ficha', id: m.b.id })}>
              <div className={`avatar ${naipeDe(m.b) ?? ''}`}>{m.b.nome.slice(0, 1).toUpperCase()}</div>
              <div className="info-match">
                <strong>{m.b.nome}</strong>
                <small>
                  {nv.icone} {nv.texto}
                  {m.motivos.length ? ` · ${m.motivos[0]}` : ''}
                </small>
              </div>
              {ehRaro(m.pontos) ? <span className="selo-raro">💎 {m.pontos}%</span> : ehSuper(m.pontos) ? <span className="selo-super">⭐ {m.pontos}%</span> : <span className={`pct ${m.pontos >= 50 ? 'alto' : ''}`}>{m.pontos}%</span>}
            </button>
          );
        })
      )}
      {perto.length > 0 && (
        <p className="sub no-palco">
          🗺️ Na montagem do coral, fica ao lado de: <strong>{perto.map((m) => m.nome).join(' e ')}</strong>.
        </p>
      )}
    </div>
  );
}

export default function FichaMembro({ membro, todos, ir, aoSalvar }: { membro: Membro; todos: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const [excluindo, setExcluindo] = useState(false);
  const [editando, setEditando] = useState(false);
  const { regente } = useAcesso();
  const av = membro.avaliacao;
  return (
    <section>
      <div className="ficha-topo-acoes">
        {regente ? (
          <button className="link voltar" onClick={() => ir({ nome: 'inicio' })}>
            ‹ Pessoas
          </button>
        ) : (
          <span />
        )}
        <button className="btn-corrigir" onClick={() => setEditando(true)}>
          ✏️ Corrigir dados
        </button>
      </div>
      {editando && <EditarDados membro={membro} regente={regente} aoFechar={() => setEditando(false)} aoSalvar={aoSalvar} />}
      <CartaoVoz membro={membro} todos={todos} />
      <CartaoResultado membro={membro} todos={todos} />

      <VozExplicada membro={membro} ir={ir} />
      {membro.resultado && <DesafioDaSemana membro={membro} ir={ir} />}
      {membro.resultado && <ProximoTeste membro={membro} ir={ir} />}
      {regente && <DetalhesTeste membro={membro} />}

      {membro.resultado && <CombinaCom membro={membro} todos={todos} ir={ir} />}

      {!av && membro.resultado && (
        <div className="cartao afin-pendente">
          <h3>🎯 Teste de afinação: ainda não feito</h3>
          <p className="sub">
            {regente
              ? `Quando ${membro.nome.split(' ')[0]} terminar o teste (até a tela do resultado), a nota aparece aqui e na lista de Pessoas.`
              : 'Leva uns 3 minutinhos. Vá até o fim: o resultado só é guardado na última tela.'}
          </p>
        </div>
      )}
      {av && (
        <div className="cartao">
          <h3>🎯 Último teste de afinação: {av.notaAfinacao}/100</h3>
          <p className="sub">{av.dicas[0]?.titulo}</p>
          <button className="btn primario" onClick={() => ir({ nome: 'relatorio', id: membro.id })}>
            📄 Ver relatório completo
          </button>
        </div>
      )}

      <div className="botoes">
        {membro.resultado && (
          <button className="btn primario" onClick={() => ir({ nome: 'afinacao', id: membro.id })}>
            🎯 Teste de afinação
          </button>
        )}
        <button className="btn" onClick={() => ir({ nome: 'refazer', membro })}>
          🔁 Refazer o teste de voz inteiro
        </button>
      </div>
      {membro.coleta && (
        <div className="cartao">
          <h3>Refazer só uma etapa</h3>
          <p className="sub">As outras etapas continuam como estão e o resultado é recalculado.</p>
          <div className="grade-etapas">
            {ETAPAS.map((e) => (
              <button key={e.id} className="btn" onClick={() => ir({ nome: 'refazer', membro, apenas: e.id })}>
                {e.titulo}
              </button>
            ))}
          </div>
        </div>
      )}
      {regente && <AcessoDaPessoa membro={membro} aoSalvar={aoSalvar} />}
      {regente && (
        <div className="botoes">
          <button className="btn perigo" onClick={() => setExcluindo(true)}>
            🗑️ Excluir {membro.nome}
          </button>
        </div>
      )}
      {excluindo && (
        <Confirmar
          titulo={`Excluir ${membro.nome}?`}
          texto="Todos os testes dessa pessoa serão apagados. Isso não pode ser desfeito."
          botao="Excluir"
          aoConfirmar={async () => {
            await removerMembro(membro.id);
            await aoSalvar();
            ir({ nome: 'inicio' });
          }}
          aoCancelar={() => setExcluindo(false)}
        />
      )}
      <p className="versiculo-fim">🎶 &ldquo;Tudo quanto tem fôlego louve ao Senhor. Aleluia!&rdquo; Salmo 150:6</p>
    </section>
  );
}
