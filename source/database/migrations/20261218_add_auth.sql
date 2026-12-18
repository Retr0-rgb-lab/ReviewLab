-- Migration: accounts and per-user trees (18 December 2026).
--
-- For a database that already runs the shared-tree version. It adds
-- owner_id to folders and cards, claims every existing row for one account,
-- and then makes the column required. It does not replace the API
-- functions: run source/database/api.sql and source/server/policies.sql
-- after this file, in that order.
--
-- Before running:
--   1. In the Supabase dashboard, Authentication -> Users, create the
--      account that should own the existing tree (or register in the app
--      once the new client is deployed). Confirm its email if the project
--      requires confirmation.
--   2. Replace REPLACE_WITH_YOUR_EMAIL below with that account's email.
--      If the email is left as the placeholder, or no such account exists,
--      the file raises and changes nothing.
--
-- The file can be run more than once: columns and constraints are only
-- added when missing, and rows that already have an owner are left alone.

do $$
declare
    v_owner uuid;
begin
    select id into v_owner
    from auth.users
    where email = 'REPLACE_WITH_YOUR_EMAIL';

    if v_owner is null then
        raise exception 'No auth user with that email. Create the account in Authentication -> Users first, then replace REPLACE_WITH_YOUR_EMAIL in this file.';
    end if;

    alter table folders add column if not exists owner_id uuid;
    alter table cards add column if not exists owner_id uuid;

    -- The existing shared tree becomes this account's tree.
    update folders set owner_id = v_owner where owner_id is null;
    update cards set owner_id = v_owner where owner_id is null;

    alter table folders alter column owner_id set not null;
    alter table cards alter column owner_id set not null;

    if not exists (
        select 1 from pg_constraint where conname = 'folders_owner_id_fkey'
    ) then
        alter table folders
            add constraint folders_owner_id_fkey
            foreign key (owner_id) references auth.users (id) on delete cascade;
    end if;

    if not exists (
        select 1 from pg_constraint where conname = 'cards_owner_id_fkey'
    ) then
        alter table cards
            add constraint cards_owner_id_fkey
            foreign key (owner_id) references auth.users (id) on delete cascade;
    end if;
end;
$$;

-- One root folder per account replaces the one root folder overall.
drop index if exists public.folders_one_root;
create unique index if not exists folders_one_root_per_owner
    on folders (owner_id)
    where parent_id is null;

create index if not exists folders_owner_parent
    on folders (owner_id, parent_id, created_at, ord);

create index if not exists cards_owner_folder
    on cards (owner_id, folder_id, created_at, ord);

-- After this file, run in order:
--   1. source/database/api.sql        (owner-filtered endpoints)
--   2. source/server/policies.sql     (execute for authenticated only)
-- Then check: select count(*) from pg_proc where proname like 'api\_%';
-- The answer must be 19: fourteen endpoints, three validation helpers,
-- api_fail and api_require_user.
