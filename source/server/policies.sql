-- ReviewLab access rules.
--
-- The model: accounts come from Supabase Auth. The browser signs in, sends
-- its token with every call, and each function in source/database/api.sql
-- filters on the caller's owner_id, so an account only ever reaches its own
-- tree. The browser is still not allowed to touch the tables at all: the
-- validating functions are the only door, and they refuse anonymous callers.
--
-- Apply this file after source/database/api.sql, because the grants below
-- refer to the functions that api.sql creates.

-- The blanket policies let any visitor read and write every row of every
-- table. They are removed: direct table access is not part of the API.
--
-- The policies are dropped by looking them up instead of by name, because a
-- database that was set up by hand can carry a policy under another name. The
-- first version of this file dropped a policy called folder_anon_all, while the
-- live database carried folders_anon_all, and the policy survived.
do $$
declare
    v_policy record;
begin
    for v_policy in
        select schemaname, tablename, policyname
        from pg_policies
        where schemaname = 'public'
          and tablename in ('folders', 'cards')
    loop
        execute format(
            'drop policy if exists %I on %I.%I',
            v_policy.policyname,
            v_policy.schemaname,
            v_policy.tablename
        );
    end loop;
end;
$$;

-- Neither the anon role nor the authenticated role gets access to the
-- tables themselves. Row level security
-- is enabled on both tables in source/database/schema.sql, so with the grant
-- gone there is nothing left to select from or write to.
--
-- The revoke is wrapped in a block because the authenticated role only exists
-- on Supabase. On a plain PostgreSQL server the statement would fail and, in
-- the Supabase SQL editor, it would abort the rest of the batch.
do $$
begin
    if exists (select 1 from pg_roles where rolname = 'anon') then
        execute 'revoke all on table folders, cards from anon';
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
        execute 'revoke all on table folders, cards from authenticated';
    end if;
end;
$$;

-- The insertion order sequence is internal as well.
revoke all on sequence reviewlab_ord_seq from anon;
do $$
begin
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
        execute 'revoke all on sequence reviewlab_ord_seq from authenticated';
    end if;
end;
$$;

-- The functions live in the public schema and PostgREST exposes that schema.
grant usage on schema public to anon;
grant usage on schema public to authenticated;

-- Only a signed-in caller may run the endpoints. The default execute grant
-- to public is revoked first, then execute goes to authenticated alone, so
-- an anonymous request is refused before any function body runs. Inside the
-- functions, api_require_user checks the token again and every query filters
-- on owner_id.
revoke execute on function api_get_root() from public, anon;
revoke execute on function api_list_level(uuid) from public, anon;
revoke execute on function api_list_tree() from public, anon;
revoke execute on function api_delete_impact(uuid) from public, anon;
revoke execute on function api_create_folder(uuid, text) from public, anon;
revoke execute on function api_rename_folder(uuid, text) from public, anon;
revoke execute on function api_delete_folder(uuid) from public, anon;
revoke execute on function api_create_card(uuid) from public, anon;
revoke execute on function api_rename_card(uuid, text) from public, anon;
revoke execute on function api_update_card_body(uuid, text) from public, anon;
revoke execute on function api_set_mastery(uuid, text) from public, anon;
revoke execute on function api_clear_level_marks(uuid) from public, anon;
revoke execute on function api_set_favorite(uuid, boolean) from public, anon;
revoke execute on function api_delete_card(uuid) from public, anon;

-- Read endpoints.
grant execute on function api_get_root() to authenticated;
grant execute on function api_list_level(uuid) to authenticated;
grant execute on function api_list_tree() to authenticated;
grant execute on function api_delete_impact(uuid) to authenticated;

-- Write endpoints.
grant execute on function api_create_folder(uuid, text) to authenticated;
grant execute on function api_rename_folder(uuid, text) to authenticated;
grant execute on function api_delete_folder(uuid) to authenticated;
grant execute on function api_create_card(uuid) to authenticated;
grant execute on function api_rename_card(uuid, text) to authenticated;
grant execute on function api_update_card_body(uuid, text) to authenticated;
grant execute on function api_set_mastery(uuid, text) to authenticated;
grant execute on function api_clear_level_marks(uuid) to authenticated;
grant execute on function api_set_favorite(uuid, boolean) to authenticated;
grant execute on function api_delete_card(uuid) to authenticated;

-- Validation helpers. They only check a value and return the trimmed one.
revoke execute on function api_check_text(text, text) from public, anon;
revoke execute on function api_check_body(text) from public, anon;
revoke execute on function api_check_mastery(text) from public, anon;
grant execute on function api_check_text(text, text) to authenticated;
grant execute on function api_check_body(text) to authenticated;
grant execute on function api_check_mastery(text) to authenticated;

-- api_fail and api_require_user are internal helpers: they are not granted to
-- any client role. They stay reachable from the endpoints above, which run
-- as their owner.
revoke execute on function api_fail(integer, text, text) from anon;
revoke execute on function api_fail(integer, text, text) from authenticated;
revoke execute on function api_fail(integer, text, text) from public;
revoke execute on function api_require_user() from anon;
revoke execute on function api_require_user() from authenticated;
revoke execute on function api_require_user() from public;
