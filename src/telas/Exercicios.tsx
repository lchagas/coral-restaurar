import { useEffect, useRef, useState } from 'react';
import { Silabas } from '../componentes/Silabas';
import { NOME_NAIPE, ORDEM_PALCO } from '../features/voz/agrupar';
import type { TipoVoz as Naipe } from '../features/voz/classificar';
import { ANTES_DE_CANTAR, COMIDA_AMIGA, DIA_DA_APRESENTACAO, GRIPADO, MITOS, NO_DIA_A_DIA, type Cuidado } from '../features/voz/cuidados';
import { AQUECIMENTO_RAPIDO, BASE_NAIPE, CANTA_DEPOIS, EXERCICIOS, exercicioPorId, GRUPOS, SILABA, type Exercicio } from '../features/voz/exercicios';
import { tocarAcorde, tocarSequencia } from '../features/voz/som';

/** Um desenho para cada exercício: ajuda a achar e lembrar. */
const ICONE: Record<string, string> = {
  alongar: '🙆', bocejo: '🥱', respiracao: '🎈', cachorrinho: '🐶', vela: '🕯️', 'messa-di-voce': '📈', humming: '🐝',
  'vibrar-labios': '🛵', lingua: '👅', sirene: '🚑', canudo: '🥤', mastigar: '🍬', 'escala-3': '🪜', escala: '🪜',
  'nota-longa': '➖', ataque: '🎯', arpejo: '🎼', unissono: '🤝', acorde: '🎹', caretas: '🦁', postura: '🧍',
  'flor-vela': '🌸', 'livro-barriga': '📖', 'contar-folego': '🔢', 'ss-zz': '🐍', risada: '🎅', sino: '🔔',
  vogais: '🅰️', cavalinho: '🐴', 'trava-lingua': '🐭', 'boca-exagerada': '👄', 'pa-ta-ca': '🥁', eco: '⛰️',
  'escala-desce': '⬇️', 'escala-8': '🎢', 'ouvir-vizinho': '👂', 'respirar-juntos': '🫁',
};
const iconeDe = (e: Exercicio) => ICONE[e.id] ?? '🎵';

/** "Fiz!": guarda no aparelho quais exercícios a pessoa fez em cada dia (nada vai para a internet). */
const CHAVE_FEITOS = 'coral:feitos';
const hojeStr = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function lerFeitos(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_FEITOS) ?? '{}') as Record<string, string[]>;
  } catch {
    return {};
  }
}
function sequencia(f: Record<string, string[]>): number {
  const d = new Date();
  if (!f[hojeStr(d)]?.length) d.setDate(d.getDate() - 1); // ainda dá tempo de fazer hoje
  let n = 0;
  while (f[hojeStr(d)]?.length) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export default function Exercicios({ destaque, voz }: { destaque?: string; voz?: Naipe }) {
  const [naipe, setNaipe] = useState<Naipe>(voz ?? 'soprano');
  const [aba, setAba] = useState<'exercicios' | 'cuidados'>('exercicios');
  const [tocando, setTocando] = useState<string | null>(null);
  /** O que a pessoa faz AGORA enquanto o app toca (para fazer sozinha, sem dúvida). */
  const [deixa, setDeixa] = useState<'cante' | 'respire' | 'escute' | 'suaVez' | null>(null);
  const [aberto, setAberto] = useState<string | null>(destaque ?? null);
  const [filtro, setFiltro] = useState<string>('todos');
  const [guiado, setGuiado] = useState<number | null>(null);
  const [feitos, setFeitos] = useState(lerFeitos);
  const [acabou, setAcabou] = useState<string | null>(null);
  const hoje = feitos[hojeStr()] ?? [];
  const seq = sequencia(feitos);
  function marcar(ids: string[]) {
    const f = { ...lerFeitos() };
    const dia = new Set(f[hojeStr()] ?? []);
    ids.forEach((i) => dia.add(i));
    f[hojeStr()] = [...dia];
    // guarda só as últimas 8 semanas
    const limite = new Date();
    limite.setDate(limite.getDate() - 56);
    for (const k of Object.keys(f)) {
      const [a, m, d] = k.split('-').map(Number);
      if (new Date(a!, m! - 1, d!) < limite) delete f[k];
    }
    localStorage.setItem(CHAVE_FEITOS, JSON.stringify(f));
    setFeitos(f);
  }
  const doDia = EXERCICIOS[Math.floor(Date.now() / 86400000) % EXERCICIOS.length]!;
  const parar = useRef(false);
  const refDestaque = useRef<HTMLDivElement>(null);
  useEffect(() => refDestaque.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), []);

  async function tocar(e: Exercicio) {
    parar.current = false;
    setTocando(e.id);
    if (e.id === 'acorde') {
      for (const acorde of [[48, 55, 64, 72], [53, 57, 65, 72], [55, 59, 62, 71], [48, 55, 64, 72]]) {
        if (parar.current) break;
        await tocarAcorde(acorde, 2.2);
      }
    } else {
      const base = BASE_NAIPE[naipe];
      const depois = CANTA_DEPOIS.has(e.id);
      for (let r = 0; r < e.repeticoes && !parar.current; r++) {
        const notas = e.padrao.map((d) => base + r + d);
        setDeixa(depois ? 'escute' : 'cante');
        await tocarSequencia(notas, e.padrao.length === 1 ? 2.5 : 0.5);
        setDeixa(depois ? 'suaVez' : 'respire');
        await new Promise((res) => setTimeout(res, depois ? 2200 : 900)); // respira (no eco, é a vez da pessoa)
      }
    }
    setDeixa(null);
    setTocando(null);
  }

  const corpo = (e: Exercicio) => (
    <>
      <p className="objetivo">🎯 {e.objetivo}</p>
      <ol className="passos">
        {e.passos.map((p) => (
          <li key={p}>
            <Silabas texto={p} />
          </li>
        ))}
      </ol>
      <p className="certo">✅ Está dando certo quando {e.certo.charAt(0).toLowerCase() + e.certo.slice(1)}</p>
      {(e.padrao.length > 0 || e.id === 'acorde') &&
        (tocando === e.id ? (
          <>
            {deixa && (
              <div className={`deixa ${deixa}`} aria-live="polite">
                {deixa === 'cante' || deixa === 'suaVez' ? (
                  <>
                    {deixa === 'cante' ? '🎤 Cante junto: ' : '🎤 Sua vez: '}
                    <b className="silaba">{(SILABA[e.id] ?? 'lá').toUpperCase()}</b>
                  </>
                ) : deixa === 'escute' ? (
                  '👂 Escute…'
                ) : (
                  '😮‍💨 Respire…'
                )}
              </div>
            )}
            <button className="btn gravando" onClick={() => (parar.current = true)}>
              ⏹ Parar
            </button>
          </>
        ) : (
          <button className="btn primario" disabled={!!tocando} onClick={() => void tocar(e)}>
            ▶ Tocar {e.id === 'acorde' ? 'os acordes' : `as notas (${e.repeticoes} vezes, cada vez um pouquinho mais alto)`}
          </button>
        ))}
    </>
  );

  const selos = (e: Exercicio) => (
    <span className="ex-selos">
      <span>⏱ {e.minutos ?? 2} min</span>
      <span className={e.nivel === 'medio' ? 'medio' : 'facil'}>{e.nivel === 'medio' ? '🟡 Já pegou o jeito' : '🟢 Fácil'}</span>
      {e.padrao.length > 0 && <span>🔊 com som</span>}
    </span>
  );

  const botaoFiz = (e: Exercicio) =>
    hoje.includes(e.id) ? (
      <p className={`fiz-ok ${acabou === e.id ? 'agora' : ''}`}>🌟 Feito hoje! Sua voz agradece.</p>
    ) : (
      <button className="btn fiz" onClick={() => { parar.current = true; marcar([e.id]); setAcabou(e.id); }}>
        ✓ Fiz!
      </button>
    );

  const cartao = (e: Exercicio) => {
    const ab = aberto === e.id;
    const feito = hoje.includes(e.id);
    return (
      <div key={e.id} id={`ex-${e.id}`} ref={e.id === destaque ? refDestaque : undefined} className={`cartao exercicio ${e.id === destaque ? 'destaque' : ''} ${ab ? 'aberto' : ''} ${feito ? 'feito' : ''}`}>
        <button className="ex-topo" onClick={() => setAberto(ab ? null : e.id)}>
          <span className="ex-icone" aria-hidden>{feito ? '✅' : iconeDe(e)}</span>
          <span className="ex-nome">
            <strong>{e.nome}</strong>
            {selos(e)}
          </span>
          <span className="ex-seta">{ab ? '▲' : '▼'}</span>
        </button>
        {ab && (
          <div className="ex-corpo">
            {corpo(e)}
            {botaoFiz(e)}
          </div>
        )}
      </div>
    );
  };

  const passosGuiado = AQUECIMENTO_RAPIDO.map((id) => exercicioPorId(id)!).filter(Boolean);

  return (
    <section>
      <h2>Exercícios e cuidados</h2>
      <div className="abas-seg">
        <button className={aba === 'exercicios' ? 'sel' : ''} onClick={() => setAba('exercicios')}>
          🎵 Exercícios
        </button>
        <button className={aba === 'cuidados' ? 'sel' : ''} onClick={() => setAba('cuidados')}>
          🍎 Alimentação e cuidados
        </button>
      </div>

      {aba === 'exercicios' ? (
        <>
          <div className="ex-placar">
            <div>
              <b className={seq > 0 ? 'fogo' : ''}>🔥 {seq}</b>
              <small>{seq === 1 ? 'dia seguido' : 'dias seguidos'}</small>
            </div>
            <div>
              <b>✅ {hoje.length}</b>
              <small>{hoje.length === 1 ? 'feito hoje' : 'feitos hoje'}</small>
            </div>
            <div>
              <b>🎵 {EXERCICIOS.length}</b>
              <small>exercícios</small>
            </div>
          </div>
          <p className="sub">
            {seq >= 3
              ? `Que firmeza! ${seq} dias seguidos cuidando da voz. 💪`
              : hoje.length
                ? 'Muito bem! Cada exercício conta. Volte amanhã para manter o fogo aceso 🔥'
                : 'Uns minutinhos por dia já fazem diferença. Toque em um exercício, faça e marque "Fiz!".'}
          </p>
          <button className="cartao ex-do-dia" onClick={() => { setFiltro('todos'); setAberto(doDia.id); setTimeout(() => document.getElementById(`ex-${doDia.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}>
            <span className="ex-do-dia-icone">{iconeDe(doDia)}</span>
            <span>
              <small>✨ Exercício do dia</small>
              <strong>{doDia.nome}</strong>
              <em>{doDia.objetivo}</em>
            </span>
          </button>
          <p className="sub">Escolha a sua voz: o app toca as notas na altura certa para você.</p>
          <div className="opcoes quatro">
            {ORDEM_PALCO.map((n) => (
              <button key={n} className={`opcao ${n} ${naipe === n ? 'sel' : ''}`} onClick={() => setNaipe(n)}>
                {NOME_NAIPE[n]}
              </button>
            ))}
          </div>
          {guiado === null ? (
            <div className="cartao aquec-rapido">
              <h3>⚡ Aquecimento rápido (5 minutos)</h3>
              <p className="sub">{passosGuiado.length} exercícios, um de cada vez. Faça antes de todo ensaio ou apresentação.</p>
              <button className="btn primario grande" onClick={() => setGuiado(0)}>
                ▶ Começar o aquecimento
              </button>
            </div>
          ) : guiado < passosGuiado.length ? (
            <div className="cartao aquec-guiado">
              <div className="guiado-topo">
                <span>
                  Passo {guiado + 1} de {passosGuiado.length}
                </span>
                <button className="link" onClick={() => setGuiado(null)}>
                  Sair
                </button>
              </div>
              <div className="guiado-barra">
                <i style={{ width: `${((guiado + 1) / passosGuiado.length) * 100}%` }} />
              </div>
              <h3 key={guiado} className="guiado-titulo">
                <span className="ex-do-dia-icone">{iconeDe(passosGuiado[guiado]!)}</span> {passosGuiado[guiado]!.nome}
              </h3>
              {corpo(passosGuiado[guiado]!)}
              <div className="guiado-botoes">
                {guiado > 0 && (
                  <button className="btn" onClick={() => setGuiado(guiado - 1)}>
                    ‹ Voltar
                  </button>
                )}
                <button className="btn primario" onClick={() => { parar.current = true; if (guiado + 1 === passosGuiado.length) marcar(passosGuiado.map((x) => x.id)); setGuiado(guiado + 1); }}>
                  {guiado + 1 === passosGuiado.length ? 'Terminar ✓' : 'Próximo ›'}
                </button>
              </div>
            </div>
          ) : (
            <div className="cartao aquec-fim">
              <p className="fim-emoji">🎉</p>
              <h3>Voz aquecida!</h3>
              <p className="sub">Agora sim: pronto para cantar. Bom ensaio!{seq > 1 ? ` 🔥 ${seq} dias seguidos!` : ''}</p>
              <button className="btn" onClick={() => setGuiado(null)}>
                Fechar
              </button>
            </div>
          )}
          <div className="filtros">
            {[{ id: 'todos', nome: '✨ Todos' }, ...GRUPOS].map((g) => (
              <button key={g.id} className={filtro === g.id ? 'sel' : ''} onClick={() => setFiltro(g.id)}>
                {g.nome}
              </button>
            ))}
          </div>
          {GRUPOS.filter((g) => filtro === 'todos' || filtro === g.id).map((g) => (
            <div key={g.id}>
              <h3 className="titulo-grupo">
                {g.nome} <small>· {EXERCICIOS.filter((e) => e.grupo === g.id).length}</small>
              </h3>
              {EXERCICIOS.filter((e) => e.grupo === g.id).map(cartao)}
            </div>
          ))}
        </>
      ) : (
        <>
          <p className="sub">Dicas simples para cuidar da voz. Valem para todo mundo do coral.</p>
          <ListaCuidados titulo="🎤 No dia da apresentação" itens={DIA_DA_APRESENTACAO} destaque />
          <ListaCuidados titulo="🍎 Antes de cantar" itens={ANTES_DE_CANTAR} />
          <ListaCuidados titulo="🥗 Comida amiga da voz" itens={COMIDA_AMIGA} />
          <ListaCuidados titulo="🌿 No dia a dia" itens={NO_DIA_A_DIA} />
          <ListaCuidados titulo="🤧 Gripado ou rouco" itens={GRIPADO} />
          <ListaCuidados titulo="🤔 Mito ou verdade?" itens={MITOS} />
        </>
      )}
    </section>
  );
}

function ListaCuidados({ titulo, itens, destaque }: { titulo: string; itens: Cuidado[]; destaque?: boolean }) {
  return (
    <div className={`cartao ${destaque ? 'cartao-dia' : ''}`}>
      <h3>{titulo}</h3>
      {itens.map((c) => (
        <div key={c.titulo} className="cuidado">
          <span>{c.icone}</span>
          <div>
            <strong>{c.titulo}</strong>
            <p>{c.texto}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
