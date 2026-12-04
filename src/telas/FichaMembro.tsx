import { useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, NOME_NAIPE, ORDEM_PALCO, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO, type Naipe } from '../features/voz/classificar';
import { exercicioPorId } from '../features/voz/exercicios';
import { nomeNota } from '../features/voz/pitch';
import { removerMembro, salvarMembro } from '../lib/dados';

export function CartaoResultado({ membro }: { membro: Membro }) {
  const r = membro.resultado;
  if (!r) return <div className="cartao">Ainda sem teste de voz.</div>;
  const n = naipeDe(membro)!;
  const md = r.medidas;
  const oitavas = md.extensao / 12;
  return (
    <div className={`cartao resultado ${n}`}>
      <p className="quem">
        {membro.nome}
        {membro.idade ? `, ${membro.idade} anos` : ''} · voz {membro.genero === 'feminino' ? 'feminina' : 'masculina'}
      </p>
      <div className="naipe-grande">{NOME_NAIPE[n].slice(0, -1)}</div>
      <p className="sub">
        {membro.naipeConfirmado ? '✔ Confirmado pelo regente' : `Sugestão do app · confiança ${Math.round(r.confianca * 100)}%`}
        {r.tipo !== n && ` · tipo de voz: ${NOME_TIPO[r.tipo]}`}
      </p>
      {r.fronteira && (
        <p className="aviso">
          Voz entre {NOME_TIPO[r.tipo].toLowerCase()} e {NOME_TIPO[r.fronteira].toLowerCase()}: pode cantar nos dois, conforme a necessidade do coral.
        </p>
      )}
      <dl className="dados">
        <div>
          <dt>Mais grave</dt>
          <dd>{nomeNota(md.grave)}</dd>
        </div>
        <div>
          <dt>Mais aguda</dt>
          <dd>{nomeNota(md.agudo)}</dd>
        </div>
        <div>
          <dt>Região confortável</dt>
          <dd>{nomeNota(md.centro)}</dd>
        </div>
        <div>
          <dt>Extensão</dt>
          <dd>
            {Math.round(md.extensao)} semitons ({oitavas.toFixed(1).replace('.', ',')} oitava{oitavas >= 1.95 ? 's' : ''})
          </dd>
        </div>
        {!Number.isNaN(md.fala) && (
          <div>
            <dt>Voz falada</dt>
            <dd>{nomeNota(md.fala)}</dd>
          </div>
        )}
      </dl>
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

export default function FichaMembro({ membro, ir, aoSalvar }: { membro: Membro; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const [salvando, setSalvando] = useState(false);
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
                {NOME_NAIPE[n].slice(0, -1)}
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

      {av && (
        <div className="cartao">
          <h3>Último teste de afinação: {av.notaAfinacao}/100</h3>
          {av.dicas.map((d) => (
            <div key={d.titulo} className="dica-cartao">
              <strong>{d.titulo}</strong>
              <p>{d.texto}</p>
              {d.exercicio && (
                <button className="link" onClick={() => ir({ nome: 'exercicios', destaque: d.exercicio })}>
                  ▶ Exercício: {exercicioPorId(d.exercicio)?.nome}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="botoes">
        {membro.resultado && (
          <button className="btn primario" onClick={() => ir({ nome: 'afinacao', id: membro.id })}>
            🎯 Teste de afinação
          </button>
        )}
        <button className="btn" onClick={() => ir({ nome: 'refazer', membro })}>
          🔁 Refazer teste de voz
        </button>
        <button
          className="btn perigo"
          onClick={async () => {
            if (!window.confirm(`Apagar ${membro.nome}?`)) return;
            await removerMembro(membro.id);
            ir({ nome: 'inicio' });
          }}
        >
          Apagar
        </button>
      </div>
    </section>
  );
}
