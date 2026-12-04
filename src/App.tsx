import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Membro } from './features/voz/agrupar';
import { listarMembros, modoDemo, supabase } from './lib/dados';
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

export type Tela =
  | { nome: 'inicio' }
  | { nome: 'novo' }
  | { nome: 'refazer'; membro: Membro; apenas?: EtapaId }
  | { nome: 'ficha'; id: string }
  | { nome: 'divisao' }
  | { nome: 'mapa' }
  | { nome: 'afinacao'; id: string }
  | { nome: 'relatorio'; id: string }
  | { nome: 'exercicios'; destaque?: string };

export default function App() {
  const [sessao, setSessao] = useState<Session | null | 'carregando'>(modoDemo ? null : 'carregando');
  const [tela, setTela] = useState<Tela>({ nome: 'inicio' });
  const [membros, setMembros] = useState<Membro[]>([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const logado = modoDemo || (sessao && sessao !== 'carregando');
  const recarregar = useCallback(async () => {
    try {
      setMembros(await listarMembros());
      setErro('');
    } catch (e) {
      setErro('Não consegui carregar os membros. Verifique a internet.');
      console.error(e);
    }
  }, []);
  useEffect(() => {
    if (logado) void recarregar();
  }, [logado, recarregar]);

  const ir = (t: Tela) => {
    setTela(t);
    window.scrollTo(0, 0);
    if (t.nome === 'inicio' || t.nome === 'divisao' || t.nome === 'mapa') void recarregar();
  };

  if (sessao === 'carregando') return <div className="centro">Carregando…</div>;
  if (!logado) return <Login />;

  const membro = (id: string) => membros.find((m) => m.id === id);
  const voltar = () => ir({ nome: 'inicio' });

  return (
    <div className="app">
      <header className="topo">
        <button className="marca" onClick={voltar}>
          <img src="/icons/simbolo-96.png" alt="" /> Coral Restaurar
        </button>
        {supabase && (
          <button className="link" onClick={() => void supabase!.auth.signOut()}>
            Sair
          </button>
        )}
      </header>
      {modoDemo && <div className="faixa">Modo demonstração: os dados ficam só neste aparelho.</div>}
      {erro && <div className="faixa erro">{erro}</div>}
      <main>
        {tela.nome === 'inicio' && <Inicio membros={membros} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'novo' && <TesteVoz ir={ir} aoSalvar={recarregar} todos={membros} />}
        {tela.nome === 'refazer' && (
          <TesteVoz key={`${tela.membro.id}-${tela.apenas ?? 'tudo'}`} ir={ir} aoSalvar={recarregar} todos={membros} existente={tela.membro} apenas={tela.apenas} />
        )}
        {tela.nome === 'ficha' && membro(tela.id) && <FichaMembro membro={membro(tela.id)!} todos={membros} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'divisao' && <Divisao membros={membros} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'mapa' && <Mapa membros={membros} ir={ir} />}
        {tela.nome === 'afinacao' && membro(tela.id) && <TesteAfinacao membro={membro(tela.id)!} ir={ir} aoSalvar={recarregar} />}
        {tela.nome === 'relatorio' && membro(tela.id) && (
          <section>
            <button className="link voltar" onClick={() => ir({ nome: 'ficha', id: tela.id })}>
              ‹ Ficha
            </button>
            <Relatorio membro={membro(tela.id)!} ir={ir} />
          </section>
        )}
        {tela.nome === 'exercicios' && <Exercicios destaque={tela.destaque} />}
      </main>
      <nav className="abas">
        <button className={tela.nome === 'inicio' ? 'ativa' : ''} onClick={voltar}>
          <span>👥</span>Pessoas
        </button>
        <button className={tela.nome === 'novo' ? 'ativa' : ''} onClick={() => ir({ nome: 'novo' })}>
          <span>🎙️</span>Novo teste
        </button>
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
  );
}
