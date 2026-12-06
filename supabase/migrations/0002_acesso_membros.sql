-- 0002: cada pessoa do coral entra com usuário e senha próprios.
--  * Regente: vê e altera tudo.
--  * Membro: lê e altera só a própria ficha. Dos outros, recebe apenas o necessário
--    para o Mapa e o Match (nome, tipo de voz e medidas da voz), pela função coral_publico().
-- Rode este arquivo inteiro UMA vez no SQL Editor do Supabase, antes de convidar o coral.
-- Quem tem login neste momento vira regente. Se quiser apagar logins antigos, apague DEPOIS de rodar
-- (as fichas ficam guardadas e o login apagado deixa de ser regente).

-- Apagar um usuário NÃO apaga mais as fichas que ele criou (antes apagava junto).
alter table public.membros alter column dono drop not null;
do $$
declare c text;
begin
  for c in select con.conname from pg_constraint con
    join pg_attribute a on a.attrelid = con.conrelid and a.attnum = any (con.conkey)
    where con.conrelid = 'public.membros'::regclass and con.contype = 'f' and a.attname = 'dono'
  loop
    execute format('alter table public.membros drop constraint %I', c);
  end loop;
end $$;
alter table public.membros add constraint membros_dono_fkey foreign key (dono) references auth.users (id) on delete set null;

-- Regentes: quem já tinha login antes desta mudança (o regente) vira regente.
create table if not exists public.regentes (
  usuario uuid primary key references auth.users (id) on delete cascade
);
alter table public.regentes enable row level security; -- sem políticas: ninguém mexe pela API
insert into public.regentes (usuario) select id from auth.users where not exists (select 1 from public.regentes) on conflict do nothing;

create or replace function public.eh_regente() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.regentes where usuario = (select auth.uid()));
$$;

-- Ligação da ficha com a conta da pessoa
alter table public.membros add column if not exists usuario uuid unique references auth.users (id) on delete set null;
alter table public.membros add column if not exists login text;   -- nome de usuário (para o regente ajudar)
alter table public.membros add column if not exists convite text unique; -- código do link pessoal

-- Código do link do grupo (um só para o coral; o regente pode trocar)
create table if not exists public.coral_config (
  id int primary key default 1 check (id = 1),
  codigo text not null
);
alter table public.coral_config enable row level security; -- sem políticas: só pelas funções
insert into public.coral_config (id, codigo) values (1, substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)) on conflict do nothing;

-- Políticas novas
drop policy if exists "dono lê" on public.membros;
drop policy if exists "dono cria" on public.membros;
drop policy if exists "dono altera" on public.membros;
drop policy if exists "dono apaga" on public.membros;
drop policy if exists "regente lê tudo" on public.membros;
drop policy if exists "membro lê a própria" on public.membros;
drop policy if exists "regente cria" on public.membros;
drop policy if exists "regente altera" on public.membros;
drop policy if exists "membro altera a própria" on public.membros;
drop policy if exists "regente apaga" on public.membros;

create policy "regente lê tudo" on public.membros for select to authenticated using ((select public.eh_regente()));
create policy "membro lê a própria" on public.membros for select to authenticated using (usuario = (select auth.uid()));
create policy "regente cria" on public.membros for insert to authenticated with check ((select public.eh_regente()));
create policy "regente altera" on public.membros for update to authenticated using ((select public.eh_regente())) with check ((select public.eh_regente()));
create policy "membro altera a própria" on public.membros for update to authenticated using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
create policy "regente apaga" on public.membros for delete to authenticated using ((select public.eh_regente()));

-- Pela API só dá para gravar nome, voz e dados; usuario/login/convite só mudam pelas funções abaixo.
revoke insert, update on public.membros from authenticated, anon;
grant insert (id, nome, genero, dados) on public.membros to authenticated;
grant update (nome, genero, dados) on public.membros to authenticated;
revoke all on public.membros from anon;

-- O coral visto por um membro: só o que o Mapa e o Match precisam.
-- A nota de afinação vai arredondada em 3 faixas (só serve para pôr quem está inseguro ao lado de quem segura bem).
create or replace function public.coral_publico()
returns table (id uuid, nome text, genero text, dados jsonb)
language sql stable security definer set search_path = '' as $$
  select m.id, m.nome, m.genero,
    jsonb_build_object(
      'resultado', case when m.dados ? 'resultado' then jsonb_build_object(
        'tipo', m.dados #> '{resultado,tipo}',
        'naipe', m.dados #> '{resultado,naipe}',
        'fronteira', m.dados #> '{resultado,fronteira}',
        'confianca', 0, 'ranking', '[]'::jsonb, 'avisos', '[]'::jsonb,
        'medidas', jsonb_build_object(
          'grave', m.dados #> '{resultado,medidas,grave}',
          'agudo', m.dados #> '{resultado,medidas,agudo}',
          'centro', m.dados #> '{resultado,medidas,centro}',
          'fala', m.dados #> '{resultado,medidas,fala}',
          'util', m.dados #> '{resultado,medidas,util}',
          'folego', case when jsonb_typeof(m.dados #> '{resultado,medidas,folego}') = 'object' then jsonb_build_object(
            'vibratoHz', m.dados #> '{resultado,medidas,folego,vibratoHz}',
            'estabilidade', m.dados #> '{resultado,medidas,folego,estabilidade}') end)) end,
      'timbre', case when jsonb_typeof(m.dados -> 'timbre') = 'object' then jsonb_build_object(
        'brilho', m.dados #> '{timbre,brilho}', 'descricao', m.dados #> '{timbre,descricao}', 'texto', '') end,
      'notaAfinacao', case
        when jsonb_typeof(m.dados -> 'notaAfinacao') <> 'number' then null
        when (m.dados ->> 'notaAfinacao')::numeric < 50 then 40
        when (m.dados ->> 'notaAfinacao')::numeric >= 75 then 80
        else 60 end)
  from public.membros m
  where (select public.eh_regente())
     or exists (select 1 from public.membros e where e.usuario = (select auth.uid()))
  order by m.nome;
$$;

-- Novo membro pelo link do grupo: cria a ficha dele, ligada à conta que acabou de criar.
create or replace function public.entrar_no_coral(p_codigo text, p_nome text, p_genero text, p_login text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  if not exists (select 1 from public.coral_config where codigo = p_codigo) then raise exception 'link do coral inválido'; end if;
  select id into v from public.membros where usuario = auth.uid();
  if found then return v; end if;
  if char_length(trim(p_nome)) not between 1 and 80 or p_genero not in ('feminino', 'masculino') then raise exception 'dados inválidos'; end if;
  if (select count(*) from public.membros) >= 300 then raise exception 'limite de pessoas'; end if;
  insert into public.membros (dono, usuario, login, nome, genero)
  values (auth.uid(), auth.uid(), left(p_login, 40), trim(p_nome), p_genero)
  returning id into v;
  return v;
end $$;

-- Quem já fez o teste: o link pessoal liga a ficha existente à conta nova.
create or replace function public.assumir_convite(p_convite text, p_login text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  select id into v from public.membros where convite = p_convite;
  if not found then raise exception 'convite inválido ou já usado'; end if;
  update public.membros set usuario = null where usuario = auth.uid() and id <> v;
  update public.membros set usuario = auth.uid(), login = left(p_login, 40), convite = null where id = v;
  return v;
end $$;

-- Regente: link pessoal para uma ficha.
create or replace function public.gerar_convite(p_membro uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare c text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  update public.membros set convite = c where id = p_membro;
  return c;
end $$;

-- Regente: código do link do grupo (e trocar, se o link vazar).
create or replace function public.codigo_do_coral(p_trocar boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  if p_trocar then update public.coral_config set codigo = substr(replace(gen_random_uuid()::text, '-', ''), 1, 10) where id = 1; end if;
  select codigo into c from public.coral_config where id = 1;
  return c;
end $$;

-- Regente: senha nova para quem esqueceu.
create or replace function public.redefinir_senha(p_membro uuid, p_senha text)
returns void language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  if char_length(p_senha) < 6 then raise exception 'senha curta'; end if;
  select usuario into u from public.membros where id = p_membro;
  if u is null then raise exception 'essa pessoa ainda não criou o acesso'; end if;
  if exists (select 1 from public.regentes where usuario = u) then raise exception 'não vale para regente'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf')), updated_at = now() where id = u;
end $$;

revoke all on function public.eh_regente(), public.coral_publico(), public.entrar_no_coral(text, text, text, text),
  public.assumir_convite(text, text), public.gerar_convite(uuid), public.codigo_do_coral(boolean), public.redefinir_senha(uuid, text)
  from public, anon;
grant execute on function public.eh_regente(), public.coral_publico(), public.entrar_no_coral(text, text, text, text),
  public.assumir_convite(text, text), public.gerar_convite(uuid), public.codigo_do_coral(boolean), public.redefinir_senha(uuid, text)
  to authenticated;
