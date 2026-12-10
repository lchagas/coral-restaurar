import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Membro } from './features/voz/agrupar';
import { acessoPendente, descobrirAcesso, listarMembros, listarParaMembro, modoDemo, supabase, usarConvite, type Acesso, type Entrada } from './lib/dados';
import { AcessoCtx } from './lib/acesso';
import Login from './telas/Login';
import Inicio from './telas/Inicio';
import type { EtapaId } from './telas/etapas';
import TesteVoz from './telas/TesteVoz';
import Divisao from './telas/Divisao';
import Mapa from './telas/Mapa';
import TesteAfinacao from './telas/TesteAfinacao';
import Exercicios from './telas/Exercicios';
import FichaMembro from './telas/FichaMembro';
import { Relatorio } from './telas/Relatorio';
import Pessoas from './telas/Pessoas';
import { CartaoPessoa } from './componentes/CartaoPessoa';

export type Tela =
  | { nome: 'inicio' }
  | { nome: 'novo' }
  | { nome: 'refazer'; membro: Membro; apenas?: EtapaId }
  | { nome: 'ficha'; id: string }
  | { nome: 'divisao' }
  | { nome: 'mapa' }
  | { nome: 'pessoas' }
  | { nome: 'afinacao'; id: string }
  | { nome: 'relatorio'; id: string }
  | { nome: 'exercicios'; destaque?: string };

/** Link do grupo (?coral=) ou link pessoal (?convite=): guarda e limpa o endereço. */
function lerEntrada(): Entrada | null {
  const q = new URLSearchParams(location.search);
  const coral = q.get('coral'), convite = q.get('convite');
  const e: Entrada | null = convite ? { tipo: 'convite', codigo: convite } : coral ? { tipo: 'coral', codigo: coral } : null;
  if (e) {
    sessionStorage.setItem('coral:entrada', JSON.stringify(e));
    history.replaceState(null, '', '/');
    return e;
  }
  const s = sessionStorage.getItem('coral:entrada');
  return s ? (JSON.parse(s) as Entrada) : null;
}

export default function App() {
  const [sessao, setSessao] = useState<Session | null | 'carregando'>(modoDemo ? null : 'carregando');
  const [entrada, setEntrada] = useState<Entrada | null>(() => (modoDemo ? null : lerEntrada()));
  const [acesso, setAcesso] = useState<Acesso | null>(modoDemo ? { regente: true } : null);
  const [tela, setTela] = useState<Tela>({ nome: 'inicio' });
  const [cartao, setCartao] = useState<string | null>(null);
  const [membros, setMembros] = useState<Membro[]>([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const logado = modoDemo || (sessao && sessao !== 'carregando');
  const uid = sessao && sessao !== 'carregando' ? sessao.user.id : null;

  // quem é: regente ou membro (e qual ficha é a dele)
  useEffect(() => {
    if (modoDemo) return;
    if (!uid) return setAcesso(null);
    let vivo = true;
    void (async () => {
      try {
        if (acessoPendente.p) await acessoPendente.p.catch(() => undefined); // conta nova sendo ligada à ficha
        let a = await descobrirAcesso(uid);
        // já tinha login e abriu um link pessoal (ex.: trocou de celular): liga a ficha a esta conta
        const guardada = sessionStorage.getItem('coral:entrada');
        const ent = guardada ? (JSON.parse(guardada) as Entrada) : null;
        if (!a.regente && ent?.tipo === 'convite') {
          await usarConvite(ent.codigo, (sessao as Session).user.email?.split('@')[0] ?? '').catch((e) => console.error(e));
          a = await descobrirAcesso(uid);
        }
        sessionStorage.removeItem('coral:entrada');
        if (vivo) {
          setEntrada(null);
          setAcesso(a);
        }
      } catch (e) {
        console.error(e);
        if (vivo) setErro('Não consegui verificar o seu acesso. Verifique a internet.');
      }
    })();
    return () => {
      vivo = false;
    };
  }, [uid]); // eslint-disable-line

  const recarregar = useCallback(async () => {
    if (!acesso) return;
    try {
      setMembros(acesso.regente ? await listarMembros(acesso.semAcessos) : acesso.meuId ? await listarParaMembro(acesso.meuId) : []);
      setErro('');
    } catch (e) {
      setErro('Não consegui carregar os membros. Verifique a internet.');
      console.error(e);
    }
  }, [acesso]);
  useEffect(() => {
    if (logado && acesso) void recarregar();
  }, [logado, acesso, recarregar]);

  const ir = (t: Tela) => {
    // membro: a ficha de outra pessoa vira o cartãozinho simples (voz e lugar no palco)
    if (t.nome === 'ficha' && acesso && !acesso.regente && t.id !== acesso.meuId) {
      setCartao(t.id);
      return;
    }
    if (t.nome === 'ficha' && acesso && !acesso.regente && t.id === acesso.meuId) t = { nome: 'inicio' };
    setCartao(null);
    setTela(t);
    window.scrollTo(0, 0);
    if (t.nome === 'inicio' || t.nome === 'divisao' || t.nome === 'mapa' || t.nome === 'pessoas') void recarregar();
  };

  if (sessao === 'carregando') return <div className="centro">Carregando…</div>;
  if (!logado) return <Login entrada={entrada} />;
  if (!acesso) return <div className="centro">{erro || 'Carregando…'}</div>;
  const sair = () => void supabase!.auth.signOut();
  if (!acesso.regente && !acesso.meuId)
    return (
      <div className="centro sem-ficha">
        <p>Seu acesso ainda não está ligado a uma ficha do coral.</p>
        <p className="sub">Peça ao regente um link novo pelo WhatsApp e abra por ele.</p>
        <button className="btn" onClick={sair}>
          Sair
        </button>
      </div>
    );

  const regente = acesso.regente;
  const eu = membros.find((m) => m.id === acesso.meuId);
  // membro só abre a própria ficha
  const membro = (id: string) => (regente || id === acesso.meuId ? membros.find((m) => m.id === id) : undefined);
  const voltar = () => ir({ nome: 'inicio' });

  return (
    <AcessoCtx.Provider value={acesso}>
    <div className="app">
      <header className="topo">
        <button className="marca" onClick={voltar}>
          <img src="/icons/simbolo-96.png" alt="" /> Coral Restaurar
        </button>
        {supabase && (
          <button className="link" onClick={sair}>
            Sair
          </button>
        )}
      </header>
      {modoDemo && <div className="faixa">Modo demonstração: os dados ficam só neste aparelho.</div>}
      {erro && <div className="faixa erro">{erro}</div>}
      <main>
        {tela.nome === 'inicio' &&
          (regente ? (
            <Inicio membros={membros} ir={ir} aoSalvar={recarregar} />
          ) : eu?.resultado ? (
            <FichaMembro membro={eu} todos={membros} ir={ir} aoSalvar={recarregar} />
          ) : eu ? (
            <Inicio membros={membros} ir={ir} aoSalvar={recarregar} eu={eu} />
          ) : (
            <div className="centro">Carregando…</div>
          ))}
        {tela.nome === 'novo' && (regente ? <TesteVoz ir={ir} aoSalvar={recarregar} todos={membros} /> : eu && <TesteVoz key={eu.id} ir={ir} aoSalvar={recarregar} todos={membros} existente={eu} />)}
        {tela.nome === 'refazer' && (regente || tela.membro.id === acesso.meuId) && (
          <TesteVoz key={`${tela.membro.id}-${tela.apenas ?? 'tudo'}`} ir={ir} aoSalvar={recarregar} todos={membros} existente={tela.membro} apenas={tela.apenas} />
        )}
        {tela.nome === 'ficha' && membro(tela.id) && <FichaMembro membro={membro(tela.id)!} todos={membros} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'divisao' && <Divisao membros={membros} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'mapa' && <Mapa membros={membros} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'afinacao' && membro(tela.id) && <TesteAfinacao membro={membro(tela.id)!} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'relatorio' && membro(tela.id) && (
          <section>
            <button className="link voltar" onClick={() => ir({ nome: 'ficha', id: tela.id })}>
              ‹ Ficha
            </button>
            <Relatorio membro={membro(tela.id)!} ir={ir} />
          </section>
        )}
        {tela.nome === 'pessoas' && <Pessoas membros={membros} eu={eu} aoTocar={(id) => ir({ nome: 'ficha', id })} />}
        {cartao && membros.some((m) => m.id === cartao) && (
          <CartaoPessoa pessoa={membros.find((m) => m.id === cartao)!} eu={eu} todos={membros} aoFechar={() => setCartao(null)} />
        )}
        {tela.nome === 'exercicios' && <Exercicios destaque={tela.destaque} voz={eu?.resultado?.tipo} />}
      </main>
      <nav className="abas">
        {regente ? (
          <>
            <button className={tela.nome === 'inicio' ? 'ativa' : ''} onClick={voltar}>
              <span>👥</span>Pessoas
            </button>
            <button className={tela.nome === 'novo' ? 'ativa' : ''} onClick={() => ir({ nome: 'novo' })}>
              <span>🎙️</span>Novo teste
            </button>
          </>
        ) : (
          <>
            <button className={tela.nome === 'inicio' || tela.nome === 'ficha' || tela.nome === 'novo' ? 'ativa' : ''} onClick={voltar}>
              <span>🎤</span>Minha voz
            </button>
            <button className={tela.nome === 'pessoas' ? 'ativa' : ''} onClick={() => ir({ nome: 'pessoas' })}>
              <span>👥</span>Pessoas
            </button>
          </>
        )}
        <button className={tela.nome === 'divisao' ? 'ativa' : ''} onClick={() => ir({ nome: 'divisao' })}>
          <span>💞</span>Match
        </button>
        <button className={tela.nome === 'mapa' ? 'ativa' : ''} onClick={() => ir({ nome: 'mapa' })}>
          <span>🗺️</span>Mapa
        </button>
        <button className={tela.nome === 'exercicios' ? 'ativa' : ''} onClick={() => ir({ nome: 'exercicios' })}>
          <span>🎵</span>Exercícios
        </button>
      </nav>
    </div>
    </AcessoCtx.Provider>
  );
}
