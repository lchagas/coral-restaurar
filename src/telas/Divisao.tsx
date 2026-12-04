import type { Tela } from '../App';
import { agrupar, NOME_NAIPE, type Membro } from '../features/voz/agrupar';

export default function Divisao({ membros, ir }: { membros: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const { grupos, alertas } = agrupar(membros);
  if (!grupos.length)
    return (
      <section className="cartao">
        <h2>Divisão de vozes</h2>
        <p>Faça o teste de voz de algumas pessoas e a divisão aparece aqui.</p>
      </section>
    );
  const juntar = alertas.filter((a) => a.tipo === 'juntar');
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
          <h3>🤝 Cantam juntos</h3>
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
