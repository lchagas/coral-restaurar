import type { Membro, Voz } from '../features/voz/agrupar';
import { naipeDe, NOME_NAIPE } from '../features/voz/agrupar';
import { compararVozes, MATCH_RARO, SUPER_MATCH } from '../features/voz/matching';
import { ehPrincipal, filasDoCoral, PODE_PERTO, principaisDoCoral } from '../features/voz/palco';
import { INSTRUMENTO } from '../features/voz/simples';

const primeiro = (n: string) => n.split(' ')[0]!;

/** Ligação entre dois vizinhos da fila: ❤️ Voz Gêmea, 💎 Match Raro, ⭐ Super Match, 👍 Match ou só lado a lado. */
function Elo({ a, b, principal }: { a: Membro; b: Membro; principal: boolean }) {
  const p = compararVozes(a, b)?.pontos ?? 0;
  const nivel = p >= MATCH_RARO ? 'raro' : p >= SUPER_MATCH ? 'super' : p >= PODE_PERTO ? 'match' : p >= 55 ? 'parecida' : 'lado';
  return (
    <span className={`elo ${principal ? "principal" : `e-${nivel}`}`}>
      <i />
      <b>
        {principal ? `❤️ Voz Gêmea ${p}%` : nivel === 'raro' ? `💎 ${p}%` : nivel === 'super' ? `⭐ ${p}%` : nivel === 'match' ? `👍 ${p}%` : nivel === 'parecida' ? `🎵 ${p}%` : 'lado a lado'}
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
              <span key={m.id} className="corrente-item" style={{ animationDelay: `${i * 70}ms` }}>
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
        ❤️ Voz Gêmea = dupla principal com 85% ou mais, não podem cantar separadas · 💎 Match Raro, vozes quase iguais · ⭐ Super Match, muito parecidas · 👍 Match, parecidas · 🎵 algo em comum · 1º = primeiro da esquerda, olhando da plateia
      </p>
    </div>
  );
}
