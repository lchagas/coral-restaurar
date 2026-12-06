import { useAcesso, usePodeAbrir } from '../lib/acesso';
import { CorrenteDoCoral } from '../componentes/Corrente';
import { INSTRUMENTO } from '../features/voz/simples';
import type { Tela } from '../App';
import { agrupar, naipeDe, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { ehRaro, ehSuper, gruposParecidos, todasAsDuplas, type Dupla } from '../features/voz/matching';

const Bola = ({ m }: { m: Membro }) => (
  <span className={`par-bola ${naipeDe(m) ?? ''}`}>
    <i>{INSTRUMENTO[naipeDe(m)!].icone}</i>
    {m.nome.split(' ')[0]}
  </span>
);

/** Uma dupla: as duas bolinhas, o selo e o porquê em palavras simples. */
function Par({ d }: { d: Dupla }) {
  const sup = ehSuper(d.pontos);
  const raro = ehRaro(d.pontos);
  return (
    <div className={`par-match ${raro ? 'raro' : sup ? 'super' : ''}`}>
      <div className="par-linha">
        <Bola m={d.a} />
        <span className="par-liga">{raro ? '💎' : sup ? '⭐' : '👍'}</span>
        <Bola m={d.b} />
        <span className={raro ? 'selo-raro' : sup ? 'selo-super' : 'pct alto'}>{d.pontos}%</span>
      </div>
      {d.motivos.length > 0 && <small>{d.motivos.join(', ')}</small>}
    </div>
  );
}

export default function Divisao({ membros, ir }: { membros: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const podeAbrir = usePodeAbrir();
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
  const raros = duplas.filter((d) => (d.pontos ?? 0) >= 93);
  const supers = duplas.filter((d) => (d.pontos ?? 0) >= 85 && (d.pontos ?? 0) < 93);
  const matches = duplas.filter((d) => (d.pontos ?? 0) >= 65 && (d.pontos ?? 0) < 85);
  const meu = meuId ? membros.find((m) => m.id === meuId) : undefined;
  const minhas = meu ? duplas.filter((d) => (d.a.id === meuId || d.b.id === meuId) && (d.pontos ?? 0) >= 65) : [];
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

      {raros.length > 0 && (
        <div className="cartao cartao-raro">
          <h3>💎 Match Raro: vozes quase iguais</h3>
          <p className="sub">93% ou mais. É difícil de achar! Lado a lado, as duas viram uma voz só.</p>
          {raros.map((d) => (
            <Par key={`${d.a.id}-${d.b.id}`} d={d} />
          ))}
        </div>
      )}

      <div className="cartao">
        <h3>⭐ Super Match: cantam bem perto</h3>
        <p className="sub">Vozes muito parecidas (de 85% a 92%). Lado a lado, uma segura a outra.</p>
        {supers.length === 0 ? (
          <p className="sub">Ainda nenhum Super Match. Ele aparece quando duas vozes são muito parecidas.</p>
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
        <h3>👍 Match: podem cantar perto</h3>
        <p className="sub">Vozes parecidas (de 65% a 84%). Ficam bem juntas, perto uma da outra.</p>
        {matches.length === 0 ? (
          <p className="sub">Ainda nenhum Match.</p>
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
                    {podeAbrir(m.id) ? (
                      <button className="link-nome" onClick={() => ir({ nome: 'ficha', id: m.id })}>
                        {m.nome}
                      </button>
                    ) : (
                      <strong>{m.nome}</strong>
                    )}
                  </span>
                ))}{' '}
                {g.membros.every((m) => m.genero === 'feminino') ? 'cantam juntas.' : 'cantam juntos.'}
              </p>
              <small>{g.motivo}</small>
            </div>
          ))
        )}
        <p className="rodape-cartao">💎 Match Raro = 93% ou mais · ⭐ Super Match = 85% a 92% · 👍 Match = 65% a 84%. A ❤️ Voz Gêmea (dupla principal de cada um) aparece no Mapa e na corrente. Afinidade = região confortável, extensão, timbre e jeito de sustentar a nota. Toque num nome para ver a ficha.</p>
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
