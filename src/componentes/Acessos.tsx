import { useState } from 'react';
import type { Membro } from '../features/voz/agrupar';
import { useAcesso } from '../lib/acesso';
import { codigoDoCoral, gerarConvite, linkDoApp, linkWhatsApp, modoDemo, redefinirSenha } from '../lib/dados';

/** Abre o WhatsApp com o texto pronto (no celular, a pessoa escolhe o grupo ou o contato). */
function abrirWhatsApp(texto: string) {
  window.open(linkWhatsApp(texto), '_blank', 'noopener');
}

/** Regente: link do grupo, para cada pessoa criar o próprio acesso. */
export function ConvidarCoral() {
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  const { semAcessos } = useAcesso();
  if (modoDemo || semAcessos) return null;

  async function enviar(trocar: boolean) {
    setOcupado(true);
    setMsg('');
    try {
      const c = await codigoDoCoral(trocar);
      abrirWhatsApp(
        `🎶 Coral Restaurar: venha descobrir a sua voz!\n\nToque no link, crie seu usuário e senha e faça o teste de voz (uns 10 minutos, num lugar silencioso):\n${linkDoApp('coral', c)}`,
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
      <h3>📲 Convidar o coral</h3>
      <p className="sub">Mande este link no grupo do WhatsApp. Cada pessoa cria o próprio usuário e senha e já faz o teste de voz.</p>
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
  if (modoDemo || semAcessos) return null;
  const primeiro = membro.nome.split(' ')[0];

  async function enviarConvite() {
    setOcupado(true);
    setMsg('');
    try {
      const c = await gerarConvite(membro.id);
      abrirWhatsApp(
        `🎶 Olá, ${primeiro}! Seu teste de voz do Coral Restaurar está guardado no app.\n\nToque no link e crie seu usuário e senha para ver a sua voz, o seu lugar no coral e os exercícios:\n${linkDoApp('convite', c)}\n\n(O link é só seu e vale uma vez.)`,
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
