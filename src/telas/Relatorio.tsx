import { useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO } from '../features/voz/classificar';
import { ANTES_DE_CANTAR, DICAS_TIPO, NO_DIA_A_DIA } from '../features/voz/cuidados';
import { exercicioPorId } from '../features/voz/exercicios';
import { nomeNota } from '../features/voz/pitch';
import { Velocimetro } from '../componentes/Velocimetro';
import { nomeDoCoralAberto } from '../lib/dados';
import { useAcesso } from '../lib/acesso';

/** Nome de cada parte em palavras do dia a dia (o nome técnico fica para o regente). */
const PARTE_SIMPLES: Record<string, string> = {
  'Notas isoladas': '🎯 Acertar a nota',
  'Ataque (rapidez para achar a nota)': '⚡ Achar a nota rápido',
  'Saltos (intervalos)': '🦘 Pular de uma nota para outra',
  'Repetir melodia (ouvido)': '👂 Repetir a musiquinha',
  'Firmeza da nota': '➖ Segurar a nota firme',
  'Controle de volume': '🔊 Volume da voz',
};
const parteSimples = (r: string) => PARTE_SIMPLES[r] ?? r;
const comentario = (n: number) => (n >= 80 ? 'Muito bem! 👏' : n >= 55 ? 'Quase lá 👍' : 'Vamos treinar 💪');
/** Como ficou cada nota, sem números: "certinha", "um pouquinho baixa"... */
const comoFicou = (x: { ok: boolean; desvio: number }) =>
  x.ok ? 'certinha ✔' : Math.abs(x.desvio) > 150 ? 'saiu outra nota' : x.desvio < 0 ? 'um pouquinho baixa' : 'um pouquinho alta';

const nivel = (n: number) => (n >= 80 ? 'bom' : n >= 55 ? 'medio' : 'atencao');

/** Exercícios recomendados: os das dicas primeiro, depois um aquecimento básico. */
export function exerciciosRecomendados(m: Membro): string[] {
  const ids = (m.avaliacao?.dicas ?? []).map((d) => d.exercicio).filter((x): x is string => !!x);
  for (const base of ['respiracao', 'vibrar-labios', 'humming', 'sirene']) if (ids.length < 5) ids.push(base);
  return [...new Set(ids)];
}

/** Texto simples do relatório para mandar à pessoa (WhatsApp etc.). */
function textoRelatorio(m: Membro): string {
  const av = m.avaliacao!;
  const tipo = m.resultado?.tipo;
  const linhas = [
    `🎶 ${nomeDoCoralAberto()} · relatório de ${m.nome}`,
    tipo ? `Voz: ${NOME_TIPO[tipo]}` : '',
    `Nota de afinação: ${av.notaAfinacao}/100`,
    '',
    ...(av.partes ?? []).map((p) => `• ${parteSimples(p.rotulo)}: ${p.nota}/100 (${comentario(p.nota)})`),
    '',
    '💡 Dicas:',
    ...av.dicas.map((d) => `• ${d.titulo}: ${d.texto}`),
    '',
    '🎵 Exercícios para treinar:',
    ...exerciciosRecomendados(m).map((id) => `• ${exercicioPorId(id)?.nome}: ${exercicioPorId(id)?.passos.join(' ')}`),
    '',
    ...(tipo ? [`🎤 Sua voz (${NOME_TIPO[tipo]}): ${DICAS_TIPO[tipo].ondeManter}`, ''] : []),
    '🍎 Antes de cantar:',
    ...ANTES_DE_CANTAR.map((c) => `• ${c.titulo}`),
  ];
  return linhas.filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n');
}

export function Relatorio({ membro, ir }: { membro: Membro; ir: (t: Tela) => void }) {
  const [copiado, setCopiado] = useState(false);
  const { regente } = useAcesso();
  const av = membro.avaliacao;
  if (!av) return null;
  const partes = av.partes ?? []; // testes antigos não tinham as partes
  const n = naipeDe(membro);
  const tipo = membro.resultado?.tipo;
  const dn = tipo ? DICAS_TIPO[tipo] : undefined;

  async function enviar() {
    const texto = textoRelatorio(membro);
    if (navigator.share) {
      try {
        await navigator.share({ title: `Relatório de ${membro.nome}`, text: texto });
        return;
      } catch {
        /* cancelado: cai na cópia */
      }
    }
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
  }

  return (
    <>
      <div className={`cartao resultado ${n ?? ''}`}>
        <p className="quem">
          {membro.nome} · {tipo ? NOME_TIPO[tipo] : n ? NOME_NAIPE[n] : ''} · relatório de afinação
        </p>
        <Velocimetro
          valor={av.notaAfinacao}
          rotulo={av.notaAfinacao >= 80 ? '🎯 Afinada! Muito bem.' : av.notaAfinacao >= 55 ? '👍 Quase lá: com os exercícios abaixo fica afinada.' : '💪 Precisa treinar: siga os exercícios abaixo todo dia.'}
        />
        <div className="partes">
          {partes.map((p) => (
            <div key={p.rotulo} className="parte-linha">
              <div className="parte-topo">
                <span>{parteSimples(p.rotulo)}</span>
                <strong>{p.nota}</strong>
              </div>
              <div className="rank-barra">
                <div className={nivel(p.nota)} style={{ width: `${p.nota}%` }} />
              </div>
              <small>{regente ? `${comentario(p.nota)} · ${p.detalhe}` : comentario(p.nota)}</small>
            </div>
          ))}
        </div>
        <div className="notas-teste">
          {av.porNota.map((x, i) => (
            <div key={i} className={x.ok ? 'ok' : 'errou'}>
              <strong>{regente ? nomeNota(x.alvo).split(' ')[0] : `Nota ${i + 1}`}</strong>
              <small>{regente && !x.ok && Math.abs(x.desvio) <= 150 ? `${Math.round(Math.abs(x.desvio))}¢ ${x.desvio < 0 ? 'abaixo' : 'acima'}` : comoFicou(x)}</small>
            </div>
          ))}
        </div>
        <p className="rodape-cartao">
          {regente ? '¢ = centésimos de semitom. Até 30¢ é considerado afinado.' : '"Um pouquinho baixa" é o mais comum: pense a nota mais "em cima" e mantenha o ar firme.'}
        </p>
      </div>

      <div className="cartao">
        <h3>💡 O que melhorar</h3>
        {av.dicas.map((d) => (
          <div key={d.titulo} className="dica-cartao">
            <strong>{d.titulo}</strong>
            <p>{d.texto}</p>
          </div>
        ))}
      </div>

      <div className="cartao">
        <h3>🎵 Exercícios recomendados</h3>
        <p className="sub">Faça todos os dias, 10 minutos, de preferência antes de cada ensaio.</p>
        {exerciciosRecomendados(membro).map((id) => {
          const e = exercicioPorId(id);
          return e ? (
            <button key={id} className="linha-exercicio" onClick={() => ir({ nome: 'exercicios', destaque: id })}>
              <span>▶</span>
              <div>
                <strong>{e.nome}</strong>
                <small>{e.objetivo}</small>
              </div>
            </button>
          ) : null;
        })}
      </div>

      {dn && tipo && (
        <div className="cartao">
          <h3>🎤 Sua voz: {NOME_TIPO[tipo]}</h3>
          <p>{dn.como}</p>
          <p>
            <strong>Onde manter a voz:</strong> {dn.ondeManter}
          </p>
          <ul className="lista-cuidados">
            {dn.cuidados.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="sub">Papel no coro: {dn.papel}</p>
        </div>
      )}

      <div className="cartao">
        <h3>🍎 Antes de cantar</h3>
        {ANTES_DE_CANTAR.map((c) => (
          <div key={c.titulo} className="cuidado">
            <span>{c.icone}</span>
            <div>
              <strong>{c.titulo}</strong>
              <p>{c.texto}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="cartao">
        <h3>🛡️ Cuidados no dia a dia</h3>
        {NO_DIA_A_DIA.map((c) => (
          <div key={c.titulo} className="cuidado">
            <span>{c.icone}</span>
            <div>
              <strong>{c.titulo}</strong>
              <p>{c.texto}</p>
            </div>
          </div>
        ))}
        <p className="rodape-cartao">Orientações gerais de saúde vocal. Não substituem avaliação de fonoaudiólogo ou otorrino.</p>
      </div>

      <button className="btn primario grande" onClick={() => void enviar()}>
        📤 Enviar relatório para {membro.nome.split(' ')[0]}
      </button>
      {copiado && <p className="ok">Texto copiado! Cole no WhatsApp da pessoa.</p>}
    </>
  );
}
