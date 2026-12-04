import { useEffect, useRef, useState } from 'react';
import type { Tela } from '../App';
import { Medidor } from '../componentes/Medidor';
import { useGravacao } from '../componentes/useGravacao';
import type { Membro } from '../features/voz/agrupar';
import { classificar, type Amostras, type Genero } from '../features/voz/classificar';
import { volumeTipico, type Gravacao } from '../features/voz/gravador';
import { analisarAudio, percentil } from '../features/voz/pitch';
import { analisarTimbre } from '../features/voz/timbre';
import { midiParaHz } from '../features/voz/pitch';
import { novoId, salvarMembro } from '../lib/dados';
import { CartaoResultado } from './FichaMembro';

export const TEXTO_LEITURA =
  'Bom dia! Hoje eu estou fazendo o teste de voz do coral. Cantar é uma forma de levar alegria e esperança a quem precisa. ' +
  'Quando visitamos um hospital, um asilo ou um orfanato, cada voz faz diferença. ' +
  'Por isso eu leio com calma, devagar, na minha voz natural de conversa, como se estivesse falando com um amigo.';

type Passo = 'dados' | 'leitura' | 'musica' | 'subir' | 'descer' | 'resultado';
const ETAPAS: { id: Exclude<Passo, 'dados' | 'resultado'>; titulo: string; instrucao: string; max: number }[] = [
  { id: 'leitura', titulo: '1. Leitura', instrucao: 'Leia o texto abaixo em voz alta, na sua voz normal de conversa.', max: 40 },
  { id: 'musica', titulo: '2. Cantar um trecho', instrucao: 'Cante um trecho de um louvor que você conhece bem (o refrão já basta), no tom que for mais confortável. Uns 15 a 20 segundos.', max: 40 },
  { id: 'subir', titulo: '3. Subir', instrucao: 'Faça "uuu" começando numa nota confortável e vá subindo devagar, como uma sirene, até o mais agudo que conseguir SEM forçar. Pode fazer 2 vezes.', max: 25 },
  { id: 'descer', titulo: '4. Descer', instrucao: 'Agora o contrário: "uuu" começando confortável e descendo devagar até o mais grave que conseguir, sem forçar. Pode fazer 2 vezes.', max: 25 },
];

export default function TesteVoz({ ir, aoSalvar, existente }: { ir: (t: Tela) => void; aoSalvar: () => Promise<void>; existente?: Membro }) {
  const [passo, setPasso] = useState<Passo>(existente ? 'leitura' : 'dados');
  const [nome, setNome] = useState(existente?.nome ?? '');
  const [genero, setGenero] = useState<Genero | ''>(existente?.genero ?? '');
  const [idade, setIdade] = useState(existente?.idade?.toString() ?? '');
  const [amostras, setAmostras] = useState<Partial<Amostras>>({});
  const [volumeFala, setVolumeFala] = useState(0);
  const [gravMusica, setGravMusica] = useState<Gravacao | null>(null);
  const [membro, setMembro] = useState<Membro | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const etapa = ETAPAS.find((e) => e.id === passo);
  const rec = useGravacao(etapa?.max ?? 30);

  // mais grave/mais aguda ao vivo nas etapas de subir/descer
  const ext = useRef<{ min?: number; max?: number }>({});
  const [extVis, setExtVis] = useState<{ min?: number; max?: number }>({});
  useEffect(() => {
    const m = rec.aoVivo.midi;
    if (m === null) return;
    const e = ext.current;
    if (e.min === undefined || m < e.min) e.min = m;
    if (e.max === undefined || m > e.max) e.max = m;
    setExtVis({ ...e });
  }, [rec.aoVivo.midi]);

  async function gravar(id: (typeof ETAPAS)[number]['id']) {
    ext.current = {};
    setExtVis({});
    const g = await rec.iniciar();
    if (!g) return;
    const alturas = analisarAudio(g.samples, g.sampleRate);
    setAmostras((a) => ({ ...a, [id]: alturas }));
    if (id === 'leitura') {
      setAmostras((a) => ({ ...a, fala: alturas }));
      setVolumeFala(volumeTipico(g));
    }
    if (id === 'musica') setGravMusica(g);
  }

  const qtd = (id: string) => (id === 'leitura' ? amostras.fala : amostras[id as keyof Amostras])?.length ?? 0;
  const pronto = (id: string) => qtd(id) >= (id === 'leitura' ? 5 : 10);

  async function concluir() {
    if (!genero) return;
    setSalvando(true);
    setErro('');
    const a: Amostras = { fala: amostras.fala ?? [], musica: amostras.musica ?? [], subir: amostras.subir ?? [], descer: amostras.descer ?? [] };
    const resultado = classificar(a, genero);
    const idadeN = idade ? Number(idade) : undefined;
    if (idadeN !== undefined && idadeN < 16 && genero === 'masculino')
      resultado.avisos.push('Menino com menos de 16 anos: a voz pode estar em muda. Refaça o teste daqui a alguns meses.');
    if (idadeN !== undefined && idadeN >= 65)
      resultado.avisos.push('Acima de 65 anos o agudo costuma ficar mais curto: considere a região confortável mais que os extremos.');
    const timbre = gravMusica ? analisarTimbre(gravMusica.samples, gravMusica.sampleRate, midiParaHz(percentil(a.musica, 0.5))) : undefined;
    const m: Membro = {
      ...(existente ?? {}),
      id: existente?.id ?? novoId(),
      nome: nome.trim(),
      genero,
      idade: idadeN,
      resultado,
      timbre,
      volumeFala,
      naipeConfirmado: undefined, // novo teste = nova sugestão
    };
    try {
      await salvarMembro(m);
      await aoSalvar();
      setMembro(m);
      setPasso('resultado');
    } catch (e) {
      console.error(e);
      setErro('Não consegui salvar. Verifique a internet e tente de novo.');
    }
    setSalvando(false);
  }

  if (passo === 'dados')
    return (
      <section className="cartao">
        <h2>Nova pessoa</h2>
        <label>
          Nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Marta" autoFocus />
        </label>
        <label>
          Idade
          <input type="number" inputMode="numeric" min={5} max={110} value={idade} onChange={(e) => setIdade(e.target.value)} placeholder="Ex.: 35" />
        </label>
        <div className="rotulo">Voz</div>
        <div className="opcoes">
          <button className={`opcao ${genero === 'feminino' ? 'sel' : ''}`} onClick={() => setGenero('feminino')}>
            👩 Feminina
          </button>
          <button className={`opcao ${genero === 'masculino' ? 'sel' : ''}`} onClick={() => setGenero('masculino')}>
            👨 Masculina
          </button>
        </div>
        <p className="dica">Dica: faça o teste num lugar silencioso, com o celular a um palmo da boca da pessoa.</p>
        <button className="btn primario grande" disabled={!nome.trim() || !genero} onClick={() => setPasso('leitura')}>
          Começar o teste →
        </button>
      </section>
    );

  if (passo === 'resultado' && membro)
    return (
      <section>
        <div className="salvo">✔ Dados de {membro.nome} salvos!</div>
        <CartaoResultado membro={membro} />
        <div className="botoes">
          <button className="btn primario grande" onClick={() => ir({ nome: 'novo' })}>
            🎙️ Próxima pessoa
          </button>
          <button className="btn" onClick={() => ir({ nome: 'afinacao', id: membro.id })}>
            🎯 Fazer teste de afinação agora
          </button>
          <button className="btn" onClick={() => ir({ nome: 'ficha', id: membro.id })}>
            Ver ficha / confirmar naipe
          </button>
        </div>
      </section>
    );

  if (!etapa) return null;
  const i = ETAPAS.indexOf(etapa);
  const proxima = ETAPAS[i + 1];
  return (
    <section className="cartao">
      <div className="progresso">
        {ETAPAS.map((e, k) => (
          <span key={e.id} className={k < i ? 'feito' : k === i ? 'atual' : ''} />
        ))}
      </div>
      <p className="quem">{nome}</p>
      <h2>{etapa.titulo}</h2>
      <p>{etapa.instrucao}</p>
      {etapa.id === 'leitura' && <blockquote className="texto-leitura">{TEXTO_LEITURA}</blockquote>}

      {rec.gravando && <Medidor aoVivo={rec.aoVivo} min={etapa.id === 'descer' ? extVis.min : undefined} max={etapa.id === 'subir' ? extVis.max : undefined} />}
      {rec.erro && <p className="msg-erro">{rec.erro}</p>}

      {rec.gravando ? (
        <button className="btn gravando grande" onClick={() => void rec.parar()}>
          ⏹ Parar ({Math.floor(rec.seg)}s)
        </button>
      ) : (
        <button className={`btn grande ${pronto(etapa.id) ? '' : 'primario'}`} onClick={() => void gravar(etapa.id)}>
          {qtd(etapa.id) ? '🔁 Gravar de novo' : '🎙️ Gravar'}
        </button>
      )}

      {!rec.gravando && qtd(etapa.id) > 0 && !pronto(etapa.id) && (
        <p className="msg-erro">Captei pouca voz. Grave de novo um pouco mais perto do celular.</p>
      )}
      {!rec.gravando && pronto(etapa.id) && <p className="ok">✔ Gravação boa!</p>}
      {erro && <p className="msg-erro">{erro}</p>}

      {!rec.gravando && pronto(etapa.id) &&
        (proxima ? (
          <button className="btn primario grande" onClick={() => setPasso(proxima.id)}>
            Próximo →
          </button>
        ) : (
          <button className="btn primario grande" disabled={salvando} onClick={() => void concluir()}>
            {salvando ? 'Analisando…' : '✨ Ver resultado'}
          </button>
        ))}
      {!rec.gravando && !pronto(etapa.id) && etapa.id !== 'leitura' && (
        <button className="link" onClick={() => (proxima ? setPasso(proxima.id) : void concluir())}>
          Pular esta etapa
        </button>
      )}
    </section>
  );
}
