import { INSTRUMENTO } from '../features/voz/simples';
import { useMemo, useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, NAIPE_SINGULAR, NOME_NAIPE, ORDEM_PALCO, type Membro } from '../features/voz/agrupar';
import { matchesDe } from '../features/voz/matching';
import { montarMapa, NOME_FORMACAO, type Formacao } from '../features/voz/mapa';
import { frasePar, montarPalco, nivelProximidade } from '../features/voz/palco';

const COR: Record<string, string> = { soprano: 'var(--soprano)', mezzo: 'var(--mezzo)', contralto: 'var(--contralto)', tenor: 'var(--tenor)', baritono: 'var(--baritono)', baixo: 'var(--baixo)' };
const curto = (nome: string) => {
  const p = nome.split(' ')[0]!;
  return p.length > 8 ? `${p.slice(0, 7)}.` : p;
};

export default function Mapa({ membros, ir }: { membros: Membro[]; ir: (t: Tela) => void }) {
  const [formacao, setFormacao] = useState<Formacao>('frente-tras');
  const [sel, setSel] = useState<string | null>(null);
  const mapa = useMemo(() => montarMapa(membros, formacao), [membros, formacao]);
  const palco = useMemo(() => montarPalco(membros), [membros]);

  if (mapa.bolinhas.length === 0)
    return (
      <section className="cartao">
        <h2>🗺️ Mapa do coral</h2>
        <p>Assim que as pessoas fizerem o teste de voz, cada uma vira uma bolinha aqui, perto de quem tem a voz parecida.</p>
      </section>
    );

  const escolhido = membros.find((m) => m.id === sel);
  const ligadas = (id: string) => mapa.ligacoes.filter((l) => l.a.id === id || l.b.id === id);
  const destacadas = sel ? new Set(ligadas(sel).flatMap((l) => [l.a.id, l.b.id])) : null;
  const pos = new Map(mapa.bolinhas.map((b) => [b.membro.id, b]));

  return (
    <section>
      <h2>🗺️ Mapa do coral</h2>
      <p className="sub">Cada bolinha é uma pessoa, na cor do naipe. Vozes parecidas ficam coladas. O mapa se atualiza a cada teste feito.</p>
      <div className="abas-seg">
        {(Object.keys(NOME_FORMACAO) as Formacao[]).map((f) => (
          <button key={f} className={formacao === f ? 'sel' : ''} onClick={() => setFormacao(f)}>
            {NOME_FORMACAO[f]}
          </button>
        ))}
      </div>

      <div className="mapa-concerto">
        <svg viewBox={`-6 -6 ${mapa.largura + 12} ${mapa.altura + 40}`} width="100%" style={{ minWidth: mapa.largura > 380 ? mapa.largura + 12 : undefined }} role="img" aria-label="Mapa do coral">
          <defs>
            <radialGradient id="brilho-bolinha" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x={-6} y={-6} width={mapa.largura + 12} height={mapa.altura + 12} rx={22} className="palco-fundo" />
          {mapa.setores.map((s) => (
            <g key={s.naipe}>
              <rect x={s.x + 3} y={s.y + 3} width={s.w - 6} height={s.h - 6} rx={16} fill={COR[s.naipe]} opacity={0.08} />
              <text x={s.x + s.w / 2} y={s.y + 14} textAnchor="middle" className="setor-nome" fill={COR[s.naipe]}>
                {NOME_NAIPE[s.naipe].toUpperCase()}
              </text>
            </g>
          ))}
          {mapa.ligacoes.map((l) => {
            const a = pos.get(l.a.id)!, b = pos.get(l.b.id)!;
            const apagada = sel && l.a.id !== sel && l.b.id !== sel;
            return (
              <line
                key={`${l.a.id}-${l.b.id}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={`ligacao ${l.super ? 'super' : 'match'}`}
                opacity={apagada ? 0 : 1}
              />
            );
          })}
          {mapa.bolinhas.map((b, i) => {
            const apagada = destacadas && !destacadas.has(b.membro.id) && sel !== b.membro.id;
            return (
              <g
                key={b.membro.id}
                className={`bolinha ${sel === b.membro.id ? 'sel' : ''}`}
                style={{ opacity: apagada ? 0.3 : 1 }}
                transform={`translate(${b.x} ${b.y})`}
                onClick={() => setSel(sel === b.membro.id ? null : b.membro.id)}
              >
                <g className="bolinha-anim" style={{ animationDelay: `${i * 30}ms` }}>
                  <circle r={mapa.raio} fill={COR[b.naipe]} />
                  <circle r={mapa.raio} fill="url(#brilho-bolinha)" />
                  <text textAnchor="middle" dy="0.35em">
                    {curto(b.membro.nome)}
                  </text>
                </g>
              </g>
            );
          })}
          <text x={mapa.largura / 2} y={mapa.altura + 28} textAnchor="middle" className="plateia-svg">
            👀 PLATEIA
          </text>
        </svg>
      </div>

      <div className="legenda-mapa">
        {ORDEM_PALCO.filter((n) => mapa.bolinhas.some((b) => b.naipe === n)).map((n) => (
          <span key={n}>
            <i style={{ background: COR[n] }} />
            {INSTRUMENTO[n].icone} {NOME_NAIPE[n]}
          </span>
        ))}
        <span>
          <b className="traco super" />⭐ Tem que cantar perto
        </span>
        <span>
          <b className="traco match" />👍 Pode cantar perto
        </span>
      </div>

      {escolhido ? (
        <div className="cartao info-bolinha">
          <h3>
            {escolhido.nome} <small>· {NAIPE_SINGULAR[naipeDe(escolhido)!]}</small>
          </h3>
          {matchesDe(escolhido, membros, 0)
            .slice(0, 4)
            .map((m) => {
              const nv = nivelProximidade(m.pontos);
              return (
                <p key={m.b.id} className={`par-mapa ${nv.classe}`}>
                  <span className="par-icone">{nv.icone}</span>
                  <span>
                    <strong>{m.b.nome}</strong> <small>{nv.texto} · {m.pontos}%</small>
                  </span>
                </p>
              );
            })}
          <button className="btn primario" onClick={() => ir({ nome: 'ficha', id: escolhido.id })}>
            👤 Ver ficha
          </button>
        </div>
      ) : (
        <p className="dica">👆 Toque numa bolinha para ver com quem a pessoa canta perto.</p>
      )}

      <div className="cartao destaque-match">
        <h3>🤝 Quem fica perto de quem</h3>
        {palco.vizinhos.length === 0 && <p className="sub">Com 2 ou mais pessoas no mesmo naipe, as duplas aparecem aqui.</p>}
        {ORDEM_PALCO.map((n) => {
          const vs = palco.vizinhos.filter((v) => naipeDe(v.a) === n);
          if (!vs.length) return null;
          return (
            <div key={n} className="bloco-vizinhos">
              <span className={`etiqueta ${n}`}>{NOME_NAIPE[n]}</span>
              {vs.map((v) => (
                <div key={`${v.a.id}-${v.b.id}`} className={`par-mapa ${v.nivel.classe}`}>
                  <span className="par-icone">{v.nivel.icone}</span>
                  <div>
                    <strong>{frasePar(v)}</strong>
                    <small>
                      {v.nivel.classe === 'tem' ? `Super Match ${v.pontos}%` : v.nivel.classe === 'pode' ? `Match ${v.pontos}%` : `${v.pontos}%: as vozes mais próximas que o naipe tem`}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
        <p className="rodape-cartao">⭐ Têm que cantar juntos = Super Match (85% ou mais), vozes quase iguais. 👍 Podem ficar próximos = Match (65% ou mais).</p>
      </div>
    </section>
  );
}
