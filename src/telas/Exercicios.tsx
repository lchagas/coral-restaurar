import { useEffect, useRef, useState } from 'react';
import { NOME_NAIPE, ORDEM_PALCO } from '../features/voz/agrupar';
import type { Naipe } from '../features/voz/classificar';
import { BASE_NAIPE, EXERCICIOS, type Exercicio } from '../features/voz/exercicios';
import { tocarAcorde, tocarSequencia } from '../features/voz/som';

export default function Exercicios({ destaque }: { destaque?: string }) {
  const [naipe, setNaipe] = useState<Naipe>('soprano');
  const [tocando, setTocando] = useState<string | null>(null);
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
        await new Promise((res) => setTimeout(res, 900)); // respira
      }
    }
    setTocando(null);
  }

  return (
    <section>
      <h2>Exercícios e vocalizes</h2>
      <p className="sub">Escolha o naipe: o app toca as notas na altura certa para ele.</p>
      <div className="opcoes quatro">
        {ORDEM_PALCO.map((n) => (
          <button key={n} className={`opcao ${n} ${naipe === n ? 'sel' : ''}`} onClick={() => setNaipe(n)}>
            {NOME_NAIPE[n]}
          </button>
        ))}
      </div>
      {EXERCICIOS.map((e) => (
        <div key={e.id} ref={e.id === destaque ? refDestaque : undefined} className={`cartao exercicio ${e.id === destaque ? 'destaque' : ''}`}>
          <h3>{e.nome}</h3>
          <p className="objetivo">{e.objetivo}</p>
          <p>{e.como}</p>
          {(e.padrao.length > 0 || e.id === 'acorde') &&
            (tocando === e.id ? (
              <button className="btn gravando" onClick={() => (parar.current = true)}>
                ⏹ Parar
              </button>
            ) : (
              <button className="btn primario" disabled={!!tocando} onClick={() => void tocar(e)}>
                ▶ Tocar {e.id === 'acorde' ? 'acordes' : `(${e.repeticoes}x, subindo meio tom)`}
              </button>
            ))}
        </div>
      ))}
    </section>
  );
}
