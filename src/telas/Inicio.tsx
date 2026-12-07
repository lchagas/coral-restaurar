import { INSTRUMENTO } from '../features/voz/simples';
import { useState } from 'react';
import type { Tela } from '../App';
import { Confirmar } from '../componentes/Confirmar';
import { naipeDe, NAIPE_SINGULAR, NOME_NAIPE, ORDEM_PALCO, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO } from '../features/voz/classificar';
import { removerMembro } from '../lib/dados';
import { ConvidarCoral } from '../componentes/Acessos';
import { EditarDados } from '../componentes/EditarDados';

export default function Inicio({ membros, ir, aoSalvar, eu }: { membros: Membro[]; ir: (t: Tela) => void; aoSalvar: () => Promise<void>; eu?: Membro }) {
  const [busca, setBusca] = useState('');
  const [menu, setMenu] = useState<Membro | null>(null);
  const [excluir, setExcluir] = useState<Membro | null>(null);
  const [editar, setEditar] = useState<Membro | null>(null);
  const contagem = ORDEM_PALCO.map((n) => ({ n, q: membros.filter((m) => naipeDe(m) === n).length }));
  const sem = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const ordenados = [...membros]
    .filter((m) => sem(m.nome).includes(sem(busca.trim())))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  return (
    <section>
      <div className="hero hero-vivo">
        <span className="nota-flutua n1" aria-hidden="true">♪</span>
        <span className="nota-flutua n2" aria-hidden="true">♫</span>
        <span className="nota-flutua n3" aria-hidden="true">♩</span>
        <span className="nota-flutua n4" aria-hidden="true">♬</span>
        <p className="hero-selo">✨ {eu ? `Olá, ${eu.nome.split(' ')[0]}! ${eu.genero === 'feminino' ? 'Bem-vinda' : 'Bem-vindo'} ao Coral Restaurar` : 'Bem-vindo ao Coral Restaurar'}</p>
        <h2 className="hero-titulo">
          Descubra a sua <span className="destaque">voz</span>
        </h2>
        <div className="onda" aria-hidden="true">
          {Array.from({ length: 17 }, (_, i) => (
            <i key={i} style={{ animationDelay: `${(i % 7) * -0.17}s`, height: `${30 + ((i * 37) % 55)}%` }} />
          ))}
        </div>
        <div className="passos-hero">
          <span>🗣️ Fale</span>
          <span>🎵 Cante</span>
          <span>🏆 Descubra</span>
        </div>
        <button className="btn primario grande btn-convite" onClick={() => ir({ nome: 'novo' })}>
          <span className="mic-pulso" aria-hidden="true">🎙️</span> Começar o teste de voz
        </button>
      </div>

      {eu ? null : <ConvidarCoral />}

      {!eu && membros.length > 0 && (
        <div className="resumo-naipes">
          {contagem.map(({ n, q }) => (
            <div key={n} className={`chip-naipe ${n}`}>
              <strong>{INSTRUMENTO[n].icone} {q}</strong>
              <span>{NOME_NAIPE[n]}</span>
            </div>
          ))}
        </div>
      )}

      {!eu && membros.length > 6 && <input className="busca" placeholder="🔎 Buscar pessoa…" value={busca} onChange={(e) => setBusca(e.target.value)} />}

      {!eu && <ul className="lista">
        {ordenados.map((m) => {
          const n = naipeDe(m);
          return (
            <li key={m.id}>
              <button className="linha-pessoa" onClick={() => ir({ nome: 'ficha', id: m.id })}>
                <div className={`avatar ${n ?? ''}`}>{m.nome.slice(0, 1).toUpperCase()}</div>
                <div className="info">
                  <strong>{m.nome}</strong>
                  <small>
                    {n ? NAIPE_SINGULAR[n] : 'Sem teste'}
                    {m.resultado && m.resultado.tipo !== n ? ` · ${NOME_TIPO[m.resultado.tipo]}` : ''}
                    {m.naipeConfirmado ? ' · ✔ confirmado' : ''}
                    {m.temAcesso ? ' · 🔑 tem acesso' : ''}
                  </small>
                  <span className="feitos">
                    <span className={m.resultado ? 'ok' : ''}>{m.resultado ? '✓' : '○'} Voz</span>
                    <span className={m.notaAfinacao !== undefined ? 'ok' : ''}>{m.notaAfinacao !== undefined ? '✓' : '○'} Afinação</span>
                  </span>
                </div>
                {m.notaAfinacao !== undefined && <span className="nota-afin">🎯 {m.notaAfinacao}</span>}
              </button>
              <button className="mais" aria-label={`Opções de ${m.nome}`} onClick={() => setMenu(m)}>
                ⋯
              </button>
            </li>
          );
        })}
      </ul>}

      {menu && (
        <div className="modal-fundo" onClick={() => setMenu(null)}>
          <div className="modal folha" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{menu.nome}</h3>
            <button className="btn" onClick={() => ir({ nome: 'ficha', id: menu.id })}>
              👤 Ver ficha
            </button>
            <button className="btn" onClick={() => { setEditar(menu); setMenu(null); }}>
              ✏️ Corrigir dados
            </button>
            <button className="btn" onClick={() => ir({ nome: 'refazer', membro: menu })}>
              🔁 Refazer teste de voz
            </button>
            {menu.resultado && (
              <button className="btn" onClick={() => ir({ nome: 'afinacao', id: menu.id })}>
                🎯 Teste de afinação
              </button>
            )}
            <button
              className="btn perigo"
              onClick={() => {
                setExcluir(menu);
                setMenu(null);
              }}
            >
              🗑️ Excluir
            </button>
            <button className="link" onClick={() => setMenu(null)}>
              Fechar
            </button>
          </div>
        </div>
      )}
      {editar && <EditarDados membro={editar} regente aoFechar={() => setEditar(null)} aoSalvar={aoSalvar} />}
      {excluir && (
        <Confirmar
          titulo={`Excluir ${excluir.nome}?`}
          texto="Todos os testes dessa pessoa serão apagados. Isso não pode ser desfeito."
          botao="Excluir"
          aoConfirmar={async () => {
            await removerMembro(excluir.id);
            setExcluir(null);
            await aoSalvar();
          }}
          aoCancelar={() => setExcluir(null)}
        />
      )}
    </section>
  );
}
