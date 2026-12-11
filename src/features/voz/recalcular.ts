import { naipe4, type Membro } from './agrupar';
import { classificar, VERSAO_TESTE, type Resultado } from './classificar';

/** Classifica de novo, com o cálculo atual, a partir das notas guardadas no teste (sem precisar cantar). */
export function recalcular(m: Membro): Resultado | undefined {
  const c = m.coleta;
  if (!c?.musica?.length) return undefined;
  return classificar(
    {
      fala: c.leitura ?? [],
      musica: c.musica,
      subir: c.subir ?? [],
      descer: c.descer ?? [],
      escalaUtil: c.escalaUtil ?? undefined,
      passagem: c.passagem ?? undefined,
      folego: c.folego ?? undefined,
    },
    m.genero,
  );
}

/** O resultado guardado é do cálculo antigo? */
export const calculoAntigo = (m: Membro) => !!m.resultado && (m.resultado.medidas.versao ?? 0) < VERSAO_TESTE;

/** Etapas que a pessoa precisa refazer para a voz deixar de ser "no chute" (usa o cálculo atual). */
export function etapasARefazer(m: Membro): ('musica' | 'subir' | 'descer')[] {
  const r = calculoAntigo(m) ? recalcular(m) : m.resultado;
  return r?.refazer ?? [];
}

/**
 * Resultado recalculado pronto para salvar, respeitando a voz que o regente corrigiu à mão.
 */
export function comCalculoNovo(m: Membro): Membro | undefined {
  const r = recalcular(m);
  if (!r) return undefined;
  const resultado = m.vozEscolhida ? { ...r, tipo: m.vozEscolhida, naipe: naipe4(m.vozEscolhida, r.naipe), fronteira: null } : r;
  return { ...m, resultado };
}
