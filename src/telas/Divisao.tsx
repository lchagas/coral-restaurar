import { useAcesso } from '../lib/acesso';
import { CorrenteDoCoral } from '../componentes/Corrente';
import { INSTRUMENTO } from '../features/voz/simples';
import type { Tela } from '../App';
import { agrupar, naipeDe, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { ehSuper, MATCH, SUPER_MATCH, gruposParecidos, todasAsDuplas, type Dupla } from '../features/voz/matching';

const Bola = ({ m }: { m: Membro }) => (
  <span className={`par-bola ${naipeDe(m) ?? ''}`}>
    <i>{INSTRUMENTO[naipeDe(m)!].icone}</i>
    {m.nome.split(' ')[0]}
  </span>
);

/** Uma dupla: as duas bolinhas, o selo e o porquê em palavras simples. */
function Par({ d }: { d: Dupla }) {
  const sup = ehSuper(d.pontos);
  return (
    <div className={`par-match ${sup ? 'super' : ''}`}>
      <div className="par-linha">
        <Bola m={d.a} />
        <span className="par-liga">{sup ? '⭐' : '👍'}</span>
        <Bola m={d.b} />
        <span className={sup ? 'selo-super' : 'pct alto'}>{d.pontos}%</span>
      </div>
      {d.motivos.length > 0 && <small>{d.motivos.join(', ')}</small>}
    </div>
  );
}

export default function Divisao({ membros, ir }: { membros: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const { meuId } = useAcesso();
  const { grupos, alertas } = agrupar(membros);

  if (!grupos.length)
    return (
      <section className="cartao">
        <h2>Divisão de vozes</h2>
        <p>Faça o teste de voz de algumas pessoas e a divisão aparece aqui.</p>
      </section>
    );
  const parecidos = gruposParecidos(membros);
  const duplas = todasAsDuplas(membros);
  const supers = duplas.filter((d) => (d.pontos ?? 0) >= SUPER_MATCH);
  const matches = duplas.filter((d) => (d.pontos ?? 0) >= MATCH && (d.pontos ?? 0) < SUPER_MATCH);
  const meu = meuId ? membros.find((m) => m.id === meuId) : undefined;
  const minhas = meu ? duplas.filter((d) => (d.a.id === meuId || d.b.id === meuId) && (d.pontos ?? 0) >= MATCH) : [];
  const observacoes = alertas.filter((a) => !a.texto.includes('cantam juntos:'));
  return (
    <section>
      <h2>Match entre as vozes</h2>
      <p className="sub">Quem combina com quem. Para ver o coral montado, abra o mapa.</p>
      <button className="btn primario grande" onClick={() => ir({ nome: 'mapa' })}>
        🗺️ Ver o mapa do coral
      </button>
      {meu && (
        <div className="cartao meus-matches">
          <h3>💖 Seus matches</h3>
          {minhas.length === 0 ? (
            <p className="sub">Ainda ninguém com a voz parecida com a sua. Quando mais pessoas fizerem o teste, seus matches aparecem aqui.</p>
          ) : (
            minhas.map((d) => <Par key={`${d.a.id}-${d.b.id}`} d={d} />)
          )}
        </div>
      )}

      <div className="cartao ordem-palco">
        <h3>🔗 Quem canta grudado em quem</h3>
        <p className="sub">Cada grupo na ordem do palco. Cada pessoa canta grudada em quem está do lado dela.</p>
        <CorrenteDoCoral membros={membros} destaque={meuId} />
      </div>

      <div className="cartao">
        <h3>⭐ Muito parecidas: cantam bem perto</h3>
        <p className="sub">60% ou mais. Lado a lado, uma voz segura a outra.</p>
        {supers.length === 0 ? (
          <p className="sub">Ainda nenhuma dupla aqui. Ela aparece quando duas vozes são muito parecidas.</p>
        ) : (
          <>
            {supers.slice(0, 8).map((d) => (
              <Par key={`${d.a.id}-${d.b.id}`} d={d} />
            ))}
            {supers.length > 8 && (
              <details className="lista-matches">
                <summary>Ver mais {supers.length - 8}</summary>
                {supers.slice(8).map((d) => (
                  <Par key={`${d.a.id}-${d.b.id}`} d={d} />
                ))}
              </details>
            )}
          </>
        )}
      </div>

      <div className="cartao">
        <h3>👍 Combinam: ficam perto</h3>
        <p className="sub">De 40% a 59%. Ficam bem juntas, perto uma da outra.</p>
        {matches.length === 0 ? (
          <p className="sub">Ainda nenhuma dupla aqui.</p>
        ) : (
          <details className="lista-matches">
            <summary>Ver os {matches.length} matches</summary>
            {matches.map((d) => (
              <Par key={`${d.a.id}-${d.b.id}`} d={d} />
            ))}
          </details>
        )}
      </div>

      <div className="cartao">
        <h3>💞 Grupinhos de vozes parecidas</h3>
        {parecidos.length === 0 ? (
          <p className="sub">Ainda não há vozes parecidas o bastante no mesmo naipe. Com mais pessoas testadas, os grupos aparecem aqui.</p>
        ) : (
          parecidos.map((g) => (
            <div key={g.membros.map((m) => m.id).join()} className={`grupo-parecido ${g.naipe} ${ehSuper(g.afinidade) ? 'super' : ''}`}>
              <div className="gp-topo">
                <span className={`etiqueta ${g.naipe}`}>{NOME_NAIPE[g.naipe]}</span>
                {ehSuper(g.afinidade) ? <span className="selo-super">⭐ SUPER MATCH {g.afinidade}%</span> : <span className="pct alto">{g.afinidade}%</span>}
              </div>
              <p className="gp-nomes">
                {g.membros.map((m, i) => (
                  <span key={m.id}>
                    {i > 0 && (i === g.membros.length - 1 ? ' e ' : ', ')}
                    <button className="link-nome" onClick={() => ir({ nome: 'ficha', id: m.id })}>
                      {m.nome}
                    </button>
                  </span>
                ))}{' '}
                {g.membros.every((m) => m.genero === 'feminino') ? 'cantam juntas.' : 'cantam juntos.'}
              </p>
              <small>{g.motivo}</small>
            </div>
          ))
        )}
        <p className="rodape-cartao">❤️ Voz Gêmea = 75% ou mais e uma é a voz mais parecida da outra (aparece no Mapa e na corrente) · ⭐ Muito parecidas = 60% a 74% · 👍 Combinam = 40% a 59% · abaixo de 40% não tem ligação. Afinidade = região confortável, extensão, timbre e jeito de sustentar a nota. Toque num nome para ver a ficha.</p>
      </div>

      {grupos.some((g) => g.subdivisao) && (
        <div className="cartao">
          <h3>Se precisar dividir o naipe (1ª e 2ª voz)</h3>
          {grupos
            .filter((g) => g.subdivisao)
            .map((g) => (
              <p key={g.naipe}>
                <strong>{NOME_NAIPE[g.naipe]}:</strong> 1ª (mais aguda): {g.subdivisao!.primeira.map((m) => m.nome).join(', ')}. 2ª (mais grave):{' '}
                {g.subdivisao!.segunda.map((m) => m.nome).join(', ')}.
              </p>
            ))}
        </div>
      )}

      {observacoes.length > 0 && (
        <div className="cartao">
          <h3>📋 Observações</h3>
          {observacoes.map((a) => (
            <p key={a.texto}>{a.texto}</p>
          ))}
        </div>
      )}
      <p className="rodape-cartao">Toque num nome para ver a ficha com todos os detalhes.</p>
    </section>
  );
}
