-- =====================================================================
-- PAINEL DE MEMES  -  banco de dados (Supabase, plano Free)
--
-- Tudo aqui usa o prefixo meme_ e o bucket "memes". Não mexe em nenhuma
-- outra tabela do projeto. Mods NÃO ganham conta no Supabase Auth: entram
-- com nome + código próprio, e só conseguem chamar as funções meme_*.
--
-- ANTES DE RODAR: procure TROQUE_CODIGO_DONO (Ctrl+F) e troque por um
-- código que só você sabe (ex.: Dono-8472-Pipoca). Esse é o "código de
-- dono", usado UMA vez no painel para criar a conta de dono.
-- Rode o arquivo inteiro no Supabase > SQL Editor > Run.
-- =====================================================================

-- ---------- TABELAS ----------
create table if not exists public.meme_mods (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null unique check (char_length(nome) between 2 and 30),
  codigo_hash text not null,
  papel       text not null default 'mod' check (papel in ('dono','mod')),
  criado_em   timestamptz not null default now()
);

create table if not exists public.meme_sessoes (
  token_hash text primary key,
  mod_id     uuid not null references public.meme_mods(id) on delete cascade,
  expira_em  timestamptz not null default now() + interval '30 days'
);

create table if not exists public.meme_cenas (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null,
  ordem     int  not null default 0,
  criado_em timestamptz not null default now()
);

create table if not exists public.meme_estado (
  id         int primary key default 1 check (id = 1),
  cena_ativa uuid references public.meme_cenas(id) on delete set null,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.meme_itens (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null,
  tipo      text not null check (tipo in ('imagem','video','som')),
  url       text not null,
  caminho   text,
  cena_id   uuid references public.meme_cenas(id) on delete cascade,  -- null = todas as cenas
  x         real not null default 960,
  y         real not null default 540,
  largura   real not null default 400,
  rotacao   real not null default 0,
  opacidade real not null default 1,
  visivel   boolean not null default false,
  volume    real not null default 1,
  camada    int  not null default 0,
  animacao  jsonb,
  criado_por     text,
  atualizado_por text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create table if not exists public.meme_presets (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null,
  cena_id   uuid references public.meme_cenas(id) on delete cascade,
  dados     jsonb not null,
  criado_por text,
  criado_em timestamptz not null default now()
);

create table if not exists public.meme_gatilhos (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  item_id     uuid not null references public.meme_itens(id) on delete cascade,
  a_cada_seg  int  not null default 600 check (a_cada_seg >= 10),
  duracao_seg int  not null default 8   check (duracao_seg between 1 and 3600),
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

-- regras de alertas (StreamElements): bits, tip, sub, follow, raid...
create table if not exists public.meme_regras (
  id          uuid primary key default gen_random_uuid(),
  evento      text not null check (evento in ('bits','tip','sub','subgift','follow','raid','resgate')),
  minimo      numeric not null default 1,
  item_id     uuid not null references public.meme_itens(id) on delete cascade,
  duracao_seg int not null default 8 check (duracao_seg between 1 and 600),
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

create table if not exists public.meme_comandos (
  id       bigint generated always as identity primary key,
  item_id  uuid references public.meme_itens(id) on delete cascade,
  acao     text not null check (acao in ('tocar','parar','pulso','parar_tudo')),
  segundos int,
  quem     text,
  quando   timestamptz not null default now()
);

create table if not exists public.meme_log (
  id      bigint generated always as identity primary key,
  quando  timestamptz not null default now(),
  quem    text,
  acao    text not null,
  detalhe text
);

create table if not exists public.meme_segredo (
  id int primary key default 1 check (id = 1),
  codigo_dono_hash text not null,
  chave_eventos    text not null
);

insert into public.meme_estado (id) values (1) on conflict do nothing;

-- ---------- SEGURANÇA (RLS) ----------
alter table public.meme_mods     enable row level security;
alter table public.meme_sessoes  enable row level security;
alter table public.meme_cenas    enable row level security;
alter table public.meme_estado   enable row level security;
alter table public.meme_itens    enable row level security;
alter table public.meme_presets  enable row level security;
alter table public.meme_gatilhos enable row level security;
alter table public.meme_regras   enable row level security;
alter table public.meme_comandos enable row level security;
alter table public.meme_log      enable row level security;
alter table public.meme_segredo  enable row level security;

drop policy if exists "ler" on public.meme_cenas;    create policy "ler" on public.meme_cenas    for select to anon, authenticated using (true);
drop policy if exists "ler" on public.meme_estado;   create policy "ler" on public.meme_estado   for select to anon, authenticated using (true);
drop policy if exists "ler" on public.meme_itens;    create policy "ler" on public.meme_itens    for select to anon, authenticated using (true);
drop policy if exists "ler" on public.meme_presets;  create policy "ler" on public.meme_presets  for select to anon, authenticated using (true);
drop policy if exists "ler" on public.meme_gatilhos; create policy "ler" on public.meme_gatilhos for select to anon, authenticated using (true);
drop policy if exists "ler" on public.meme_regras;   create policy "ler" on public.meme_regras   for select to anon, authenticated using (true);
drop policy if exists "ler" on public.meme_comandos; create policy "ler" on public.meme_comandos for select to anon, authenticated using (quando > now() - interval '1 minute');
-- meme_mods, meme_sessoes, meme_log, meme_segredo: sem policy = ninguém lê/escreve pela API.

revoke all on public.meme_mods, public.meme_sessoes, public.meme_log, public.meme_segredo from anon, authenticated;
revoke insert, update, delete, truncate on public.meme_cenas, public.meme_estado, public.meme_itens,
  public.meme_presets, public.meme_gatilhos, public.meme_regras, public.meme_comandos from anon, authenticated;
grant select on public.meme_cenas, public.meme_estado, public.meme_itens, public.meme_presets,
  public.meme_gatilhos, public.meme_regras, public.meme_comandos to anon, authenticated;

-- ---------- FUNÇÕES INTERNAS ----------
create or replace function public.meme__hash(t text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(t, 'sha256'), 'hex')
$$;

create or replace function public.meme__mod(p_token text) returns public.meme_mods
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods;
begin
  select mm.* into m from public.meme_sessoes s join public.meme_mods mm on mm.id = s.mod_id
   where s.token_hash = public.meme__hash(coalesce(p_token,'')) and s.expira_em > now();
  if m.id is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  return m;
end $$;

create or replace function public.meme__log(q text, a text, d text) returns void
language sql security definer set search_path = '' as $$
  insert into public.meme_log (quem, acao, detalhe) values (q, a, d);
$$;

-- ---------- LOGIN ----------
create or replace function public.meme_login(p_nome text, p_codigo text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods; t text;
begin
  select * into m from public.meme_mods where lower(nome) = lower(trim(p_nome));
  if m.id is null or extensions.crypt(p_codigo, m.codigo_hash) <> m.codigo_hash then
    perform pg_sleep(0.7);
    raise exception 'Nome ou código errado';
  end if;
  t := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.meme_sessoes (token_hash, mod_id) values (public.meme__hash(t), m.id);
  delete from public.meme_sessoes where expira_em < now();
  perform public.meme__log(m.nome, 'entrou', null);
  return json_build_object('token', t, 'nome', m.nome, 'papel', m.papel);
end $$;

create or replace function public.meme_eu(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin return json_build_object('nome', m.nome, 'papel', m.papel); end $$;

create or replace function public.meme_sair(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.meme_sessoes where token_hash = public.meme__hash(coalesce(p_token,''));
$$;

create or replace function public.meme_virar_dono(p_codigo_dono text, p_nome text, p_codigo text) returns json
language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  if exists (select 1 from public.meme_mods where papel = 'dono') then raise exception 'O painel já tem dono'; end if;
  select codigo_dono_hash into h from public.meme_segredo where id = 1;
  if h is null or extensions.crypt(p_codigo_dono, h) <> h then perform pg_sleep(1); raise exception 'Código de dono errado'; end if;
  if p_codigo_dono = 'TROQUE_CODIGO_DONO' then raise exception 'Troque o código de dono no setup.sql antes de usar (o padrão é público).'; end if;
  if char_length(coalesce(p_codigo,'')) < 6 then raise exception 'Seu código precisa ter pelo menos 6 caracteres'; end if;
  insert into public.meme_mods (nome, codigo_hash, papel) values (trim(p_nome), extensions.crypt(p_codigo, extensions.gen_salt('bf')), 'dono');
  return public.meme_login(p_nome, p_codigo);
end $$;

-- ---------- MODS ----------
create or replace function public.meme_mods_listar(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  return coalesce((select json_agg(json_build_object('nome', nome, 'papel', papel) order by criado_em) from public.meme_mods), '[]');
end $$;

create or replace function public.meme_mod_salvar(p_token text, p_nome text, p_codigo text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono pode liberar mods'; end if;
  if char_length(coalesce(p_codigo,'')) < 6 then raise exception 'O código precisa ter pelo menos 6 caracteres'; end if;
  insert into public.meme_mods (nome, codigo_hash) values (trim(p_nome), extensions.crypt(p_codigo, extensions.gen_salt('bf')))
  on conflict (nome) do update set codigo_hash = excluded.codigo_hash where public.meme_mods.papel = 'mod';
  delete from public.meme_sessoes s using public.meme_mods mm where mm.id = s.mod_id and mm.nome = trim(p_nome) and mm.papel = 'mod';
  perform public.meme__log(m.nome, 'liberou mod', trim(p_nome));
end $$;

create or replace function public.meme_mod_remover(p_token text, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono pode remover mods'; end if;
  delete from public.meme_mods where nome = p_nome and papel = 'mod';
  perform public.meme__log(m.nome, 'removeu mod', p_nome);
end $$;

create or replace function public.meme_log_ler(p_token text, p_depois bigint default 0) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  return coalesce((select json_agg(l order by l.id) from (
    select id, quando, quem, acao, detalhe from public.meme_log where id > coalesce(p_depois,0) order by id desc limit 80) l), '[]');
end $$;

-- ---------- ITENS ----------
create or replace function public.meme_item_add(p_token text, p jsonb) returns public.meme_itens
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_itens;
begin
  insert into public.meme_itens (nome, tipo, url, caminho, cena_id, largura, volume, criado_por, atualizado_por)
  values (left(p->>'nome', 60), p->>'tipo', p->>'url', p->>'caminho', nullif(p->>'cena_id','')::uuid,
          coalesce((p->>'largura')::real, 400), coalesce((p->>'volume')::real, 1), m.nome, m.nome)
  returning * into r;
  perform public.meme__log(m.nome, 'adicionou', r.nome);
  return r;
end $$;

create or replace function public.meme_item_set(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  select * into o from public.meme_itens where id = p_id;
  if o.id is null then return; end if;
  update public.meme_itens set
    nome      = case when p ? 'nome'      then left(p->>'nome',60)          else nome end,
    x         = case when p ? 'x'         then (p->>'x')::real              else x end,
    y         = case when p ? 'y'         then (p->>'y')::real              else y end,
    largura   = case when p ? 'largura'   then greatest(10,(p->>'largura')::real) else largura end,
    rotacao   = case when p ? 'rotacao'   then (p->>'rotacao')::real        else rotacao end,
    opacidade = case when p ? 'opacidade' then (p->>'opacidade')::real      else opacidade end,
    visivel   = case when p ? 'visivel'   then (p->>'visivel')::boolean     else visivel end,
    volume    = case when p ? 'volume'    then (p->>'volume')::real         else volume end,
    camada    = case when p ? 'camada'    then (p->>'camada')::int          else camada end,
    cena_id   = case when p ? 'cena_id'   then nullif(p->>'cena_id','')::uuid else cena_id end,
    animacao  = case when p ? 'animacao'  then nullif(p->'animacao','null'::jsonb) else animacao end,
    atualizado_por = m.nome, atualizado_em = now()
  where id = p_id;
  if p ? 'visivel' and (p->>'visivel')::boolean is distinct from o.visivel then
    perform public.meme__log(m.nome, case when (p->>'visivel')::boolean then 'mostrou' else 'escondeu' end, o.nome);
  end if;
  if p ? 'animacao' then perform public.meme__log(m.nome, 'editou animação', o.nome); end if;
end $$;

create or replace function public.meme_item_del(p_token text, p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_itens;
begin
  delete from public.meme_itens where id = p_id returning * into r;
  if r.id is not null then perform public.meme__log(m.nome, 'apagou', r.nome); end if;
  return r.caminho;
end $$;

create or replace function public.meme_esconder_tudo(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  update public.meme_itens set visivel = false, atualizado_por = m.nome, atualizado_em = now() where visivel;
  insert into public.meme_comandos (acao, quem) values ('parar_tudo', m.nome);
  perform public.meme__log(m.nome, 'ESCONDEU TUDO', null);
end $$;

create or replace function public.meme_cmd(p_token text, p_acao text, p_item uuid, p_seg int default null) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  insert into public.meme_comandos (item_id, acao, segundos, quem) values (p_item, p_acao, p_seg, m.nome);
  perform public.meme__log(m.nome, p_acao, (select nome from public.meme_itens where id = p_item));
  delete from public.meme_comandos where quando < now() - interval '1 day';
  delete from public.meme_log where quando < now() - interval '30 days';
end $$;

-- ---------- CENAS ----------
create or replace function public.meme_cena_add(p_token text, p_nome text) returns public.meme_cenas
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_cenas;
begin
  insert into public.meme_cenas (nome, ordem) values (left(p_nome,40), (select count(*) from public.meme_cenas)) returning * into r;
  perform public.meme__log(m.nome, 'criou cena', r.nome);
  return r;
end $$;

create or replace function public.meme_cena_ativar(p_token text, p_cena uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  update public.meme_estado set cena_ativa = p_cena, atualizado_em = now() where id = 1;
  perform public.meme__log(m.nome, 'trocou cena', coalesce((select nome from public.meme_cenas where id = p_cena), 'padrão'));
end $$;

create or replace function public.meme_cena_del(p_token text, p_cena uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); arqs text[];
begin
  select coalesce(array_agg(caminho) filter (where caminho is not null), '{}') into arqs from public.meme_itens where cena_id = p_cena;
  perform public.meme__log(m.nome, 'apagou cena', (select nome from public.meme_cenas where id = p_cena));
  delete from public.meme_cenas where id = p_cena;
  return arqs;
end $$;

-- ---------- PRESETS ----------
create or replace function public.meme_preset_add(p_token text, p_nome text, p_cena uuid, p_dados jsonb) returns public.meme_presets
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_presets;
begin
  insert into public.meme_presets (nome, cena_id, dados, criado_por) values (left(p_nome,40), p_cena, p_dados, m.nome) returning * into r;
  perform public.meme__log(m.nome, 'salvou preset', r.nome);
  return r;
end $$;

create or replace function public.meme_preset_aplicar(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); pr public.meme_presets; d jsonb;
begin
  select * into pr from public.meme_presets where id = p_id;
  if pr.id is null then return; end if;
  update public.meme_estado set cena_ativa = pr.cena_id, atualizado_em = now() where id = 1;
  for d in select * from jsonb_array_elements(pr.dados) loop
    update public.meme_itens set
      x = (d->>'x')::real, y = (d->>'y')::real, largura = (d->>'largura')::real, rotacao = (d->>'rotacao')::real,
      opacidade = coalesce((d->>'opacidade')::real, 1), visivel = (d->>'visivel')::boolean, camada = coalesce((d->>'camada')::int, 0),
      atualizado_por = m.nome, atualizado_em = now()
    where id = (d->>'id')::uuid;
  end loop;
  perform public.meme__log(m.nome, 'aplicou preset', pr.nome);
end $$;

create or replace function public.meme_preset_del(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  perform public.meme__log(m.nome, 'apagou preset', (select nome from public.meme_presets where id = p_id));
  delete from public.meme_presets where id = p_id;
end $$;

-- ---------- GATILHOS AUTOMÁTICOS ----------
create or replace function public.meme_gatilho_add(p_token text, p_item uuid, p_cada int, p_dur int) returns public.meme_gatilhos
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_gatilhos;
begin
  insert into public.meme_gatilhos (nome, item_id, a_cada_seg, duracao_seg)
  values (coalesce((select nome from public.meme_itens where id = p_item), 'gatilho'), p_item, greatest(10,p_cada), p_dur) returning * into r;
  perform public.meme__log(m.nome, 'criou gatilho', r.nome);
  return r;
end $$;

create or replace function public.meme_gatilho_set(p_token text, p_id uuid, p_ativo boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  update public.meme_gatilhos set ativo = p_ativo where id = p_id;
  perform public.meme__log(m.nome, case when p_ativo then 'ligou gatilho' else 'desligou gatilho' end, (select nome from public.meme_gatilhos where id = p_id));
end $$;

create or replace function public.meme_gatilho_del(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  perform public.meme__log(m.nome, 'apagou gatilho', (select nome from public.meme_gatilhos where id = p_id));
  delete from public.meme_gatilhos where id = p_id;
end $$;

-- ---------- REGRAS DE ALERTA (StreamElements) ----------
create or replace function public.meme_regra_add(p_token text, p_evento text, p_minimo numeric, p_item uuid, p_dur int) returns public.meme_regras
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_regras;
begin
  if m.papel <> 'dono' then raise exception 'Só o dono mexe nas regras de alerta'; end if;
  insert into public.meme_regras (evento, minimo, item_id, duracao_seg) values (p_evento, greatest(0, p_minimo), p_item, p_dur) returning * into r;
  perform public.meme__log(m.nome, 'criou regra ' || p_evento, (select nome from public.meme_itens where id = p_item));
  return r;
end $$;

create or replace function public.meme_regra_del(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono mexe nas regras de alerta'; end if;
  delete from public.meme_regras where id = p_id;
  perform public.meme__log(m.nome, 'apagou regra', null);
end $$;

create or replace function public.meme_chave_eventos(p_token text) returns text
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono'; end if;
  return (select chave_eventos from public.meme_segredo where id = 1);
end $$;

-- chamado pelo widget do StreamElements. Usa a regra de maior "mínimo" que o valor alcança.
create or replace function public.meme_evento(p_chave text, p_evento text, p_valor numeric default 1, p_usuario text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.meme_regras;
begin
  if not exists (select 1 from public.meme_segredo where id = 1 and chave_eventos = p_chave) then
    perform pg_sleep(1); raise exception 'chave inválida';
  end if;
  select * into r from public.meme_regras
   where ativo and evento = p_evento and minimo <= coalesce(p_valor, 1)
   order by minimo desc limit 1;
  if r.id is null then return 'sem regra'; end if;
  insert into public.meme_comandos (item_id, acao, segundos, quem)
  values (r.item_id, 'pulso', r.duracao_seg, coalesce(left(p_usuario,40),'?') || ' (' || p_evento || ')');
  perform public.meme__log(coalesce(left(p_usuario,40),'?'), p_evento || ' ' || coalesce(p_valor,1), (select nome from public.meme_itens where id = r.item_id));
  return 'ok';
end $$;

-- ---------- PERMISSÕES DAS FUNÇÕES ----------
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'meme\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f not like 'meme\_\_%' then
      execute format('grant execute on function %s to anon, authenticated', f);
    end if;
  end loop;
end $$;

-- ---------- TEMPO REAL ----------
do $$
declare t text;
begin
  foreach t in array array['meme_itens','meme_estado','meme_cenas','meme_gatilhos','meme_comandos','meme_presets','meme_regras'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
alter table public.meme_itens replica identity full;

-- ---------- STORAGE ----------
-- bucket público só para LEITURA (a overlay baixa os GIFs). Upload só pela Edge Function meme-arquivos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memes', 'memes', true, 15728640,
  array['image/gif','image/png','image/webp','image/jpeg','image/apng','video/webm','video/mp4',
        'audio/mpeg','audio/mp3','audio/ogg','audio/wav','audio/x-wav','audio/webm','audio/aac','audio/mp4'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ---------- SEGREDOS ----------
insert into public.meme_segredo (id, codigo_dono_hash, chave_eventos)
values (1, extensions.crypt('TROQUE_CODIGO_DONO', extensions.gen_salt('bf')), encode(extensions.gen_random_bytes(24), 'hex'))   -- a chave de eventos é gerada sozinha
on conflict (id) do nothing;

-- =====================================================================
-- DESINSTALAR (se um dia quiser remover tudo):
--   1) Supabase > Storage > bucket "memes" > apagar arquivos e o bucket
--   2) SQL Editor:
--   drop table if exists public.meme_comandos, public.meme_regras, public.meme_gatilhos, public.meme_presets,
--     public.meme_itens, public.meme_estado, public.meme_cenas, public.meme_sessoes, public.meme_mods,
--     public.meme_log, public.meme_segredo cascade;
--   (as funções public.meme_* podem ser apagadas depois com drop function)
-- =====================================================================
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
alter table public.meme_itens add column if not exists bits int check (bits is null or bits >= 1);
alter table public.meme_twitch add column if not exists bits_ativo boolean not null default true;
alter table public.meme_twitch alter column pontos set default false;
update public.meme_twitch set pontos = false where id = 1;

create or replace function public.meme_item_set(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  select * into o from public.meme_itens where id = p_id;
  if o.id is null then return; end if;
  update public.meme_itens set
    nome      = case when p ? 'nome'      then left(p->>'nome',60)          else nome end,
    x         = case when p ? 'x'         then (p->>'x')::real              else x end,
    y         = case when p ? 'y'         then (p->>'y')::real              else y end,
    largura   = case when p ? 'largura'   then greatest(10,(p->>'largura')::real) else largura end,
    rotacao   = case when p ? 'rotacao'   then (p->>'rotacao')::real        else rotacao end,
    opacidade = case when p ? 'opacidade' then (p->>'opacidade')::real      else opacidade end,
    visivel   = case when p ? 'visivel'   then (p->>'visivel')::boolean     else visivel end,
    volume    = case when p ? 'volume'    then (p->>'volume')::real         else volume end,
    camada    = case when p ? 'camada'    then (p->>'camada')::int          else camada end,
    cena_id   = case when p ? 'cena_id'   then nullif(p->>'cena_id','')::uuid else cena_id end,
    animacao  = case when p ? 'animacao'  then nullif(p->'animacao','null'::jsonb) else animacao end,
    bits      = case when p ? 'bits'      then nullif(nullif(p->>'bits',''),'0')::int else bits end,
    atualizado_por = m.nome, atualizado_em = now()
  where id = p_id;
  if p ? 'visivel' and (p->>'visivel')::boolean is distinct from o.visivel then
    perform public.meme__log(m.nome, case when (p->>'visivel')::boolean then 'mostrou' else 'escondeu' end, o.nome);
  end if;
  if p ? 'animacao' then perform public.meme__log(m.nome, 'editou animação', o.nome); end if;
  if p ? 'bits' then perform public.meme__log(m.nome, 'preço em bits: ' || coalesce(nullif(p->>'bits',''),'nenhum'), o.nome); end if;
end $$;

create or replace function public.meme_twitch_set(p_token text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono mexe na integração com a Twitch'; end if;
  update public.meme_twitch set
    canal        = lower(regexp_replace(coalesce(p->>'canal', canal), '[^A-Za-z0-9_]', '', 'g')),
    ativo        = coalesce((p->>'ativo')::boolean, ativo),
    bits_ativo   = coalesce((p->>'bits_ativo')::boolean, bits_ativo),
    pontos       = coalesce((p->>'pontos')::boolean, pontos),
    comando      = left(coalesce(nullif(trim(p->>'comando'), ''), comando), 20),
    quem_comando = coalesce(p->>'quem_comando', quem_comando),
    espera_seg   = coalesce((p->>'espera_seg')::int, espera_seg),
    duracao_seg  = coalesce((p->>'duracao_seg')::int, duracao_seg),
    atualizado_em = now()
  where id = 1;
  perform public.meme__log(m.nome, 'configurou Twitch', null);
end $$;
revoke all on function public.meme_twitch_set(text, jsonb), public.meme_item_set(text, uuid, jsonb) from public;
grant execute on function public.meme_twitch_set(text, jsonb), public.meme_item_set(text, uuid, jsonb) to anon, authenticated;
select bits_ativo, pontos from public.meme_twitch;
alter table public.meme_itens add column if not exists som_id uuid references public.meme_itens(id) on delete set null;
alter table public.meme_itens add column if not exists duracao_seg int not null default 6 check (duracao_seg between 1 and 600);

create or replace function public.meme_item_set(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  select * into o from public.meme_itens where id = p_id;
  if o.id is null then return; end if;
  if p ? 'url' and (p->>'url') !~ '^https://[^/]+/storage/v1/object/public/memes/' then raise exception 'URL de arquivo inválida'; end if;
  update public.meme_itens set
    nome      = case when p ? 'nome'      then left(p->>'nome',60)          else nome end,
    url       = case when p ? 'url'       then p->>'url'                    else url end,
    caminho   = case when p ? 'caminho'   then p->>'caminho'                else caminho end,
    x         = case when p ? 'x'         then (p->>'x')::real              else x end,
    y         = case when p ? 'y'         then (p->>'y')::real              else y end,
    largura   = case when p ? 'largura'   then greatest(10,(p->>'largura')::real) else largura end,
    rotacao   = case when p ? 'rotacao'   then (p->>'rotacao')::real        else rotacao end,
    opacidade = case when p ? 'opacidade' then (p->>'opacidade')::real      else opacidade end,
    visivel   = case when p ? 'visivel'   then (p->>'visivel')::boolean     else visivel end,
    volume    = case when p ? 'volume'    then (p->>'volume')::real         else volume end,
    camada    = case when p ? 'camada'    then (p->>'camada')::int          else camada end,
    cena_id   = case when p ? 'cena_id'   then nullif(p->>'cena_id','')::uuid else cena_id end,
    animacao  = case when p ? 'animacao'  then nullif(p->'animacao','null'::jsonb) else animacao end,
    bits      = case when p ? 'bits'      then nullif(nullif(p->>'bits',''),'0')::int else bits end,
    som_id    = case when p ? 'som_id'    then nullif(p->>'som_id','')::uuid else som_id end,
    duracao_seg = case when p ? 'duracao_seg' then greatest(1, least(600, (p->>'duracao_seg')::int)) else duracao_seg end,
    atualizado_por = m.nome, atualizado_em = now()
  where id = p_id;
  if p ? 'visivel' and (p->>'visivel')::boolean is distinct from o.visivel then
    perform public.meme__log(m.nome, case when (p->>'visivel')::boolean then 'mostrou' else 'escondeu' end, o.nome);
  end if;
  if p ? 'animacao' then perform public.meme__log(m.nome, 'editou animação', o.nome); end if;
  if p ? 'bits' then perform public.meme__log(m.nome, 'preço em bits: ' || coalesce(nullif(p->>'bits',''),'nenhum'), o.nome); end if;
  if p ? 'url' then perform public.meme__log(m.nome, 'recortou fundo', o.nome); end if;
end $$;
revoke all on function public.meme_item_set(text, uuid, jsonb) from public;
grant execute on function public.meme_item_set(text, uuid, jsonb) to anon, authenticated;
select count(*) from public.meme_itens;

alter table public.meme_itens add column if not exists alerta boolean not null default false;
update public.meme_itens set alerta = true where som_id is not null or bits is not null;

create or replace function public.meme_item_set(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  select * into o from public.meme_itens where id = p_id;
  if o.id is null then return; end if;
  if p ? 'url' and (p->>'url') !~ '^https://[^/]+/storage/v1/object/public/memes/' then raise exception 'URL de arquivo inválida'; end if;
  update public.meme_itens set
    nome      = case when p ? 'nome'      then left(p->>'nome',60)          else nome end,
    url       = case when p ? 'url'       then p->>'url'                    else url end,
    caminho   = case when p ? 'caminho'   then p->>'caminho'                else caminho end,
    x         = case when p ? 'x'         then (p->>'x')::real              else x end,
    y         = case when p ? 'y'         then (p->>'y')::real              else y end,
    largura   = case when p ? 'largura'   then greatest(10,(p->>'largura')::real) else largura end,
    rotacao   = case when p ? 'rotacao'   then (p->>'rotacao')::real        else rotacao end,
    opacidade = case when p ? 'opacidade' then (p->>'opacidade')::real      else opacidade end,
    visivel   = case when p ? 'visivel'   then (p->>'visivel')::boolean     else visivel end,
    volume    = case when p ? 'volume'    then (p->>'volume')::real         else volume end,
    camada    = case when p ? 'camada'    then (p->>'camada')::int          else camada end,
    cena_id   = case when p ? 'cena_id'   then nullif(p->>'cena_id','')::uuid else cena_id end,
    animacao  = case when p ? 'animacao'  then nullif(p->'animacao','null'::jsonb) else animacao end,
    bits      = case when p ? 'bits'      then nullif(nullif(p->>'bits',''),'0')::int else bits end,
    som_id    = case when p ? 'som_id'    then nullif(p->>'som_id','')::uuid else som_id end,
    alerta    = case when p ? 'alerta'    then (p->>'alerta')::boolean      else alerta end,
    duracao_seg = case when p ? 'duracao_seg' then greatest(1, least(600, (p->>'duracao_seg')::int)) else duracao_seg end,
    atualizado_por = m.nome, atualizado_em = now()
  where id = p_id;
  if p ? 'visivel' and (p->>'visivel')::boolean is distinct from o.visivel then
    perform public.meme__log(m.nome, case when (p->>'visivel')::boolean then 'mostrou' else 'escondeu' end, o.nome);
  end if;
  if p ? 'animacao' then perform public.meme__log(m.nome, 'editou animação', o.nome); end if;
  if p ? 'bits' then perform public.meme__log(m.nome, 'preço em bits: ' || coalesce(nullif(p->>'bits',''),'nenhum'), o.nome); end if;
  if p ? 'url' then perform public.meme__log(m.nome, 'recortou fundo', o.nome); end if;
  if p ? 'alerta' and (p->>'alerta')::boolean is distinct from o.alerta then perform public.meme__log(m.nome, case when (p->>'alerta')::boolean then 'criou alerta' else 'removeu alerta' end, coalesce(p->>'nome', o.nome)); end if;
end $$;
revoke all on function public.meme_item_set(text, uuid, jsonb) from public;
grant execute on function public.meme_item_set(text, uuid, jsonb) to anon, authenticated;
select count(*) filter (where alerta) alertas, count(*) total from public.meme_itens;

-- ===== FILA + TRAZER DE VOLTA (10/12) =====
alter table public.meme_estado add column if not exists modo_fila text not null default 'fila';
alter table public.meme_estado add column if not exists escondidos uuid[];
alter table public.meme_estado drop constraint if exists meme_estado_modo_fila_check;
alter table public.meme_estado add constraint meme_estado_modo_fila_check check (modo_fila in ('fila','juntos'));
alter table public.meme_comandos drop constraint if exists meme_comandos_acao_check;
alter table public.meme_comandos add constraint meme_comandos_acao_check
  check (acao in ('tocar','parar','pulso','agora','parar_tudo','pular','limpar_fila','cancelar'));

create or replace function public.meme_esconder_tudo(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); ids uuid[];
begin
  select array_agg(id) into ids from public.meme_itens where visivel;
  if ids is not null then update public.meme_estado set escondidos = ids, atualizado_em = now() where id = 1; end if;
  update public.meme_itens set visivel = false, atualizado_por = m.nome, atualizado_em = now() where visivel;
  insert into public.meme_comandos (acao, quem) values ('parar_tudo', m.nome);
  perform public.meme__log(m.nome, 'ESCONDEU TUDO', null);
end $$;

create or replace function public.meme_trazer_de_volta(p_token text) returns int
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); ids uuid[]; n int;
begin
  select escondidos into ids from public.meme_estado where id = 1;
  if ids is null then return 0; end if;
  update public.meme_itens set visivel = true, atualizado_por = m.nome, atualizado_em = now() where id = any(ids);
  get diagnostics n = row_count;
  update public.meme_estado set escondidos = null, atualizado_em = now() where id = 1;
  perform public.meme__log(m.nome, 'TROUXE DE VOLTA', n || ' na tela');
  return n;
end $$;

create or replace function public.meme_fila_modo(p_token text, p_modo text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if p_modo not in ('fila','juntos') then raise exception 'modo inválido'; end if;
  update public.meme_estado set modo_fila = p_modo, atualizado_em = now() where id = 1;
  perform public.meme__log(m.nome, 'modo', case p_modo when 'fila' then 'um por vez (fila)' else 'todos juntos' end);
end $$;

revoke all on function public.meme_trazer_de_volta(text), public.meme_fila_modo(text, text) from public;
grant execute on function public.meme_trazer_de_volta(text), public.meme_fila_modo(text, text) to anon, authenticated;

-- ===== TEXTO NA TELA + ROLETA (10/12) =====
alter table public.meme_itens add column if not exists texto jsonb;   -- {t, cor, tam, pos}
alter table public.meme_comandos add column if not exists extra jsonb;
alter table public.meme_comandos drop constraint if exists meme_comandos_acao_check;
alter table public.meme_comandos add constraint meme_comandos_acao_check
  check (acao in ('tocar','parar','pulso','agora','parar_tudo','pular','limpar_fila','cancelar','roleta'));

create or replace function public.meme_item_set(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  select * into o from public.meme_itens where id = p_id;
  if o.id is null then return; end if;
  if p ? 'url' and (p->>'url') !~ '^https://[^/]+/storage/v1/object/public/memes/' then raise exception 'URL de arquivo inválida'; end if;
  if p ? 'texto' and length(coalesce(p->'texto'->>'t','')) > 300 then raise exception 'Texto muito longo (máx. 300)'; end if;
  update public.meme_itens set
    nome      = case when p ? 'nome'      then left(p->>'nome',60)          else nome end,
    url       = case when p ? 'url'       then p->>'url'                    else url end,
    caminho   = case when p ? 'caminho'   then p->>'caminho'                else caminho end,
    x         = case when p ? 'x'         then (p->>'x')::real              else x end,
    y         = case when p ? 'y'         then (p->>'y')::real              else y end,
    largura   = case when p ? 'largura'   then greatest(10,(p->>'largura')::real) else largura end,
    rotacao   = case when p ? 'rotacao'   then (p->>'rotacao')::real        else rotacao end,
    opacidade = case when p ? 'opacidade' then (p->>'opacidade')::real      else opacidade end,
    visivel   = case when p ? 'visivel'   then (p->>'visivel')::boolean     else visivel end,
    volume    = case when p ? 'volume'    then (p->>'volume')::real         else volume end,
    camada    = case when p ? 'camada'    then (p->>'camada')::int          else camada end,
    cena_id   = case when p ? 'cena_id'   then nullif(p->>'cena_id','')::uuid else cena_id end,
    animacao  = case when p ? 'animacao'  then nullif(p->'animacao','null'::jsonb) else animacao end,
    bits      = case when p ? 'bits'      then nullif(nullif(p->>'bits',''),'0')::int else bits end,
    som_id    = case when p ? 'som_id'    then nullif(p->>'som_id','')::uuid else som_id end,
    alerta    = case when p ? 'alerta'    then (p->>'alerta')::boolean      else alerta end,
    duracao_seg = case when p ? 'duracao_seg' then greatest(1, least(600, (p->>'duracao_seg')::int)) else duracao_seg end,
    texto     = case when p ? 'texto'     then (case when coalesce(p->'texto'->>'t','') = '' then null else p->'texto' end) else texto end,
    atualizado_por = m.nome, atualizado_em = now()
  where id = p_id;
  if p ? 'visivel' and (p->>'visivel')::boolean is distinct from o.visivel then
    perform public.meme__log(m.nome, case when (p->>'visivel')::boolean then 'mostrou' else 'escondeu' end, o.nome);
  end if;
  if p ? 'animacao' then perform public.meme__log(m.nome, 'editou animação', o.nome); end if;
  if p ? 'bits' then perform public.meme__log(m.nome, 'preço em bits: ' || coalesce(nullif(p->>'bits',''),'nenhum'), o.nome); end if;
  if p ? 'url' then perform public.meme__log(m.nome, 'recortou fundo', o.nome); end if;
  if p ? 'alerta' and (p->>'alerta')::boolean is distinct from o.alerta then perform public.meme__log(m.nome, case when (p->>'alerta')::boolean then 'criou alerta' else 'removeu alerta' end, coalesce(p->>'nome', o.nome)); end if;
end $$;

create table if not exists public.meme_roletas (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null,
  itens     jsonb not null default '[]'::jsonb,   -- ["prêmio 1", "prêmio 2", ...]
  x         real not null default 960,
  y         real not null default 540,
  tamanho   real not null default 600,
  bits      int,                                  -- preço para o público girar (null = só mods)
  criado_por text,
  criado_em timestamptz not null default now()
);
alter table public.meme_roletas enable row level security;
drop policy if exists "ler" on public.meme_roletas;
create policy "ler" on public.meme_roletas for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.meme_roletas from anon, authenticated;
grant select on public.meme_roletas to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'meme_roletas') then
    alter publication supabase_realtime add table public.meme_roletas;
  end if;
end $$;

create or replace function public.meme_roleta_salvar(p_token text, p_id uuid, p jsonb) returns public.meme_roletas
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_roletas; its jsonb;
begin
  its := coalesce(p->'itens', '[]'::jsonb);
  if jsonb_typeof(its) <> 'array' or jsonb_array_length(its) < 2 then raise exception 'A roleta precisa de pelo menos 2 itens'; end if;
  if jsonb_array_length(its) > 40 then raise exception 'Máximo de 40 itens'; end if;
  if p_id is null then
    insert into public.meme_roletas (nome, itens, x, y, tamanho, bits, criado_por)
    values (left(coalesce(nullif(trim(p->>'nome'),''),'Roleta'),40), its, coalesce((p->>'x')::real,960), coalesce((p->>'y')::real,540),
            greatest(200, least(1080, coalesce((p->>'tamanho')::real,600))), nullif(nullif(p->>'bits',''),'0')::int, m.nome)
    returning * into r;
    perform public.meme__log(m.nome, 'criou roleta', r.nome);
  else
    update public.meme_roletas set nome = left(coalesce(nullif(trim(p->>'nome'),''),nome),40), itens = its,
      x = coalesce((p->>'x')::real, x), y = coalesce((p->>'y')::real, y),
      tamanho = greatest(200, least(1080, coalesce((p->>'tamanho')::real, tamanho))),
      bits = case when p ? 'bits' then nullif(nullif(p->>'bits',''),'0')::int else bits end
    where id = p_id returning * into r;
    perform public.meme__log(m.nome, 'editou roleta', r.nome);
  end if;
  return r;
end $$;

create or replace function public.meme_roleta_del(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); n text;
begin
  delete from public.meme_roletas where id = p_id returning nome into n;
  if n is not null then perform public.meme__log(m.nome, 'apagou roleta', n); end if;
end $$;

create or replace function public.meme_roleta_girar(p_token text, p_id uuid, p_agora boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_roletas;
begin
  select * into r from public.meme_roletas where id = p_id;
  if r.id is null then raise exception 'Roleta não encontrada'; end if;
  insert into public.meme_comandos (acao, quem, extra) values ('roleta', m.nome, jsonb_build_object('roleta', r.id, 'agora', coalesce(p_agora, false)));
  perform public.meme__log(m.nome, 'girou roleta', r.nome);
end $$;

revoke all on function public.meme_item_set(text, uuid, jsonb), public.meme_roleta_salvar(text, uuid, jsonb),
  public.meme_roleta_del(text, uuid), public.meme_roleta_girar(text, uuid, boolean) from public;
grant execute on function public.meme_item_set(text, uuid, jsonb), public.meme_roleta_salvar(text, uuid, jsonb),
  public.meme_roleta_del(text, uuid), public.meme_roleta_girar(text, uuid, boolean) to anon, authenticated;

-- ---------- ROLETA v2 (gatilhos, pausa, limites, chance) ----------
-- ===== ROLETA v2: gatilhos, pausas, chance e descanso por item (10/12) =====
alter table public.meme_roletas add column if not exists gatilhos jsonb not null default '[]'::jsonb;  -- [{evento, minimo}]
alter table public.meme_roletas add column if not exists pausa    jsonb not null default '{}'::jsonb;  -- {intervalo_min, evento, valor, minutos}
alter table public.meme_roletas add column if not exists estado   jsonb not null default '{}'::jsonb;  -- {contagem, descanso, pausa_ate, pendentes, ultimo}

create or replace function public.meme__slug(t text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(lower(translate(coalesce(t,''), 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç', 'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc')), '[^a-z0-9]', '', 'g')
$$;

-- sorteia o item no servidor (respeita chance, descanso e pausa) e manda o overlay girar até ele
create or replace function public.meme__roleta_sortear(p_id uuid, p_quem text, p_manual boolean, p_agora boolean, p_evento text, p_valor numeric)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.meme_roletas; est jsonb; n int; i int; it jsonb; peso numeric; total numeric := 0; pesos numeric[] := '{}';
  x numeric; g int := 0; desc_i int; cont int; lim int; rod int; pz jsonb; ate timestamptz; txt text;
begin
  select * into r from public.meme_roletas where id = p_id for update;
  if r.id is null then return 'sem roleta'; end if;
  est := coalesce(r.estado, '{}'::jsonb);
  n := jsonb_array_length(r.itens);
  if n < 2 then return 'poucos itens'; end if;
  -- em pausa: giro automático fica guardado
  if not p_manual and (est->>'pausa_ate') is not null and (est->>'pausa_ate')::timestamptz > now() then
    est := jsonb_set(est, '{pendentes}', to_jsonb(coalesce((est->>'pendentes')::int, 0) + 1));
    update public.meme_roletas set estado = est where id = p_id;
    perform public.meme__log(coalesce(p_quem,'?'), 'roleta em pausa: giro guardado', r.nome);
    return 'pausa';
  end if;
  for i in 0..n-1 loop
    it := r.itens->i;
    peso := case when jsonb_typeof(it) = 'object' then coalesce((it->>'peso')::numeric, 1) else 1 end;
    if coalesce((est->'descanso'->>i::text)::int, 0) > 0 then peso := 0; end if;
    pesos := pesos || greatest(peso, 0); total := total + greatest(peso, 0);
  end loop;
  if total <= 0 then pesos := array_fill(1::numeric, array[n]); total := n; end if;
  x := random() * total;
  for i in 1..n loop
    x := x - pesos[i];
    if x < 0 then g := i - 1; exit; end if;
    g := i - 1;
  end loop;
  -- rodada passou: quem está descansando perde 1
  for i in 0..n-1 loop
    desc_i := coalesce((est->'descanso'->>i::text)::int, 0);
    if desc_i > 0 then est := jsonb_set(est, array['descanso', i::text], to_jsonb(desc_i - 1), true); end if;
  end loop;
  if est->'descanso' is null then est := est || '{"descanso":{}}'; end if;
  if est->'contagem' is null then est := est || '{"contagem":{}}'; end if;
  it := r.itens->g;
  txt := case when jsonb_typeof(it) = 'object' then it->>'t' else it #>> '{}' end;
  cont := coalesce((est->'contagem'->>g::text)::int, 0) + 1;
  lim := case when jsonb_typeof(it) = 'object' then coalesce((it->>'limite')::int, 0) else 0 end;
  rod := case when jsonb_typeof(it) = 'object' then coalesce((it->>'descanso')::int, 0) else 0 end;
  if lim > 0 and cont >= lim and rod > 0 then
    est := jsonb_set(est, array['descanso', g::text], to_jsonb(rod), true);
    cont := 0;
  end if;
  est := jsonb_set(est, array['contagem', g::text], to_jsonb(cont), true);
  -- pausas
  pz := coalesce(r.pausa, '{}'::jsonb);
  ate := null;
  if not p_manual and coalesce((pz->>'intervalo_min')::numeric, 0) > 0 then
    ate := now() + make_interval(secs => (pz->>'intervalo_min')::numeric * 60);
  end if;
  if coalesce((pz->>'minutos')::numeric, 0) > 0 and coalesce((pz->>'valor')::numeric, 0) > 0
     and p_evento is not null and (pz->>'evento' = p_evento or pz->>'evento' = 'qualquer')
     and coalesce(p_valor, 0) >= (pz->>'valor')::numeric then
    ate := greatest(coalesce(ate, now()), now() + make_interval(secs => (pz->>'minutos')::numeric * 60));
  end if;
  if ate is not null then est := jsonb_set(est, '{pausa_ate}', to_jsonb(ate)); end if;
  est := jsonb_set(est, '{ultimo}', jsonb_build_object('i', g, 't', txt, 'quem', p_quem, 'quando', now()));
  update public.meme_roletas set estado = est where id = p_id;
  insert into public.meme_comandos (acao, quem, extra) values ('roleta', p_quem, jsonb_build_object('roleta', r.id, 'agora', coalesce(p_agora, false), 'ganhador', g));
  perform public.meme__log(coalesce(p_quem,'?'), 'roleta ' || r.nome || ' →', txt);
  return txt;
end $$;

drop function if exists public.meme_roleta_girar(text, uuid, boolean);
create or replace function public.meme_roleta_girar(p_token text, p_id uuid, p_agora boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  return public.meme__roleta_sortear(p_id, m.nome, true, p_agora, null, null);
end $$;

-- liberar pausa / girar um pendente / zerar contagens e descansos
create or replace function public.meme_roleta_acao(p_token text, p_id uuid, p_acao text) returns text
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_roletas; est jsonb;
begin
  select * into r from public.meme_roletas where id = p_id;
  if r.id is null then raise exception 'Roleta não encontrada'; end if;
  est := coalesce(r.estado, '{}'::jsonb);
  if p_acao = 'liberar' then
    update public.meme_roletas set estado = est - 'pausa_ate' where id = p_id;
    perform public.meme__log(m.nome, 'liberou a pausa da roleta', r.nome); return 'ok';
  elsif p_acao = 'pendente' then
    if coalesce((est->>'pendentes')::int, 0) < 1 then return 'nenhum'; end if;
    update public.meme_roletas set estado = jsonb_set(est, '{pendentes}', to_jsonb((est->>'pendentes')::int - 1)) where id = p_id;
    return public.meme__roleta_sortear(p_id, m.nome || ' (guardado)', true, false, null, null);
  elsif p_acao = 'zerar' then
    update public.meme_roletas set estado = '{}'::jsonb where id = p_id;
    perform public.meme__log(m.nome, 'zerou contagens da roleta', r.nome); return 'ok';
  end if;
  raise exception 'ação inválida';
end $$;

drop function if exists public.meme_roleta_salvar(text, uuid, jsonb);
create or replace function public.meme_roleta_salvar(p_token text, p_id uuid, p jsonb) returns public.meme_roletas
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_roletas; its jsonb; gs jsonb; pz jsonb;
begin
  its := coalesce(p->'itens', '[]'::jsonb);
  if jsonb_typeof(its) <> 'array' or jsonb_array_length(its) < 2 then raise exception 'A roleta precisa de pelo menos 2 itens'; end if;
  if jsonb_array_length(its) > 40 then raise exception 'Máximo de 40 itens'; end if;
  gs := coalesce(p->'gatilhos', '[]'::jsonb); if jsonb_typeof(gs) <> 'array' then gs := '[]'; end if;
  pz := coalesce(p->'pausa', '{}'::jsonb); if jsonb_typeof(pz) <> 'object' then pz := '{}'; end if;
  if p_id is null then
    insert into public.meme_roletas (nome, itens, x, y, tamanho, bits, gatilhos, pausa, criado_por)
    values (left(coalesce(nullif(trim(p->>'nome'),''),'Roleta'),40), its, coalesce((p->>'x')::real,960), coalesce((p->>'y')::real,540),
            greatest(200, least(1080, coalesce((p->>'tamanho')::real,600))), null, gs, pz, m.nome)
    returning * into r;
    perform public.meme__log(m.nome, 'criou roleta', r.nome);
  else
    update public.meme_roletas set nome = left(coalesce(nullif(trim(p->>'nome'),''),nome),40), itens = its,
      x = coalesce((p->>'x')::real, x), y = coalesce((p->>'y')::real, y),
      tamanho = greatest(200, least(1080, coalesce((p->>'tamanho')::real, tamanho))),
      gatilhos = gs, pausa = pz,
      bits = (select (g->>'minimo')::int from jsonb_array_elements(gs) g where g->>'evento' = 'bits' limit 1)
    where id = p_id returning * into r;
    perform public.meme__log(m.nome, 'editou roleta', r.nome);
  end if;
  update public.meme_roletas set bits = (select (g->>'minimo')::int from jsonb_array_elements(gs) g where g->>'evento' = 'bits' limit 1) where id = r.id
    returning * into r;
  return r;
end $$;

-- eventos (StreamElements): regras de alerta + roletas
drop function if exists public.meme_evento(text, text, numeric, text);
create or replace function public.meme_evento(p_chave text, p_evento text, p_valor numeric default 1, p_usuario text default null, p_texto text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare rg public.meme_regras; ro public.meme_roletas; quem text := coalesce(left(p_usuario,40),'?'); res text := ''; v numeric := coalesce(p_valor, 1);
  palavra text; alvo uuid;
begin
  if not exists (select 1 from public.meme_segredo where id = 1 and chave_eventos = p_chave) then
    perform pg_sleep(1); raise exception 'chave inválida';
  end if;
  -- alertas por regra (bits ficam com o overlay, que lê o chat)
  if p_evento <> 'bits' then
    select * into rg from public.meme_regras
     where ativo and evento = p_evento and minimo <= v order by minimo desc limit 1;
    if rg.id is not null then
      insert into public.meme_comandos (item_id, acao, segundos, quem)
      values (rg.item_id, 'pulso', rg.duracao_seg, quem || ' (' || p_evento || ')');
      perform public.meme__log(quem, p_evento || ' ' || v, (select nome from public.meme_itens where id = rg.item_id));
      res := 'alerta';
    end if;
  end if;
  -- roleta: bits com o nome da roleta na mensagem tem prioridade
  if p_evento = 'bits' and p_texto is not null then
    for palavra in select public.meme__slug(w) from regexp_split_to_table(p_texto, '\s+') w loop
      continue when length(palavra) < 3 or palavra ~ '^[a-z]+[0-9]+$';
      select r.id into alvo from public.meme_roletas r, jsonb_array_elements(r.gatilhos) g
       where g->>'evento' = 'bits' and coalesce((g->>'minimo')::numeric,0) <= v
         and (public.meme__slug(r.nome) = palavra or public.meme__slug(r.nome) like palavra || '%') limit 1;
      exit when alvo is not null;
      -- a pessoa escolheu um alerta pelo nome: o overlay cuida, não gira roleta
      if exists (select 1 from public.meme_itens where alerta and bits is not null and bits <= v and public.meme__slug(nome) = palavra) then
        return case when res = '' then 'alerta pelo chat' else res end;
      end if;
    end loop;
  end if;
  if alvo is null then
    select r.id into alvo from public.meme_roletas r, jsonb_array_elements(r.gatilhos) g
     where g->>'evento' = p_evento and coalesce((g->>'minimo')::numeric,0) <= v
     order by coalesce((g->>'minimo')::numeric,0) desc limit 1;
  end if;
  if alvo is not null then
    res := res || ' roleta: ' || public.meme__roleta_sortear(alvo, quem || ' (' || p_evento || ' ' || v || ')', false, false, p_evento, v);
  end if;
  -- pausas por valor (ex.: Pix de R$80 ou mais pausa por 20 min) valem para todas as roletas configuradas
  update public.meme_roletas r
     set estado = jsonb_set(coalesce(r.estado, '{}'::jsonb), '{pausa_ate}',
           to_jsonb(greatest(coalesce((r.estado->>'pausa_ate')::timestamptz, now()), now() + make_interval(secs => (r.pausa->>'minutos')::numeric * 60))))
   where coalesce((r.pausa->>'minutos')::numeric, 0) > 0 and coalesce((r.pausa->>'valor')::numeric, 0) > 0
     and (r.pausa->>'evento' = p_evento or r.pausa->>'evento' = 'qualquer') and v >= (r.pausa->>'valor')::numeric;
  if found then res := res || ' pausa'; end if;
  if res = '' then return 'sem regra'; end if;
  return trim(res);
end $$;

alter table public.meme_regras drop constraint if exists meme_regras_evento_check;
alter table public.meme_regras add constraint meme_regras_evento_check check (evento in ('bits','tip','sub','subgift','follow','raid','resgate'));


do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'meme\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f not like 'meme\_\_%' then
      execute format('grant execute on function %s to anon, authenticated', f);
    end if;
  end loop;
end $$;




-- ===== MODO ÍMÃ: imagem segue o rosto (10/12) =====
alter table public.meme_itens add column if not exists ima jsonb;      -- {ox, oy, tam}: posição/tamanho em relação ao rosto (1 = largura do rosto)
alter table public.meme_estado add column if not exists camera jsonb not null default '{"x":0,"y":0,"w":1920,"h":1080}'::jsonb;  -- onde a câmera aparece na cena

create or replace function public.meme_item_set(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  select * into o from public.meme_itens where id = p_id;
  if o.id is null then return; end if;
  if p ? 'url' and (p->>'url') !~ '^https://[^/]+/storage/v1/object/public/memes/' then raise exception 'URL de arquivo inválida'; end if;
  if p ? 'texto' and length(coalesce(p->'texto'->>'t','')) > 300 then raise exception 'Texto muito longo (máx. 300)'; end if;
  update public.meme_itens set
    nome      = case when p ? 'nome'      then left(p->>'nome',60)          else nome end,
    url       = case when p ? 'url'       then p->>'url'                    else url end,
    caminho   = case when p ? 'caminho'   then p->>'caminho'                else caminho end,
    x         = case when p ? 'x'         then (p->>'x')::real              else x end,
    y         = case when p ? 'y'         then (p->>'y')::real              else y end,
    largura   = case when p ? 'largura'   then greatest(10,(p->>'largura')::real) else largura end,
    rotacao   = case when p ? 'rotacao'   then (p->>'rotacao')::real        else rotacao end,
    opacidade = case when p ? 'opacidade' then (p->>'opacidade')::real      else opacidade end,
    visivel   = case when p ? 'visivel'   then (p->>'visivel')::boolean     else visivel end,
    volume    = case when p ? 'volume'    then (p->>'volume')::real         else volume end,
    camada    = case when p ? 'camada'    then (p->>'camada')::int          else camada end,
    cena_id   = case when p ? 'cena_id'   then nullif(p->>'cena_id','')::uuid else cena_id end,
    animacao  = case when p ? 'animacao'  then nullif(p->'animacao','null'::jsonb) else animacao end,
    bits      = case when p ? 'bits'      then nullif(nullif(p->>'bits',''),'0')::int else bits end,
    som_id    = case when p ? 'som_id'    then nullif(p->>'som_id','')::uuid else som_id end,
    alerta    = case when p ? 'alerta'    then (p->>'alerta')::boolean      else alerta end,
    duracao_seg = case when p ? 'duracao_seg' then greatest(1, least(600, (p->>'duracao_seg')::int)) else duracao_seg end,
    texto     = case when p ? 'texto'     then (case when coalesce(p->'texto'->>'t','') = '' then null else p->'texto' end) else texto end,
    ima       = case when p ? 'ima'       then (case when jsonb_typeof(p->'ima') = 'object' then jsonb_build_object(
                    'ox', greatest(-20, least(20, coalesce((p->'ima'->>'ox')::numeric, 0))),
                    'oy', greatest(-20, least(20, coalesce((p->'ima'->>'oy')::numeric, -0.9))),
                    'tam', greatest(0.1, least(10, coalesce((p->'ima'->>'tam')::numeric, 1.2)))) else null end) else ima end,
    atualizado_por = m.nome, atualizado_em = now()
  where id = p_id;
  if p ? 'visivel' and (p->>'visivel')::boolean is distinct from o.visivel then
    perform public.meme__log(m.nome, case when (p->>'visivel')::boolean then 'mostrou' else 'escondeu' end, o.nome);
  end if;
  if p ? 'animacao' then perform public.meme__log(m.nome, 'editou animação', o.nome); end if;
  if p ? 'bits' then perform public.meme__log(m.nome, 'preço em bits: ' || coalesce(nullif(p->>'bits',''),'nenhum'), o.nome); end if;
  if p ? 'url' then perform public.meme__log(m.nome, 'recortou fundo', o.nome); end if;
  if p ? 'alerta' and (p->>'alerta')::boolean is distinct from o.alerta then perform public.meme__log(m.nome, case when (p->>'alerta')::boolean then 'criou alerta' else 'removeu alerta' end, coalesce(p->>'nome', o.nome)); end if;
end $$;

create or replace function public.meme_camera_set(p_token text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); w numeric; h numeric;
begin
  w := greatest(64, least(1920, coalesce((p->>'w')::numeric, 1920)));
  h := greatest(36, least(1080, coalesce((p->>'h')::numeric, 1080)));
  update public.meme_estado set camera = jsonb_build_object(
    'x', greatest(0, least(1920 - w, coalesce((p->>'x')::numeric, 0))),
    'y', greatest(0, least(1080 - h, coalesce((p->>'y')::numeric, 0))),
    'w', w, 'h', h,
    'espelho', coalesce((p->>'espelho')::boolean, false),
    'nome', left(coalesce(p->>'nome', ''), 80)), atualizado_em = now()
  where id = 1;
  perform public.meme__log(m.nome, 'ajustou a câmera do ímã', null);
end $$;

-- ===== ROLETA: mods só mexem nos itens (10/12) =====
drop function if exists public.meme_roleta_salvar(text, uuid, jsonb);
create or replace function public.meme_roleta_salvar(p_token text, p_id uuid, p jsonb) returns public.meme_roletas
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_roletas; o public.meme_roletas;
  its jsonb; gs jsonb; pz jsonb; dono boolean := (m.papel = 'dono'); novos jsonb := '[]'::jsonb; it jsonb; velho jsonb; txt text;
begin
  its := coalesce(p->'itens', '[]'::jsonb);
  if jsonb_typeof(its) <> 'array' or jsonb_array_length(its) < 2 then raise exception 'A roleta precisa de pelo menos 2 itens'; end if;
  if jsonb_array_length(its) > 40 then raise exception 'Máximo de 40 itens'; end if;
  if p_id is not null then
    select * into o from public.meme_roletas where id = p_id;
    if o.id is null then raise exception 'Roleta não encontrada'; end if;
  end if;
  -- normaliza itens; mod só escolhe o texto (chance e limite do dono ficam como estavam)
  for it in select * from jsonb_array_elements(its) loop
    txt := left(trim(case when jsonb_typeof(it) = 'object' then it->>'t' else it #>> '{}' end), 40);
    continue when coalesce(txt, '') = '';
    if dono then
      novos := novos || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('t', txt,
        'peso', greatest(0.01, least(100, coalesce((it->>'peso')::numeric, 1))),
        'limite', nullif(greatest(0, coalesce((it->>'limite')::int, 0)), 0),
        'descanso', nullif(greatest(0, coalesce((it->>'descanso')::int, 0)), 0))));
    else
      velho := null;
      if o.id is not null then
        select v into velho from jsonb_array_elements(o.itens) v
         where (case when jsonb_typeof(v) = 'object' then v->>'t' else v #>> '{}' end) = txt limit 1;
      end if;
      novos := novos || jsonb_build_array(case when jsonb_typeof(velho) = 'object' then velho else jsonb_build_object('t', txt, 'peso', 1) end);
    end if;
  end loop;
  if jsonb_array_length(novos) < 2 then raise exception 'A roleta precisa de pelo menos 2 itens'; end if;
  gs := coalesce(p->'gatilhos', '[]'::jsonb); if jsonb_typeof(gs) <> 'array' then gs := '[]'; end if;
  pz := coalesce(p->'pausa', '{}'::jsonb); if jsonb_typeof(pz) <> 'object' then pz := '{}'; end if;
  if p_id is null then
    insert into public.meme_roletas (nome, itens, x, y, tamanho, bits, gatilhos, pausa, criado_por)
    values (left(coalesce(nullif(trim(p->>'nome'),''),'Roleta'),40), novos,
            case when dono then coalesce((p->>'x')::real,960) else 960 end, case when dono then coalesce((p->>'y')::real,540) else 540 end,
            case when dono then greatest(200, least(1080, coalesce((p->>'tamanho')::real,600))) else 600 end,
            null, case when dono then gs else '[]'::jsonb end, case when dono then pz else '{}'::jsonb end, m.nome)
    returning * into r;
    perform public.meme__log(m.nome, 'criou roleta', r.nome);
  else
    update public.meme_roletas set nome = left(coalesce(nullif(trim(p->>'nome'),''),nome),40), itens = novos,
      x = case when dono then coalesce((p->>'x')::real, x) else x end,
      y = case when dono then coalesce((p->>'y')::real, y) else y end,
      tamanho = case when dono then greatest(200, least(1080, coalesce((p->>'tamanho')::real, tamanho))) else tamanho end,
      gatilhos = case when dono then gs else gatilhos end,
      pausa = case when dono then pz else pausa end,
      -- itens mudaram de lugar: zera contagens/descansos (pausa e guardados continuam)
      estado = case when (select array_agg(case when jsonb_typeof(v) = 'object' then v->>'t' else v #>> '{}' end) from jsonb_array_elements(itens) v)
                     is distinct from (select array_agg(v->>'t') from jsonb_array_elements(novos) v)
                    then coalesce(estado, '{}'::jsonb) - 'contagem' - 'descanso' else estado end
    where id = p_id returning * into r;
    perform public.meme__log(m.nome, 'editou roleta', r.nome);
  end if;
  update public.meme_roletas set bits = (select (g->>'minimo')::int from jsonb_array_elements(r.gatilhos) g where g->>'evento' = 'bits' limit 1) where id = r.id
    returning * into r;
  return r;
end $$;

create or replace function public.meme_roleta_del(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); n text;
begin
  if m.papel <> 'dono' then raise exception 'Só o dono apaga roletas'; end if;
  delete from public.meme_roletas where id = p_id returning nome into n;
  if n is not null then perform public.meme__log(m.nome, 'apagou roleta', n); end if;
end $$;

create or replace function public.meme_roleta_acao(p_token text, p_id uuid, p_acao text) returns text
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_roletas; est jsonb;
begin
  if m.papel <> 'dono' then raise exception 'Só o dono mexe na pausa e nas contagens da roleta'; end if;
  select * into r from public.meme_roletas where id = p_id;
  if r.id is null then raise exception 'Roleta não encontrada'; end if;
  est := coalesce(r.estado, '{}'::jsonb);
  if p_acao = 'liberar' then
    update public.meme_roletas set estado = est - 'pausa_ate' where id = p_id;
    perform public.meme__log(m.nome, 'liberou a pausa da roleta', r.nome); return 'ok';
  elsif p_acao = 'pendente' then
    if coalesce((est->>'pendentes')::int, 0) < 1 then return 'nenhum'; end if;
    update public.meme_roletas set estado = jsonb_set(est, '{pendentes}', to_jsonb((est->>'pendentes')::int - 1)) where id = p_id;
    return public.meme__roleta_sortear(p_id, m.nome || ' (guardado)', true, false, null, null);
  elsif p_acao = 'zerar' then
    update public.meme_roletas set estado = '{}'::jsonb where id = p_id;
    perform public.meme__log(m.nome, 'zerou contagens da roleta', r.nome); return 'ok';
  end if;
  raise exception 'ação inválida';
end $$;

-- ===== ROLETA: pausa por item (tempo) e meta em R$ (10/12) =====
create or replace function public.meme__roleta_sortear(p_id uuid, p_quem text, p_manual boolean, p_agora boolean, p_evento text, p_valor numeric)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.meme_roletas; est jsonb; n int; i int; it jsonb; peso numeric; total numeric := 0; pesos numeric[] := '{}';
  x numeric; g int := 0; desc_i int; tt text; ia jsonb; regra jsonb; cont int; lim int; rod int; pz jsonb; ate timestamptz; txt text;
begin
  select * into r from public.meme_roletas where id = p_id for update;
  if r.id is null then return 'sem roleta'; end if;
  est := coalesce(r.estado, '{}'::jsonb);
  n := jsonb_array_length(r.itens);
  if n < 2 then return 'poucos itens'; end if;
  -- em pausa: giro automático fica guardado
  if not p_manual and (est->>'pausa_ate') is not null and (est->>'pausa_ate')::timestamptz > now() then
    est := jsonb_set(est, '{pendentes}', to_jsonb(coalesce((est->>'pendentes')::int, 0) + 1));
    update public.meme_roletas set estado = est where id = p_id;
    perform public.meme__log(coalesce(p_quem,'?'), 'roleta em pausa: giro guardado', r.nome);
    return 'pausa';
  end if;
  for i in 0..n-1 loop
    it := r.itens->i;
    peso := case when jsonb_typeof(it) = 'object' then coalesce((it->>'peso')::numeric, 1) else 1 end;
    if coalesce((est->'descanso'->>i::text)::int, 0) > 0 then peso := 0; end if;
    -- pausa por item (por tempo): 0 = não cai; senão chance diminuída
    tt := case when jsonb_typeof(it) = 'object' then it->>'t' else it #>> '{}' end;
    ia := est->'item_ate'->tt;
    if ia is not null and (ia->>'ate')::timestamptz > now() then peso := least(peso, coalesce((ia->>'peso')::numeric, 0)); end if;
    pesos := pesos || greatest(peso, 0); total := total + greatest(peso, 0);
  end loop;
  if total <= 0 then pesos := array_fill(1::numeric, array[n]); total := n; end if;
  x := random() * total;
  for i in 1..n loop
    x := x - pesos[i];
    if x < 0 then g := i - 1; exit; end if;
    g := i - 1;
  end loop;
  -- rodada passou: quem está descansando perde 1
  for i in 0..n-1 loop
    desc_i := coalesce((est->'descanso'->>i::text)::int, 0);
    if desc_i > 0 then est := jsonb_set(est, array['descanso', i::text], to_jsonb(desc_i - 1), true); end if;
  end loop;
  if est->'descanso' is null then est := est || '{"descanso":{}}'; end if;
  if est->'contagem' is null then est := est || '{"contagem":{}}'; end if;
  it := r.itens->g;
  txt := case when jsonb_typeof(it) = 'object' then it->>'t' else it #>> '{}' end;
  cont := coalesce((est->'contagem'->>g::text)::int, 0) + 1;
  lim := case when jsonb_typeof(it) = 'object' then coalesce((it->>'limite')::int, 0) else 0 end;
  rod := case when jsonb_typeof(it) = 'object' then coalesce((it->>'descanso')::int, 0) else 0 end;
  if lim > 0 and cont >= lim and rod > 0 then
    est := jsonb_set(est, array['descanso', g::text], to_jsonb(rod), true);
    cont := 0;
  end if;
  est := jsonb_set(est, array['contagem', g::text], to_jsonb(cont), true);
  -- pausas
  pz := coalesce(r.pausa, '{}'::jsonb);
  -- pausa por item: caiu no item X → pausa/diminui só ele por N minutos
  select e into regra from jsonb_array_elements(coalesce(pz->'itens', '[]'::jsonb)) e where e->>'t' = txt limit 1;
  if regra is not null and coalesce((regra->>'minutos')::numeric, 0) > 0 then
    if est->'item_ate' is null then est := est || '{"item_ate":{}}'; end if;
    est := jsonb_set(est, array['item_ate', txt], jsonb_build_object('ate', now() + make_interval(secs => (regra->>'minutos')::numeric * 60),
             'peso', case when regra->>'acao' = 'diminuir' then greatest(0.01, coalesce((regra->>'peso')::numeric, 0.2)) else 0 end), true);
  end if;
  ate := null;
  if not p_manual and coalesce((pz->>'intervalo_min')::numeric, 0) > 0 then
    ate := now() + make_interval(secs => (pz->>'intervalo_min')::numeric * 60);
  end if;
  if coalesce((pz->>'minutos')::numeric, 0) > 0 and coalesce((pz->>'valor')::numeric, 0) > 0
     and p_evento is not null and (pz->>'evento' = p_evento or pz->>'evento' = 'qualquer')
     and coalesce(p_valor, 0) >= (pz->>'valor')::numeric then
    ate := greatest(coalesce(ate, now()), now() + make_interval(secs => (pz->>'minutos')::numeric * 60));
  end if;
  if ate is not null then est := jsonb_set(est, '{pausa_ate}', to_jsonb(ate)); end if;
  est := jsonb_set(est, '{ultimo}', jsonb_build_object('i', g, 't', txt, 'quem', p_quem, 'quando', now()));
  update public.meme_roletas set estado = est where id = p_id;
  insert into public.meme_comandos (acao, quem, extra) values ('roleta', p_quem, jsonb_build_object('roleta', r.id, 'agora', coalesce(p_agora, false), 'ganhador', g));
  perform public.meme__log(coalesce(p_quem,'?'), 'roleta ' || r.nome || ' →', txt);
  return txt;
end $$;

create or replace function public.meme_evento(p_chave text, p_evento text, p_valor numeric default 1, p_usuario text default null, p_texto text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare rg public.meme_regras; ro public.meme_roletas; quem text := coalesce(left(p_usuario,40),'?'); res text := ''; v numeric := coalesce(p_valor, 1);
  palavra text; alvo uuid;
begin
  if not exists (select 1 from public.meme_segredo where id = 1 and chave_eventos = p_chave) then
    perform pg_sleep(1); raise exception 'chave inválida';
  end if;
  -- alertas por regra (bits ficam com o overlay, que lê o chat)
  if p_evento <> 'bits' then
    select * into rg from public.meme_regras
     where ativo and evento = p_evento and minimo <= v order by minimo desc limit 1;
    if rg.id is not null then
      insert into public.meme_comandos (item_id, acao, segundos, quem)
      values (rg.item_id, 'pulso', rg.duracao_seg, quem || ' (' || p_evento || ')');
      perform public.meme__log(quem, p_evento || ' ' || v, (select nome from public.meme_itens where id = rg.item_id));
      res := 'alerta';
    end if;
  end if;
  -- roleta: bits com o nome da roleta na mensagem tem prioridade
  if p_evento = 'bits' and p_texto is not null then
    for palavra in select public.meme__slug(w) from regexp_split_to_table(p_texto, '\s+') w loop
      continue when length(palavra) < 3 or palavra ~ '^[a-z]+[0-9]+$';
      select r.id into alvo from public.meme_roletas r, jsonb_array_elements(r.gatilhos) g
       where g->>'evento' = 'bits' and coalesce((g->>'minimo')::numeric,0) <= v
         and (public.meme__slug(r.nome) = palavra or public.meme__slug(r.nome) like palavra || '%') limit 1;
      exit when alvo is not null;
      -- a pessoa escolheu um alerta pelo nome: o overlay cuida, não gira roleta
      if exists (select 1 from public.meme_itens where alerta and bits is not null and bits <= v and public.meme__slug(nome) = palavra) then
        return case when res = '' then 'alerta pelo chat' else res end;
      end if;
    end loop;
  end if;
  if alvo is null then
    select r.id into alvo from public.meme_roletas r, jsonb_array_elements(r.gatilhos) g
     where g->>'evento' = p_evento and coalesce((g->>'minimo')::numeric,0) <= v
     order by coalesce((g->>'minimo')::numeric,0) desc limit 1;
  end if;
  if alvo is not null then
    res := res || ' roleta: ' || public.meme__roleta_sortear(alvo, quem || ' (' || p_evento || ' ' || v || ')', false, false, p_evento, v);
  end if;
  -- pausas por valor (ex.: Pix de R$80 ou mais pausa por 20 min) valem para todas as roletas configuradas
  update public.meme_roletas r
     set estado = jsonb_set(coalesce(r.estado, '{}'::jsonb), '{pausa_ate}',
           to_jsonb(greatest(coalesce((r.estado->>'pausa_ate')::timestamptz, now()), now() + make_interval(secs => (r.pausa->>'minutos')::numeric * 60))))
   where coalesce((r.pausa->>'minutos')::numeric, 0) > 0 and coalesce((r.pausa->>'valor')::numeric, 0) > 0
     and (r.pausa->>'evento' = p_evento or r.pausa->>'evento' = 'qualquer') and v >= (r.pausa->>'valor')::numeric;
  if found then res := res || ' pausa'; end if;
  -- meta: Pix/doações somados; ao bater a meta, pausa a roleta
  if p_evento = 'tip' then
    update public.meme_roletas r
       set estado = jsonb_set(coalesce(r.estado, '{}'::jsonb), '{acumulado}', to_jsonb(coalesce((r.estado->>'acumulado')::numeric, 0) + v))
     where coalesce((r.pausa->'meta'->>'valor')::numeric, 0) > 0;
    update public.meme_roletas r
       set estado = jsonb_set(jsonb_set(r.estado, '{acumulado}', to_jsonb((r.estado->>'acumulado')::numeric - (r.pausa->'meta'->>'valor')::numeric)),
             '{pausa_ate}', to_jsonb(greatest(coalesce((r.estado->>'pausa_ate')::timestamptz, now()), now() + make_interval(secs => coalesce((r.pausa->'meta'->>'minutos')::numeric, 0) * 60))))
     where coalesce((r.pausa->'meta'->>'valor')::numeric, 0) > 0 and coalesce((r.pausa->'meta'->>'minutos')::numeric, 0) > 0
       and (r.estado->>'acumulado')::numeric >= (r.pausa->'meta'->>'valor')::numeric;
    if found then res := res || ' meta'; end if;
  end if;
  if res = '' then return 'sem regra'; end if;
  return trim(res);
end $$;

-- ===== ROLETA: pausa por item depois de X vezes (10/12) =====
create or replace function public.meme__roleta_sortear(p_id uuid, p_quem text, p_manual boolean, p_agora boolean, p_evento text, p_valor numeric)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.meme_roletas; est jsonb; n int; i int; it jsonb; peso numeric; total numeric := 0; pesos numeric[] := '{}';
  x numeric; g int := 0; desc_i int; tt text; ia jsonb; regra jsonb; hist jsonb; cont int; lim int; rod int; pz jsonb; ate timestamptz; txt text;
begin
  select * into r from public.meme_roletas where id = p_id for update;
  if r.id is null then return 'sem roleta'; end if;
  est := coalesce(r.estado, '{}'::jsonb);
  n := jsonb_array_length(r.itens);
  if n < 2 then return 'poucos itens'; end if;
  -- em pausa: giro automático fica guardado
  if not p_manual and (est->>'pausa_ate') is not null and (est->>'pausa_ate')::timestamptz > now() then
    est := jsonb_set(est, '{pendentes}', to_jsonb(coalesce((est->>'pendentes')::int, 0) + 1));
    update public.meme_roletas set estado = est where id = p_id;
    perform public.meme__log(coalesce(p_quem,'?'), 'roleta em pausa: giro guardado', r.nome);
    return 'pausa';
  end if;
  for i in 0..n-1 loop
    it := r.itens->i;
    peso := case when jsonb_typeof(it) = 'object' then coalesce((it->>'peso')::numeric, 1) else 1 end;
    if coalesce((est->'descanso'->>i::text)::int, 0) > 0 then peso := 0; end if;
    -- pausa por item (por tempo): 0 = não cai; senão chance diminuída
    tt := case when jsonb_typeof(it) = 'object' then it->>'t' else it #>> '{}' end;
    ia := est->'item_ate'->tt;
    if ia is not null and (ia->>'ate')::timestamptz > now() then peso := least(peso, coalesce((ia->>'peso')::numeric, 0)); end if;
    pesos := pesos || greatest(peso, 0); total := total + greatest(peso, 0);
  end loop;
  if total <= 0 then pesos := array_fill(1::numeric, array[n]); total := n; end if;
  x := random() * total;
  for i in 1..n loop
    x := x - pesos[i];
    if x < 0 then g := i - 1; exit; end if;
    g := i - 1;
  end loop;
  -- rodada passou: quem está descansando perde 1
  for i in 0..n-1 loop
    desc_i := coalesce((est->'descanso'->>i::text)::int, 0);
    if desc_i > 0 then est := jsonb_set(est, array['descanso', i::text], to_jsonb(desc_i - 1), true); end if;
  end loop;
  if est->'descanso' is null then est := est || '{"descanso":{}}'; end if;
  if est->'contagem' is null then est := est || '{"contagem":{}}'; end if;
  it := r.itens->g;
  txt := case when jsonb_typeof(it) = 'object' then it->>'t' else it #>> '{}' end;
  cont := coalesce((est->'contagem'->>g::text)::int, 0) + 1;
  lim := case when jsonb_typeof(it) = 'object' then coalesce((it->>'limite')::int, 0) else 0 end;
  rod := case when jsonb_typeof(it) = 'object' then coalesce((it->>'descanso')::int, 0) else 0 end;
  if lim > 0 and cont >= lim and rod > 0 then
    est := jsonb_set(est, array['descanso', g::text], to_jsonb(rod), true);
    cont := 0;
  end if;
  est := jsonb_set(est, array['contagem', g::text], to_jsonb(cont), true);
  -- pausas
  pz := coalesce(r.pausa, '{}'::jsonb);
  -- pausa por item: caiu no item X → pausa/diminui só ele por N minutos
  select e into regra from jsonb_array_elements(coalesce(pz->'itens', '[]'::jsonb)) e where e->>'t' = txt limit 1;
  if regra is not null and coalesce((regra->>'minutos')::numeric, 0) > 0 then
    -- conta as vezes que o item caiu (na janela de tempo, se tiver); só pausa ao chegar em "vezes"
    if est->'item_hist' is null then est := est || '{"item_hist":{}}'; end if;
    hist := coalesce(est->'item_hist'->txt, '[]'::jsonb) || to_jsonb(now());
    if coalesce((regra->>'janela')::numeric, 0) > 0 then
      select coalesce(jsonb_agg(h), '[]'::jsonb) into hist from jsonb_array_elements(hist) h
       where (h #>> '{}')::timestamptz > now() - make_interval(secs => (regra->>'janela')::numeric * 60);
    end if;
    if jsonb_array_length(hist) > 50 then hist := hist - 0; end if;
    if jsonb_array_length(hist) >= greatest(1, coalesce((regra->>'vezes')::int, 1)) then
      hist := '[]'::jsonb;
    else
      regra := null;
    end if;
    est := jsonb_set(est, array['item_hist', txt], hist, true);
  end if;
  if regra is not null and coalesce((regra->>'minutos')::numeric, 0) > 0 then
    if est->'item_ate' is null then est := est || '{"item_ate":{}}'; end if;
    est := jsonb_set(est, array['item_ate', txt], jsonb_build_object('ate', now() + make_interval(secs => (regra->>'minutos')::numeric * 60),
             'peso', case when regra->>'acao' = 'diminuir' then greatest(0.01, coalesce((regra->>'peso')::numeric, 0.2)) else 0 end), true);
  end if;
  ate := null;
  if not p_manual and coalesce((pz->>'intervalo_min')::numeric, 0) > 0 then
    ate := now() + make_interval(secs => (pz->>'intervalo_min')::numeric * 60);
  end if;
  if coalesce((pz->>'minutos')::numeric, 0) > 0 and coalesce((pz->>'valor')::numeric, 0) > 0
     and p_evento is not null and (pz->>'evento' = p_evento or pz->>'evento' = 'qualquer')
     and coalesce(p_valor, 0) >= (pz->>'valor')::numeric then
    ate := greatest(coalesce(ate, now()), now() + make_interval(secs => (pz->>'minutos')::numeric * 60));
  end if;
  if ate is not null then est := jsonb_set(est, '{pausa_ate}', to_jsonb(ate)); end if;
  est := jsonb_set(est, '{ultimo}', jsonb_build_object('i', g, 't', txt, 'quem', p_quem, 'quando', now()));
  update public.meme_roletas set estado = est where id = p_id;
  insert into public.meme_comandos (acao, quem, extra) values ('roleta', p_quem, jsonb_build_object('roleta', r.id, 'agora', coalesce(p_agora, false), 'ganhador', g));
  perform public.meme__log(coalesce(p_quem,'?'), 'roleta ' || r.nome || ' →', txt);
  return txt;
end $$;

-- ===== TOUR GUIADO: lembra quem já viu (10/12) =====
alter table public.meme_mods add column if not exists tour_em timestamptz;

create or replace function public.meme_eu(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin return json_build_object('nome', m.nome, 'papel', m.papel, 'tour', m.tour_em is not null); end $$;

create or replace function public.meme_tour_ok(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin update public.meme_mods set tour_em = now() where id = m.id; end $$;

revoke all on function public.meme_tour_ok(text) from public, anon, authenticated;
grant execute on function public.meme_tour_ok(text) to anon, authenticated;
revoke all on function public.meme_eu(text) from public, anon, authenticated;
grant execute on function public.meme_eu(text) to anon, authenticated;


-- ---------- patch9: alerta privado (só quem criou + dono) ----------
alter table public.meme_itens add column if not exists privado boolean not null default false;
alter table public.meme_itens add column if not exists alerta_por text;
update public.meme_itens set alerta_por = coalesce(atualizado_por, criado_por) where alerta and alerta_por is null;

create or replace function public.meme__pode_item(m public.meme_mods, o public.meme_itens) returns boolean
language sql stable set search_path = '' as $$
  select m.papel = 'dono' or not coalesce(o.privado, false) or m.nome = coalesce(o.alerta_por, o.criado_por)
$$;

create or replace function public.meme_item_set(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  select * into o from public.meme_itens where id = p_id;
  if o.id is null then return; end if;
  if not public.meme__pode_item(m, o) then raise exception 'Este alerta é privado de %', coalesce(o.alerta_por, o.criado_por); end if;
  if p ? 'privado' and m.papel <> 'dono' and m.nome is distinct from coalesce(o.alerta_por, o.criado_por) and not (p ? 'alerta' and (p->>'alerta')::boolean and not o.alerta) then
    raise exception 'Só quem criou o alerta (ou o dono) muda quem pode ver';
  end if;
  if p ? 'url' and (p->>'url') !~ '^https://[^/]+/storage/v1/object/public/memes/' then raise exception 'URL de arquivo inválida'; end if;
  if p ? 'texto' and length(coalesce(p->'texto'->>'t','')) > 300 then raise exception 'Texto muito longo (máx. 300)'; end if;
  update public.meme_itens set
    nome      = case when p ? 'nome'      then left(p->>'nome',60)          else nome end,
    url       = case when p ? 'url'       then p->>'url'                    else url end,
    caminho   = case when p ? 'caminho'   then p->>'caminho'                else caminho end,
    x         = case when p ? 'x'         then (p->>'x')::real              else x end,
    y         = case when p ? 'y'         then (p->>'y')::real              else y end,
    largura   = case when p ? 'largura'   then greatest(10,(p->>'largura')::real) else largura end,
    rotacao   = case when p ? 'rotacao'   then (p->>'rotacao')::real        else rotacao end,
    opacidade = case when p ? 'opacidade' then (p->>'opacidade')::real      else opacidade end,
    visivel   = case when p ? 'visivel'   then (p->>'visivel')::boolean     else visivel end,
    volume    = case when p ? 'volume'    then (p->>'volume')::real         else volume end,
    camada    = case when p ? 'camada'    then (p->>'camada')::int          else camada end,
    cena_id   = case when p ? 'cena_id'   then nullif(p->>'cena_id','')::uuid else cena_id end,
    animacao  = case when p ? 'animacao'  then nullif(p->'animacao','null'::jsonb) else animacao end,
    bits      = case when p ? 'bits'      then nullif(nullif(p->>'bits',''),'0')::int else bits end,
    som_id    = case when p ? 'som_id'    then nullif(p->>'som_id','')::uuid else som_id end,
    alerta    = case when p ? 'alerta'    then (p->>'alerta')::boolean      else alerta end,
    duracao_seg = case when p ? 'duracao_seg' then greatest(1, least(600, (p->>'duracao_seg')::int)) else duracao_seg end,
    texto     = case when p ? 'texto'     then (case when coalesce(p->'texto'->>'t','') = '' then null else p->'texto' end) else texto end,
    ima       = case when p ? 'ima'       then (case when jsonb_typeof(p->'ima') = 'object' then jsonb_build_object(
                    'ox', greatest(-20, least(20, coalesce((p->'ima'->>'ox')::numeric, 0))),
                    'oy', greatest(-20, least(20, coalesce((p->'ima'->>'oy')::numeric, -0.9))),
                    'tam', greatest(0.1, least(10, coalesce((p->'ima'->>'tam')::numeric, 1.2)))) else null end) else ima end,
    privado   = case when p ? 'privado'   then coalesce((p->>'privado')::boolean, false) else privado end,
    alerta_por = case when p ? 'alerta' and (p->>'alerta')::boolean and not coalesce(o.alerta, false) then m.nome
                      when p ? 'alerta' and not (p->>'alerta')::boolean then null else alerta_por end,
    atualizado_por = m.nome, atualizado_em = now()
  where id = p_id;
  if p ? 'alerta' and not (p->>'alerta')::boolean then update public.meme_itens set privado = false where id = p_id; end if;
  if p ? 'visivel' and (p->>'visivel')::boolean is distinct from o.visivel then
    perform public.meme__log(m.nome, case when (p->>'visivel')::boolean then 'mostrou' else 'escondeu' end, o.nome);
  end if;
  if p ? 'animacao' then perform public.meme__log(m.nome, 'editou animação', o.nome); end if;
  if p ? 'bits' then perform public.meme__log(m.nome, 'preço em bits: ' || coalesce(nullif(p->>'bits',''),'nenhum'), o.nome); end if;
  if p ? 'url' then perform public.meme__log(m.nome, 'recortou fundo', o.nome); end if;
  if p ? 'alerta' and (p->>'alerta')::boolean is distinct from o.alerta then perform public.meme__log(m.nome, case when (p->>'alerta')::boolean then 'criou alerta' else 'removeu alerta' end, coalesce(p->>'nome', o.nome)); end if;
end $$;

create or replace function public.meme_item_del(p_token text, p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); r public.meme_itens;
begin
  select * into r from public.meme_itens where id = p_id;
  if r.id is not null and not public.meme__pode_item(m, r) then raise exception 'Este alerta é privado'; end if;
  delete from public.meme_itens where id = p_id returning * into r;
  if r.id is not null then perform public.meme__log(m.nome, 'apagou', r.nome); end if;
  return r.caminho;
end $$;

create or replace function public.meme_cmd(p_token text, p_acao text, p_item uuid, p_seg int default null) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  if p_item is not null then
    select * into o from public.meme_itens where id = p_item;
    if o.id is not null and p_acao in ('pulso','agora') and not public.meme__pode_item(m, o) then raise exception 'Este alerta é privado'; end if;
  end if;
  insert into public.meme_comandos (item_id, acao, segundos, quem) values (p_item, p_acao, p_seg, m.nome);
  perform public.meme__log(m.nome, p_acao, (select nome from public.meme_itens where id = p_item));
  delete from public.meme_comandos where quando < now() - interval '1 day';
  delete from public.meme_log where quando < now() - interval '30 days';
end $$;


-- ---------- patch10: relatórios do dono + histórico guardado por 1 ano ----------
create index if not exists meme_log_quando on public.meme_log (quando);

create or replace function public.meme_log_busca(p_token text, p_de timestamptz, p_ate timestamptz, p_texto text default null, p_limite int default 5000) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono vê os relatórios'; end if;
  return coalesce((select json_agg(l order by l.quando desc) from (
    select id, quando, quem, acao, detalhe from public.meme_log
     where quando >= p_de and quando < p_ate
       and (coalesce(p_texto, '') = '' or (coalesce(quem,'') || ' ' || acao || ' ' || coalesce(detalhe,'')) ilike '%' || p_texto || '%')
     order by quando desc limit least(greatest(coalesce(p_limite, 5000), 1), 20000)) l), '[]');
end $$;

create or replace function public.meme_cmd(p_token text, p_acao text, p_item uuid, p_seg int default null) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o public.meme_itens;
begin
  if p_item is not null then
    select * into o from public.meme_itens where id = p_item;
    if o.id is not null and p_acao in ('pulso','agora') and not public.meme__pode_item(m, o) then raise exception 'Este alerta é privado'; end if;
  end if;
  insert into public.meme_comandos (item_id, acao, segundos, quem) values (p_item, p_acao, p_seg, m.nome);
  perform public.meme__log(m.nome, p_acao, (select nome from public.meme_itens where id = p_item));
  delete from public.meme_comandos where quando < now() - interval '1 day';
  delete from public.meme_log where quando < now() - interval '365 days';
end $$;


-- ---------- patch11: registra os disparos automáticos no histórico ----------
create or replace function public.meme_auto_log(p_gatilho uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.meme_gatilhos; n text;
begin
  select * into g from public.meme_gatilhos where id = p_gatilho and ativo;
  if g.id is null then return; end if;
  n := (select nome from public.meme_itens where id = g.item_id);
  -- 2 overlays abertos não contam em dobro
  if exists (select 1 from public.meme_log where quem = 'automático' and detalhe is not distinct from n
             and quando > now() - make_interval(secs => greatest(5, g.a_cada_seg * 0.5))) then return; end if;
  perform public.meme__log('automático', 'automático', n);
end $$;


-- ---------- patch12: login pela Twitch + eventos direto da Twitch (EventSub) ----------
alter table public.meme_mods add column if not exists twitch_id text unique;
alter table public.meme_mods add column if not exists twitch_login text;

-- conexão do canal (só o servidor lê: RLS ligado e sem policy)
create table if not exists public.meme_twitch_conta (
  id int primary key default 1 check (id = 1),
  broadcaster_id text, broadcaster_login text, conectado_por text, conectado_em timestamptz,
  eventsub_segredo text, eventos_status jsonb
);
alter table public.meme_twitch_conta enable row level security;
revoke all on public.meme_twitch_conta from anon, authenticated;
-- ids de mensagens já recebidas (a Twitch pode reenviar)
create table if not exists public.meme_twitch_msgs (id text primary key, quando timestamptz not null default now());
alter table public.meme_twitch_msgs enable row level security;
revoke all on public.meme_twitch_msgs from anon, authenticated;

-- login pela Twitch: acha o mod pelo id da Twitch, ou pelo nome/login vinculado (1ª vez) e cria a sessão
create or replace function public.meme__sessao_twitch(p_twitch_id text, p_login text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods; t text;
begin
  select * into m from public.meme_mods where twitch_id = p_twitch_id;
  if m.id is null then
    select * into m from public.meme_mods
     where twitch_id is null and lower(coalesce(twitch_login,'')) = lower(p_login) limit 1;
    if m.id is null then raise exception 'A conta da Twitch "%" ainda não está ligada a ninguém do painel. Entre com nome e código e clique em "Ligar minha Twitch" (ou peça ao dono para liberar esse login).', p_login; end if;
    update public.meme_mods set twitch_id = p_twitch_id, twitch_login = lower(p_login) where id = m.id;
  end if;
  t := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.meme_sessoes (token_hash, mod_id) values (public.meme__hash(t), m.id);
  delete from public.meme_sessoes where expira_em < now();
  perform public.meme__log(m.nome, 'entrou', 'pela Twitch');
  return json_build_object('token', t, 'nome', m.nome, 'papel', m.papel);
end $$;

-- quem já entrou com nome+código liga a própria conta da Twitch (a Edge Function confirma a conta na Twitch)
create or replace function public.meme__vincular_twitch(p_token text, p_twitch_id text, p_login text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  update public.meme_mods set twitch_id = null where twitch_id = p_twitch_id and id <> m.id;
  update public.meme_mods set twitch_id = p_twitch_id, twitch_login = lower(p_login) where id = m.id;
  perform public.meme__log(m.nome, 'ligou a Twitch', lower(p_login));
  return json_build_object('nome', m.nome, 'papel', m.papel);
end $$;

-- dono vincula a conta da Twitch de um mod (ou de si mesmo)
create or replace function public.meme_mod_twitch(p_token text, p_nome text, p_login text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono vincula contas'; end if;
  update public.meme_mods set twitch_login = nullif(lower(trim(p_login)), ''), twitch_id = null where nome = p_nome;
  perform public.meme__log(m.nome, 'vinculou Twitch', p_nome || ' → ' || coalesce(nullif(trim(p_login),''), 'nenhuma'));
end $$;

create or replace function public.meme_mods_listar(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  return coalesce((select json_agg(json_build_object('nome', nome, 'papel', papel, 'twitch', twitch_login, 'twitch_ok', twitch_id is not null) order by criado_em) from public.meme_mods), '[]');
end $$;

-- pontos do canal: recompensa com o nome de uma roleta gira ela; com o nome de um alerta (ou texto digitado) dispara o alerta
create or replace function public.meme__pontos_twitch(p_usuario text, p_recompensa text, p_texto text, p_custo int) returns text
language plpgsql security definer set search_path = '' as $$
declare ro public.meme_roletas; it public.meme_itens; quem text := coalesce(left(p_usuario,40),'?');
begin
  select * into ro from public.meme_roletas where public.meme__slug(nome) = public.meme__slug(p_recompensa) limit 1;
  if ro.id is not null then
    perform public.meme__log(quem, 'pontos ' || coalesce(p_custo,0), '🎡 ' || ro.nome);
    return public.meme__roleta_sortear(ro.id, quem || ' (pontos)', false, false, null, null);
  end if;
  select * into it from public.meme_itens where alerta and not privado
     and public.meme__slug(nome) in (public.meme__slug(p_recompensa), public.meme__slug(coalesce(p_texto,''))) limit 1;
  if it.id is null then perform public.meme__log(quem, 'pontos ' || coalesce(p_custo,0), coalesce(p_recompensa,'') || ' (sem alerta com esse nome)'); return 'nada'; end if;
  insert into public.meme_comandos (item_id, acao, segundos, quem) values (it.id, 'pulso', it.duracao_seg, quem || ' (pontos)');
  perform public.meme__log(quem, 'pontos ' || coalesce(p_custo,0), it.nome);
  return 'alerta';
end $$;

create or replace function public.meme__log_srv(q text, a text, d text) returns void
language sql security definer set search_path = '' as $$ insert into public.meme_log (quem, acao, detalhe) values (q, a, d); $$;


-- ---------- patch13: rótulo (aparece como mod mesmo com poder de dono) ----------
alter table public.meme_mods add column if not exists rotulo text;
create or replace function public.meme_eu(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin return json_build_object('nome', m.nome, 'papel', m.papel, 'rotulo', coalesce(m.rotulo, m.papel), 'tour', m.tour_em is not null); end $$;
create or replace function public.meme_mods_listar(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  return coalesce((select json_agg(json_build_object('nome', nome, 'papel', coalesce(rotulo, papel), 'twitch', twitch_login, 'twitch_ok', twitch_id is not null) order by criado_em) from public.meme_mods), '[]');
end $$;


-- ---------- patch14: pontos do canal liga/desliga (vale também para os eventos direto da Twitch) ----------
alter table public.meme_twitch add column if not exists eventsub boolean not null default false;
create or replace function public.meme__pontos_twitch(p_usuario text, p_recompensa text, p_texto text, p_custo int) returns text
language plpgsql security definer set search_path = '' as $$
declare ro public.meme_roletas; it public.meme_itens; quem text := coalesce(left(p_usuario,40),'?');
begin
  if not coalesce((select pontos from public.meme_twitch where id = 1), false) then return 'pontos desligado'; end if;
  select * into ro from public.meme_roletas where public.meme__slug(nome) = public.meme__slug(p_recompensa) limit 1;
  if ro.id is not null then
    perform public.meme__log(quem, 'pontos ' || coalesce(p_custo,0), '🎡 ' || ro.nome);
    return public.meme__roleta_sortear(ro.id, quem || ' (pontos)', false, false, null, null);
  end if;
  select * into it from public.meme_itens where alerta and not privado
     and public.meme__slug(nome) in (public.meme__slug(p_recompensa), public.meme__slug(coalesce(p_texto,''))) limit 1;
  if it.id is null then perform public.meme__log(quem, 'pontos ' || coalesce(p_custo,0), coalesce(p_recompensa,'') || ' (sem alerta com esse nome)'); return 'nada'; end if;
  insert into public.meme_comandos (item_id, acao, segundos, quem) values (it.id, 'pulso', it.duracao_seg, quem || ' (pontos)');
  perform public.meme__log(quem, 'pontos ' || coalesce(p_custo,0), it.nome);
  return 'alerta';
end $$;


-- ---------- patch15: aviso para uma pessoa ver ao abrir o painel ----------
alter table public.meme_mods add column if not exists aviso text;
create or replace function public.meme_eu(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin return json_build_object('nome', m.nome, 'papel', m.papel, 'rotulo', coalesce(m.rotulo, m.papel), 'tour', m.tour_em is not null, 'aviso', m.aviso); end $$;
create or replace function public.meme_aviso_ok(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin update public.meme_mods set aviso = null where id = m.id; perform public.meme__log(m.nome, 'leu o aviso', null); end $$;
create or replace function public.meme_aviso_set(p_token text, p_nome text, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono manda aviso'; end if;
  update public.meme_mods set aviso = nullif(trim(p_texto), '') where nome = p_nome;
end $$;

-- ===== patch16 (11/12): lugar padrão do rosto do 🧲 (quadrado marcado no painel) =====
create or replace function public.meme_camera_set(p_token text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); w numeric; h numeric;
begin
  w := greatest(64, least(1920, coalesce((p->>'w')::numeric, 1920)));
  h := greatest(36, least(1080, coalesce((p->>'h')::numeric, 1080)));
  update public.meme_estado set camera = jsonb_build_object(
    'x', greatest(0, least(1920 - w, coalesce((p->>'x')::numeric, 0))),
    'y', greatest(0, least(1080 - h, coalesce((p->>'y')::numeric, 0))),
    'w', w, 'h', h,
    'espelho', coalesce((p->>'espelho')::boolean, false),
    'nome', left(coalesce(p->>'nome', ''), 80))
    || case when camera ? 'rosto' then jsonb_build_object('rosto', camera->'rosto') else '{}'::jsonb end,
    atualizado_em = now()
  where id = 1;
  perform public.meme__log(m.nome, 'ajustou a câmera do ímã', null);
end $$;

create or replace function public.meme_rosto_padrao(p_token text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); w numeric; h numeric;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    update public.meme_estado set camera = coalesce(camera, '{}'::jsonb) - 'rosto', atualizado_em = now() where id = 1;
    return;
  end if;
  w := greatest(10, least(1920, coalesce((p->>'w')::numeric, 200)));
  h := greatest(10, least(1080, coalesce((p->>'h')::numeric, 240)));
  update public.meme_estado set camera = coalesce(camera, '{}'::jsonb) || jsonb_build_object('rosto', jsonb_build_object(
    'x', greatest(0, least(1920 - w, coalesce((p->>'x')::numeric, 0))),
    'y', greatest(0, least(1080 - h, coalesce((p->>'y')::numeric, 0))),
    'w', w, 'h', h)), atualizado_em = now()
  where id = 1;
end $$;

-- ===== patch17 (11/12): avisos em fila (blocos separados por uma linha "===") =====
create or replace function public.meme_aviso_ok(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); p int;
begin
  select position(E'\n===\n' in coalesce(aviso, '')) into p from public.meme_mods where id = m.id;
  update public.meme_mods set aviso = case when p > 0 then nullif(btrim(substr(aviso, p + 5)), '') else null end where id = m.id;
  perform public.meme__log(m.nome, 'leu o aviso', null);
end $$;

-- ===== patch18 (11/12): câmera no VERTICAL (overlay-vertical.html, celular / Twitch Dual Format) =====
create or replace function public.meme_camera_set(p_token text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); w numeric; h numeric;
begin
  w := greatest(64, least(1920, coalesce((p->>'w')::numeric, 1920)));
  h := greatest(36, least(1080, coalesce((p->>'h')::numeric, 1080)));
  update public.meme_estado set camera = jsonb_build_object(
    'x', greatest(0, least(1920 - w, coalesce((p->>'x')::numeric, 0))),
    'y', greatest(0, least(1080 - h, coalesce((p->>'y')::numeric, 0))),
    'w', w, 'h', h,
    'espelho', coalesce((p->>'espelho')::boolean, false),
    'nome', left(coalesce(p->>'nome', ''), 80))
    || case when camera ? 'rosto' then jsonb_build_object('rosto', camera->'rosto') else '{}'::jsonb end
    || case when camera ? 'vertical' then jsonb_build_object('vertical', camera->'vertical') else '{}'::jsonb end,
    atualizado_em = now()
  where id = 1;
  perform public.meme__log(m.nome, 'ajustou a câmera do ímã', null);
end $$;

create or replace function public.meme_camera_vertical(p_token text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); w numeric; h numeric;
begin
  w := greatest(64, least(1080, coalesce((p->>'w')::numeric, 1080)));
  h := greatest(36, least(1920, coalesce((p->>'h')::numeric, 608)));
  update public.meme_estado set camera = coalesce(camera, '{}'::jsonb) || jsonb_build_object('vertical', jsonb_build_object(
    'x', greatest(0, least(1080 - w, coalesce((p->>'x')::numeric, 0))),
    'y', greatest(0, least(1920 - h, coalesce((p->>'y')::numeric, 0))),
    'w', w, 'h', h)), atualizado_em = now()
  where id = 1;
  perform public.meme__log(m.nome, 'ajustou a câmera do vertical', null);
end $$;

-- ---------- patch19: quando o item virou alerta (para listar os alertas mais recentes primeiro) ----------
alter table public.meme_itens add column if not exists alerta_em timestamptz;
update public.meme_itens set alerta_em = coalesce(atualizado_em, criado_em) where alerta and alerta_em is null;
create or replace function public.meme__alerta_em() returns trigger language plpgsql as $$
begin
  if new.alerta and (tg_op = 'INSERT' or not coalesce(old.alerta, false)) then new.alerta_em := now(); end if;
  if not new.alerta then new.alerta_em := null; end if;
  return new;
end $$;
drop trigger if exists meme_itens_alerta_em on public.meme_itens;
create trigger meme_itens_alerta_em before insert or update of alerta on public.meme_itens for each row execute function public.meme__alerta_em();

-- ---------- patch20 A: SALAS (cada streamer com o seu painel, no mesmo banco) ----------
-- Cada linha das tabelas meme_* tem "sala". A sala vem do cabeçalho x-sala que o site manda
-- (sem cabeçalho = 'principal'). As funções rodam como o papel meme_exec, que só enxerga a sala da vez (RLS).
create table if not exists public.meme_salas (
  id   text primary key check (id ~ '^[a-z0-9][a-z0-9_-]{1,29}$'),
  nome text,
  criado_em timestamptz not null default now()
);
insert into public.meme_salas (id, nome) values ('principal', 'Principal') on conflict do nothing;
alter table public.meme_salas enable row level security;
drop policy if exists "ler" on public.meme_salas;
create policy "ler" on public.meme_salas for select to anon, authenticated using (true);
grant select on public.meme_salas to anon, authenticated;

create or replace function public.meme__sala() returns text language sql stable set search_path = '' as $$
  select coalesce(nullif(lower(btrim((nullif(current_setting('request.headers', true), '')::json) ->> 'x-sala')), ''), 'principal')
$$;
grant execute on function public.meme__sala() to anon, authenticated;

do $$ declare t text; begin
  foreach t in array array['meme_mods','meme_sessoes','meme_cenas','meme_estado','meme_itens','meme_presets','meme_gatilhos','meme_regras',
                           'meme_comandos','meme_log','meme_segredo','meme_twitch','meme_twitch_conta','meme_roletas','meme_twitch_msgs'] loop
    execute format('alter table public.%I add column if not exists sala text not null default public.meme__sala() references public.meme_salas(id) on delete cascade', t);
    execute format('create index if not exists %I on public.%I (sala)', t || '_sala_idx', t);
  end loop;
end $$;

-- tabelas de 1 linha: agora 1 linha POR SALA
alter table public.meme_estado       drop constraint if exists meme_estado_pkey,       add primary key (sala);
alter table public.meme_segredo      drop constraint if exists meme_segredo_pkey,      add primary key (sala);
alter table public.meme_twitch       drop constraint if exists meme_twitch_pkey,       add primary key (sala);
alter table public.meme_twitch_conta drop constraint if exists meme_twitch_conta_pkey, add primary key (sala);
-- nome do mod e conta Twitch: únicos dentro da sala
alter table public.meme_mods drop constraint if exists meme_mods_nome_key;
alter table public.meme_mods drop constraint if exists meme_mods_twitch_id_key;
alter table public.meme_mods drop constraint if exists meme_mods_sala_nome_key;
alter table public.meme_mods add constraint meme_mods_sala_nome_key unique (sala, nome);
alter table public.meme_mods drop constraint if exists meme_mods_sala_twitch_key;
alter table public.meme_mods add constraint meme_mods_sala_twitch_key unique (sala, twitch_id);

create or replace function public.meme_mod_salvar(p_token text, p_nome text, p_codigo text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  if m.papel <> 'dono' then raise exception 'Só o dono pode liberar mods'; end if;
  if char_length(coalesce(p_codigo,'')) < 6 then raise exception 'O código precisa ter pelo menos 6 caracteres'; end if;
  insert into public.meme_mods (nome, codigo_hash) values (trim(p_nome), extensions.crypt(p_codigo, extensions.gen_salt('bf')))
  on conflict (sala, nome) do update set codigo_hash = excluded.codigo_hash where public.meme_mods.papel = 'mod';
  delete from public.meme_sessoes s using public.meme_mods mm where mm.id = s.mod_id and mm.nome = trim(p_nome) and mm.papel = 'mod';
  perform public.meme__log(m.nome, 'liberou mod', trim(p_nome));
end $$;

select 'patch20a ok' as ok, (select count(*) from public.meme_itens where sala = 'principal') as itens_principal, (select count(*) from public.meme_itens) as itens_total;
-- ---------- patch20 B: login e "virar dono" descobrem a sala pelo código ----------
-- (estas duas rodam como postgres para enxergar todas as salas; só devolvem o NOME da sala, nunca dados)
create or replace function public.meme_login_salas(p_nome text, p_codigo text) returns json
language plpgsql security definer set search_path = '' as $$
declare r json;
begin
  select json_agg(json_build_object('sala', m.sala, 'nome', coalesce(s.nome, m.sala)) order by (m.sala = 'principal') desc, m.sala) into r
    from public.meme_mods m left join public.meme_salas s on s.id = m.sala
   where lower(m.nome) = lower(trim(p_nome)) and extensions.crypt(coalesce(p_codigo, ''), m.codigo_hash) = m.codigo_hash;
  if r is null then perform pg_sleep(0.7); raise exception 'Nome ou código errado'; end if;
  return r;
end $$;

create or replace function public.meme_dono_sala(p_codigo_dono text) returns text
language plpgsql security definer set search_path = '' as $$
declare g record;
begin
  for g in select sala, codigo_dono_hash from public.meme_segredo loop
    if extensions.crypt(coalesce(p_codigo_dono, ''), g.codigo_dono_hash) = g.codigo_dono_hash then
      if exists (select 1 from public.meme_mods where sala = g.sala and papel = 'dono') then raise exception 'Esse painel já tem dono'; end if;
      return g.sala;
    end if;
  end loop;
  perform pg_sleep(1); raise exception 'Código de dono errado';
end $$;
revoke all on function public.meme_login_salas(text, text) from public;
revoke all on function public.meme_dono_sala(text) from public;
grant execute on function public.meme_login_salas(text, text) to anon, authenticated;
grant execute on function public.meme_dono_sala(text) to anon, authenticated;
select 'patch20b ok' as ok;

-- ---------- patch20 C: funções rodam como meme_exec (RLS por sala) ----------
-- ---------- patch20 C: cada função só enxerga a sala da vez ----------
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'meme_exec') then create role meme_exec nologin; end if;
end $$;
grant meme_exec to postgres;
grant usage on schema public, extensions to meme_exec;
grant create on schema public to meme_exec;
grant select on public.meme_salas to meme_exec;
drop policy if exists "exec" on public.meme_salas;
create policy "exec" on public.meme_salas for select to meme_exec using (true);

do $$ declare t text; begin
  foreach t in array array['meme_mods','meme_sessoes','meme_cenas','meme_estado','meme_itens','meme_presets','meme_gatilhos','meme_regras',
                           'meme_comandos','meme_log','meme_segredo','meme_twitch','meme_twitch_conta','meme_roletas','meme_twitch_msgs'] loop
    execute format('grant select, insert, update, delete on public.%I to meme_exec', t);
    execute format('drop policy if exists "sala" on public.%I', t);
    execute format('create policy "sala" on public.%I for all to meme_exec using (sala = public.meme__sala()) with check (sala = public.meme__sala())', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to meme_exec;
grant execute on function extensions.digest(text, text), extensions.crypt(text, text), extensions.gen_salt(text), extensions.gen_random_bytes(integer) to meme_exec;

-- todas as funções meme_* passam a rodar como meme_exec (menos as 2 que procuram a sala pelo código)
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'meme%' and p.proname not in ('meme_login_salas', 'meme_dono_sala', 'meme__sala') loop
    execute format('alter function %s owner to meme_exec', f);
  end loop;
end $$;
select 'patch20c ok' as ok, (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and pg_get_userbyid(p.proowner) = 'meme_exec') as funcoes_meme_exec;

-- ---------- patch21 (31/12): 🪑 PLATEIA DO CHAT (plateia.html dentro do overlay) ----------
-- Só acrescenta: 1 coluna em meme_estado e 1 função. ESCONDER TUDO e TRAZER DE VOLTA passam a valer também para a plateia.
alter table public.meme_estado add column if not exists plateia jsonb not null default '{"ligada":false}'::jsonb;

create or replace function public.meme_plateia_set(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o jsonb; n jsonb; v jsonb; tw numeric;
begin
  select coalesce(plateia, '{}'::jsonb) into o from public.meme_estado where id = 1;
  v := o || coalesce(p, '{}'::jsonb);   -- o que não veio continua como estava
  tw := greatest(320, least(1920, coalesce((v->'tela'->>'w')::numeric, 1920)));
  n := jsonb_build_object(
    'ligada',   coalesce((v->>'ligada')::boolean, false),
    'lugares',  greatest(4,  least(24,  coalesce((v->>'lugares')::numeric::int, 16))),
    'tamanho',  greatest(20, least(130, coalesce((v->>'tamanho')::numeric::int, 55))),
    'x',        greatest(0,   least(1920, coalesce((v->>'x')::numeric::int, 960))),    -- meio da plateia
    'y',        greatest(100, least(1080, coalesce((v->>'y')::numeric::int, 1080))),   -- parte de baixo dela
    'jogar',    coalesce((v->>'jogar')::boolean, false),   -- !ovo !tomate !flor !pular
    -- onde a fonte do overlay aparece na cena do OBS (só para a prévia do painel bater com a live)
    'tela',     jsonb_build_object('w', tw::int, 'x', greatest(0, least(1920 - tw, coalesce((v->'tela'->>'x')::numeric, 0)))::int,
                                   'y', greatest(0, least(1080 - tw * 9 / 16, coalesce((v->'tela'->>'y')::numeric, 0)))::int),
    'balao',    coalesce((v->>'balao')::boolean, true),
    'palco',    coalesce((v->>'palco')::boolean, true),
    'espera',   greatest(0, least(600, coalesce((v->>'espera')::numeric::int, 8))),
    'sair',     greatest(1, least(600, coalesce((v->>'sair')::numeric::int, 15))),
    'ignorar',  left(regexp_replace(lower(coalesce(v->>'ignorar', '')), '[^a-z0-9_, ]', '', 'g'), 300),
    -- mudou "ligada" pelo painel = aparece de novo; senão mantém o que o ESCONDER TUDO fez
    'escondida', case when p ? 'ligada' then false else coalesce((o->>'escondida')::boolean, false) end,
    -- "limpar": o overlay esvazia os lugares quando este número muda
    'limpar',   case when coalesce((p->>'limpar')::boolean, false) then floor(extract(epoch from clock_timestamp()) * 1000)::bigint
                     else coalesce((o->>'limpar')::bigint, 0) end);
  update public.meme_estado set plateia = n, atualizado_em = now() where id = 1;
  perform public.meme__log(m.nome, case
    when coalesce((p->>'limpar')::boolean, false) then 'limpou a plateia'
    when (n->>'ligada')::boolean is distinct from coalesce((o->>'ligada')::boolean, false) then case when (n->>'ligada')::boolean then 'ligou a plateia' else 'desligou a plateia' end
    else 'ajustou a plateia' end, null);
  return n;
end $$;

create or replace function public.meme_esconder_tudo(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); ids uuid[];
begin
  select array_agg(id) into ids from public.meme_itens where visivel;
  if ids is not null then update public.meme_estado set escondidos = ids, atualizado_em = now() where id = 1; end if;
  update public.meme_estado set plateia = plateia || '{"escondida":true}'::jsonb, atualizado_em = now()
   where id = 1 and coalesce((plateia->>'ligada')::boolean, false);
  update public.meme_itens set visivel = false, atualizado_por = m.nome, atualizado_em = now() where visivel;
  insert into public.meme_comandos (acao, quem) values ('parar_tudo', m.nome);
  perform public.meme__log(m.nome, 'ESCONDEU TUDO', null);
end $$;

create or replace function public.meme_trazer_de_volta(p_token text) returns int
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); ids uuid[]; n int := 0; pl int := 0;
begin
  update public.meme_estado set plateia = plateia || '{"escondida":false}'::jsonb, atualizado_em = now()
   where id = 1 and coalesce((plateia->>'ligada')::boolean, false) and coalesce((plateia->>'escondida')::boolean, false);
  get diagnostics pl = row_count;
  select escondidos into ids from public.meme_estado where id = 1;
  if ids is null and pl = 0 then return 0; end if;
  if ids is not null then
    update public.meme_itens set visivel = true, atualizado_por = m.nome, atualizado_em = now() where id = any(ids);
    get diagnostics n = row_count;
    update public.meme_estado set escondidos = null, atualizado_em = now() where id = 1;
  end if;
  perform public.meme__log(m.nome, 'TROUXE DE VOLTA', (n + pl) || ' na tela');
  return n + pl;
end $$;

-- mesma regra das outras funções: rodam como meme_exec (só enxergam a sala da vez) e só o painel chama
alter function public.meme_plateia_set(text, jsonb) owner to meme_exec;
alter function public.meme_esconder_tudo(text) owner to meme_exec;
alter function public.meme_trazer_de_volta(text) owner to meme_exec;
revoke all on function public.meme_plateia_set(text, jsonb) from public;
grant execute on function public.meme_plateia_set(text, jsonb) to anon, authenticated, service_role;
select 'patch21 ok' as ok;

-- ---------- PERMISSÕES (de novo, para pegar as funções criadas acima) ----------
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'meme\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f not like 'meme\_\_%' then
      execute format('grant execute on function %s to anon, authenticated', f);
    end if;
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
grant all on public.meme_twitch_conta, public.meme_twitch_msgs to service_role;
-- o bloco acima tira o acesso das funções meme__*; esta é usada pelas regras de sala, sem ela o login não funciona
grant execute on function public.meme__sala() to anon, authenticated, meme_exec;

-- ---------- patch24 (31/12): bonecos do !avatar guardados por nick, chave liga/desliga (só dono) e plateia que estica para os lados.

-- 1) bonecos: um por nick, em cada sala
create table if not exists public.meme_avatares (
  sala text not null default public.meme__sala() references public.meme_salas(id) on delete cascade,
  nick text not null, codigo text not null,
  dono text not null,                       -- resumo da chave do aparelho que criou (a chave mesmo nunca fica aqui)
  pedido jsonb,                             -- troca de aparelho esperando a pessoa confirmar no chat
  mudado timestamptz not null default clock_timestamp(),
  primary key (sala, nick));
alter table public.meme_avatares enable row level security;
revoke all on public.meme_avatares from anon, authenticated;
grant select (sala, nick, codigo, mudado) on public.meme_avatares to anon, authenticated;
grant select, insert, update, delete on public.meme_avatares to meme_exec;
drop policy if exists sala on public.meme_avatares;
create policy sala on public.meme_avatares for all to public using (sala = public.meme__sala()) with check (sala = public.meme__sala());

-- 2) quem pode usar: nao (ninguém), teste (só os nicks da lista) ou sim (todo mundo)
alter table public.meme_estado add column if not exists avatar jsonb not null default '{"quem":"nao","testes":""}'::jsonb;

create or replace function public.meme__avatar_pode(p_nick text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select case avatar->>'quem' when 'sim' then true
    when 'teste' then p_nick = any (regexp_split_to_array(coalesce(avatar->>'testes', ''), '[\s,]+')) else false end
    from public.meme_estado where id = 1), false);
$$;

create or replace function public.meme_avatar_config(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); n jsonb;
begin
  if m.papel <> 'dono' then raise exception 'Só o dono liga e desliga o !avatar.'; end if;
  select jsonb_build_object(
    'quem', case when coalesce(p->>'quem', avatar->>'quem') in ('sim', 'teste') then coalesce(p->>'quem', avatar->>'quem') else 'nao' end,
    'testes', left(trim(regexp_replace(lower(coalesce(p->>'testes', avatar->>'testes', '')), '[^a-z0-9_, ]', '', 'g')), 300)) into n
    from public.meme_estado where id = 1;
  update public.meme_estado set avatar = n, atualizado_em = now() where id = 1;
  perform public.meme__log(m.nome, case n->>'quem' when 'sim' then 'abriu o !avatar para todo mundo' when 'teste' then 'deixou o !avatar só para teste' else 'desligou o !avatar' end, null);
  return n;
end $$;

-- 3) salvar. Quem cria primeiro vira dono do nick. Outro aparelho só troca depois que a pessoa confirma no chat.
create or replace function public.meme_avatar_salvar(p_nick text, p_codigo text, p_chave text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_nick text := lower(trim(coalesce(p_nick, ''))); v_dono text; a public.meme_avatares; v_prova text;
begin
  if v_nick !~ '^[a-z0-9_]{3,25}$' then return jsonb_build_object('erro', 'nick'); end if;
  if coalesce(p_codigo, '') !~ '^b[0-9a-z]{40,110}$' or length(coalesce(p_chave, '')) not between 20 and 100 then return jsonb_build_object('erro', 'codigo'); end if;
  if not public.meme__avatar_pode(v_nick) then return jsonb_build_object('erro', 'fechado'); end if;
  v_dono := encode(sha256(convert_to(v_nick || ':' || p_chave, 'UTF8')), 'hex');
  select * into a from public.meme_avatares where nick = v_nick for update;
  if not found then
    if (select count(*) from public.meme_avatares) >= 20000 then   -- limite de segurança: sai o que está parado há mais tempo
      delete from public.meme_avatares where nick = (select nick from public.meme_avatares order by mudado limit 1); end if;
    insert into public.meme_avatares (nick, codigo, dono) values (v_nick, p_codigo, v_dono) on conflict (sala, nick) do nothing;
    if found then return jsonb_build_object('ok', true); end if;
    select * into a from public.meme_avatares where nick = v_nick for update;
  end if;
  if a.dono = v_dono then
    update public.meme_avatares set codigo = p_codigo, pedido = null, mudado = clock_timestamp() where nick = v_nick;
    return jsonb_build_object('ok', true);
  end if;
  v_prova := left(v_dono, 6);
  update public.meme_avatares set pedido = jsonb_build_object('codigo', p_codigo, 'dono', v_dono, 'prova', v_prova, 'em', extract(epoch from now())) where nick = v_nick;
  return jsonb_build_object('confirmar', v_prova);
end $$;

-- 4) a pessoa escreveu "!meuboneco codigo" no chat: o overlay viu que o nick é dela e confirma a troca (vale 1 hora)
create or replace function public.meme_avatar_confirmar(p_nick text, p_prova text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.meme_avatares set codigo = pedido->>'codigo', dono = pedido->>'dono', pedido = null, mudado = clock_timestamp()
   where nick = lower(p_nick) and pedido->>'prova' = lower(p_prova) and (pedido->>'em')::numeric > extract(epoch from now()) - 3600
     and public.meme__avatar_pode(lower(p_nick));
  return found;
end $$;

-- 5) mods podem apagar o boneco de um nick (a pessoa monta outro)
create or replace function public.meme_avatar_apagar(p_token text, p_nick text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token);
begin
  delete from public.meme_avatares where nick = lower(regexp_replace(trim(coalesce(p_nick, '')), '^@', ''));
  if found then perform public.meme__log(m.nome, 'apagou um boneco', lower(p_nick)); return true; end if;
  return false;
end $$;

-- 6) plateia: largura (estica = mais lugares), fileiras quando lotar, balões ao mesmo tempo e memes no lugar antigo
create or replace function public.meme_plateia_set(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.meme_mods := public.meme__mod(p_token); o jsonb; n jsonb; v jsonb; tw numeric; mw numeric;
begin
  select coalesce(plateia, '{}'::jsonb) into o from public.meme_estado where id = 1;
  v := o || coalesce(p, '{}'::jsonb);   -- o que não veio continua como estava
  tw := greatest(320, least(1920, coalesce((v->'tela'->>'w')::numeric, 1920)));
  mw := greatest(320, least(1920, coalesce((v->'memes'->>'w')::numeric, 1920)));
  n := jsonb_build_object(
    'ligada',   coalesce((v->>'ligada')::boolean, false),
    'largura',  greatest(200, least(1920, coalesce((v->>'largura')::numeric::int, 1920))),
    'filas',    greatest(1,  least(3,   coalesce((v->>'filas')::numeric::int, 2))),
    'baloes',   greatest(1,  least(10,  coalesce((v->>'baloes')::numeric::int, 4))),
    'tamanho',  greatest(20, least(130, coalesce((v->>'tamanho')::numeric::int, 55))),
    'x',        greatest(0,   least(1920, coalesce((v->>'x')::numeric::int, 960))),    -- meio da plateia
    'y',        greatest(100, least(1080, coalesce((v->>'y')::numeric::int, 1080))),   -- parte de baixo dela
    'jogar',    coalesce((v->>'jogar')::boolean, false),   -- !ovo !tomate !flor !pular
    -- onde a fonte do overlay aparece na cena do OBS (só para a prévia do painel bater com a live)
    'tela',     jsonb_build_object('w', tw::int, 'x', greatest(0, least(1920 - tw, coalesce((v->'tela'->>'x')::numeric, 0)))::int,
                                   'y', greatest(0, least(1080 - tw * 9 / 16, coalesce((v->'tela'->>'y')::numeric, 0)))::int),
    -- fonte em tela cheia no OBS: os memes continuam neste pedaço, a plateia usa a tela toda
    'memes',    jsonb_build_object('w', mw::int, 'x', greatest(0, least(1920 - mw, coalesce((v->'memes'->>'x')::numeric, 0)))::int,
                                   'y', greatest(0, least(1080 - mw * 9 / 16, coalesce((v->'memes'->>'y')::numeric, 0)))::int),
    'balao',    coalesce((v->>'balao')::boolean, true),
    'palco',    coalesce((v->>'palco')::boolean, true),
    'espera',   greatest(0, least(600, coalesce((v->>'espera')::numeric::int, 8))),
    'sair',     greatest(1, least(600, coalesce((v->>'sair')::numeric::int, 15))),
    'ignorar',  left(regexp_replace(lower(coalesce(v->>'ignorar', '')), '[^a-z0-9_, ]', '', 'g'), 300),
    -- mudou "ligada" pelo painel = aparece de novo; senão mantém o que o ESCONDER TUDO fez
    'escondida', case when p ? 'ligada' then false else coalesce((o->>'escondida')::boolean, false) end,
    -- "limpar": o overlay esvazia os lugares quando este número muda
    'limpar',   case when coalesce((p->>'limpar')::boolean, false) then floor(extract(epoch from clock_timestamp()) * 1000)::bigint
                     else coalesce((o->>'limpar')::bigint, 0) end);
  -- quem ainda não tinha largura: calcula pelos lugares antigos, para nada pular de tamanho na live
  if not (v ? 'largura') and v ? 'lugares' then
    n := n || jsonb_build_object('largura', greatest(200, least(1920, ceil((v->>'lugares')::numeric / 2 + .5) * greatest(200 * (n->>'tamanho')::numeric / 100, 125)))::int); end if;
  update public.meme_estado set plateia = n, atualizado_em = now() where id = 1;
  perform public.meme__log(m.nome, case
    when coalesce((p->>'limpar')::boolean, false) then 'limpou a plateia'
    when (n->>'ligada')::boolean is distinct from coalesce((o->>'ligada')::boolean, false) then case when (n->>'ligada')::boolean then 'ligou a plateia' else 'desligou a plateia' end
    else 'ajustou a plateia' end, null);
  return n;
end $$;

-- permissões: igual às outras funções meme_* (dono meme_exec, que obedece a política da sala)
do $$ declare f text; begin
  foreach f in array array['meme__avatar_pode(text)','meme_avatar_config(text,jsonb)','meme_avatar_salvar(text,text,text)','meme_avatar_confirmar(text,text)','meme_avatar_apagar(text,text)','meme_plateia_set(text,jsonb)'] loop
    execute format('alter function public.%s owner to meme_exec', f);
    execute format('revoke all on function public.%s from public', f);
    if f not like 'meme\_\_%' then execute format('grant execute on function public.%s to anon, authenticated', f); end if;
  end loop; end $$;
notify pgrst, 'reload schema';

select 'Painel de memes instalado. Agora publique a Edge Function meme-arquivos (veja o LEIA-ME).' as resultado;
