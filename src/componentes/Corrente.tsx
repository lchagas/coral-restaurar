import type { Membro, Voz } from '../features/voz/agrupar';
import { naipeDe, NOME_NAIPE } from '../features/voz/agrupar';
import { compararVozes, SUPER_MATCH } from '../features/voz/matching';
import { ehPrincipal, filasDoCoral, PODE_PERTO, principaisDoCoral } from '../features/voz/palco';
import { INSTRUMENTO } from '../features/voz/simples';

const primeiro = (n: string) => n.split(' ')[0]!;

/** Ligação entre dois vizinhos da fila: ⭐ grudadinhos, 👍 pertinho ou só lado a lado. */
function Elo({ a, b, principal }: { a: Membro; b: Membro; principal: boolean }) {
  const p = compararVozes(a, b)?.pontos ?? 0;
  const nivel = p >= SUPER_MATCH ? 'super' : p >= PODE_PERTO ? 'match' : 'lado';
  return (
    <span className={`elo ${nivel} ${principal ? 'principal' : ''}`}>
      <i />
      <b>
        {principal && <span className="estrela-vermelha">★</span>}
        {principal ? ` colados ${p}%` : nivel === 'super' ? `⭐ ${p}%` : nivel === 'match' ? `👍 ${p}%` : 'lado a lado'}
      </b>
    </span>
  );
}

/**
 * "Quem canta grudado em quem": cada grupo de voz na ordem do palco,
 * com a ligação entre cada vizinho (Super Match, Match ou só lado a lado).
 */
export function CorrenteDoCoral({ membros, destaque, so, aoTocar }: { membros: Membro[]; destaque?: string; so?: Voz; aoTocar?: (id: string) => void }) {
  const grupos = filasDoCoral(membros)
    .flat()
    .filter((g) => !so || g.grupo === so);
  if (!grupos.length) return null;
  const pr = principaisDoCoral(membros);
  return (
    <div className="corrente">
      {grupos.map((g) => (
        <div key={g.grupo} className="corrente-grupo">
          <div className={`corrente-titulo ${g.grupo}`}>
            {INSTRUMENTO[g.grupo].icone} {NOME_NAIPE[g.grupo]}
            <small> · {g.ordem.length} {g.ordem.length === 1 ? 'pessoa' : 'pessoas'}</small>
          </div>
          <div className="corrente-fila">
            {g.ordem.map((m, i) => (
              <span key={m.id} className="corrente-item">
                {i > 0 && <Elo a={g.ordem[i - 1]!} b={m} principal={ehPrincipal(pr, g.ordem[i - 1]!.id, m.id)} />}
                <button
                  className={`corrente-nome ${naipeDe(m)} ${destaque === m.id ? 'eu' : ''}`}
                  onClick={aoTocar ? () => aoTocar(m.id) : undefined}
                  disabled={!aoTocar}
                >
                  {naipeDe(m) !== g.grupo ? `${INSTRUMENTO[naipeDe(m)!].icone} ` : ''}
                  <small className="pos">{i + 1}º</small> {destaque === m.id ? 'Você' : primeiro(m.nome)}
                </button>
              </span>
            ))}
          </div>
        </div>
      ))}
      <p className="corrente-legenda">
        <span className="estrela-vermelha">★</span> colados = dupla principal, não podem cantar separadas · ⭐ Super Match, vozes quase iguais · 👍 Match, vozes parecidas · 1º = primeiro da esquerda, olhando da plateia
      </p>
    </div>
  );
}
