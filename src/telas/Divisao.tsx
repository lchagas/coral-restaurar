import type { Tela } from '../App';
import { agrupar, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { gruposParecidos } from '../features/voz/matching';

export default function Divisao({ membros, ir }: { membros: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const { grupos, alertas } = agrupar(membros);
  if (!grupos.length)
    return (
      <section className="cartao">
        <h2>Divisão de vozes</h2>
        <p>Faça o teste de voz de algumas pessoas e a divisão aparece aqui.</p>
      </section>
    );
  const parecidos = gruposParecidos(membros);
  const juntar = alertas.filter((a) => a.tipo === 'juntar' && !a.texto.includes('cantam juntos:'));
  const afastar = alertas.filter((a) => a.tipo === 'afastar');
  const info = alertas.filter((a) => a.tipo === 'info');
  return (
    <section>
      <h2>Divisão de vozes</h2>
      <p className="sub">Como o coro fica de frente para o público, da esquerda para a direita.</p>
      <div className="palco">
        {grupos.map((g) => (
          <div key={g.naipe} className={`coluna ${g.naipe}`}>
            <h3>
              {NOME_NAIPE[g.naipe]} <small>({g.membros.length})</small>
            </h3>
            {g.membros.map((m) => (
              <button key={m.id} className="pessoa" onClick={() => ir({ nome: 'ficha', id: m.id })}>
                {m.nome}
                {m.naipeConfirmado ? ' ✔' : ''}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="cartao destaque-match">
        <h3>💞 Quem canta junto (vozes parecidas)</h3>
        {parecidos.length === 0 ? (
          <p className="sub">Ainda não há vozes parecidas o bastante no mesmo naipe. Com mais pessoas testadas, os grupos aparecem aqui.</p>
        ) : (
          parecidos.map((g) => (
            <div key={g.membros.map((m) => m.id).join()} className={`grupo-parecido ${g.naipe}`}>
              <div className="gp-topo">
                <span className={`etiqueta ${g.naipe}`}>{NOME_NAIPE[g.naipe]}</span>
                <span className="pct alto">{g.afinidade}%</span>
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
        <p className="rodape-cartao">Afinidade = região confortável, extensão, timbre e jeito de sustentar a nota. Toque num nome para ver a ficha.</p>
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

      {juntar.length > 0 && (
        <div className="cartao">
          <h3>🤝 Lado a lado no palco</h3>
          {juntar.map((a) => (
            <p key={a.texto}>{a.texto}</p>
          ))}
        </div>
      )}
      {afastar.length > 0 && (
        <div className="cartao">
          <h3>↔️ Não devem ficar perto</h3>
          {afastar.map((a) => (
            <p key={a.texto}>{a.texto}</p>
          ))}
        </div>
      )}
      {info.length > 0 && (
        <div className="cartao">
          <h3>📋 Observações</h3>
          {info.map((a) => (
            <p key={a.texto}>{a.texto}</p>
          ))}
        </div>
      )}
      <p className="rodape-cartao">Toque num nome para ver a ficha e confirmar ou trocar o naipe.</p>
    </section>
  );
}
