import { useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, NAIPE_SINGULAR, ORDEM_PALCO, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO, type Naipe } from '../features/voz/classificar';
import { matchesDe } from '../features/voz/matching';
import { perfilDaVoz } from '../features/voz/perfil';
import { Confirmar } from '../componentes/Confirmar';
import { ETAPAS } from './etapas';
import { removerMembro, salvarMembro } from '../lib/dados';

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
        {membro.naipeConfirmado ? '✔ Confirmado pelo regente' : `Sugestão do app · confiança ${Math.round(r.confianca * 100)}%`}
        {r.tipo !== n && ` · tipo de voz: ${NOME_TIPO[r.tipo]}`}
      </p>
      {r.fronteira && (
        <p className="aviso">
          Voz entre {NOME_TIPO[r.tipo].toLowerCase()} e {NOME_TIPO[r.fronteira].toLowerCase()}: pode cantar nos dois, conforme a necessidade do coral.
        </p>
      )}
      <div className="infos-voz">
        {perfilDaVoz(md, membro.genero).map((i) => (
          <details key={i.rotulo} className={`info-voz ${i.nivel ?? ''}`}>
            <summary>
              <span>{i.rotulo}</span>
              <strong>{i.valor}</strong>
            </summary>
            <p>{i.explicacao}</p>
          </details>
        ))}
      </div>
      {membro.timbre && <p className="timbre">🎨 {membro.timbre.texto}</p>}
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

export function CombinaCom({ membro, todos, ir }: { membro: Membro; todos: Membro[]; ir: (t: Tela) => void }) {
  const ms = matchesDe(membro, todos).slice(0, 5);
  return (
    <div className="cartao">
      <h3>💞 Combina com</h3>
      {ms.length === 0 ? (
        <p className="sub">Ainda ninguém com voz parecida no mesmo naipe. Conforme mais pessoas fizerem o teste, os pares aparecem aqui.</p>
      ) : (
        ms.map((m) => (
          <button key={m.b.id} className="match" onClick={() => ir({ nome: 'ficha', id: m.b.id })}>
            <div className={`avatar ${naipeDe(m.b) ?? ''}`}>{m.b.nome.slice(0, 1).toUpperCase()}</div>
            <div className="info-match">
              <strong>{m.b.nome}</strong>
              <small>{m.motivos.slice(0, 2).join(' · ') || 'vozes parecidas'}</small>
            </div>
            <span className={`pct ${m.pontos >= 80 ? 'alto' : ''}`}>{m.pontos}%</span>
          </button>
        ))
      )}
    </div>
  );
}

export default function FichaMembro({ membro, todos, ir, aoSalvar }: { membro: Membro; todos: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  async function confirmar(n: Naipe | undefined) {
    setSalvando(true);
    await salvarMembro({ ...membro, naipeConfirmado: n });
    await aoSalvar();
    setSalvando(false);
  }
  const av = membro.avaliacao;
  return (
    <section>
      <button className="link voltar" onClick={() => ir({ nome: 'inicio' })}>
        ‹ Pessoas
      </button>
      <CartaoResultado membro={membro} />

      {membro.resultado && (
        <div className="cartao">
          <h3>Naipe (decisão do regente)</h3>
          <div className="opcoes quatro">
            {ORDEM_PALCO.map((n) => (
              <button key={n} disabled={salvando} className={`opcao ${n} ${membro.naipeConfirmado === n ? 'sel' : ''}`} onClick={() => void confirmar(n)}>
                {NAIPE_SINGULAR[n]}
              </button>
            ))}
          </div>
          {membro.naipeConfirmado && (
            <button className="link" onClick={() => void confirmar(undefined)}>
              Voltar para a sugestão do app
            </button>
          )}
        </div>
      )}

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
    </section>
  );
}
