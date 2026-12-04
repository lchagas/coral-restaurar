import { useRef, useState } from 'react';
import { Gravador, type AoVivo } from '../features/voz/gravador';
import { analisarAudio, percentil } from '../features/voz/pitch';
import { tocarNota } from '../features/voz/som';
import { Medidor } from './Medidor';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PASSO = 2; // sobe/desce de tom em tom
const TOLERANCIA = 60; // cents para considerar que acertou a nota
const JANELA = 2.6; // segundos para a pessoa cantar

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
    await tocarNota(nota, 1.6);
    await espera(150);
    if (cancelado.current) return null;
    setFase('cantando');
    const g = new Gravador();
    try {
      await g.iniciar(setAoVivo);
    } catch {
      setErro('Não consegui usar o microfone. Libere o acesso nas permissões do navegador.');
      return null;
    }
    await espera(JANELA * 1000);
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

  const ultima = tentativas[tentativas.length - 1];

  if (fase === 'parado')
    return (
      <>
        <div className="como-escala">
          <div>
            <span>👂</span>Ouça a nota
          </div>
          <div>
            <span>🎤</span>Cante "LÁ"
          </div>
          <div>
            <span>🔁</span>Repete sozinho
          </div>
        </div>
        <p className="dica">Deixe o volume do celular no máximo.</p>
        {erro && <p className="msg-erro">{erro}</p>}
        <button className="btn primario grande" onClick={() => void rodar()}>
          ▶ Começar a escala
        </button>
      </>
    );

  return (
    <div className="escala">
      <div className={`bolha ${fase}`}>
        {fase === 'ouvindo' ? (
          <>
            <span>👂</span>OUÇA
          </>
        ) : (
          <>
            <span>🎤</span>CANTE &ldquo;{silaba}&rdquo;
          </>
        )}
      </div>
      <div className="tempo-trilho">{fase === 'cantando' && <i key={tentativas.length} className="tempo" style={{ animationDuration: `${JANELA}s` }} />}</div>
      <p className="alvo">
        {lado === 'subindo' ? '⬆ subindo' : '⬇ descendo'} · nota {tentativas.length + 1}
        {ultima && <span className={ultima.ok ? 'ult ok' : 'ult errou'}>{ultima.ok ? ' · anterior ✔' : ' · anterior ✖'}</span>}
      </p>
      {fase === 'cantando' && <Medidor aoVivo={aoVivo} />}
      <button className="btn" onClick={() => (forcou.current = true)}>
        😣 Está forçando: {lado === 'subindo' ? 'parar de subir' : 'parar de descer'}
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
