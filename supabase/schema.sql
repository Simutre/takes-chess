-- Échecs en duel : parties en ligne.
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Peut être relancé sans risque.
--
-- Aucun compte joueur : chaque camp reçoit un jeton secret, gardé dans son navigateur.
-- La table n'est jamais accessible directement ; tout passe par les fonctions ci-dessous.

create table if not exists public.parties (
  code   text primary key,
  blancs uuid,                              -- jeton du joueur blanc, null = place libre
  noirs  uuid,
  coups  text[] not null default '{}',      -- e2e4, e7e8q...
  fin    text check (fin in ('abandon_w', 'abandon_b')),
  suite  text,                              -- code de la revanche
  cree   timestamptz not null default now(),
  joue   timestamptz not null default now()
);
create index if not exists parties_joue on public.parties (joue);
create index if not exists parties_cree on public.parties (cree);

alter table public.parties enable row level security;   -- sans règle d'accès : tout est refusé
revoke all on table public.parties from public, anon, authenticated;

-- ------------------------------------------------------------ fonctions internes

-- Ce que tout le monde peut voir : jamais les jetons.
create or replace function public.partie_publique(p public.parties)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'code', p.code, 'coups', to_jsonb(p.coups), 'fin', p.fin, 'suite', p.suite,
    'places', jsonb_build_object('w', p.blancs is not null, 'b', p.noirs is not null));
$$;

-- Prévient les navigateurs ouverts qu'il y a du nouveau ; ils relisent alors la partie.
create or replace function public.partie_prevenir(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(jsonb_build_object('code', p_code), 'maj', 'partie:' || p_code, false);
exception when others then
  null; -- le coup compte même si l'annonce échoue : les navigateurs relisent aussi régulièrement
end $$;

create or replace function public.partie_verrouiller(p_code text)
returns public.parties language plpgsql security definer set search_path = '' as $$
declare p public.parties;
begin
  select * into p from public.parties where code = p_code for update;
  if not found then raise exception 'introuvable'; end if;
  return p;
end $$;

create or replace function public.partie_camp(p public.parties, p_jeton uuid)
returns text language sql immutable set search_path = '' as $$
  select case when p_jeton is null then null when p.blancs = p_jeton then 'w' when p.noirs = p_jeton then 'b' end;
$$;

-- ------------------------------------------------------------ fonctions du jeu

create or replace function public.creer_partie(p_camp text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.parties;
  v_jeton uuid := gen_random_uuid();
  v_camp text := case when p_camp in ('w', 'b') then p_camp when random() < 0.5 then 'w' else 'b' end;
begin
  delete from public.parties where joue < now() - interval '30 days';
  if (select count(*) from public.parties where cree > now() - interval '1 hour') >= 500 then
    raise exception 'trop_de_parties';
  end if;
  insert into public.parties (code, blancs, noirs) values (
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
    case when v_camp = 'w' then v_jeton end,
    case when v_camp = 'b' then v_jeton end
  ) returning * into p;
  return public.partie_publique(p) || jsonb_build_object('camp', v_camp, 'jeton', v_jeton);
end $$;

create or replace function public.lire_partie(p_code text, p_jeton uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.parties;
begin
  select * into p from public.parties where code = p_code;
  if not found then raise exception 'introuvable'; end if;
  return public.partie_publique(p) || jsonb_build_object('camp', public.partie_camp(p, p_jeton));
end $$;

-- Prend la place libre. Le verrou empêche deux invités de prendre la même.
create or replace function public.rejoindre_partie(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.parties := public.partie_verrouiller(p_code);
  v_jeton uuid := gen_random_uuid();
  v_camp text := case when p.blancs is null then 'w' when p.noirs is null then 'b' end;
begin
  if v_camp is null then raise exception 'complete'; end if;
  update public.parties set
    blancs = case when v_camp = 'w' then v_jeton else blancs end,
    noirs  = case when v_camp = 'b' then v_jeton else noirs end,
    joue = now()
  where code = p_code returning * into p;
  perform public.partie_prevenir(p_code);
  return public.partie_publique(p) || jsonb_build_object('camp', v_camp, 'jeton', v_jeton);
end $$;

-- p_n : nombre de coups déjà joués avant celui-ci. Renvoyer deux fois le même coup est sans effet.
create or replace function public.jouer_coup(p_code text, p_jeton uuid, p_n integer, p_coup text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.parties := public.partie_verrouiller(p_code);
  v_camp text := public.partie_camp(p, p_jeton);
  v_n integer := cardinality(p.coups);
begin
  if v_camp is null then raise exception 'pas_joueur'; end if;
  if p_coup is null or p_coup !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then raise exception 'coup_invalide'; end if;
  if p_n = v_n - 1 and p.coups[v_n] = p_coup and v_camp = (case when p_n % 2 = 0 then 'w' else 'b' end) then
    return public.partie_publique(p) || jsonb_build_object('camp', v_camp);
  end if;
  if p.fin is not null then raise exception 'finie'; end if;
  if p.blancs is null or p.noirs is null then raise exception 'adversaire_absent'; end if;
  if p_n is distinct from v_n or v_n >= 1200 then raise exception 'position_differente'; end if;
  if v_camp <> (case when v_n % 2 = 0 then 'w' else 'b' end) then raise exception 'pas_ton_tour'; end if;
  update public.parties set coups = coups || p_coup, joue = now() where code = p_code returning * into p;
  perform public.partie_prevenir(p_code);
  return public.partie_publique(p) || jsonb_build_object('camp', v_camp);
end $$;

create or replace function public.abandonner_partie(p_code text, p_jeton uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.parties := public.partie_verrouiller(p_code);
  v_camp text := public.partie_camp(p, p_jeton);
begin
  if v_camp is null then raise exception 'pas_joueur'; end if;
  if p.fin is null then
    update public.parties set fin = 'abandon_' || v_camp, joue = now() where code = p_code returning * into p;
    perform public.partie_prevenir(p_code);
  end if;
  return public.partie_publique(p) || jsonb_build_object('camp', v_camp);
end $$;

-- Nouvelle partie, couleurs échangées ; chacun garde son jeton. Les deux joueurs arrivent sur la même.
create or replace function public.revanche_partie(p_code text, p_jeton uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.parties := public.partie_verrouiller(p_code);
  q public.parties;
begin
  if public.partie_camp(p, p_jeton) is null then raise exception 'pas_joueur'; end if;
  if p.blancs is null or p.noirs is null then raise exception 'adversaire_absent'; end if;
  if p.suite is null then
    insert into public.parties (code, blancs, noirs)
      values (substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), p.noirs, p.blancs) returning * into q;
    update public.parties set suite = q.code, joue = now() where code = p_code;
    perform public.partie_prevenir(p_code);
  else
    select * into q from public.parties where code = p.suite;
    if not found then raise exception 'introuvable'; end if;
  end if;
  return public.partie_publique(q) || jsonb_build_object('camp', public.partie_camp(q, p_jeton));
end $$;

-- ------------------------------------------------------------ droits

revoke execute on function
  public.partie_publique(public.parties), public.partie_prevenir(text),
  public.partie_verrouiller(text), public.partie_camp(public.parties, uuid)
  from public, anon, authenticated;

revoke execute on function
  public.creer_partie(text), public.lire_partie(text, uuid), public.rejoindre_partie(text),
  public.jouer_coup(text, uuid, integer, text), public.abandonner_partie(text, uuid), public.revanche_partie(text, uuid)
  from public;
grant execute on function
  public.creer_partie(text), public.lire_partie(text, uuid), public.rejoindre_partie(text),
  public.jouer_coup(text, uuid, integer, text), public.abandonner_partie(text, uuid), public.revanche_partie(text, uuid)
  to anon, authenticated;

notify pgrst, 'reload schema';
