import { usePodeAbrir } from '../lib/acesso';
import type { Tela } from '../App';
import { agrupar, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { ehSuper, gruposParecidos, todasAsDuplas } from '../features/voz/matching';

export default function Divisao({ membros, ir }: { membros: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const podeAbrir = usePodeAbrir();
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
  const mesmas = duplas.filter((d) => d.pontos !== null).slice(0, 12);
  const diferentes = duplas.filter((d) => d.pontos === null);
  const observacoes = alertas.filter((a) => !a.texto.includes('cantam juntos:'));
  return (
    <section>
      <h2>Match entre as vozes</h2>
      <p className="sub">Quem combina com quem. Para ver o coral montado, abra o mapa.</p>
      <button className="btn primario grande" onClick={() => ir({ nome: 'mapa' })}>
        🗺️ Ver o mapa do coral
      </button>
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
        <p className="rodape-cartao">⭐ Super Match = 85% ou mais: vozes quase iguais, ideais para cantar lado a lado. Afinidade = região confortável, extensão, timbre e jeito de sustentar a nota. Toque num nome para ver a ficha.</p>
      </div>

      <div className="cartao">
        <h3>👥 Match entre as pessoas</h3>
        {duplas.length === 0 && <p className="sub">Teste pelo menos 2 pessoas para ver o match.</p>}
        {mesmas.map((d) => (
          <div key={`${d.a.id}-${d.b.id}`} className={`dupla ${ehSuper(d.pontos) ? 'super' : ''}`}>
            <div className="dupla-topo">
              <strong>
                {d.a.nome} + {d.b.nome}
              </strong>
              {ehSuper(d.pontos) ? <span className="selo-super">⭐ {d.pontos}%</span> : <span className={`pct ${d.pontos! >= 75 ? 'alto' : ''}`}>{d.pontos}%</span>}
            </div>
            <small>
              {d.rotulo}
              {d.motivos.length ? `: ${d.motivos.join(', ')}` : ''}.
            </small>
          </div>
        ))}
        {diferentes.length > 0 && (
          <details className="duplas-dif">
            <summary>
              {diferentes.length} {diferentes.length === 1 ? 'dupla' : 'duplas'} de naipes diferentes (não cantam a mesma linha)
            </summary>
            {diferentes.map((d) => (
              <p key={`${d.a.id}-${d.b.id}`}>{d.motivos[0]}</p>
            ))}
          </details>
        )}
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
