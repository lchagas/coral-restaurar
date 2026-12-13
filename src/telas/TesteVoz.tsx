import { useEffect, useRef, useState } from 'react';
import { Silabas } from '../componentes/Silabas';
import type { Tela } from '../App';
import { GuiaSirene } from '../componentes/GuiaSirene';
import { Medidor } from '../componentes/Medidor';
import { useGravacao } from '../componentes/useGravacao';
import { compactar, type Coleta, type Membro, naipe4 } from '../features/voz/agrupar';
import { classificar, extremoSustentado, type Amostras, type Genero } from '../features/voz/classificar';
import { volumeTipico, type Gravacao } from '../features/voz/gravador';
import { analisarFolego, type Folego } from '../features/voz/medidas';
import { estaveis, midiParaHz, percentil, serieAlturas } from '../features/voz/pitch';
import { analisarTimbre } from '../features/voz/timbre';
import { novoId, salvarMembro } from '../lib/dados';
import { CartaoVoz } from '../componentes/CartaoVoz';
import { soltarConfete } from '../componentes/confete';
import { CartaoResultado, CombinaCom, DetalhesTeste, VozExplicada } from './FichaMembro';
import { ehSuper, matchesDe } from '../features/voz/matching';

export const TEXTO_LEITURA =
  'Bom dia! Hoje eu estou fazendo o teste de voz do coral. Cantar é uma forma de levar alegria e esperança a quem precisa. ' +
  'Quando visitamos um hospital, um asilo ou um orfanato, cada voz faz diferença. ' +
  'Por isso eu leio com calma, devagar, na minha voz natural de conversa, como se estivesse falando com um amigo.';

import { ETAPAS, type EtapaId, type Gravada, type Passo } from './etapas';


/**
 * Mínimo de voz captada em cada etapa (pedaços de ~23 ms). Antes bastavam 10 pedaços (0,2 s), e houve
 * louvor medido com meio segundo de voz. Leitura: 1 s de voz clara; louvor: 1,5 s de notas firmes
 * (4 s pedia "refazer" toda hora com gente de verdade, dez/2026).
 */
const MINIMO: Record<Gravada, number> = { leitura: 45, musica: 65, subir: 10, descer: 10, folego: 0 };
/** Depois de 2 tentativas, aceita o que tiver (com pelo menos isso) para a pessoa não desanimar. */
const MINIMO_TOLERANTE = 20;

/** A subida mal saiu do confortável (menos de 5 semitons acima): a pessoa provavelmente parou com medo da voz fininha. */
function subiuPouco(notas: number[], inicio: number): boolean {
  const topo = extremoSustentado(notas, 'agudo');
  return topo === undefined || topo < inicio + 5;
}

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
  // escala guiada antiga: não existe mais no teste, mas quem já fez continua com o dado (só aumenta a extensão)
  const escalaUtil: Amostras['escalaUtil'] | null | undefined = anterior?.escalaUtil;
  const [guiada, setGuiada] = useState<NonNullable<Coleta['guiada']>>(anterior?.guiada ?? {});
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

  const [tentativas, setTentativas] = useState<Partial<Record<Gravada, number>>>({});
  async function gravar(id: Gravada) {
    ext.current = {};
    setExtVis({});
    const g = await rec.iniciar();
    if (!g) return;
    const serie = serieAlturas(g.samples, g.sampleRate);
    setRefeita(true);
    setTentativas((t) => ({ ...t, [id]: (t[id] ?? 0) + 1 }));
    // fala varia de altura o tempo todo: "nota firme" jogava fora quase tudo (às vezes só 1 s de 30 s lidos).
    // Para a leitura vale todo pedaço com voz clara (já sem oitava trocada e estalos).
    setColetas((c) => ({ ...c, [id]: id === 'leitura' ? serie.midis.filter((x) => !Number.isNaN(x)) : estaveis(serie.midis) }));
    if (id === 'leitura') setVolumeFala(volumeTipico(g));
    if (id === 'musica') setGravMusica(g);
    if (id === 'folego') setFolego(analisarFolego(serie));
  }

  const qtd = (id: Gravada | 'escala') => (id === 'escala' ? 99 : (coletas[id]?.length ?? 0));
  const pronto = (id: Gravada | 'escala') =>
    apenas === id && !refeita
      ? false
      : id === 'escala'
        ? true
        : id === 'folego'
          ? !!folego
          : qtd(id) >= MINIMO[id] || ((tentativas[id] ?? 0) >= 2 && qtd(id) >= MINIMO_TOLERANTE);
  const faltando = ETAPAS.filter((e) => !pronto(e.id));
  const inicioEscala = Math.round(
    coletas.musica?.length ? percentil(coletas.musica, 0.5) : genero === 'masculino' ? 52 : 62,
  );
  const ehEscada = etapa?.id === 'subir' || etapa?.id === 'descer';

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
      guiada,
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
          <small>É com este teste que o app encontra a sua <strong>❤️ Voz Gêmea</strong>, e as <strong>⭐ vozes muito parecidas</strong> com a sua. Quanto mais caprichado, mais certinho fica quem canta grudado em quem!</small>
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
          return sup.length ? (
            <div className="banner-super">
              ⭐ <strong>Voz muito parecida</strong> com {sup.map((m) => m.b.nome).join(', ')}! Cantem juntinhos.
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
      <p>
        <Silabas texto={etapa.instrucao} />
      </p>
      {etapa.id === 'leitura' && <blockquote className="texto-leitura">{TEXTO_LEITURA}</blockquote>}

      {rec.gravando && <Medidor aoVivo={rec.aoVivo} min={etapa.id === 'descer' ? extVis.min : undefined} max={etapa.id === 'subir' ? extVis.max : undefined} />}
      {rec.erro && <p className="msg-erro">{rec.erro}</p>}

      {ehEscada ? (
        !pronto(etapa.id) || (apenas === etapa.id && !refeita) ? (
          <GuiaSirene
            key={`${etapa.id}-${inicioEscala}`}
            inicio={inicioEscala}
            direcao={etapa.id === 'subir' ? 1 : -1}
            genero={genero || 'feminino'}
            aoTerminar={(r) => {
              const id = etapa.id as 'subir' | 'descer';
              setColetas((c) => ({ ...c, [id]: r.notas }));
              setGuiada((g) => ({ ...g, [id]: true }));
              if (id === 'subir') setPassagem(r.virada);
              setRefeita(true);
            }}
          />
        ) : (
          <>
            {etapa.id === 'subir' && genero === 'feminino' && subiuPouco(coletas.subir ?? [], inicioEscala) && (
              <p className="msg-erro">
                Parece que a voz parou cedo. Que tal tentar de novo? Lá no alto a voz fica fininha, como voz de criança: é normal e é isso que queremos ouvir. 😊
              </p>
            )}
            <button className="btn" onClick={() => setColetas((c) => ({ ...c, [etapa.id]: undefined }))}>
              🔁 Fazer de novo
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
            <p className="msg-erro">Captei pouca voz. Grave de novo com o celular a um palmo da boca{etapa.id === "musica" ? ", cantando o trecho inteiro (uns 15 segundos)" : etapa.id === "leitura" ? ", lendo o texto inteiro" : ""}.</p>
          )}
          {!rec.gravando && etapa.id === 'folego' && folego && (
            <p className={apenas && !refeita ? 'sub' : 'ok'}>
              {apenas && !refeita ? 'Resultado anterior: ' : '✔ '}
              {folego.segundos.toFixed(1).replace('.', ',')} segundos num fôlego só.
            </p>
          )}
        </>
      )}
      {!rec.gravando && pronto(etapa.id) && !(apenas === etapa.id && !refeita) && etapa.id !== 'folego' && <p className="ok">✔ {ehEscada ? 'Pronto!' : 'Gravação boa!'}</p>}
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
