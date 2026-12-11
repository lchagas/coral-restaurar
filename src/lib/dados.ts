import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Membro } from '../features/voz/agrupar';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Sem Supabase configurado, o app roda em "modo demonstração" e guarda tudo só neste aparelho. */
export const modoDemo = !URL || !KEY;
export const supabase: SupabaseClient | null = modoDemo ? null : createClient(URL!, KEY!);

interface Linha {
  id: string;
  nome: string;
  genero: Membro['genero'];
  dados: Omit<Membro, 'id' | 'nome' | 'genero'>;
  criado_em?: string;
  usuario?: string | null;
  login?: string | null;
  coral?: string | null;
}
// o que é só do app (acesso, login) não vai para dentro de "dados"
const paraLinha = ({ id, nome, genero, temAcesso: _a, login: _l, coral, ...dados }: Membro): Linha => ({ id, nome, genero, dados, coral });
const deLinha = ({ dados: { coral: c, ...dados }, ...l }: Linha & { dados: { coral?: string } }): Membro => ({
  ...dados,
  coral: l.coral ?? c ?? undefined,
  id: l.id,
  nome: l.nome,
  genero: l.genero,
  criadoEm: l.criado_em,
  temAcesso: !!l.usuario,
  login: l.login ?? undefined,
});
/** Tira campos nulos do topo (a visão pública manda null onde a ficha não tem o dado). */
const semNulos = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null)) as T;

const CHAVE = 'coral:membros';
const lerLocal = (): Membro[] => JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as Membro[];
const gravarLocal = (ms: Membro[]) => localStorage.setItem(CHAVE, JSON.stringify(ms));

export async function listarMembros(semAcessos = false): Promise<Membro[]> {
  if (!supabase) return lerLocal();
  // com vários corais (banco com a 0004), traz também o coral de cada pessoa
  const colunas = `id,nome,genero,dados,criado_em${semAcessos ? '' : ',usuario,login'}${coraisAtivos ? ',coral' : ''}`;
  const { data, error } = await supabase.from('membros').select(colunas).order('nome');
  if (error) throw error;
  return (data as unknown as Linha[]).map(deLinha);
}

// ---------- Acesso: regente x membro ----------

export interface Acesso {
  regente: boolean;
  semAcessos?: boolean; // banco ainda sem a atualização de acessos (0002)
  meuId?: string; // ficha do membro logado
}

export async function descobrirAcesso(uid: string): Promise<Acesso> {
  if (!supabase) return { regente: true };
  const { data: reg, error } = await supabase.rpc('eh_regente');
  // banco ainda sem a atualização de acessos: só o regente tem login, então segue como antes
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return { regente: true, semAcessos: true };
  if (error) throw error;
  if (reg) return { regente: true };
  const { data } = await supabase.from('membros').select('id').eq('usuario', uid).maybeSingle();
  return { regente: false, meuId: (data as { id: string } | null)?.id };
}

/** Para o membro: a própria ficha completa + dos outros só o que o Mapa e o Match precisam. */
export async function listarParaMembro(meuId: string): Promise<Membro[]> {
  const [eu, todos] = await Promise.all([
    supabase!.from('membros').select(`id,nome,genero,dados,criado_em,usuario,login${coraisAtivos ? ',coral' : ''}`).eq('id', meuId).single(),
    supabase!.rpc('coral_publico'),
  ]);
  if (eu.error) throw eu.error;
  if (todos.error) throw todos.error;
  const outros = (todos.data as Linha[]).filter((l) => l.id !== meuId).map((l) => deLinha({ ...l, dados: semNulos(l.dados) }));
  return [deLinha(eu.data as unknown as Linha), ...outros].sort((a, b) => a.nome.localeCompare(b.nome));
}

const DOMINIO = (import.meta.env.VITE_USERNAME_EMAIL_DOMAIN as string | undefined) ?? 'coral-restaurar.local';

/** "Maria José" -> "maria.jose": sem acento, sem espaço, tudo minúsculo. */
export const normalizarUsuario = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 30);

export const emailDoUsuario = (usuario: string) => (usuario.includes('@') ? usuario.trim() : `${normalizarUsuario(usuario)}@${DOMINIO}`);

export type Entrada = { tipo: 'coral'; codigo: string } | { tipo: 'convite'; codigo: string };

/** Enquanto a conta nova é ligada à ficha, o app espera (o login acontece antes da ligação terminar). */
export const acessoPendente: { p: Promise<unknown> | null } = { p: null };

/** Cria a conta (usuário + senha) e liga à ficha: nova (link do grupo) ou existente (link pessoal). */
export function criarAcesso(entrada: Entrada, usuario: string, senha: string, nome: string, genero: Membro['genero']): Promise<void> {
  sessionStorage.removeItem('coral:entrada');
  const p = criar(entrada, usuario, senha, nome, genero);
  acessoPendente.p = p.finally(() => (acessoPendente.p = null));
  return p;
}

async function criar(entrada: Entrada, usuario: string, senha: string, nome: string, genero: Membro['genero']): Promise<void> {
  const login = normalizarUsuario(usuario);
  const { data, error } = await supabase!.auth.signUp({ email: emailDoUsuario(login), password: senha });
  if (error) {
    sessionStorage.setItem('coral:entrada', JSON.stringify(entrada));
    if (/already|registered|exists/i.test(error.message)) throw new Error('USUARIO_EXISTE');
    if (/password/i.test(error.message)) throw new Error('SENHA_FRACA');
    throw error;
  }
  if (!data.session) throw new Error('SEM_SESSAO'); // "Confirm email" ligado no Supabase
  const r =
    entrada.tipo === 'coral'
      ? await supabase!.rpc('entrar_no_coral', { p_codigo: entrada.codigo, p_nome: nome.trim(), p_genero: genero, p_login: login })
      : await supabase!.rpc('assumir_convite', { p_convite: entrada.codigo, p_login: login });
  if (r.error) {
    sessionStorage.setItem('coral:entrada', JSON.stringify(entrada));
    await supabase!.auth.signOut();
    throw new Error(/convite/i.test(r.error.message) ? 'CONVITE_INVALIDO' : /coral/i.test(r.error.message) ? 'LINK_INVALIDO' : r.error.message);
  }
}

/** Já tem login e abriu um link pessoal (ex.: trocou de celular): liga a ficha à conta atual. */
export async function usarConvite(codigo: string, usuario: string): Promise<void> {
  const { error } = await supabase!.rpc('assumir_convite', { p_convite: codigo, p_login: normalizarUsuario(usuario) });
  if (error) throw error;
}

export async function gerarConvite(membroId: string): Promise<string> {
  const { data, error } = await supabase!.rpc('gerar_convite', { p_membro: membroId });
  if (error) throw error;
  return data as string;
}

export async function codigoDoCoral(trocar = false): Promise<string> {
  const { data, error } = await supabase!.rpc('codigo_do_coral', { p_trocar: trocar });
  if (error) throw error;
  return data as string;
}

export async function redefinirSenha(membroId: string, senha: string): Promise<void> {
  const { error } = await supabase!.rpc('redefinir_senha', { p_membro: membroId, p_senha: senha });
  if (error) throw error;
}

export const linkDoApp = (param: 'coral' | 'convite', codigo: string) => `${location.origin}/?${param}=${codigo}`;
/** Abre o WhatsApp com a mensagem pronta (a pessoa escolhe o contato ou o grupo). */
export const linkWhatsApp = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`;

export async function salvarMembro(m: Membro): Promise<void> {
  if (!supabase) {
    const ms = lerLocal().filter((x) => x.id !== m.id);
    gravarLocal([...ms, { ...m, coral: m.coral ?? coralParaNovos.id, criadoEm: m.criadoEm ?? new Date().toISOString() }]);
    return;
  }
  // atualiza se já existe (regente ou o próprio membro); senão cria (só o regente pode)
  const { id, nome, genero, dados, coral } = paraLinha(m);
  // o coral só vai junto quando o banco já tem corais (0004); quem é novo entra no coral escolhido no topo
  const comCoral = coraisAtivos ? { coral: coral ?? coralParaNovos.id } : {};
  const up = await supabase.from('membros').update({ nome, genero, dados, ...(coraisAtivos && coral ? { coral } : {}) }).eq('id', id).select('id');
  if (up.error) throw up.error;
  if (up.data.length) return;
  const { error } = await supabase.from('membros').insert({ id, nome, genero, dados, ...comCoral });
  if (error) throw error;
}

export async function removerMembro(id: string): Promise<void> {
  if (!supabase) return gravarLocal(lerLocal().filter((x) => x.id !== id));
  const { error } = await supabase.from('membros').delete().eq('id', id);
  if (error) throw error;
}

export const novoId = () => crypto.randomUUID();

// ---------- Corais (vários corais no mesmo app; banco com a 0004) ----------

export interface Coral {
  id: string;
  nome: string;
  codigo?: string; // link de cadastro (só o regente vê)
  pessoas?: number;
}

/** O banco já tem corais? Até rodar a 0004, o app segue com um coral só, como antes. */
export let coraisAtivos = false;
/** Coral em que entram as pessoas novas do "Novo teste" (o escolhido no topo). */
export const coralParaNovos: { id?: string } = {};
/** Nome do coral aberto (aparece nos cartões, fichas e mensagens). */
export const nomeDoCoralAberto = () => coralAberto.nome ?? 'Coral Restaurar';
export const coralAberto: { nome?: string } = {};

const CHAVE_CORAIS = 'coral:corais';
const coraisLocais = (): Coral[] => {
  const c = JSON.parse(localStorage.getItem(CHAVE_CORAIS) ?? 'null') as Coral[] | null;
  return c?.length ? c : [{ id: 'restaurar', nome: 'Coral Restaurar' }];
};
const semFuncao = (e: { code?: string } | null) => !!e && (e.code === 'PGRST202' || e.code === '42883' || e.code === 'PGRST204' || e.code === '42703');

/** Regente: todos os corais. Membro: só o dele. null = banco ainda sem corais. */
export async function listarCorais(regente: boolean): Promise<Coral[] | null> {
  if (!supabase) {
    coraisAtivos = true;
    const cs = coraisLocais();
    const ms = lerLocal();
    return cs.map((c, i) => ({ ...c, pessoas: ms.filter((m) => (m.coral ?? cs[0]!.id) === c.id || (i === 0 && !m.coral)).length }));
  }
  const { data, error } = regente ? await supabase.rpc('corais_lista') : await supabase.rpc('meu_coral');
  if (semFuncao(error)) {
    coraisAtivos = false;
    return null;
  }
  if (error) throw error;
  coraisAtivos = true;
  return (data as Coral[]).map((c) => ({ ...c, pessoas: c.pessoas === undefined ? undefined : Number(c.pessoas) }));
}

export async function criarCoral(nome: string): Promise<string> {
  if (!supabase) {
    const id = novoId();
    localStorage.setItem(CHAVE_CORAIS, JSON.stringify([...coraisLocais(), { id, nome: nome.trim() }]));
    return id;
  }
  const { data, error } = await supabase.rpc('criar_coral', { p_nome: nome });
  if (error) throw /duplicate|unique/i.test(error.message) ? new Error('CORAL_EXISTE') : error;
  return data as string;
}

export async function trocarLinkCoral(coral: string): Promise<string> {
  const { data, error } = await supabase!.rpc('trocar_link_coral', { p_coral: coral });
  if (error) throw error;
  return data as string;
}

/** Nome do coral do link de cadastro (antes do login). */
export async function nomeDoCoral(codigo: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('nome_do_coral', { p_codigo: codigo });
  return error ? null : ((data as string | null) ?? null);
}

export async function renomearCoral(coral: string, nome: string): Promise<void> {
  if (!supabase) {
    localStorage.setItem(CHAVE_CORAIS, JSON.stringify(coraisLocais().map((c) => (c.id === coral ? { ...c, nome: nome.trim() } : c))));
    return;
  }
  const { error } = await supabase.rpc('renomear_coral', { p_coral: coral, p_nome: nome });
  if (semFuncao(error)) throw new Error('SEM_SQL');
  if (error) throw /duplicate|unique/i.test(error.message) ? new Error('CORAL_EXISTE') : error;
}

/** Só apaga coral vazio (e nunca o primeiro). */
export async function apagarCoral(coral: string): Promise<void> {
  if (!supabase) {
    localStorage.setItem(CHAVE_CORAIS, JSON.stringify(coraisLocais().filter((c) => c.id !== coral)));
    return;
  }
  const { error } = await supabase.rpc('apagar_coral', { p_coral: coral });
  if (semFuncao(error)) throw new Error('SEM_SQL');
  if (error) throw /pessoas/i.test(error.message) ? new Error('CORAL_COM_PESSOAS') : error;
}
