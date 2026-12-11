-- 0004: vários corais no mesmo app.
--   * Cada pessoa pertence a um coral. Quem já está cadastrado fica no "Coral Restaurar".
--   * Cada coral tem o seu próprio link de cadastro (?coral=codigo). O link antigo continua valendo
--     e leva para o Coral Restaurar.
--   * Um membro só enxerga as pessoas do próprio coral (Mapa, Match e Pessoas). Isso é garantido
--     aqui no banco, não só na tela. O regente vê todos os corais.
--   * Já inclui a 0003 (ordem da fila e voz corrigida visíveis para os membros).
-- Rode este arquivo inteiro UMA vez no SQL Editor do Supabase. Pode rodar de novo sem problema.

-- Corais
create table if not exists public.corais (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(trim(nome)) between 2 and 60),
  codigo text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  criado_em timestamptz not null default now()
);
alter table public.corais enable row level security; -- sem políticas: só pelas funções abaixo

-- O primeiro coral é o Restaurar, com o mesmo link de cadastro que já foi mandado no WhatsApp
insert into public.corais (nome, codigo)
select 'Coral Restaurar', coalesce((select codigo from public.coral_config where id = 1), substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
where not exists (select 1 from public.corais);

create or replace function public.coral_padrao() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.corais order by criado_em, nome limit 1;
$$;

-- Cada pessoa no seu coral (quem já existe vai para o Restaurar)
alter table public.membros add column if not exists coral uuid references public.corais (id) on delete restrict;
update public.membros set coral = public.coral_padrao() where coral is null;
alter table public.membros alter column coral set default public.coral_padrao();
alter table public.membros alter column coral set not null;
create index if not exists membros_coral_idx on public.membros (coral);
-- o app manda o coral ao cadastrar e ao trocar alguém de coral (o gatilho abaixo só deixa o regente mudar)
grant insert (coral), update (coral) on public.membros to authenticated;

-- Só o regente muda alguém de coral (o membro edita a própria ficha, mas não pode pular para outro coral)
create or replace function public.proteger_coral() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.coral is distinct from old.coral and not public.eh_regente() then
    raise exception 'só o regente muda alguém de coral';
  end if;
  return new;
end $$;
drop trigger if exists membros_proteger_coral on public.membros;
create trigger membros_proteger_coral before update on public.membros for each row execute function public.proteger_coral();

-- O coral de quem está logado (membro)
create or replace function public.meu_coral() returns table (id uuid, nome text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.nome from public.corais c
  join public.membros m on m.coral = c.id
  where m.usuario = (select auth.uid())
  limit 1;
$$;

-- Para o Mapa e o Match: o regente vê todos; o membro, SÓ as pessoas do próprio coral.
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
        else 60 end,
      'vozEscolhida', m.dados -> 'vozEscolhida',
      'naipeConfirmado', m.dados -> 'naipeConfirmado',
      'posFila', case when jsonb_typeof(m.dados -> 'posFila') = 'number' then m.dados -> 'posFila' end,
      'coral', to_jsonb(m.coral))
  from public.membros m
  where (select public.eh_regente())
     or m.coral = (select e.coral from public.membros e where e.usuario = (select auth.uid()) limit 1)
  order by m.nome;
$$;

-- Nome do coral do link (aparece na tela de cadastro, antes de ter login)
create or replace function public.nome_do_coral(p_codigo text) returns text
language sql stable security definer set search_path = '' as $$
  select nome from public.corais where codigo = p_codigo;
$$;

-- Novo membro pelo link do coral: entra no coral do link
create or replace function public.entrar_no_coral(p_codigo text, p_nome text, p_genero text, p_login text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid; c uuid;
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  select id into c from public.corais where codigo = p_codigo;
  if c is null then raise exception 'link do coral inválido'; end if;
  select id into v from public.membros where usuario = auth.uid();
  if found then return v; end if;
  if char_length(trim(p_nome)) not between 1 and 80 or p_genero not in ('feminino', 'masculino') then raise exception 'dados inválidos'; end if;
  if (select count(*) from public.membros) >= 600 then raise exception 'limite de pessoas'; end if;
  insert into public.membros (dono, usuario, login, nome, genero, coral)
  values (auth.uid(), auth.uid(), left(p_login, 40), trim(p_nome), p_genero, c)
  returning id into v;
  return v;
end $$;

-- Regente: lista de corais (com o link de cada um e quantas pessoas tem)
create or replace function public.corais_lista() returns table (id uuid, nome text, codigo text, pessoas bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  return query select c.id, c.nome, c.codigo, (select count(*) from public.membros m where m.coral = c.id)
    from public.corais c order by c.criado_em, c.nome;
end $$;

-- Regente: criar um coral novo
create or replace function public.criar_coral(p_nome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  if char_length(trim(p_nome)) not between 2 and 60 then raise exception 'nome inválido'; end if;
  insert into public.corais (nome) values (trim(p_nome)) returning id into v;
  return v;
end $$;

-- Regente: trocar o link de um coral (se foi parar onde não devia)
create or replace function public.trocar_link_coral(p_coral uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  update public.corais set codigo = c where id = p_coral;
  if p_coral = public.coral_padrao() then update public.coral_config set codigo = c where id = 1; end if;
  return c;
end $$;

-- Compatibilidade com a versão anterior do app: o link "do coral" é o do Restaurar
create or replace function public.codigo_do_coral(p_trocar boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if not public.eh_regente() then raise exception 'só o regente'; end if;
  if p_trocar then return public.trocar_link_coral(public.coral_padrao()); end if;
  select codigo into c from public.corais where id = public.coral_padrao();
  return c;
end $$;

revoke all on function public.coral_padrao(), public.proteger_coral(), public.meu_coral(), public.nome_do_coral(text),
  public.corais_lista(), public.criar_coral(text), public.trocar_link_coral(uuid) from public;
grant execute on function public.meu_coral(), public.corais_lista(), public.criar_coral(text), public.trocar_link_coral(uuid),
  public.coral_padrao() to authenticated;
grant execute on function public.nome_do_coral(text) to anon, authenticated;
