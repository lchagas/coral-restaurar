import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/dados';

const DOMINIO = (import.meta.env.VITE_USERNAME_EMAIL_DOMAIN as string | undefined) ?? 'coral-restaurar.local';

export default function Login() {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    const email = usuario.includes('@') ? usuario.trim() : `${usuario.trim().toLowerCase()}@${DOMINIO}`;
    const { error } = await supabase!.auth.signInWithPassword({ email, password: senha });
    if (error) setErro('Usuário ou senha incorretos.');
    setEnviando(false);
  }

  return (
    <div className="login">
      <div className="login-cartao">
        <img className="login-logo" src="/logo.webp" alt="Coral Restaurar" />
        <p className="sub">Divisão de vozes · área do regente</p>
        <form onSubmit={entrar}>
          <label>
            E-mail ou usuário
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoCapitalize="none" autoComplete="username" inputMode="email" required />
          </label>
          <label>
            Senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required />
          </label>
          {erro && <p className="msg-erro">{erro}</p>}
          <button className="btn primario grande" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p className="versiculo">"Cantai ao Senhor um cântico novo." Salmo 96:1</p>
      </div>
    </div>
  );
}
