import { useMemo, useState } from 'react';
import { naipeDe, NAIPE_SINGULAR, type Membro } from '../features/voz/agrupar';
import { calculoAntigo, comCalculoNovo } from '../features/voz/recalcular';
import { salvarMembro } from '../lib/dados';

/**
 * Para o regente: mostra como fica a voz de cada pessoa com o cálculo novo (usando as notas já gravadas)
 * e só grava quando ele tocar em "Atualizar". Quem teve a voz corrigida à mão continua com a escolha dele.
 */
export function CalculoNovo({ membros, aoSalvar }: { membros: Membro[]; aoSalvar: () => Promise<void> }) {
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const linhas = useMemo(
    () =>
      membros
        .filter(calculoAntigo)
        .map((m) => ({ m, novo: comCalculoNovo(m) }))
        .filter((x): x is { m: Membro; novo: Membro } => !!x.novo)
        .sort((a, b) => a.m.nome.localeCompare(b.m.nome, 'pt-BR')),
    [membros],
  );
  if (!linhas.length) return null;
  const mudam = linhas.filter((l) => naipeDe(l.m) !== naipeDe(l.novo));
  const provisorios = linhas.filter((l) => l.novo.resultado?.refazer?.length);

  async function atualizar() {
    setSalvando(true);
    setErro('');
    try {
      for (const l of linhas) await salvarMembro(l.novo);
      await aoSalvar();
    } catch (e) {
      console.error(e);
      setErro('Não consegui salvar todos. Verifique a internet e tente de novo.');
    }
    setSalvando(false);
  }

  return (
    <div className="cartao calculo-novo">
      <h3>🔄 Teste de voz mais preciso</h3>
      <p>
        O cálculo das vozes melhorou (tira as notas que o celular errou e mede melhor o agudo). Veja como fica cada pessoa com as notas que já
        foram gravadas: <strong>{mudam.length ? `${mudam.length} ${mudam.length > 1 ? 'mudam' : 'muda'} de voz` : 'ninguém muda de voz'}</strong>
        {provisorios.length ? `, e ${provisorios.length} ${provisorios.length > 1 ? 'precisam' : 'precisa'} refazer uma parte do teste para o resultado ficar firme.` : '.'}
      </p>
      <button className="btn" onClick={() => setAberto((a) => !a)}>
        {aberto ? 'Esconder a lista' : '👀 Ver antes e depois'}
      </button>
      {aberto && (
        <table className="tabela-calculo">
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Antes</th>
              <th>Agora</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map(({ m, novo }) => {
              const a = naipeDe(m), d = naipeDe(novo);
              const r = novo.resultado!;
              return (
                <tr key={m.id} className={a !== d ? 'muda' : ''}>
                  <td>{m.nome}</td>
                  <td>{a ? NAIPE_SINGULAR[a] : '-'}</td>
                  <td>
                    {d ? NAIPE_SINGULAR[d] : '-'}
                    {m.vozEscolhida ? ' (sua escolha)' : r.fronteira ? ` ou ${NAIPE_SINGULAR[r.fronteira]}` : ''}
                    {r.refazer?.length ? ' · 🪜 refazer' : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {erro && <p className="msg-erro">{erro}</p>}
      <button className="btn primario" disabled={salvando} onClick={() => void atualizar()}>
        {salvando ? 'Atualizando…' : '✔ Atualizar as vozes'}
      </button>
    </div>
  );
}
