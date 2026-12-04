import { montarPalco, nivelProximidade } from '../features/voz/palco';
import { useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, NAIPE_SINGULAR, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO } from '../features/voz/classificar';
import { ehSuper, matchesDe } from '../features/voz/matching';
import { detalhesDoTeste, porQue } from '../features/voz/detalhes';
import { CartaoVoz } from '../componentes/CartaoVoz';
import { Confirmar } from '../componentes/Confirmar';
import { Teclado } from '../componentes/Teclado';
import { ETAPAS } from './etapas';
import { removerMembro } from '../lib/dados';

export function CartaoResultado({ membro }: { membro: Membro }) {
  const r = membro.resultado;
  if (!r) return <div className="cartao">Ainda sem teste de voz.</div>;
  const n = naipeDe(membro)!;
  const md = r.medidas;
  return (
    <div className={`cartao resultado ${n}`}>
      <p className="quem">
        {membro.nome}
        {membro.idade ? `, ${membro.idade} anos` : ''} · voz {membro.genero === 'feminino' ? 'feminina' : 'masculina'}
      </p>
      <div className="naipe-grande">{NAIPE_SINGULAR[n]}</div>
      <p className="sub">
        {`Confiança da análise: ${Math.round(r.confianca * 100)}%`}
        {r.tipo !== n && ` · tipo de voz: ${NOME_TIPO[r.tipo]}`}
      </p>
      {r.fronteira && (
        <p className="aviso">
          Voz entre {NOME_TIPO[r.tipo].toLowerCase()} e {NOME_TIPO[r.fronteira].toLowerCase()}: pode cantar nos dois, conforme a necessidade do coral.
        </p>
      )}
      <Teclado
        grave={md.grave}
        agudo={md.agudo}
        conforto={md.tessitura ? [md.tessitura.baixa, md.tessitura.alta] : [md.centro - 2, md.centro + 2]}
        naipe={n}
      />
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
      <p className="rodape-cartao">A análise é uma sugestão. A palavra final é do regente.</p>
    </div>
  );
}

/** Todos os detalhes do teste, etapa por etapa. */
export function DetalhesTeste({ membro }: { membro: Membro }) {
  const etapas = detalhesDoTeste(membro);
  if (!etapas.length) return null;
  return (
    <div className="cartao">
      <h3>📋 Detalhes do teste, etapa por etapa</h3>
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
    </div>
  );
}

export function CombinaCom({ membro, todos, ir }: { membro: Membro; todos: Membro[]; ir: (t: Tela) => void }) {
  const ms = matchesDe(membro, todos).slice(0, 5);
  const palco = montarPalco(todos);
  const perto = palco.vizinhos.filter((v) => v.a.id === membro.id || v.b.id === membro.id).map((v) => (v.a.id === membro.id ? v.b : v.a));
  return (
    <div className="cartao">
      <h3>💞 Quem canta perto de {membro.nome.split(' ')[0]}</h3>
      {ms.length === 0 ? (
        <p className="sub">Ainda ninguém com voz parecida no mesmo naipe. Conforme mais pessoas fizerem o teste, os pares aparecem aqui.</p>
      ) : (
        ms.map((m) => {
          const nv = nivelProximidade(m.pontos);
          return (
            <button key={m.b.id} className={`match ${ehSuper(m.pontos) ? 'super' : ''}`} onClick={() => ir({ nome: 'ficha', id: m.b.id })}>
              <div className={`avatar ${naipeDe(m.b) ?? ''}`}>{m.b.nome.slice(0, 1).toUpperCase()}</div>
              <div className="info-match">
                <strong>{m.b.nome}</strong>
                <small>
                  {nv.icone} {nv.texto}
                  {m.motivos.length ? ` · ${m.motivos[0]}` : ''}
                </small>
              </div>
              {ehSuper(m.pontos) ? <span className="selo-super">⭐ {m.pontos}%</span> : <span className={`pct ${m.pontos >= 75 ? 'alto' : ''}`}>{m.pontos}%</span>}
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
  const av = membro.avaliacao;
  return (
    <section>
      <button className="link voltar" onClick={() => ir({ nome: 'inicio' })}>
        ‹ Pessoas
      </button>
      <CartaoVoz membro={membro} />
      <CartaoResultado membro={membro} />

      <DetalhesTeste membro={membro} />

      {membro.resultado && <CombinaCom membro={membro} todos={todos} ir={ir} />}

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
      <div className="botoes">
        <button className="btn perigo" onClick={() => setExcluindo(true)}>
          🗑️ Excluir {membro.nome}
        </button>
      </div>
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
      <div>
      </div>
      <p className="versiculo-fim">🎶 &ldquo;Tudo quanto tem fôlego louve ao Senhor. Aleluia!&rdquo; Salmo 150:6</p>
    </section>
  );
}
