import { useRef, useState } from 'react';
import type { Tela } from '../App';
import { Medidor } from '../componentes/Medidor';
import type { Membro } from '../features/voz/agrupar';
import { avaliar, type Avaliacao, type Tentativa } from '../features/voz/avaliar';
import { exercicioPorId } from '../features/voz/exercicios';
import { Gravador, volumesPorTrecho, type AoVivo } from '../features/voz/gravador';
import { analisarAudio, nomeNota } from '../features/voz/pitch';
import { tocarNota } from '../features/voz/som';
import { salvarMembro } from '../lib/dados';

const SEG_CANTO = 3;

/** 5 notas da escala maior em volta da região confortável da pessoa. */
export function notasAlvo(m: Membro): number[] {
  const md = m.resultado!.medidas;
  const base = Math.round(md.centro) - 3;
  return [0, 2, 4, 5, 7].map((d) => Math.max(Math.round(md.grave) + 1, Math.min(Math.round(md.agudo) - 1, base + d)));
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function TesteAfinacao({ membro, ir, aoSalvar }: { membro: Membro; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const alvos = notasAlvo(membro);
  const [fase, setFase] = useState<'inicio' | 'ouvindo' | 'cantando' | 'fim'>('inicio');
  const [atual, setAtual] = useState(0);
  const [aoVivo, setAoVivo] = useState<AoVivo>({ midi: null, rms: 0 });
  const [res, setRes] = useState<Avaliacao | null>(null);
  const [erro, setErro] = useState('');
  const cancelado = useRef(false);

  async function rodar() {
    cancelado.current = false;
    setErro('');
    const tentativas: Tentativa[] = [];
    let clipados = 0;
    for (let i = 0; i < alvos.length; i++) {
      if (cancelado.current) return;
      setAtual(i);
      setFase('ouvindo');
      await tocarNota(alvos[i]!, 1.4);
      await espera(150);
      setFase('cantando');
      const g = new Gravador();
      try {
        await g.iniciar(setAoVivo);
      } catch {
        setErro('Não consegui usar o microfone. Libere o acesso nas permissões do navegador.');
        setFase('inicio');
        return;
      }
      await espera(SEG_CANTO * 1000);
      const grav = await g.parar();
      clipados += grav.clipados;
      tentativas.push({ alvo: alvos[i]!, cantado: analisarAudio(grav.samples, grav.sampleRate), rms: volumesPorTrecho(grav) });
    }
    const a = avaliar(tentativas, membro.volumeFala ?? 0, clipados);
    setRes(a);
    setFase('fim');
    await salvarMembro({ ...membro, avaliacao: a, notaAfinacao: a.notaAfinacao });
    await aoSalvar();
  }

  if (fase === 'fim' && res)
    return (
      <section>
        <div className="cartao resultado">
          <p className="quem">{membro.nome} · teste de afinação</p>
          <div className="naipe-grande">{res.notaAfinacao}/100</div>
          <p className="sub">
            Volume: {{ baixo: 'baixo', bom: 'bom', alto: 'um pouco alto', gritando: 'gritando' }[res.volume]} ·{' '}
            {Math.abs(res.desvioMedio) < 15 ? 'na nota' : res.desvioMedio < 0 ? 'tende a cantar abaixo' : 'tende a cantar acima'}
          </p>
          <div className="notas-teste">
            {res.porNota.map((n) => (
              <div key={n.alvo} className={n.ok ? 'ok' : 'errou'}>
                <strong>{nomeNota(n.alvo).split(' ')[0]}</strong>
                <small>{n.ok ? '✔' : Math.abs(n.desvio) > 150 ? 'outra nota' : n.desvio < 0 ? `${Math.round(-n.desvio)}¢ abaixo` : `${Math.round(n.desvio)}¢ acima`}</small>
              </div>
            ))}
          </div>
        </div>
        {res.dicas.map((d) => (
          <div key={d.titulo} className="cartao dica-cartao">
            <strong>{d.titulo}</strong>
            <p>{d.texto}</p>
            {d.exercicio && (
              <button className="btn" onClick={() => ir({ nome: 'exercicios', destaque: d.exercicio })}>
                ▶ Fazer o exercício: {exercicioPorId(d.exercicio)?.nome}
              </button>
            )}
          </div>
        ))}
        <p className="rodape-cartao">¢ = centésimos de semitom. Até 30¢ de diferença é considerado afinado.</p>
        <div className="botoes">
          <button className="btn primario" onClick={() => setFase('inicio')}>
            🔁 Repetir teste
          </button>
          <button className="btn" onClick={() => ir({ nome: 'ficha', id: membro.id })}>
            Voltar à ficha
          </button>
        </div>
      </section>
    );

  return (
    <section className="cartao">
      <p className="quem">{membro.nome}</p>
      <h2>🎯 Teste de afinação</h2>
      {fase === 'inicio' ? (
        <>
          <p>
            O app vai tocar {alvos.length} notas, uma de cada vez. Depois de cada nota, cante a mesma nota em "lááá" por {SEG_CANTO} segundos, no volume
            em que você canta no coral.
          </p>
          <p className="dica">Use o alto-falante do celular num volume médio. Homens podem cantar uma oitava abaixo, sem problema.</p>
          {erro && <p className="msg-erro">{erro}</p>}
          <button className="btn primario grande" onClick={() => void rodar()}>
            ▶ Começar
          </button>
        </>
      ) : (
        <>
          <div className="progresso">
            {alvos.map((_, k) => (
              <span key={k} className={k < atual ? 'feito' : k === atual ? 'atual' : ''} />
            ))}
          </div>
          <div className={`fase-afin ${fase}`}>{fase === 'ouvindo' ? '👂 Ouça a nota…' : '🎤 Agora cante!'}</div>
          <p className="alvo">Nota: {nomeNota(alvos[atual]!)}</p>
          {fase === 'cantando' && <Medidor aoVivo={aoVivo} />}
          <button
            className="link"
            onClick={() => {
              cancelado.current = true;
              setFase('inicio');
            }}
          >
            Cancelar
          </button>
        </>
      )}
    </section>
  );
}
