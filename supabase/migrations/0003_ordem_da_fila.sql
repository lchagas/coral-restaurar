-- 0003: os membros passam a ver as correções do regente no Mapa e no Match:
--   a voz escolhida por ele e a ordem da fila acertada no ensaio (✋ Ajustar a ordem da fila).
-- Rode este arquivo inteiro UMA vez no SQL Editor do Supabase. Pode rodar de novo sem problema.
-- Continua sem mostrar a ficha de ninguém: só nome, voz, medidas da voz e o lugar na fila.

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
      -- correções do regente que valem para todos: voz escolhida e lugar na fila acertado no ensaio
      'vozEscolhida', m.dados -> 'vozEscolhida',
      'naipeConfirmado', m.dados -> 'naipeConfirmado',
      'posFila', case when jsonb_typeof(m.dados -> 'posFila') = 'number' then m.dados -> 'posFila' end)
  from public.membros m
  where (select public.eh_regente())
     or exists (select 1 from public.membros e where e.usuario = (select auth.uid()))
  order by m.nome;
$$;
