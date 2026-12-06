import type { TipoVoz } from '../features/voz/classificar';
import { NOME_TIPO } from '../features/voz/classificar';
import { INSTRUMENTO } from '../features/voz/simples';

type Genero = 'feminino' | 'masculino';
/** As 3 vozes de cada gênero, do grave ao agudo, cada uma com um pedaço igual da régua. */
const ORDENS: Record<Genero, TipoVoz[]> = { masculino: ['baixo', 'baritono', 'tenor'], feminino: ['contralto', 'mezzo', 'soprano'] };
/** Onde cada pedaço começa e termina (em notas MIDI), entre os centros típicos de cada voz. */
const LIMS: Record<Genero, number[]> = { masculino: [38, 52, 56, 68], feminino: [50, 64.5, 68, 82] };
const COR: Record<TipoVoz, string> = {
  baixo: 'var(--baixo)',
  baritono: 'var(--baritono)',
  tenor: 'var(--tenor)',
  contralto: 'var(--contralto)',
  mezzo: 'var(--mezzo)',
  soprano: 'var(--soprano)',
};

/** Posição de 0 a 1 na régua. */
function pos(midi: number, g: Genero): number {
  const L = LIMS[g];
  const m = Math.max(L[0]!, Math.min(L[3]!, midi));
  let i = 0;
  while (i < 2 && m > L[i + 1]!) i++;
  const f = (m - L[i]!) / (L[i + 1]! - L[i]!);
  return (i + f) / 3;
}

/** "o grave do Barítono", "o meio do Tenor", "o agudo da Soprano"... */
export function ondeNaRegua(midi: number, g: Genero): string {
  const p = pos(midi, g) * 3;
  const i = Math.min(2, Math.floor(p));
  const f = p - i;
  const t = ORDENS[g][i]!;
  const parte = f < 0.34 ? 'o grave' : f < 0.67 ? 'o meio' : 'o agudo';
  const art = t === 'contralto' || t === 'mezzo' || t === 'soprano' ? 'da' : 'do';
  return `${parte} ${art} ${NOME_TIPO[t].replace('Mezzo-soprano', 'Mezzo')}`;
}

export function ReguaVozes({ grave, agudo, conforto, tipo, genero }: { grave: number; agudo: number; conforto: [number, number]; tipo: TipoVoz; genero: Genero }) {
  const g = genero;
  const a = pos(grave, g), b = pos(agudo, g);
  const ca = pos(conforto[0], g), cb = pos(conforto[1], g);
  return (
    <div className="regua-vozes">
      <div className="rv-faixas">
        {ORDENS[g].map((t) => (
          <div key={t} className={`rv-faixa ${t === tipo ? 'eu' : ''}`} style={{ background: COR[t] }}>
            <span>{INSTRUMENTO[t].icone}</span>
            <small>{NOME_TIPO[t].replace('Mezzo-soprano', 'Mezzo')}</small>
          </div>
        ))}
      </div>
      <div className="rv-trilho">
        <div className="rv-alcance" style={{ left: `${a * 100}%`, width: `${Math.max(2, (b - a) * 100)}%` }} />
        <div className="rv-conforto" style={{ left: `${ca * 100}%`, width: `${Math.max(3, (cb - ca) * 100)}%` }} />
      </div>
      <div className="rv-pontas">
        <span>◀ mais grave</span>
        <span>mais aguda ▶</span>
      </div>
      <p className="rv-frase">
        Sua voz vai do <strong>{ondeNaRegua(grave, g).slice(2)}</strong> até <strong>{ondeNaRegua(agudo, g)}</strong>, e fica mais à vontade no{' '}
        <strong>{ondeNaRegua((conforto[0] + conforto[1]) / 2, g).slice(2)}</strong>.
      </p>
      <div className="rv-legenda">
        <span>
          <i className="l-conforto" /> onde canta à vontade
        </span>
        <span>
          <i className="l-alcance" /> até onde a voz chegou
        </span>
      </div>
    </div>
  );
}
