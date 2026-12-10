import { useAcesso, usePodeAbrir } from '../lib/acesso';
import { fraseLugar, INSTRUMENTO } from '../features/voz/simples';
import { CorrenteDoCoral } from '../componentes/Corrente';
import { AjustarOrdem } from '../componentes/AjustarOrdem';
import { useEffect, useMemo, useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, NAIPE_SINGULAR, NOME_NAIPE, ORDEM_PALCO, type Membro } from '../features/voz/agrupar';
import { matchesDe } from '../features/voz/matching';
import { montarMapa, NOME_FORMACAO, type Formacao } from '../features/voz/mapa';
import { lugarNaFila, nivelProximidade } from '../features/voz/palco';

const COR: Record<string, string> = { soprano: 'var(--soprano)', mezzo: 'var(--mezzo)', contralto: 'var(--contralto)', tenor: 'var(--tenor)', baritono: 'var(--baritono)', baixo: 'var(--baixo)' };
const curto = (nome: string) => {
  const p = nome.split(' ')[0]!;
  return p.length > 8 ? `${p.slice(0, 7)}.` : p;
};

export default function Mapa({ membros, ir, aoSalvar }: { membros: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const [formacao, setFormacao] = useState<Formacao>('frente-tras');
  const podeAbrir = usePodeAbrir();
  const { meuId, regente } = useAcesso();
  const [ajustando, setAjustando] = useState(false);
  const temAjuste = membros.some((m) => m.posFila !== undefined);
  const [sel, setSel] = useState<string | null>(meuId ?? null);
  const mapa = useMemo(() => montarMapa(membros, formacao), [membros, formacao]);
  // tela cheia: palco montado deitado (largo), como se olha o celular na horizontal
  const mapaLargo = useMemo(() => montarMapa(membros, formacao, true), [membros, formacao]);
  const [cheia, setCheia] = useState(false);
  const [caixa, setCaixa] = useState({ w: 360, h: 600 });
  const [palcoEl, setPalcoEl] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!palcoEl) return;
    const medir = () => setCaixa({ w: palcoEl.clientWidth - 12, h: palcoEl.clientHeight - 12 });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(palcoEl);
    return () => ro.disconnect();
  }, [palcoEl]);
  const [zoom, setZoom] = useState(1);
  function abrirCheia() {
    setSel(null);
    setZoom(1);
    setCheia(true);
    // no Android dá para esconder até a barra do navegador; onde não der, a tela cheia do app já basta
    // e, onde o celular deixa (Android), já vira a tela na horizontal; no iPhone o desenho gira sozinho
    const tela = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    document.documentElement
      .requestFullscreen?.()
      .then(() => tela.lock?.('landscape'))
      .catch(() => {});
  }
  function fecharCheia() {
    setCheia(false);
    try {
      screen.orientation?.unlock?.();
    } catch {
      /* nem todo celular deixa */
    }
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }
  useEffect(() => {
    if (!cheia) return;
    const sair = () => {
      if (!document.fullscreenElement) setCheia(false); // botão voltar do Android sai da tela cheia
    };
    document.addEventListener('fullscreenchange', sair);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('fullscreenchange', sair);
      document.body.style.overflow = '';
    };
  }, [cheia]);

  if (mapa.bolinhas.length === 0)
    return (
      <section className="cartao">
        <h2>🗺️ Mapa do coral</h2>
        <p>Assim que as pessoas fizerem o teste de voz, cada uma vira uma bolinha aqui, perto de quem tem a voz parecida.</p>
      </section>
    );

  const escolhido = membros.find((m) => m.id === sel);
  const ligadas = (id: string) => mapa.ligacoes.filter((l) => l.a.id === id || l.b.id === id);
  const lugarSel = escolhido ? lugarNaFila(membros, escolhido) : null;
  const destacadas = sel ? new Set([...ligadas(sel).flatMap((l) => [l.a.id, l.b.id]), lugarSel?.antes?.id, lugarSel?.depois?.id]) : null;
  const ordemFila = new Map(mapa.filas.flat().map((id, i) => [id, i]));
  const meio = mapa.bolinhas.filter((b) => b.naipe === 'mezzo' || b.naipe === 'baritono').sort((a, b) => ordemFila.get(a.membro.id)! - ordemFila.get(b.membro.id)!);

  const palco = (cheia: boolean, m: typeof mapa = mapa) => {
    const ps = new Map(m.bolinhas.map((b) => [b.membro.id, b]));
    // tela cheia: o palco inteiro cabe na tela (largura e altura); o zoom aumenta a partir daí
    // ligação reta entre vizinhos; se a reta passar por trás de outra pessoa, vira um arco por cima,
    // assim nenhuma linha fica escondida e cada % fica no seu lugar
    const curva = (p: { x: number; y: number }, q: { x: number; y: number }) => {
      const [a, b] = p.x < q.x || (p.x === q.x && p.y < q.y) ? [p, q] : [q, p];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const bate = m.bolinhas.some((o) => {
        if ((o.x === a.x && o.y === a.y) || (o.x === b.x && o.y === b.y)) return false;
        const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.y - a.y) * dy) / (d * d)));
        return Math.hypot(a.x + dx * t - o.x, a.y + dy * t - o.y) < m.raio + 4;
      });
      const mx0 = (a.x + b.x) / 2, my0 = (a.y + b.y) / 2;
      if (!bate) return { d: `M${a.x} ${a.y}L${b.x} ${b.y}`, mx: mx0, my: my0 };
      const h = m.raio * 3.4; // altura do arco
      const cx = mx0 + (dy / d) * h, cy = my0 - (dx / d) * h;
      // a % fica um pouco além do topo do arco, longe dos nomes
      return { d: `M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`, mx: (mx0 + cx) / 2 + (dy / d) * 9, my: (my0 + cy) / 2 - (dx / d) * 9 };
    };
    const rotulos = m.ligacoes.map((l) => {
        const a = ps.get(l.a.id)!, b = ps.get(l.b.id)!;
        const minha = sel && (l.a.id === sel || l.b.id === sel);
        if (sel && !minha) return null;
        if (!cheia && !l.principal && !l.super && !minha) return null;
        const comPct = minha || (cheia && !sel); // em tela cheia, todas as ligações mostram a %
        const ic = l.principal ? '❤️' : l.super ? '⭐' : '';
        const { mx, my } = curva(a, b);
        return (
          <g key={`r-${l.a.id}-${l.b.id}`} className="rotulo-ligacao" transform={`translate(${mx} ${my})`} pointerEvents="none">
            {comPct && cheia ? (
              // tela cheia: só a % em negrito em cima da linha, sem bolinha em volta
              <text textAnchor="middle" dy="0.35em" className={`pct-livre p-${l.principal ? 'principal' : l.nivel}`}>
                {l.pontos}%
              </text>
            ) : comPct ? (
              <>
                <rect x={cheia && !minha ? -16 : -22} y={-9} width={cheia && !minha ? 32 : 44} height={18} rx={9} className={l.principal ? 'r-principal' : `r-${l.nivel}`} />
                <text textAnchor="middle" dy="0.35em">
                  {cheia && !minha ? '' : ic}
                  {l.pontos}%
                </text>
              </>
            ) : (
              <text textAnchor="middle" dy="0.36em" className={l.principal ? 'estrela-lig' : 'estrela-ouro'}>
                {ic}
              </text>
            )}
          </g>
        );
      });
    const escala = Math.max(0.2, Math.min(caixa.w / (m.largura + 12), caixa.h / (m.altura + 46)));
    return (
    <svg className={cheia ? 'svg-cheia' : undefined} viewBox={`-6 -6 ${m.largura + 12} ${m.altura + 40}`} width={cheia ? (m.largura + 12) * escala * zoom : '100%'} height={cheia ? (m.altura + 46) * escala * zoom : undefined} style={cheia ? undefined : { minWidth: m.largura > 380 ? m.largura + 12 : undefined }} role="img" aria-label="Mapa do coral">
      <defs>
        <radialGradient id="brilho-bolinha" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={-6} y={-6} width={m.largura + 12} height={m.altura + 12} rx={22} className="palco-fundo" />
      {m.setores.map((s) => (
        <g key={s.naipe}>
          <rect x={s.x + 3} y={s.y + 3} width={s.w - 6} height={s.h - 6} rx={16} fill={COR[s.naipe]} opacity={0.08} />
          <text x={s.x + s.w / 2} y={s.y + 14} textAnchor="middle" className="setor-nome" fill={COR[s.naipe]}>
            {NOME_NAIPE[s.naipe].toUpperCase()}
            {s.colados ? ` + ${INSTRUMENTO[s.colados].icone}` : ''}
          </text>
        </g>
      ))}
      {!cheia && m.filas.map((f, k) => ( /* tela cheia: só as ligações de voz, sem a linha da fila */
        <polyline
          key={`fila-${k}`}
          className="fila-palco"
          points={f.map((id) => `${ps.get(id)!.x},${ps.get(id)!.y}`).join(' ')}
          opacity={sel ? 0 : 1}
        />
      ))}
      {m.ligacoes.map((l, i) => {
        const a = ps.get(l.a.id)!, b = ps.get(l.b.id)!;
        const apagada = sel && l.a.id !== sel && l.b.id !== sel;
        return (
          <path
            key={`${l.a.id}-${l.b.id}`}
            d={curva(a, b).d}
            fill="none"
            className={`ligacao ${l.principal ? 'principal' : l.nivel}`}
            opacity={apagada ? 0 : 1}
            pathLength={1}
            style={{ animationDelay: `${300 + i * 12}ms` }}
          />
        );
      })}
      {!cheia && rotulos}
      {m.bolinhas.map((b, i) => {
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
              <circle r={m.raio} fill={COR[b.naipe]} />
              <circle r={m.raio} fill="url(#brilho-bolinha)" />
              <text textAnchor="middle" dy="0.35em">
                {curto(b.membro.nome)}
              </text>
            </g>
          </g>
        );
      })}
      {cheia && rotulos /* tela cheia: a % fica por cima de tudo, sempre legível */}
      <text x={m.largura / 2} y={m.altura + 28} textAnchor="middle" className="plateia-svg">
        👀 PLATEIA
      </text>
    </svg>
    );
  };

  return (
    <section>
      <h2>🗺️ Mapa do coral</h2>
      <p className="sub">Cada bolinha é uma pessoa, na cor da sua voz. Os grupos vão do mais agudo (esquerda) ao mais grave (direita), e dentro de cada grupo as vozes parecidas ficam lado a lado. Siga a linha pontilhada: é a ordem certinha de quem fica do lado de quem.</p>
      <div className="abas-seg abas-mapa">
        {(Object.keys(NOME_FORMACAO) as Formacao[]).map((f) => (
          <button key={f} className={formacao === f ? 'sel' : ''} onClick={() => setFormacao(f)}>
            {NOME_FORMACAO[f]}
          </button>
        ))}
        <button className="aba-cheia" onClick={() => abrirCheia()}>⛶ Tela cheia</button>
      </div>

      {regente && (
        <button className="btn ajustar-ordem-btn" onClick={() => setAjustando(true)}>
          ✋ Ajustar a ordem da fila{temAjuste ? ' · ✔ ajustada no ensaio' : ''}
        </button>
      )}
      {ajustando && <AjustarOrdem membros={membros} aoFechar={() => setAjustando(false)} aoSalvar={aoSalvar} />}
      <div className="mapa-concerto">
        {palco(false)}
      </div>
      {cheia && (
        <div className="mapa-cheio" role="dialog" aria-modal="true" aria-label="Mapa em tela cheia">
          <div className="mc-topo">
            <strong>🗺️ Palco do coral</strong>
            <div className="mc-zoom">
              <button aria-label="Diminuir" disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom - 0.5))}>−</button>
              <span>{Math.round(zoom * 100)}%</span>
              <button aria-label="Aumentar" disabled={zoom >= 3} onClick={() => setZoom(Math.min(3, zoom + 0.5))}>+</button>
            </div>
            <button className="mc-fechar" onClick={fecharCheia}>✕</button>
          </div>
          <div className="mc-palco" ref={setPalcoEl}>{palco(true, mapaLargo)}</div>
        </div>
      )}

      <div className="legenda-mapa">
        {ORDEM_PALCO.filter((n) => mapa.bolinhas.some((b) => b.naipe === n)).map((n) => (
          <span key={n}>
            <i style={{ background: COR[n] }} />
            {INSTRUMENTO[n].icone} {NOME_NAIPE[n]}
          </span>
        ))}
      </div>
      <div className="como-ler">
        <p className="como-ler-titulo">Do mais forte para o mais fraco:</p>
        <p>
          <b className="traco principal" /> <strong>❤️ Voz Gêmea</strong> (vermelha grossa): 75% ou mais, e uma é a voz mais parecida da outra (só uma por pessoa). Não podem cantar separadas de jeito nenhum!
        </p>
        <p>
          <b className="traco super" /> <strong>⭐ Muito parecidas</strong> (dourada grossa): 60% a 74%. Cantam bem perto.
        </p>
        <p>
          <b className="traco match" /> <strong>👍 Combinam</strong> (verde): 40% a 59%. Ficam perto.
        </p>
        <details className="como-calcula">
          <summary>🧮 Como a % é calculada?</summary>
          <p>O app compara as gravações das duas pessoas (só da mesma voz ou de vozes vizinhas):</p>
          <ul>
            <li><strong>40%</strong> · onde a voz fica confortável (a "casa" da voz)</li>
            <li><strong>20%</strong> · até onde sobe e desce</li>
            <li><strong>20%</strong> · o som da voz (mais aveludado ou mais brilhante)</li>
            <li><strong>10%</strong> · o jeito de segurar a nota (reta ou com vibrato)</li>
            <li><strong>10%</strong> · a voz falada</li>
          </ul>
          <p>Abaixo de 40%, as vozes são diferentes: não aparece ligação. A ❤️ Voz Gêmea precisa ser recíproca: se a sua voz mais parecida é a Maria, mas a da Maria é outra pessoa, vocês aparecem como ⭐ Muito parecidas. No mapa, cada pessoa tem uma linha só: até a voz mais parecida com a dela. Quem não combina com ninguém fica sem linha. Toque numa bolinha para ver as %.</p>
        </details>
        <p>
          <b className="traco fila" /> <strong>Fila:</strong> a ordem de quem fica do lado de quem no palco.
        </p>
      </div>

      <div className="cartao ordem-palco">
        <h3>🔗 Quem canta grudado em quem</h3>
        <p className="sub">Cada grupo na ordem do palco, da esquerda para a direita (olhando da plateia). Cada pessoa canta grudada em quem está do lado dela.</p>
        <CorrenteDoCoral membros={membros} destaque={meuId} aoTocar={(id) => setSel(id)} />
        {meio.length > 0 && (
          <div className="vozes-meio">
            <h4>🎸🎹 Barítonos e mezzos: de que lado ficam</h4>
            <p className="sub">Ficam entre os dois grupos vizinhos, mais perto do grupo com a voz mais parecida.</p>
            {meio.map((b) => {
              const l = lugarNaFila(membros, b.membro);
              const lado = b.membro.resultado!.naipe;
              const art = lado === 'soprano' || lado === 'contralto' ? 'das' : 'dos';
              const viz = [l?.antes, l?.depois].filter((x): x is Membro => !!x).map((x) => curto(x.nome));
              return (
                <p key={b.membro.id}>
                  <strong>
                    {INSTRUMENTO[b.naipe].icone} {b.membro.nome}
                  </strong>{' '}
                  → {l?.colado ? `colad${b.naipe === 'mezzo' ? 'a' : 'o'} ${art === 'das' ? 'nas' : 'nos'}` : `do lado ${art}`} {NOME_NAIPE[lado]} {INSTRUMENTO[lado].icone}
                  {viz.length ? <small> · entre {viz.join(' e ')}</small> : null}
                </p>
              );
            })}
          </div>
        )}
      </div>


      {escolhido ? (
        <div className="cartao info-bolinha">
          <h3>
            {escolhido.nome} <small>· {NAIPE_SINGULAR[naipeDe(escolhido)!]}</small>
          </h3>
          {fraseLugar(escolhido, membros) && (
            <div className="seu-lugar">
              <strong>
                <span className="estrela-vermelha">📍</span> {fraseLugar(escolhido, membros)!.titulo}
              </strong>
              <span>{fraseLugar(escolhido, membros)!.lado}</span>
              {fraseLugar(escolhido, membros)!.outro && <span>{fraseLugar(escolhido, membros)!.outro}</span>}
            </div>
          )}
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
            {podeAbrir(escolhido.id) ? '👤 Ver ficha' : `🎤 Ver a voz de ${escolhido.nome.split(' ')[0]}`}
          </button>
        </div>
      ) : (
        <p className="dica">👆 Toque numa bolinha para ver com quem a pessoa canta perto.</p>
      )}

    </section>
  );
}
