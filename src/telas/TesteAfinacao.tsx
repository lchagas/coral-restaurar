import { useRef, useState } from 'react';
import { Silabas } from '../componentes/Silabas';
import type { Tela } from '../App';
import { Medidor } from '../componentes/Medidor';
import type { Membro } from '../features/voz/agrupar';
import { avaliar, type Extras, type Tentativa } from '../features/voz/avaliar';
import { Gravador, volumesPorTrecho, type AoVivo, type Gravacao } from '../features/voz/gravador';
import { segmentarNotas, tempoDeAtaque } from '../features/voz/medidas';
import { extremos } from '../features/voz/classificar';
import { estaveis, serieAlturas } from '../features/voz/pitch';
import { tocarNota, tocarSequencia } from '../features/voz/som';
import { salvarMembro } from '../lib/dados';
import { Relatorio } from './Relatorio';
import { soltarConfete } from '../componentes/confete';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Notas do teste, sempre dentro da região confortável da pessoa. */
export function planoDoTeste(m: Membro) {
  const md = m.resultado!.medidas;
  // Só limita pelos extremos quando eles deixam espaço para o teste (do confortável -3 a +4).
  // Antes usava a escala guiada antiga, que às vezes media 1 nota só: o teste inteiro virava a mesma nota.
  const { grave, agudo } = extremos(md);
  const cabe = agudo - grave >= 9;
  const lim = (n: number) => (cabe ? Math.max(Math.round(grave) + 1, Math.min(Math.round(agudo) - 1, n)) : n);
  // se o canto confortável foi mal medido (oitava abaixo, louvor curtinho), não toca notas fora da voz humana comum
  const base = Math.max(m.genero === 'feminino' ? 53 : 41, Math.round(md.centro) - 3);
  return {
    notas: [0, 2, 4, 5, 7].map((d) => lim(base + d)),
    intervalos: [
      { nome: '3ª maior subindo', de: lim(base), semitons: 4 },
      { nome: '5ª justa subindo', de: lim(base), semitons: 7 },
      { nome: '4ª justa descendo', de: lim(base + 7), semitons: -5 },
    ],
    melodia: [0, 4, 2, 5, 4, 0].map((d) => lim(base + d)),
  };
}

type Fase = { parte: 'A' | 'B' | 'C'; acao: 'ouvindo' | 'cantando'; texto: string; alvo: string };
const PARTES = { A: 'Parte 1 de 3 · Uma nota', B: 'Parte 2 de 3 · Duas notas', C: 'Parte 3 de 3 · Musiquinha' };

export default function TesteAfinacao({ membro, ir, aoSalvar }: { membro: Membro; ir: (t: Tela) => void; aoSalvar: () => Promise<void> }) {
  const plano = planoDoTeste(membro);
  const [fase, setFase] = useState<Fase | null>(null);
  const [fim, setFim] = useState<Membro | null>(null);
  const [aoVivo, setAoVivo] = useState<AoVivo>({ midi: null, rms: 0 });
  const [erro, setErro] = useState('');
  const cancelado = useRef(false);

  async function gravarPor(seg: number): Promise<Gravacao | null> {
    const g = new Gravador();
    try {
      await g.iniciar(setAoVivo);
    } catch {
      setErro('Não consegui usar o microfone. Libere o acesso nas permissões do navegador.');
      return null;
    }
    await espera(seg * 1000);
    return g.parar();
  }

  async function rodar() {
    cancelado.current = false;
    setErro('');
    const tentativas: Tentativa[] = [];
    const extras: Extras = { ataques: [], intervalos: [] };
    let clipados = 0;

    // Parte A: notas isoladas
    for (const alvo of plano.notas) {
      if (cancelado.current) return setFase(null);
      setFase({ parte: 'A', acao: 'ouvindo', texto: '👂 Escute a nota…', alvo: `Nota ${plano.notas.indexOf(alvo) + 1} de ${plano.notas.length}` });
      await tocarNota(alvo, 1.4);
      await espera(150);
      setFase({ parte: 'A', acao: 'cantando', texto: '🎤 Agora você: "lááá"', alvo: `Nota ${plano.notas.indexOf(alvo) + 1} de ${plano.notas.length}` });
      const g = await gravarPor(3);
      if (!g) return setFase(null);
      clipados += g.clipados;
      const serie = serieAlturas(g.samples, g.sampleRate);
      tentativas.push({ alvo, cantado: estaveis(serie.midis), rms: volumesPorTrecho(g) });
      const at = tempoDeAtaque(serie, alvo);
      if (at !== undefined) extras.ataques!.push(at);
    }

    // Parte B: saltos
    for (const iv of plano.intervalos) {
      if (cancelado.current) return setFase(null);
      const notas = [iv.de, iv.de + iv.semitons];
      setFase({ parte: 'B', acao: 'ouvindo', texto: '👂 Escute as duas notas…', alvo: `Salto ${plano.intervalos.indexOf(iv) + 1} de ${plano.intervalos.length}` });
      await tocarSequencia(notas, 0.9);
      await espera(300);
      setFase({ parte: 'B', acao: 'cantando', texto: '🎤 Agora você: "lá" … "lá"', alvo: `Salto ${plano.intervalos.indexOf(iv) + 1} de ${plano.intervalos.length}` });
      const g = await gravarPor(3.5);
      if (!g) return setFase(null);
      clipados += g.clipados;
      extras.intervalos!.push({ nome: iv.nome, semitons: iv.semitons, cantado: segmentarNotas(serieAlturas(g.samples, g.sampleRate)) });
    }

    // Parte C: repetir melodia
    if (cancelado.current) return setFase(null);
    setFase({ parte: 'C', acao: 'ouvindo', texto: '👂 Escute a musiquinha (toca 2 vezes)…', alvo: `${plano.melodia.length} notas` });
    await tocarSequencia(plano.melodia, 0.55);
    await espera(400);
    await tocarSequencia(plano.melodia, 0.55); // toca 2 vezes para memorizar
    await espera(400);
    setFase({ parte: 'C', acao: 'cantando', texto: '🎤 Agora você: cante igual, só com "lá"', alvo: `${plano.melodia.length} notas` });
    const gm = await gravarPor(5);
    if (!gm) return setFase(null);
    extras.melodia = { alvo: plano.melodia, cantado: segmentarNotas(serieAlturas(gm.samples, gm.sampleRate)) };

    const a = avaliar(tentativas, membro.volumeFala ?? 0, clipados, extras);
    const atualizado: Membro = { ...membro, avaliacao: a, notaAfinacao: a.notaAfinacao };
    setFase(null);
    setFim(atualizado);
    if (a.notaAfinacao >= 80) soltarConfete();
    try {
      await salvarMembro(atualizado);
      await aoSalvar();
    } catch {
      setErro('O teste terminou, mas não consegui salvar. Verifique a internet.');
    }
  }

  if (fim)
    return (
      <section>
        {erro && <p className="msg-erro">{erro}</p>}
        <Relatorio membro={fim} ir={ir} />
        <div className="botoes">
          <button className="btn" onClick={() => setFim(null)}>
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
      {!fase ? (
        <>
          <p>É como brincar de eco: <strong>o celular canta, você repete</strong>. São 3 partes, mais ou menos 1 minuto e meio:</p>
          <ol className="lista-passos">
            <li><strong>👂 1 nota:</strong> escute e cante igual, com <b className="silaba">LÁÁÁ</b>. São {plano.notas.length} notas, uma de cada vez.</li>
            <li><strong>👂 2 notas:</strong> escute as duas e cante as duas, com <b className="silaba">LÁ</b> … <b className="silaba">LÁ</b>.</li>
            <li><strong>👂 Musiquinha:</strong> o celular toca uma frase curtinha 2 vezes. Cante igual, só com <b className="silaba">LÁ</b>.</li>
          </ol>
          <p className="dica">📱 Volume do celular alto, lugar silencioso. Cante no seu volume normal, sem gritar. Homens: cantem na voz normal de vocês, mesmo que saia mais grossa que o som do celular (está certo assim).</p>
          {erro && <p className="msg-erro">{erro}</p>}
          <button className="btn primario grande" onClick={() => void rodar()}>
            ▶ Começar
          </button>
        </>
      ) : (
        <>
          <p className="parte">{PARTES[fase.parte]}</p>
          <div className={`fase-afin ${fase.acao}`}>
            <Silabas texto={fase.texto} />
          </div>
          <p className="alvo">{fase.alvo}</p>
          {fase.acao === 'cantando' && <Medidor aoVivo={aoVivo} />}
          <button className="link" onClick={() => (cancelado.current = true)}>
            Cancelar
          </button>
        </>
      )}
    </section>
  );
}
