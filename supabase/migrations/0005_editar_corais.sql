-- 0005: o regente pode renomear e apagar um coral.
--   * Só apaga coral VAZIO (sem ninguém). Para apagar um coral com gente, mude as pessoas de coral antes
--     (em "Corrigir dados"). O primeiro coral (Coral Restaurar) não pode ser apagado.
-- Rode este arquivo inteiro UMA vez no SQL Editor do Supabase. Pode rodar de novo sem problema.

create or replace function public.renomear_coral(p_coral uuid, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  if char_length(trim(p_nome)) not between 2 and 60 then raise exception 'nome inválido'; end if;
  update public.corais set nome = trim(p_nome) where id = p_coral;
end $$;

create or replace function public.apagar_coral(p_coral uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  if p_coral = public.coral_padrao() then raise exception 'o primeiro coral não pode ser apagado'; end if;
  if exists (select 1 from public.membros where coral = p_coral) then raise exception 'coral com pessoas'; end if;
  delete from public.corais where id = p_coral;
end $$;

revoke all on function public.renomear_coral(uuid, text), public.apagar_coral(uuid) from public, anon;
grant execute on function public.renomear_coral(uuid, text), public.apagar_coral(uuid) to authenticated;
