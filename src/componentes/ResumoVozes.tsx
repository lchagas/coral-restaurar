import { naipeDe, NOME_NAIPE, type Membro, type Voz } from '../features/voz/agrupar';
import { INSTRUMENTO } from '../features/voz/simples';

const LINHAS: { titulo: string; letra: string; vozes: Voz[] }[] = [
  { titulo: '👩 Vozes femininas', letra: 'M', vozes: ['soprano', 'mezzo', 'contralto'] },
  { titulo: '👨 Vozes masculinas', letra: 'H', vozes: ['tenor', 'baritono', 'baixo'] },
];

/** Quantas pessoas em cada uma das 6 vozes, separadas em mulheres e homens. */
export function ResumoVozes({ membros }: { membros: Membro[] }) {
  return (
    <div className="resumo-vozes">
      {LINHAS.map((l) => (
        <div key={l.letra}>
          <p className="resumo-titulo">{l.titulo}</p>
          <div className="resumo-naipes tres">
            {l.vozes.map((n) => (
              <div key={n} className={`chip-naipe ${n}`}>
                <i className={`letra-genero ${l.letra === 'M' ? 'fem' : 'masc'}`}>{l.letra}</i>
                <strong>
                  {INSTRUMENTO[n].icone} {membros.filter((m) => naipeDe(m) === n).length}
                </strong>
                <span>{NOME_NAIPE[n]}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
