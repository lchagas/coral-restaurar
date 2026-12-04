import { useRef, useState } from 'react';
import { Gravador, type AoVivo } from '../features/voz/gravador';
import { analisarAudio, nomeNota, percentil } from '../features/voz/pitch';
import { tocarNota } from '../features/voz/som';
import { Medidor } from './Medidor';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PASSO = 2; // sobe/desce de tom em tom
const TOLERANCIA = 60; // cents para considerar que acertou a nota

interface Tentativa {
  nota: number;
  ok: boolean;
}

/**
 * Escala guiada (como numa audição de coro): o app toca uma nota, a pessoa repete;
 * sobe de tom em tom até errar 2 vezes seguidas (ou o regente apertar "forçou"), depois desce.
 * Resultado: a extensão ÚTIL, ou seja, as notas que a pessoa canta afinada.
 */
export function EscalaGuiada({ inicio, aoTerminar }: { inicio: number; aoTerminar: (r: { grave: number; agudo: number } | null) => void }) {
  const [fase, setFase] = useState<'parado' | 'ouvindo' | 'cantando'>('parado');
  const [lado, setLado] = useState<'subindo' | 'descendo'>('subindo');
  const [atual, setAtual] = useState(inicio);
  const [tentativas, setTentativas] = useState<Tentativa[]>([]);
  const [aoVivo, setAoVivo] = useState<AoVivo>({ midi: null, rms: 0 });
  const [erro, setErro] = useState('');
  const forcou = useRef(false);
  const cancelado = useRef(false);

  async function tentar(nota: number): Promise<boolean | null> {
    setAtual(nota);
    setFase('ouvindo');
    await tocarNota(nota, 1.1);
    await espera(120);
    if (cancelado.current) return null;
    setFase('cantando');
    const g = new Gravador();
    try {
      await g.iniciar(setAoVivo);
    } catch {
      setErro('Não consegui usar o microfone. Libere o acesso nas permissões do navegador.');
      return null;
    }
    await espera(2200);
    const grav = await g.parar();
    const alt = analisarAudio(grav.samples, grav.sampleRate);
    const ok = alt.length >= 6 && Math.abs(percentil(alt, 0.5) - nota) * 100 <= TOLERANCIA;
    setTentativas((t) => [...t, { nota, ok }]);
    return ok;
  }

  async function lado1(direcao: 1 | -1): Promise<number | null> {
    forcou.current = false;
    setLado(direcao > 0 ? 'subindo' : 'descendo');
    let nota = direcao > 0 ? inicio : inicio - PASSO;
    let melhor: number | null = null;
    let erros = 0;
    for (let i = 0; i < 14 && erros < 2 && !forcou.current; i++) {
      const ok = await tentar(nota);
      if (ok === null) return null;
      if (ok) {
        melhor = nota;
        erros = 0;
      } else erros++;
      nota += direcao * PASSO;
    }
    return melhor;
  }

  async function rodar() {
    cancelado.current = false;
    setErro('');
    setTentativas([]);
    const agudo = await lado1(1);
    const grave = cancelado.current ? null : await lado1(-1);
    setFase('parado');
    if (cancelado.current) return;
    const ok = [agudo, grave, inicio].filter((x): x is number => x !== null);
    aoTerminar(agudo === null && grave === null ? null : { grave: Math.min(...ok), agudo: Math.max(...ok) });
  }

  // "LÁ" no meio da voz; no agudo, "LU" ajuda a subir sem apertar a garganta
  const silaba = lado === 'subindo' && atual >= inicio + 6 ? 'LU' : 'LÁ';

  if (fase === 'parado')
    return (
      <>
        {erro && <p className="msg-erro">{erro}</p>}
        <button className="btn primario grande" onClick={() => void rodar()}>
          ▶ Começar a escala
        </button>
      </>
    );

  return (
    <div className="escala">
      <div className={`fase-afin ${fase}`}>{fase === 'ouvindo' ? '👂 Ouça…' : `🎤 Cante "${silaba}"!`}</div>
      <p className="alvo">
        {lado === 'subindo' ? '⬆ Subindo' : '⬇ Descendo'} · {nomeNota(atual)}
      </p>
      {fase === 'cantando' && <Medidor aoVivo={aoVivo} />}
      <div className="chips">
        {tentativas.map((t, i) => (
          <span key={i} className={t.ok ? 'ok' : 'errou'}>
            {nomeNota(t.nota).split(' ')[0]} {t.ok ? '✔' : '✖'}
          </span>
        ))}
      </div>
      <button className="btn" onClick={() => (forcou.current = true)}>
        😣 Está forçando: parar {lado === 'subindo' ? 'de subir' : 'de descer'}
      </button>
      <button
        className="link"
        onClick={() => {
          cancelado.current = true;
          forcou.current = true;
        }}
      >
        Cancelar escala
      </button>
    </div>
  );
}
