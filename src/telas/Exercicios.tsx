import { useEffect, useRef, useState } from 'react';
import { NOME_NAIPE, ORDEM_PALCO } from '../features/voz/agrupar';
import type { TipoVoz as Naipe } from '../features/voz/classificar';
import { ANTES_DE_CANTAR, COMIDA_AMIGA, DIA_DA_APRESENTACAO, GRIPADO, MITOS, NO_DIA_A_DIA, type Cuidado } from '../features/voz/cuidados';
import { AQUECIMENTO_RAPIDO, BASE_NAIPE, EXERCICIOS, exercicioPorId, GRUPOS, type Exercicio } from '../features/voz/exercicios';
import { tocarAcorde, tocarSequencia } from '../features/voz/som';

export default function Exercicios({ destaque, voz }: { destaque?: string; voz?: Naipe }) {
  const [naipe, setNaipe] = useState<Naipe>(voz ?? 'soprano');
  const [aba, setAba] = useState<'exercicios' | 'cuidados'>('exercicios');
  const [tocando, setTocando] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(destaque ?? null);
  const [filtro, setFiltro] = useState<string>('todos');
  const [guiado, setGuiado] = useState<number | null>(null);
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
      for (let r = 0; r < e.repeticoes && !parar.current; r++) {
        const notas = e.padrao.map((d) => base + r + d);
        await tocarSequencia(notas, e.padrao.length === 1 ? 2.5 : 0.5);
        await new Promise((res) => setTimeout(res, e.id === 'eco' ? 2200 : 900)); // respira (no eco, é a vez da pessoa)
      }
    }
    setTocando(null);
  }

  const corpo = (e: Exercicio) => (
    <>
      <p className="objetivo">🎯 {e.objetivo}</p>
      <ol className="passos">
        {e.passos.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
      <p className="certo">✅ Está dando certo quando {e.certo.charAt(0).toLowerCase() + e.certo.slice(1)}</p>
      {(e.padrao.length > 0 || e.id === 'acorde') &&
        (tocando === e.id ? (
          <button className="btn gravando" onClick={() => (parar.current = true)}>
            ⏹ Parar
          </button>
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

  const cartao = (e: Exercicio) => {
    const ab = aberto === e.id;
    return (
      <div key={e.id} ref={e.id === destaque ? refDestaque : undefined} className={`cartao exercicio ${e.id === destaque ? 'destaque' : ''} ${ab ? 'aberto' : ''}`}>
        <button className="ex-topo" onClick={() => setAberto(ab ? null : e.id)}>
          <span>
            <strong>{e.nome}</strong>
            {selos(e)}
          </span>
          <span className="ex-seta">{ab ? '▲' : '▼'}</span>
        </button>
        {ab && corpo(e)}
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
          <p className="sub">{EXERCICIOS.length} exercícios simples para fazer em casa ou no ensaio. Escolha a sua voz: o app toca as notas na altura certa para você. Toque num exercício para ver o passo a passo.</p>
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
              <h3>{passosGuiado[guiado]!.nome}</h3>
              {corpo(passosGuiado[guiado]!)}
              <div className="guiado-botoes">
                {guiado > 0 && (
                  <button className="btn" onClick={() => setGuiado(guiado - 1)}>
                    ‹ Voltar
                  </button>
                )}
                <button className="btn primario" onClick={() => { parar.current = true; setGuiado(guiado + 1); }}>
                  {guiado + 1 === passosGuiado.length ? 'Terminar ✓' : 'Próximo ›'}
                </button>
              </div>
            </div>
          ) : (
            <div className="cartao aquec-fim">
              <p className="fim-emoji">🎉</p>
              <h3>Voz aquecida!</h3>
              <p className="sub">Agora sim: pronto para cantar. Bom ensaio!</p>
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
