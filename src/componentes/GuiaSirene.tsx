import { useRef, useState } from 'react';
import { Gravador, type AoVivo } from '../features/voz/gravador';
import { estaveis, percentil, serieAlturas } from '../features/voz/pitch';
import { tocarNota } from '../features/voz/som';
import { Medidor } from './Medidor';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PASSO = 2; // de tom em tom
const JANELA = 2.8; // segundos para cantar cada degrau
const PERTO = 1.5; // semitons: "acompanhou" o degrau (bem generoso: aqui medimos até onde a voz vai, não a afinação)

export interface ResultadoSubida {
  /** Todas as notas firmes cantadas, na ordem (vão para a coleta, como a sirene antiga). */
  notas: number[];
  /** Homem: degrau em que a voz "virou" para o falsete (toque no botão). */
  virada?: number;
}

/**
 * "Escada" guiada no lugar da sirene livre: quem não estudou canto não sabe fazer sirene
 * (nos dados de dez/2026, quase todo mundo segurou UMA nota só). Aqui o app toca a nota, a pessoa
 * repete em "uuu", e o app sobe (ou desce) de tom em tom. Mede a nota que a pessoa CANTOU, não a tocada.
 * Para sozinha depois de 2 degraus seguidos em que a voz não foi mais longe, ou quando a pessoa toca "Não dá mais".
 */
export function GuiaSirene({
  inicio,
  direcao,
  genero,
  aoTerminar,
}: {
  inicio: number;
  direcao: 1 | -1;
  genero: 'feminino' | 'masculino';
  aoTerminar: (r: ResultadoSubida) => void;
}) {
  const [fase, setFase] = useState<'parado' | 'ouvindo' | 'cantando'>('parado');
  const [degrau, setDegrau] = useState(0);
  const [aoVivo, setAoVivo] = useState<AoVivo>({ midi: null, rms: 0 });
  const [ultimoOk, setUltimoOk] = useState<boolean | null>(null);
  const [erro, setErro] = useState('');
  const parar = useRef<'nao' | 'chega' | 'virou' | 'cancelar'>('nao');
  const sinal = () => parar.current; // lido de novo a cada vez (o botão muda no meio do degrau)

  async function rodar() {
    parar.current = 'nao';
    setErro('');
    setUltimoOk(null);
    const notas: number[] = [];
    let erros = 0;
    let virada: number | undefined;
    let melhor: number | null = null; // nota mais longe que a pessoa já cantou
    // começa um pouco antes do confortável para "pegar o embalo"
    let alvo = inicio - direcao * PASSO;
    for (let i = 0; i < 16 && erros < 2; i++) {
      setDegrau(i);
      setFase('ouvindo');
      await tocarNota(alvo, 1.4);
      await espera(120);
      if (sinal() !== 'nao') break;
      setFase('cantando');
      const g = new Gravador();
      try {
        await g.iniciar(setAoVivo);
      } catch {
        setErro('Não consegui usar o microfone. Libere o acesso nas permissões do navegador.');
        setFase('parado');
        return;
      }
      const t0 = Date.now();
      while (Date.now() - t0 < JANELA * 1000 && sinal() === 'nao') await espera(100);
      const grav = await g.parar();
      if (sinal() === 'cancelar') break;
      const firmes = estaveis(serieAlturas(grav.samples, grav.sampleRate).midis);
      const cantou = firmes.length >= 6 ? percentil(firmes.slice(Math.floor(firmes.length * 0.3)), 0.5) : null;
      // "acompanhou" = chegou perto da nota tocada OU, pelo menos, foi mais longe que antes.
      // Não exige afinação: aqui só importa até onde a voz vai (a escala antiga parava cedo demais por isso).
      const foiMaisLonge = cantou !== null && (melhor === null || direcao * (cantou - melhor) > 0.5);
      const ok = cantou !== null && (Math.abs(cantou - alvo) <= PERTO || foiMaisLonge);
      if (cantou !== null && (melhor === null || direcao * (cantou - melhor) > 0)) melhor = cantou;
      if (sinal() === 'virou') {
        // a voz virou no meio deste degrau: guarda o que veio ANTES do falsete (o degrau anterior)
        virada = alvo - direcao * PASSO;
        break;
      }
      notas.push(...firmes);
      setUltimoOk(ok);
      erros = ok ? 0 : erros + 1;
      if (sinal() === 'chega') break;
      alvo += direcao * PASSO;
    }
    // "virou" tocado enquanto o celular tocava a nota: a virada foi no degrau anterior
    if (sinal() === 'virou' && virada === undefined) virada = alvo - direcao * PASSO;
    setFase('parado');
    if (sinal() === 'cancelar') return;
    if (notas.length < 10) {
      setErro('Não consegui ouvir a sua voz. Chegue o celular a um palmo da boca e tente de novo.');
      return;
    }
    aoTerminar({ notas, virada });
  }

  const subindo = direcao > 0;
  const [exemplo, setExemplo] = useState<'' | 'celular' | 'voce'>('');

  /** Mostra como se faz: o celular toca, depois "você" repete (2 notas, a 2ª mais fina/grossa). */
  async function verExemplo() {
    for (const n of [inicio, inicio + direcao * PASSO]) {
      setExemplo('celular');
      await tocarNota(n, 1.1);
      setExemplo('voce');
      await espera(1300);
    }
    setExemplo('');
  }

  if (fase === 'parado')
    return (
      <>
        <ol className="passos-imitar">
          <li>
            <span>👂</span>
            <div>
              <b>Escute</b> a nota do celular
            </div>
          </li>
          <li>
            <span>🗣️</span>
            <div>
              <b>Imite</b> com <b className="silaba">UUU</b>, igualzinho
            </div>
          </li>
          <li>
            <span>{subindo ? '🐦' : '🐻'}</span>
            <div>
              A próxima nota vem um pouco mais <b>{subindo ? 'fina' : 'grossa'}</b>
            </div>
          </li>
        </ol>
        {exemplo ? (
          <div className={`exemplo-imitar ${exemplo}`}>
            {exemplo === 'celular' ? '📱 O celular canta…' : (
              <>
                🙂 Agora você imita: <b className="silaba">UUU</b>
              </>
            )}
          </div>
        ) : (
          <button className="btn" onClick={() => void verExemplo()}>
            👀 Ver um exemplo
          </button>
        )}
        <p className="dica">Volume do celular no máximo. Não precisa acertar perfeito: só imite até onde a voz for.</p>
        {erro && <p className="msg-erro">{erro}</p>}
        <button className="btn primario grande" disabled={!!exemplo} onClick={() => void rodar()}>
          ▶ Começar
        </button>
      </>
    );

  return (
    <div className="escala">
      <div className={`bolha ${fase}`}>
        {fase === 'ouvindo' ? (
          <>
            <span>👂</span>ESCUTE
          </>
        ) : (
          <>
            <span>🗣️</span>
            <div>
              IMITE: <b className="silaba">UUU</b>
            </div>
          </>
        )}
      </div>
      <div className="tempo-trilho">{fase === 'cantando' && <i key={degrau} className="tempo" style={{ animationDuration: `${JANELA}s` }} />}</div>
      <div className="degraus" aria-hidden>
        {Array.from({ length: degrau + 1 }, (_, k) => (
          <i key={k} style={{ height: `${subindo ? 10 + k * 5 : Math.max(8, 90 - k * 5)}px` }} className={subindo ? '' : 'desce'} />
        ))}
      </div>
      <p className="alvo">
        Nota {degrau + 1} · cada vez mais {subindo ? 'fina 🐦' : 'grossa 🐻'}
        {ultimoOk !== null && <span className={ultimoOk ? 'ult ok' : 'ult errou'}>{ultimoOk ? ' · muito bem! ✔' : ' · tudo bem, continue'}</span>}
      </p>
      {subindo && degrau >= 3 && (
        <p className="dica">
          {genero === 'feminino'
            ? 'Se a voz ficar fininha, como voz de criança, é normal: continue bem levinho! 🐦'
            : 'Se a voz ficar fininha (falsete), toque em "Minha voz ficou fininha".'}
        </p>
      )}
      {!subindo && degrau >= 3 && <p className="dica">Se a voz começar a roncar ou sumir, toque em "Não dá mais".</p>}
      {fase === 'cantando' && <Medidor aoVivo={aoVivo} />}
      {subindo && genero === 'masculino' && (
        <button className="btn" onClick={() => (parar.current = 'virou')}>
          🪶 Minha voz ficou fininha
        </button>
      )}
      <button className="btn" onClick={() => (parar.current = 'chega')}>
        ✋ Não dá mais
      </button>
      <button className="link" onClick={() => (parar.current = 'cancelar')}>
        Cancelar
      </button>
    </div>
  );
}
