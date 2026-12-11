import { useState } from 'react';
import type { Membro } from '../features/voz/agrupar';
import { useAcesso, useCoral } from '../lib/acesso';
import { codigoDoCoral, criarCoral, gerarConvite, linkDoApp, linkWhatsApp, listarCorais, modoDemo, redefinirSenha, trocarLinkCoral } from '../lib/dados';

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

/** Regente: os corais do app. Troca de coral, vê quantas pessoas tem e cria um coral novo. */
export function GerenciarCorais() {
  const { corais, coral, trocarCoral, recarregar } = useCoral();
  const [nome, setNome] = useState('');
  const [criando, setCriando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  if (!corais || !coral) return null;

  async function criar() {
    const n = nome.trim().replace(/\s+/g, ' ');
    if (n.length < 2) return setMsg('Escreva o nome do coral.');
    if (corais!.some((c) => c.nome.toLowerCase() === n.toLowerCase())) return setMsg('Já existe um coral com esse nome.');
    setOcupado(true);
    setMsg('');
    try {
      const id = await criarCoral(n);
      await recarregar();
      trocarCoral(id);
      setNome('');
      setCriando(false);
    } catch (e) {
      console.error(e);
      setMsg((e as Error).message === 'CORAL_EXISTE' ? 'Já existe um coral com esse nome.' : 'Não consegui criar o coral. Verifique a internet.');
    }
    setOcupado(false);
  }

  return (
    <div className="cartao corais">
      <h3>🎶 Corais</h3>
      <p className="sub">Cada coral tem as suas pessoas, o seu Mapa e os seus Matches. Um coral não vê o outro.</p>
      <div className="lista-corais">
        {corais.map((c) => (
          <button key={c.id} className={`coral-item ${c.id === coral.id ? 'sel' : ''}`} onClick={() => trocarCoral(c.id)}>
            <strong>{c.nome}</strong>
            <small>
              {c.pessoas ?? 0} {c.pessoas === 1 ? 'pessoa' : 'pessoas'}
              {c.id === coral.id ? ' ✓' : ''}
            </small>
          </button>
        ))}
      </div>
      {criando ? (
        <div className="novo-coral">
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do coral (ex.: Coral Esperança)" maxLength={60} autoFocus />
          <button className="btn primario" disabled={ocupado} onClick={() => void criar()}>
            Criar
          </button>
        </div>
      ) : (
        <button className="btn" onClick={() => setCriando(true)}>
          ➕ Criar um coral novo
        </button>
      )}
      {msg && <p className="sub">{msg}</p>}
    </div>
  );
}
