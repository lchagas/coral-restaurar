import { useState } from 'react';
import type { Membro } from '../features/voz/agrupar';
import { useAcesso, useCoral } from '../lib/acesso';
import { apagarCoral, codigoDoCoral, criarCoral, gerarConvite, linkDoApp, linkWhatsApp, listarCorais, modoDemo, redefinirSenha, renomearCoral, trocarLinkCoral, type Coral } from '../lib/dados';

/** Abre o WhatsApp com o texto pronto (no celular, a pessoa escolhe o grupo ou o contato). */
function abrirWhatsApp(texto: string) {
  window.open(linkWhatsApp(texto), '_blank', 'noopener');
}

/** Regente: link do grupo, para cada pessoa criar o próprio acesso. */
export function ConvidarCoral() {
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  const { semAcessos } = useAcesso();
  const { coral } = useCoral();
  if (modoDemo || semAcessos) return null;
  const nome = coral?.nome ?? 'Coral Restaurar';

  async function enviar(trocar: boolean) {
    setOcupado(true);
    setMsg('');
    try {
      // com vários corais, cada coral tem o seu link (quem entra por ele já cai no coral certo)
      let c = coral ? coral.codigo ?? (await listarCorais(true))?.find((x) => x.id === coral.id)?.codigo : undefined;
      if (coral && trocar) c = await trocarLinkCoral(coral.id);
      if (!c) c = await codigoDoCoral(trocar);
      abrirWhatsApp(
        `🎶 ${nome}: venha descobrir a sua voz!\n\nToque no link, crie seu usuário e senha e faça o teste de voz (uns 10 minutos, num lugar silencioso):\n${linkDoApp('coral', c)}`,
      );
      if (trocar) setMsg('✅ Link trocado. O link antigo não funciona mais.');
    } catch (e) {
      console.error(e);
      setMsg('Não consegui gerar o link. Verifique a internet.');
    }
    setOcupado(false);
  }

  return (
    <div className="cartao convidar">
      <h3>📲 Convidar o {nome}</h3>
      <p className="sub">Mande este link no grupo do WhatsApp do {nome}. Quem entrar por ele já fica neste coral. Cada pessoa cria o próprio usuário e senha e já faz o teste de voz.</p>
      <button className="btn primario" disabled={ocupado} onClick={() => void enviar(false)}>
        💬 Enviar link no WhatsApp
      </button>
      <details className="trocar-link">
        <summary>O link foi parar onde não devia?</summary>
        <p className="sub">Troque o link: o antigo para de funcionar. Quem já criou o acesso continua entrando normalmente.</p>
        <button className="btn" disabled={ocupado} onClick={() => void enviar(true)}>
          🔄 Trocar o link e enviar o novo
        </button>
      </details>
      {msg && <p className="sub">{msg}</p>}
    </div>
  );
}

/** Regente, na ficha da pessoa: mandar o link pessoal ou criar uma senha nova. */
export function AcessoDaPessoa({ membro, aoSalvar }: { membro: Membro; aoSalvar: () => Promise<void> }) {
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  const [senha, setSenha] = useState('');
  const [trocando, setTrocando] = useState(false);
  const { semAcessos } = useAcesso();
  const { coral } = useCoral();
  if (modoDemo || semAcessos) return null;
  const primeiro = membro.nome.split(' ')[0];

  async function enviarConvite() {
    setOcupado(true);
    setMsg('');
    try {
      const c = await gerarConvite(membro.id);
      abrirWhatsApp(
        `🎶 Olá, ${primeiro}! Seu teste de voz do ${coral?.nome ?? 'Coral Restaurar'} está guardado no app.\n\nToque no link e crie seu usuário e senha para ver a sua voz, o seu lugar no coral e os exercícios:\n${linkDoApp('convite', c)}\n\n(O link é só seu e vale uma vez.)`,
      );
      await aoSalvar();
    } catch (e) {
      console.error(e);
      setMsg('Não consegui gerar o link. Verifique a internet.');
    }
    setOcupado(false);
  }

  async function novaSenha() {
    if (senha.length < 6) return setMsg('A senha precisa ter pelo menos 6 letras ou números.');
    setOcupado(true);
    setMsg('');
    try {
      await redefinirSenha(membro.id, senha);
      setMsg(`✅ Pronto! Avise ${primeiro}: usuário "${membro.login}" e a senha nova que você criou.`);
      setTrocando(false);
      setSenha('');
    } catch (e) {
      console.error(e);
      setMsg('Não consegui trocar a senha. Verifique a internet.');
    }
    setOcupado(false);
  }

  return (
    <div className="cartao acesso-pessoa">
      <h3>🔑 Acesso ao app</h3>
      {membro.temAcesso ? (
        <>
          <p>
            ✅ {primeiro} já entra no app com o usuário <strong>{membro.login}</strong>.
          </p>
          {trocando ? (
            <div className="nova-senha">
              <input type="text" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Senha nova (6 ou mais)" autoComplete="off" />
              <button className="btn primario" disabled={ocupado} onClick={() => void novaSenha()}>
                Salvar
              </button>
            </div>
          ) : (
            <button className="btn" onClick={() => setTrocando(true)}>
              🔐 Esqueceu a senha? Criar uma nova
            </button>
          )}
          <button className="link" disabled={ocupado} onClick={() => void enviarConvite()}>
            📲 Trocou de celular e não lembra o usuário? Enviar link novo
          </button>
        </>
      ) : (
        <>
          <p className="sub">{primeiro} ainda não criou o acesso. Mande o link pessoal: ao abrir, a pessoa cria usuário e senha e já vê a própria ficha.</p>
          <button className="btn primario" disabled={ocupado} onClick={() => void enviarConvite()}>
            💬 Enviar link para {primeiro} no WhatsApp
          </button>
        </>
      )}
      {msg && <p className="sub">{msg}</p>}
    </div>
  );
}

/** Manda no WhatsApp o link de cadastro de UM coral (quem entra por ele já fica nesse coral). */
async function enviarLinkDoCoral(c: Coral, trocar: boolean): Promise<void> {
  let codigo = trocar ? await trocarLinkCoral(c.id) : (c.codigo ?? (await listarCorais(true))?.find((x) => x.id === c.id)?.codigo);
  if (!codigo) codigo = await codigoDoCoral(trocar);
  abrirWhatsApp(
    `🎶 ${c.nome}: venha descobrir a sua voz!\n\nToque no link, crie seu usuário e senha e faça o teste de voz (uns 10 minutos, num lugar silencioso). Você já entra no grupo do ${c.nome}:\n${linkDoApp('coral', codigo)}`,
  );
}

/** Regente: os corais do app. Cada coral com o seu link de convite; criar, renomear e apagar (só vazio). */
export function GerenciarCorais() {
  const { corais, coral, trocarCoral, recarregar } = useCoral();
  const [nome, setNome] = useState('');
  const [criando, setCriando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [nomeNovo, setNomeNovo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  if (!corais || !coral) return null;
  const online = !modoDemo;

  const erroDe = (e: unknown) => {
    const m = (e as Error).message;
    if (m === 'CORAL_EXISTE') return 'Já existe um coral com esse nome.';
    if (m === 'CORAL_COM_PESSOAS') return 'Esse coral ainda tem pessoas. Mude elas de coral antes (em "Corrigir dados").';
    if (m.startsWith('Escreva')) return m;
    if (m === 'SEM_SQL') return 'Falta rodar o SQL novo no Supabase (supabase-editar-corais.sql).';
    return 'Não consegui. Verifique a internet e tente de novo.';
  };
  async function fazer(f: () => Promise<void>) {
    setOcupado(true);
    setMsg('');
    try {
      await f();
    } catch (e) {
      console.error(e);
      setMsg(erroDe(e));
    }
    setOcupado(false);
  }
  const limpo = (n: string) => n.trim().replace(/\s+/g, ' ');
  const repetido = (n: string, id?: string) => corais.some((c) => c.id !== id && c.nome.toLowerCase() === n.toLowerCase());

  const criar = () =>
    fazer(async () => {
      const n = limpo(nome);
      if (n.length < 2) throw new Error('Escreva o nome do coral.');
      if (repetido(n)) throw new Error('CORAL_EXISTE');
      const id = await criarCoral(n);
      await recarregar();
      trocarCoral(id);
      setNome('');
      setCriando(false);
      setMsg(`✅ ${n} criado! Agora toque em "📲 Enviar link" para convidar as pessoas dele.`);
    });

  const renomear = (c: Coral) =>
    fazer(async () => {
      const n = limpo(nomeNovo);
      if (n.length < 2) throw new Error('Escreva o nome do coral.');
      if (repetido(n, c.id)) throw new Error('CORAL_EXISTE');
      await renomearCoral(c.id, n);
      await recarregar();
      setEditando(null);
    });

  const apagar = (c: Coral) =>
    fazer(async () => {
      if (!window.confirm(`Apagar o ${c.nome}? Ele está vazio, então ninguém perde nada.`)) return;
      await apagarCoral(c.id);
      if (c.id === coral.id) trocarCoral(corais[0]!.id);
      await recarregar();
    });

  return (
    <div className="cartao corais">
      <h3>🎶 Corais</h3>
      <p className="sub">Cada coral tem as suas pessoas, o seu Mapa e os seus Matches. Um coral não vê o outro. Para convidar, use o "📲 Enviar link" do coral certo: quem entra por ele já fica nesse coral.</p>
      <div className="lista-corais">
        {corais.map((c, i) => (
          <div key={c.id} className={`coral-item ${c.id === coral.id ? 'sel' : ''}`}>
            {editando === c.id ? (
              <div className="coral-campo">
                <input value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} maxLength={60} autoFocus aria-label="Nome novo do coral" />
                <div className="coral-acoes">
                  <button className="btn primario" disabled={ocupado} onClick={() => void renomear(c)}>
                    ✔ Salvar
                  </button>
                  <button className="btn" onClick={() => setEditando(null)}>
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button className="coral-abrir" onClick={() => trocarCoral(c.id)}>
                  <strong>{c.nome}</strong>
                  <small>
                    {c.pessoas ?? 0} {c.pessoas === 1 ? 'pessoa' : 'pessoas'}
                    {c.id === coral.id ? ' · ✓ aberto' : ' · tocar para abrir'}
                  </small>
                </button>
                <div className="coral-acoes">
                  <button className="btn primario" disabled={ocupado} onClick={() => (online ? void fazer(() => enviarLinkDoCoral(c, false)) : setMsg('No modo demonstração não tem link de convite.'))}>
                    📲 Enviar link
                  </button>
                  <button className="btn" aria-label={`Renomear ${c.nome}`} onClick={() => (setEditando(c.id), setNomeNovo(c.nome))}>
                    ✏️
                  </button>
                  {i > 0 && !c.pessoas && (
                    <button className="btn perigo" aria-label={`Apagar ${c.nome}`} disabled={ocupado} onClick={() => void apagar(c)}>
                      🗑️
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      {criando ? (
        <div className="coral-campo novo-coral">
          <label>
            Nome do coral novo
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Coral Esperança" maxLength={60} autoFocus />
          </label>
          <div className="coral-acoes">
            <button className="btn primario" disabled={ocupado} onClick={() => void criar()}>
              ✔ Criar coral
            </button>
            <button className="btn" onClick={() => setCriando(false)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button className="btn" onClick={() => setCriando(true)}>
          ➕ Criar um coral novo
        </button>
      )}
      {online && (
        <details className="trocar-link">
          <summary>O link do {coral.nome} foi parar onde não devia?</summary>
          <p className="sub">Troque o link: o antigo para de funcionar. Quem já criou o acesso continua entrando normalmente.</p>
          <button className="btn" disabled={ocupado} onClick={() => void fazer(async () => (await enviarLinkDoCoral(coral, true), setMsg('✅ Link trocado. O link antigo não funciona mais.')))}>
            🔄 Trocar o link do {coral.nome} e enviar o novo
          </button>
        </details>
      )}
      {msg && <p className="sub">{msg}</p>}
    </div>
  );
}
