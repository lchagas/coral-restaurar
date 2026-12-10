import { useState } from 'react';
import { naipeDe, NOME_NAIPE, type Membro, type Voz } from '../features/voz/agrupar';
import { compararVozes, SUPER_MATCH, MATCH } from '../features/voz/matching';
import { filasDoCoral } from '../features/voz/palco';
import { INSTRUMENTO } from '../features/voz/simples';
import { salvarMembro } from '../lib/dados';

const primeiro = (n: string) => n.split(' ')[0]!;

/**
 * Depois do teste de ouvido no ensaio, o regente acerta a ordem de cada grupo (↑ ↓).
 * A ordem fica guardada em cada pessoa (posFila) e passa a valer no Mapa, na corrente e nas fichas.
 */
export function AjustarOrdem({ membros, aoFechar, aoSalvar }: { membros: Membro[]; aoFechar: () => void; aoSalvar: () => Promise<void> }) {
  const grupos = filasDoCoral(membros).flat();
  const [ordens, setOrdens] = useState<Record<string, Membro[]>>(() => Object.fromEntries(grupos.map((g) => [g.grupo, g.ordem])));
  const [voltar, setVoltar] = useState<Set<Voz>>(new Set());
  const [mexidos, setMexidos] = useState<Set<Voz>>(new Set());
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  function mover(g: Voz, i: number, d: -1 | 1) {
    const o = [...ordens[g]!];
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j]!, o[i]!];
    setOrdens({ ...ordens, [g]: o });
    setMexidos(new Set(mexidos).add(g));
    const v = new Set(voltar);
    v.delete(g);
    setVoltar(v);
  }

  function ordemDoApp(g: Voz) {
    // mostra a ordem que o app calcula sem nenhum ajuste
    const semAjuste = membros.map((m) => (ordens[g]!.some((x) => x.id === m.id) ? { ...m, posFila: undefined } : m));
    const nova = filasDoCoral(semAjuste).flat().find((x) => x.grupo === g)?.ordem ?? ordens[g]!;
    setOrdens({ ...ordens, [g]: nova.map((m) => membros.find((x) => x.id === m.id)!) });
    setVoltar(new Set(voltar).add(g));
    const mx = new Set(mexidos);
    mx.delete(g);
    setMexidos(mx);
  }

  async function salvar() {
    setSalvando(true);
    setErro('');
    try {
      for (const g of grupos) {
        if (voltar.has(g.grupo)) {
          for (const m of ordens[g.grupo]!) if (m.posFila !== undefined) await salvarMembro({ ...m, posFila: undefined });
        } else if (mexidos.has(g.grupo)) {
          const o = ordens[g.grupo]!;
          for (let i = 0; i < o.length; i++) if (o[i]!.posFila !== i) await salvarMembro({ ...o[i]!, posFila: i });
        }
      }
      await aoSalvar();
      aoFechar();
    } catch {
      setErro('Não consegui salvar. Confira a internet e tente de novo.');
      setSalvando(false);
    }
  }

  const ajustado = (g: Voz) => !voltar.has(g) && (mexidos.has(g) || ordens[g]!.some((m) => m.posFila !== undefined));

  return (
    <div className="modal-fundo" onClick={aoFechar}>
      <div className="modal folha ajustar-ordem" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>✋ Ajustar a ordem da fila</h3>
        <p className="sub">Depois de ouvir as vozes no ensaio, troque as pessoas de lugar com ↑ ↓. O 1º é o primeiro da esquerda, olhando da plateia. Ao salvar, o Mapa e as fichas passam a mostrar esta ordem.</p>
        {grupos.map((g) => {
          const o = ordens[g.grupo]!;
          return (
            <div key={g.grupo} className="ao-grupo">
              <div className="ao-topo">
                <strong className={`ao-nome ${g.grupo}`}>
                  {INSTRUMENTO[g.grupo].icone} {NOME_NAIPE[g.grupo]}
                </strong>
                {ajustado(g.grupo) ? (
                  <button className="link" onClick={() => ordemDoApp(g.grupo)}>
                    ↺ Ordem do app
                  </button>
                ) : (
                  <small className="sub">ordem do app</small>
                )}
              </div>
              <ol>
                {o.map((m, i) => {
                  const p = i > 0 ? (compararVozes(o[i - 1]!, m)?.pontos ?? 0) : null;
                  return (
                    <li key={m.id}>
                      {p !== null && <span className={`ao-elo ${p >= SUPER_MATCH ? 'ao-super' : p >= MATCH ? 'ao-match' : ''}`}>{p >= SUPER_MATCH ? '⭐' : p >= MATCH ? '👍' : '·'} {p}%</span>}
                      <div className="ao-pessoa">
                        <span className="ao-pos">{i + 1}º</span>
                        <span className={`ao-bola ${naipeDe(m) ?? ''}`}>{primeiro(m.nome)}</span>
                        <button aria-label={`Subir ${m.nome}`} disabled={i === 0} onClick={() => mover(g.grupo, i, -1)}>
                          ↑
                        </button>
                        <button aria-label={`Descer ${m.nome}`} disabled={i === o.length - 1} onClick={() => mover(g.grupo, i, 1)}>
                          ↓
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
        {erro && <p className="erro">{erro}</p>}
        <button className="btn primario grande" disabled={salvando || (!mexidos.size && !voltar.size)} onClick={() => void salvar()}>
          {salvando ? 'Salvando…' : '✔ Salvar a ordem'}
        </button>
        <button className="link" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
