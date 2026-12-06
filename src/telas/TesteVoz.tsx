import { useEffect, useRef, useState } from 'react';
import type { Tela } from '../App';
import { EscalaGuiada } from '../componentes/EscalaGuiada';
import { Medidor } from '../componentes/Medidor';
import { useGravacao } from '../componentes/useGravacao';
import { compactar, type Coleta, type Membro } from '../features/voz/agrupar';
import { classificar, type Amostras, type Genero } from '../features/voz/classificar';
import { volumeTipico, type Gravacao } from '../features/voz/gravador';
import { analisarFolego, detectarPassagem, type Folego } from '../features/voz/medidas';
import { estaveis, midiParaHz, nomeNota, percentil, serieAlturas } from '../features/voz/pitch';
import { analisarTimbre } from '../features/voz/timbre';
import { novoId, salvarMembro } from '../lib/dados';
import { naipe4 } from '../componentes/EditarDados';
import { CartaoVoz } from '../componentes/CartaoVoz';
import { soltarConfete } from '../componentes/confete';
import { CartaoResultado, CombinaCom, DetalhesTeste, VozExplicada } from './FichaMembro';
import { ehRaro, ehSuper, matchesDe } from '../features/voz/matching';

export const TEXTO_LEITURA =
  'Bom dia! Hoje eu estou fazendo o teste de voz do coral. Cantar é uma forma de levar alegria e esperança a quem precisa. ' +
  'Quando visitamos um hospital, um asilo ou um orfanato, cada voz faz diferença. ' +
  'Por isso eu leio com calma, devagar, na minha voz natural de conversa, como se estivesse falando com um amigo.';

import { ETAPAS, type EtapaId, type Gravada, type Passo } from './etapas';


export default function TesteVoz({
  ir,
  aoSalvar,
  todos,
  existente,
  apenas,
}: {
  ir: (t: Tela) => void;
  aoSalvar: () => Promise<void>;
  todos: Membro[];
  existente?: Membro;
  /** Refazer só esta etapa, mantendo as outras do teste anterior. */
  apenas?: EtapaId;
}) {
  const anterior = apenas ? existente?.coleta : undefined;
  const [passo, setPasso] = useState<Passo>(apenas ?? (existente?.resultado ? 'leitura' : 'dados'));
  const [nome, setNome] = useState(existente?.nome ?? '');
  const [genero, setGenero] = useState<Genero | ''>(existente?.genero ?? '');
  const [idade, setIdade] = useState(existente?.idade?.toString() ?? '');
  const [coletas, setColetas] = useState<Partial<Record<Gravada, number[]>>>(() =>
    anterior ? { leitura: anterior.leitura, musica: anterior.musica, subir: anterior.subir, descer: anterior.descer } : {},
  );
  const [passagem, setPassagem] = useState<number | undefined>(anterior?.passagem ?? undefined);
  const [folego, setFolego] = useState<Folego | undefined>(anterior?.folego ?? undefined);
  const [escalaUtil, setEscalaUtil] = useState<Amostras['escalaUtil'] | null | undefined>(apenas === 'escala' ? undefined : anterior?.escalaUtil);
  const [volumeFala, setVolumeFala] = useState(apenas ? (existente?.volumeFala ?? 0) : 0);
  const [gravMusica, setGravMusica] = useState<Gravacao | null>(null);
  const [membro, setMembro] = useState<Membro | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [refeita, setRefeita] = useState(false); // no modo "apenas": a etapa já foi gravada de novo?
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

  async function gravar(id: Gravada) {
    ext.current = {};
    setExtVis({});
    const g = await rec.iniciar();
    if (!g) return;
    const serie = serieAlturas(g.samples, g.sampleRate);
    setRefeita(true);
    setColetas((c) => ({ ...c, [id]: estaveis(serie.midis) }));
    if (id === 'leitura') setVolumeFala(volumeTipico(g));
    if (id === 'musica') setGravMusica(g);
    if (id === 'subir') setPassagem(detectarPassagem(serie));
    if (id === 'folego') setFolego(analisarFolego(serie));
  }

  const qtd = (id: Gravada | 'escala') => (id === 'escala' ? (escalaUtil === undefined ? 0 : 99) : (coletas[id]?.length ?? 0));
  const pronto = (id: Gravada | 'escala') =>
    apenas === id && !refeita
      ? false
      : id === 'escala'
        ? escalaUtil !== undefined
        : id === 'folego'
          ? !!folego
          : qtd(id) >= (id === 'leitura' ? 5 : 10);
  const faltando = ETAPAS.filter((e) => !pronto(e.id));
  const inicioEscala = Math.round(
    coletas.musica?.length ? percentil(coletas.musica, 0.5) : genero === 'masculino' ? 52 : 62,
  );

  const ehSuperAlgum = (m: Membro) => matchesDe(m, [...todos.filter((x) => x.id !== m.id), m]).some((x) => ehSuper(x.pontos));

  async function concluir() {
    if (!genero) return;
    setSalvando(true);
    setErro('');
    const a: Amostras = {
      fala: coletas.leitura ?? [],
      musica: coletas.musica ?? [],
      subir: coletas.subir ?? [],
      descer: coletas.descer ?? [],
      escalaUtil: escalaUtil ?? undefined,
      passagem,
      folego,
    };
    const resultado = classificar(a, genero);
    const idadeN = idade ? Number(idade) : undefined;
    if (idadeN !== undefined && idadeN < 16 && genero === 'masculino')
      resultado.avisos.push('Menino com menos de 16 anos: a voz pode estar em muda. Refaça o teste daqui a alguns meses.');
    if (idadeN !== undefined && idadeN >= 65)
      resultado.avisos.push('Acima de 65 anos o agudo costuma ficar mais curto: considere a região confortável mais que os extremos.');
    const timbre = gravMusica
      ? analisarTimbre(gravMusica.samples, gravMusica.sampleRate, midiParaHz(percentil(a.musica, 0.5)))
      : apenas
        ? existente?.timbre
        : undefined;
    const coleta: Coleta = {
      leitura: compactar(a.fala),
      musica: compactar(a.musica),
      subir: compactar(a.subir),
      descer: compactar(a.descer),
      escalaUtil: escalaUtil ?? null,
      passagem: passagem ?? null,
      folego: folego ?? null,
    };
    const m: Membro = {
      ...(existente ?? {}),
      id: existente?.id ?? novoId(),
      nome: nome.trim(),
      genero,
      idade: idadeN,
      // regente corrigiu a voz: refazer uma etapa não desfaz a escolha dele
      resultado: apenas && existente?.vozEscolhida ? { ...resultado, tipo: existente.vozEscolhida, naipe: naipe4(existente.vozEscolhida, resultado.naipe), fronteira: null } : resultado,
      vozEscolhida: apenas ? existente?.vozEscolhida : undefined,
      timbre,
      volumeFala,
      coleta,
      testadoEm: apenas ? (existente?.testadoEm ?? existente?.criadoEm) : new Date().toISOString(),
      // teste completo novo = nova sugestão; refazer uma etapa mantém a decisão do regente
      naipeConfirmado: apenas ? existente?.naipeConfirmado : undefined,
    };
    try {
      await salvarMembro(m);
      await aoSalvar();
      setMembro(m);
      setPasso('resultado');
      soltarConfete(ehSuperAlgum(m) ? 160 : 90);
    } catch (e) {
      console.error(e);
      setErro('Não consegui salvar. Verifique a internet e tente de novo.');
    }
    setSalvando(false);
  }

  if (passo === 'dados')
    return (
      <section className="cartao">
        <h2>{existente ? "Vamos começar!" : "Nova pessoa"}</h2>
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
        <div className="preparo">
          <strong>Para o resultado sair certinho:</strong>
          <ul>
            <li>🤫 Lugar silencioso: sem TV, música ou ventilador ligado.</li>
            <li>📱 Celular a um palmo da boca, sem fone de ouvido.</li>
            <li>🔥 Aqueça 2 minutinhos antes: faça a "sirene" (uuu subindo e descendo).</li>
            <li>🗣️ Cante no seu volume normal, sem gritar e sem cochichar.</li>
            <li>💧 Beba um gole de água antes de começar.</li>
          </ul>
          <small>É com este teste que o app encontra a sua <strong>❤️ Voz Gêmea</strong>, os <strong>💎 Matches Raros</strong> e os <strong>⭐ Super Matches</strong>. Quanto mais caprichado, mais certinho fica quem canta grudado em quem!</small>
        </div>
        <button className="btn primario grande" disabled={!nome.trim() || !genero} onClick={() => setPasso('leitura')}>
          Começar o teste →
        </button>
      </section>
    );

  if (passo === 'resultado' && membro)
    return (
      <section>
        <div className="salvo">✔ Dados de {membro.nome} salvos!</div>
        <CartaoVoz membro={membro} todos={[...todos.filter((x) => x.id !== membro.id), membro]} />
        {(() => {
          const sup = matchesDe(membro, [...todos.filter((x) => x.id !== membro.id), membro]).filter((m) => ehSuper(m.pontos));
          const raro = sup.some((m) => ehRaro(m.pontos));
          return sup.length ? (
            <div className="banner-super">
              {raro ? '💎' : '⭐'} <strong>{raro ? 'Match Raro' : 'Super Match'}</strong> com {sup.map((m) => m.b.nome).join(', ')}! Vozes {raro ? 'quase iguais' : 'muito parecidas'}: cantem juntinhos.
            </div>
          ) : null;
        })()}
        <CartaoResultado membro={membro} />
        <VozExplicada membro={membro} ir={ir} />
        <DetalhesTeste membro={membro} />
        <CombinaCom membro={membro} todos={[...todos.filter((x) => x.id !== membro.id), membro]} ir={ir} />
        <div className="botoes">
          <button className="btn primario grande" onClick={() => ir({ nome: 'novo' })}>
            🎙️ Próxima pessoa
          </button>
          <button className="btn" onClick={() => ir({ nome: 'afinacao', id: membro.id })}>
            🎯 Fazer teste de afinação agora
          </button>
          <button className="btn" onClick={() => ir({ nome: 'ficha', id: membro.id })}>
            Ver ficha completa
          </button>
        </div>
      </section>
    );

  if (!etapa) return null;
  const i = ETAPAS.indexOf(etapa);
  const proxima = ETAPAS[i + 1];
  return (
    <section className="cartao">
      {!apenas && (
        <div className="etapas-nav" aria-label="Etapas do teste">
          {ETAPAS.map((e, k) => (
            <button
              key={e.id}
              disabled={rec.gravando}
              className={k === i ? 'atual' : pronto(e.id) ? 'feito' : ''}
              onClick={() => setPasso(e.id)}
              aria-label={`Ir para ${e.titulo}`}
            >
              {pronto(e.id) && k !== i ? '✔' : k + 1}
            </button>
          ))}
        </div>
      )}
      <p className="quem">
        {nome}
        {apenas && ' · refazendo só esta etapa'}
      </p>
      <h2>{etapa.titulo}</h2>
      <p>{etapa.instrucao}</p>
      {etapa.id === 'leitura' && <blockquote className="texto-leitura">{TEXTO_LEITURA}</blockquote>}

      {rec.gravando && <Medidor aoVivo={rec.aoVivo} min={etapa.id === 'descer' ? extVis.min : undefined} max={etapa.id === 'subir' ? extVis.max : undefined} />}
      {rec.erro && <p className="msg-erro">{rec.erro}</p>}

      {etapa.id === 'escala' ? (
        escalaUtil === undefined ? (
          <EscalaGuiada key={inicioEscala} inicio={inicioEscala} aoTerminar={(r) => {
            setEscalaUtil(r);
            setRefeita(true);
          }} />
        ) : (
          <>
            <p className="ok">
              {escalaUtil ? `✔ Cantou afinada de ${nomeNota(escalaUtil.grave)} até ${nomeNota(escalaUtil.agudo)}.` : 'Não deu para medir a escala.'}
            </p>
            <button className="btn" onClick={() => setEscalaUtil(undefined)}>
              🔁 Fazer a escala de novo
            </button>
          </>
        )
      ) : (
        <>
          {rec.gravando ? (
            <button className="btn gravando grande" onClick={() => void rec.parar()}>
              ⏹ Parar ({Math.floor(rec.seg)}s)
            </button>
          ) : (
            <button className={`btn grande ${pronto(etapa.id) ? '' : 'primario'}`} onClick={() => void gravar(etapa.id as Gravada)}>
              {qtd(etapa.id) && !(apenas && !refeita) ? '🔁 Gravar de novo' : '🎙️ Gravar'}
            </button>
          )}

          {!rec.gravando && qtd(etapa.id) > 0 && !pronto(etapa.id) && !(apenas && !refeita) && (
            <p className="msg-erro">Captei pouca voz. Grave de novo um pouco mais perto do celular.</p>
          )}
          {!rec.gravando && etapa.id === 'folego' && folego && (
            <p className={apenas && !refeita ? 'sub' : 'ok'}>
              {apenas && !refeita ? 'Resultado anterior: ' : '✔ '}
              {folego.segundos.toFixed(1).replace('.', ',')} segundos num fôlego só.
            </p>
          )}
        </>
      )}
      {!rec.gravando && pronto(etapa.id) && etapa.id !== 'escala' && etapa.id !== 'folego' && <p className="ok">✔ Gravação boa!</p>}
      {erro && <p className="msg-erro">{erro}</p>}

      {!rec.gravando && apenas && pronto(etapa.id) && (
        <button className="btn primario grande" disabled={salvando} onClick={() => void concluir()}>
          {salvando ? 'Analisando…' : '✨ Salvar e ver o novo resultado'}
        </button>
      )}
      {!rec.gravando && apenas && (
        <button className="link" onClick={() => ir({ nome: 'ficha', id: existente!.id })}>
          Cancelar (manter o teste anterior)
        </button>
      )}

      {!rec.gravando && !apenas && pronto(etapa.id) && proxima && (
        <button className="btn primario grande" onClick={() => setPasso(proxima.id)}>
          Próximo →
        </button>
      )}
      {!rec.gravando && !apenas && !pronto(etapa.id) && proxima && etapa.id !== 'leitura' && (
        <button className="link" onClick={() => setPasso(proxima.id)}>
          Pular esta etapa (dá para voltar depois)
        </button>
      )}
      {!rec.gravando && !apenas && !proxima && (
        <>
          {faltando.length > 0 && (
            <div className="faltando">
              <p>
                <strong>Faltou:</strong> toque para fazer agora.
              </p>
              {faltando
                .filter((e) => e.id !== etapa.id)
                .map((e) => (
                  <button key={e.id} className="btn" onClick={() => setPasso(e.id)}>
                    {e.titulo}
                  </button>
                ))}
            </div>
          )}
          <button
            className={`btn grande ${faltando.length ? '' : 'primario'}`}
            disabled={salvando || !pronto('leitura') || !pronto('musica')}
            onClick={() => void concluir()}
          >
            {salvando ? 'Analisando…' : faltando.length ? '✨ Ver resultado mesmo assim' : '✨ Ver resultado'}
          </button>
          {(!pronto('leitura') || !pronto('musica')) && <p className="sub">A leitura e o canto (etapas 1 e 2) são obrigatórios.</p>}
        </>
      )}
    </section>
  );
}
