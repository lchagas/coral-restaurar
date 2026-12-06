import { useState } from 'react';
import { naipeDe, NAIPE_SINGULAR, NOME_NAIPE, ORDEM_PALCO, type Membro } from '../features/voz/agrupar';
import { compararVozes, ICONE_NIVEL, nivelMatch } from '../features/voz/matching';
import { ehPrincipal, principaisDoCoral } from '../features/voz/palco';
import { INSTRUMENTO } from '../features/voz/simples';

/** Lista do coral para o membro: todo mundo com a sua voz; tocar abre o cartãozinho (sem ficha completa). */
export default function Pessoas({ membros, eu, aoTocar }: { membros: Membro[]; eu?: Membro; aoTocar: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const sem = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const pr = principaisDoCoral(membros);
  const contagem = ORDEM_PALCO.map((n) => ({ n, q: membros.filter((m) => naipeDe(m) === n).length }));
  const lista = [...membros].filter((m) => sem(m.nome).includes(sem(busca.trim()))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const selo = (m: Membro) => {
    if (!eu?.resultado || m.id === eu.id) return null;
    if (ehPrincipal(pr, eu.id, m.id)) return '❤️';
    const nv = nivelMatch(compararVozes(eu, m)?.pontos);
    return nv ? ICONE_NIVEL[nv] : null;
  };
  return (
    <section>
      <h2>👥 Pessoas do coral</h2>
      <p className="sub">Toque num nome para ver a voz da pessoa e onde ela fica no palco. {eu?.resultado ? 'O símbolo ao lado mostra quem combina com você.' : ''}</p>
      <div className="resumo-naipes">
        {contagem.map(({ n, q }) => (
          <div key={n} className={`chip-naipe ${n}`}>
            <strong>
              {INSTRUMENTO[n].icone} {q}
            </strong>
            <span>{NOME_NAIPE[n]}</span>
          </div>
        ))}
      </div>
      {membros.length > 6 && <input className="busca" placeholder="🔎 Buscar pessoa…" value={busca} onChange={(e) => setBusca(e.target.value)} />}
      <ul className="lista lista-membro">
        {lista.map((m, i) => {
          const n = naipeDe(m);
          const s = selo(m);
          return (
            <li key={m.id} className={m.id === eu?.id ? 'eu-mesmo' : ''} style={{ animation: `surgir .35s ${Math.min(i, 12) * 35}ms both` }}>
              <button className="linha-pessoa" onClick={() => aoTocar(m.id)}>
                <div className={`avatar ${n ?? ''}`}>{n ? INSTRUMENTO[n].icone : m.nome.slice(0, 1).toUpperCase()}</div>
                <div className="info">
                  <strong>{m.id === eu?.id ? `${m.nome} (você)` : m.nome}</strong>
                  <small>{n ? NAIPE_SINGULAR[n] : 'Ainda sem teste'}</small>
                </div>
                {s && <span className="ic-voz">{s}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {eu?.resultado && <p className="sub">❤️ Voz Gêmea · 💎 Match Raro · ⭐ Super Match · 👍 Match · 🎵 Vozes parecidas</p>}
    </section>
  );
}
