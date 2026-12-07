import { NAIPE_SINGULAR } from '../features/voz/agrupar';
import type { TipoVoz as Naipe } from '../features/voz/classificar';
import { nomeNota } from '../features/voz/pitch';

const BRANCAS = [0, 2, 4, 5, 7, 9, 11];
const INICIO = 36; // Dó1 (C2)
const FIM = 84; // Dó5 (C6)

/** Faixa típica de cada naipe num coro amador (MIDI). */
export const FAIXA_NAIPE: Record<Naipe, [number, number]> = { soprano: [60, 81], mezzo: [57, 77], contralto: [53, 74], tenor: [48, 69], baritono: [45, 65], baixo: [40, 62] };
const COR: Record<Naipe, string> = { soprano: '#e0457b', mezzo: '#d0342c', contralto: '#8a56d6', tenor: '#e0702f', baritono: '#1f8fd6', baixo: '#2e9b3a' };

/**
 * Teclado de piano (SVG leve, sem imagem) mostrando:
 * faixa do naipe (barra colorida em cima), extensão alcançada (teclas claras) e região confortável (teclas fortes).
 */
export function Teclado({ grave, agudo, conforto, naipe }: { grave: number; agudo: number; conforto: [number, number]; naipe: Naipe }) {
  const brancas: number[] = [];
  for (let m = INICIO; m <= FIM; m++) if (BRANCAS.includes(((m % 12) + 12) % 12)) brancas.push(m);
  const L = 12, A = 64, larg = brancas.length * L;
  const x = (m: number) => {
    const i = brancas.findIndex((b) => b >= m);
    return i < 0 ? larg : i * L + (brancas[i] === m ? 0 : -L / 2);
  };
  const cor = COR[naipe];
  const [fg, fa] = FAIXA_NAIPE[naipe];
  const estado = (m: number) => (m >= conforto[0] - 0.5 && m <= conforto[1] + 0.5 ? 'forte' : m >= grave - 0.5 && m <= agudo + 0.5 ? 'claro' : '');
  return (
    <div className="teclado">
      <svg viewBox={`0 0 ${larg} ${A + 16}`} role="img" aria-label={`Extensão de ${nomeNota(grave)} a ${nomeNota(agudo)}`}>
        <rect x={x(fg)} y={0} width={x(fa) - x(fg) + L} height={8} rx={4} fill={cor} opacity={0.35} />
        {brancas.map((m, i) => {
          const e = estado(m);
          return <rect key={m} x={i * L} y={12} width={L - 1} height={A} rx={2} fill={e === 'forte' ? cor : e === 'claro' ? `${cor}55` : '#fff'} stroke="#c9d3e0" strokeWidth={0.6} />;
        })}
        {brancas.map((m, i) => {
          const pc = ((m % 12) + 12) % 12;
          if (pc === 4 || pc === 11 || m === FIM) return null;
          const e = estado(m + 1);
          return <rect key={`p${m}`} x={i * L + L * 0.65} y={12} width={L * 0.7} height={A * 0.6} rx={1.5} fill={e === 'forte' ? cor : e === 'claro' ? '#5b6b85' : '#1d2433'} />;
        })}
        {brancas
          .filter((m) => m % 12 === 0)
          .map((m) => (
            <text key={`t${m}`} x={x(m) + L / 2} y={A + 8} fontSize={7} textAnchor="middle" fill="#5d6b80">
              {nomeNota(m).split(' ')[0]}
            </text>
          ))}
      </svg>
      <div className="legenda-teclado">
        <span><i style={{ background: cor }} /> confortável</span>
        <span><i style={{ background: `${cor}55` }} /> alcança</span>
        <span><i style={{ background: cor, opacity: 0.35 }} /> faixa de {NAIPE_SINGULAR[naipe].toLowerCase()}</span>
      </div>
    </div>
  );
}
