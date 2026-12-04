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
}
const paraLinha = ({ id, nome, genero, ...dados }: Membro): Linha => ({ id, nome, genero, dados });
const deLinha = (l: Linha): Membro => ({ ...l.dados, id: l.id, nome: l.nome, genero: l.genero, criadoEm: l.criado_em });

const CHAVE = 'coral:membros';
const lerLocal = (): Membro[] => JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as Membro[];
const gravarLocal = (ms: Membro[]) => localStorage.setItem(CHAVE, JSON.stringify(ms));

export async function listarMembros(): Promise<Membro[]> {
  if (!supabase) return lerLocal();
  const { data, error } = await supabase.from('membros').select('id,nome,genero,dados,criado_em').order('nome');
  if (error) throw error;
  return (data as Linha[]).map(deLinha);
}

export async function salvarMembro(m: Membro): Promise<void> {
  if (!supabase) {
    const ms = lerLocal().filter((x) => x.id !== m.id);
    gravarLocal([...ms, { ...m, criadoEm: m.criadoEm ?? new Date().toISOString() }]);
    return;
  }
  const { error } = await supabase.from('membros').upsert(paraLinha(m));
  if (error) throw error;
}

export async function removerMembro(id: string): Promise<void> {
  if (!supabase) return gravarLocal(lerLocal().filter((x) => x.id !== id));
  const { error } = await supabase.from('membros').delete().eq('id', id);
  if (error) throw error;
}

export const novoId = () => crypto.randomUUID();
