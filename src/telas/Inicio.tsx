import type { Tela } from '../App';
import { naipeDe, NOME_NAIPE, ORDEM_PALCO, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO } from '../features/voz/classificar';

export default function Inicio({ membros, ir }: { membros: Membro[]; ir: (t: Tela) => void }) {
  const contagem = ORDEM_PALCO.map((n) => ({ n, q: membros.filter((m) => naipeDe(m) === n).length }));
  const ordenados = [...membros].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return (
    <section>
      <div className="hero">
        <h2>Olá, regente! 🎶</h2>
        <p>
          {membros.length === 0
            ? 'Comece cadastrando a primeira pessoa e fazendo o teste de voz.'
            : `${membros.length} ${membros.length === 1 ? 'pessoa testada' : 'pessoas testadas'}.`}
        </p>
        <button className="btn primario grande" onClick={() => ir({ nome: 'novo' })}>
          🎙️ Testar nova pessoa
        </button>
      </div>

      {membros.length > 0 && (
        <div className="resumo-naipes">
          {contagem.map(({ n, q }) => (
            <div key={n} className={`chip-naipe ${n}`}>
              <strong>{q}</strong>
              <span>{NOME_NAIPE[n]}</span>
            </div>
          ))}
        </div>
      )}

      <ul className="lista">
        {ordenados.map((m) => {
          const n = naipeDe(m);
          return (
            <li key={m.id} onClick={() => ir({ nome: 'ficha', id: m.id })}>
              <div className={`avatar ${n ?? ''}`}>{m.nome.slice(0, 1).toUpperCase()}</div>
              <div className="info">
                <strong>{m.nome}</strong>
                <small>
                  {n ? NOME_NAIPE[n].slice(0, -1) : 'Sem teste'}
                  {m.resultado && m.resultado.tipo !== n ? ` · ${NOME_TIPO[m.resultado.tipo]}` : ''}
                  {m.naipeConfirmado ? ' · ✔ confirmado' : m.resultado ? ' · sugestão' : ''}
                </small>
              </div>
              {m.notaAfinacao !== undefined && <span className="nota-afin">{m.notaAfinacao}</span>}
              <span className="seta">›</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
