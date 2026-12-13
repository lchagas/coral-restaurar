import { useEffect, useState, type FormEvent } from 'react';
import { criarAcesso, emailDoUsuario, nomeDoCoral, normalizarUsuario, supabase, type Entrada } from '../lib/dados';

const ERROS: Record<string, string> = {
  USUARIO_EXISTE: 'Esse nome de usuário já existe. Tente outro, por exemplo com o sobrenome ou um número (maria.silva, maria2).',
  SENHA_FRACA: 'A senha precisa ter pelo menos 6 letras ou números.',
  CONVITE_INVALIDO: 'Esse link já foi usado ou expirou. Peça um link novo ao regente.',
  LINK_INVALIDO: 'Esse link do coral não vale mais. Peça o link novo ao regente.',
  SEM_SESSAO: 'Não consegui criar o acesso agora. Avise o regente.',
};

/**
 * Entrada do app.
 *  - Sem link: login (usuário + senha) para quem já tem acesso.
 *  - Com link do grupo ou link pessoal: a pessoa cria o próprio usuário e senha.
 */
export default function Login({ entrada }: { entrada: Entrada | null }) {
  const [modo, setModo] = useState<'entrar' | 'criar'>(entrada ? 'criar' : 'entrar');
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [nome, setNome] = useState('');
  const [genero, setGenero] = useState<'feminino' | 'masculino' | ''>('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [esqueci, setEsqueci] = useState(false);
  // link de um coral: mostra o nome do coral em que a pessoa vai entrar
  const [nomeCoral, setNomeCoral] = useState<string | null>(null);
  useEffect(() => {
    if (entrada?.tipo === 'coral') void nomeDoCoral(entrada.codigo).then(setNomeCoral);
  }, [entrada]);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    const { error } = await supabase!.auth.signInWithPassword({ email: emailDoUsuario(usuario), password: senha });
    if (error) setErro('Usuário ou senha incorretos.');
    setEnviando(false);
  }

  async function criar(e: FormEvent) {
    e.preventDefault();
    if (!entrada) return;
    setErro('');
    if (entrada.tipo === 'coral' && (!nome.trim() || !genero)) return setErro('Escreva seu nome e escolha sua voz.');
    if (normalizarUsuario(usuario).length < 3) return setErro('O usuário precisa ter pelo menos 3 letras.');
    if (senha.length < 6) return setErro(ERROS.SENHA_FRACA!);
    setEnviando(true);
    try {
      await criarAcesso(entrada, usuario, senha, nome, (genero || 'feminino') as 'feminino' | 'masculino');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setErro(ERROS[msg] ?? 'Não consegui criar o acesso. Verifique a internet e tente de novo.');
      console.error(err);
    }
    setEnviando(false);
  }

  const sugestao = normalizarUsuario(nome.split(' ').slice(0, 2).join(' '));

  return (
    <div className="login">
      <div className="login-cartao">
        <img className="login-logo" src="/simbolo.webp" alt="" />
        <div className="login-marca">Coral</div>
        {modo === 'criar' && entrada ? (
          <>
            <h2 className="login-titulo">{entrada.tipo === 'coral' ? `Bem-vindo ao ${nomeCoral ?? 'Coral'}! 🎶` : 'Que bom ter você aqui! 🎶'}</h2>
            {entrada.tipo === 'coral' && nomeCoral && (
              <p className="grupo-cadastro">
                🎶 Seu coral: <strong>{nomeCoral}</strong>
              </p>
            )}
            <p className="sub">
              {entrada.tipo === 'coral'
                ? 'Crie seu acesso para descobrir a sua voz e ver o seu lugar no coral.'
                : 'Seu teste de voz já está guardado. Crie seu usuário e senha para ver a sua ficha.'}
            </p>
            <form onSubmit={criar}>
              {entrada.tipo === 'coral' && (
                <>
                  <label>
                    Seu nome
                    <input
                      value={nome}
                      onChange={(e) => {
                        const antes = normalizarUsuario(nome.split(' ').slice(0, 2).join(' '));
                        setNome(e.target.value);
                        if (!usuario || usuario === antes) setUsuario(normalizarUsuario(e.target.value.split(' ').slice(0, 2).join(' ')));
                      }}
                      placeholder="Ex.: Maria Silva"
                      autoComplete="name"
                      required
                    />
                  </label>
                  <div className="rotulo">Sua voz</div>
                  <div className="opcoes">
                    <button type="button" className={`opcao ${genero === 'feminino' ? 'sel' : ''}`} onClick={() => setGenero('feminino')}>
                      👩 Feminina
                    </button>
                    <button type="button" className={`opcao ${genero === 'masculino' ? 'sel' : ''}`} onClick={() => setGenero('masculino')}>
                      👨 Masculina
                    </button>
                  </div>
                </>
              )}
              <label>
                Crie seu usuário
                <input
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  onBlur={() => setUsuario(normalizarUsuario(usuario))}
                  placeholder={sugestao || 'Ex.: maria.silva'}
                  autoCapitalize="none"
                  autoComplete="username"
                  required
                />
                <small className="ajuda">É com ele que você entra de novo. Sem espaço e sem acento.</small>
              </label>
              <label>
                Crie uma senha
                <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" placeholder="Pelo menos 6 letras ou números" required />
                <small className="ajuda">Anote num lugar seguro. Se esquecer, o regente cria uma nova.</small>
              </label>
              {erro && <p className="msg-erro">{erro}</p>}
              <button className="btn primario grande" disabled={enviando}>
                {enviando ? 'Criando…' : 'Criar meu acesso'}
              </button>
            </form>
            <button className="link" onClick={() => setModo('entrar')}>
              Já tenho usuário e senha
            </button>
          </>
        ) : (
          <>
            <p className="sub">Entre com seu usuário e senha</p>
            <form onSubmit={entrar}>
              <label>
                Usuário
                <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoCapitalize="none" autoComplete="username" placeholder="Ex.: maria.silva" required />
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
            {entrada ? (
              <button className="link" onClick={() => setModo('criar')}>
                Ainda não tenho acesso: criar agora
              </button>
            ) : (
              <button className="link" onClick={() => setEsqueci(!esqueci)}>
                Ainda não tenho acesso / esqueci a senha
              </button>
            )}
            {esqueci && (
              <p className="dica-login">
                Peça ao regente o link do coral pelo WhatsApp. Se você esqueceu a senha, ele cria uma senha nova para você.
              </p>
            )}
          </>
        )}
        <p className="versiculo">"Cantai ao Senhor um cântico novo." Salmo 96:1</p>
      </div>
    </div>
  );
}
