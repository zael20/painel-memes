-- Configuração da integração com o chat da Twitch (lida pela overlay, alterada só pelo dono)
create table if not exists public.meme_twitch (
  id int primary key default 1 check (id = 1),
  canal text not null default '',
  ativo boolean not null default false,
  pontos boolean not null default true,          -- resgate de pontos do canal com texto = nome do meme
  comando text not null default '!meme',
  quem_comando text not null default 'mods' check (quem_comando in ('ninguem','mods','vips','subs','todos')),
  espera_seg int not null default 30 check (espera_seg between 0 and 3600),
  duracao_seg int not null default 8 check (duracao_seg between 1 and 600),
  atualizado_em timestamptz not null default now()
);
insert into public.meme_twitch (id) values (1) on conflict do nothing;
alter table public.meme_twitch enable row level security;
drop policy if exists "ler" on public.meme_twitch;
create policy "ler" on public.meme_twitch for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.meme_twitch from anon, authenticated;
grant select on public.meme_twitch to anon, authenticated;

create or replace function public.meme_twitch_set(p_token text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono mexe na integração com a Twitch'; end if;
  update public.meme_twitch set
    canal        = lower(regexp_replace(coalesce(p->>'canal', canal), '[^A-Za-z0-9_]', '', 'g')),
    ativo        = coalesce((p->>'ativo')::boolean, ativo),
    pontos       = coalesce((p->>'pontos')::boolean, pontos),
    comando      = left(coalesce(nullif(trim(p->>'comando'), ''), comando), 20),
    quem_comando = coalesce(p->>'quem_comando', quem_comando),
    espera_seg   = coalesce((p->>'espera_seg')::int, espera_seg),
    duracao_seg  = coalesce((p->>'duracao_seg')::int, duracao_seg),
    atualizado_em = now()
  where id = 1;
  perform public.meme__log(m.nome, 'configurou Twitch', null);
end $$;
revoke all on function public.meme_twitch_set(text, jsonb) from public, anon, authenticated;
grant execute on function public.meme_twitch_set(text, jsonb) to anon, authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'meme_twitch') then
    alter publication supabase_realtime add table public.meme_twitch;
  end if;
end $$;
