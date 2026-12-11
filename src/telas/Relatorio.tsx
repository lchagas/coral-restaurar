import { useState } from 'react';
import type { Tela } from '../App';
import { naipeDe, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO } from '../features/voz/classificar';
import { ANTES_DE_CANTAR, DICAS_TIPO, NO_DIA_A_DIA } from '../features/voz/cuidados';
import { exercicioPorId } from '../features/voz/exercicios';
import { nomeNota } from '../features/voz/pitch';
import { Velocimetro } from '../componentes/Velocimetro';
import { nomeDoCoralAberto } from '../lib/dados';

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
    ...(av.partes ?? []).map((p) => `• ${p.rotulo}: ${p.nota}/100 (${p.detalhe})`),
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
                <span>{p.rotulo}</span>
                <strong>{p.nota}</strong>
              </div>
              <div className="rank-barra">
                <div className={nivel(p.nota)} style={{ width: `${p.nota}%` }} />
              </div>
              <small>{p.detalhe}</small>
            </div>
          ))}
        </div>
        <div className="notas-teste">
          {av.porNota.map((x, i) => (
            <div key={i} className={x.ok ? 'ok' : 'errou'}>
              <strong>{nomeNota(x.alvo).split(' ')[0]}</strong>
              <small>{x.ok ? '✔' : Math.abs(x.desvio) > 150 ? 'outra nota' : x.desvio < 0 ? `${Math.round(-x.desvio)}¢ abaixo` : `${Math.round(x.desvio)}¢ acima`}</small>
            </div>
          ))}
        </div>
        <p className="rodape-cartao">¢ = centésimos de semitom. Até 30¢ é considerado afinado.</p>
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
