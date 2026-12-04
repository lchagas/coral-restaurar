-- Membros do coral e o resultado dos testes de voz.
-- Só o administrador (usuário logado que criou o registro) enxerga e altera.
create table if not exists public.membros (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  genero text not null check (genero in ('feminino', 'masculino')),
  dados jsonb not null default '{}'::jsonb, -- resultado da análise, naipe confirmado, avaliações
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.membros enable row level security;
grant select, insert, update, delete on public.membros to authenticated;

create policy "dono lê" on public.membros for select to authenticated using (dono = (select auth.uid()));
create policy "dono cria" on public.membros for insert to authenticated with check (dono = (select auth.uid()));
create policy "dono altera" on public.membros for update to authenticated using (dono = (select auth.uid())) with check (dono = (select auth.uid()));
create policy "dono apaga" on public.membros for delete to authenticated using (dono = (select auth.uid()));

create or replace function public.tocar_atualizado_em() returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
create trigger membros_atualizado before update on public.membros for each row execute function public.tocar_atualizado_em();
