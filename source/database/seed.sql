-- ReviewLab seed.
--
-- The starter tree is built by api_get_root the first time an account signs
-- in, so a fresh database needs no seed run at all: register, sign in, and
-- the tree is there. This file is kept for one case only: building the same
-- starter tree for an account by hand, for example when the account was
-- created before api_get_root learned to seed.
--
-- Replace the email below with the account that should own the tree, then
-- run the file once in the Supabase SQL editor. Do not run it for an account
-- that already has a root folder: folders_one_root_per_owner refuses a
-- second root, and the whole file fails without changing anything.

do $$
declare
    v_owner uuid;
    v_root uuid;
    v_topic uuid;
begin
    select id into v_owner
    from auth.users
    where email = 'REPLACE_WITH_ACCOUNT_EMAIL';

    if v_owner is null then
        raise exception 'No auth user with that email. Create the account first, then replace the email in seed.sql.';
    end if;

    insert into folders (name, owner_id, created_at, updated_at)
    values ('Software Engineering', v_owner,
            timestamptz '2026-11-12 09:00:00+08',
            timestamptz '2026-11-12 09:00:00+08')
    returning id into v_root;

    insert into folders (name, parent_id, owner_id, created_at, updated_at)
    values ('Integration', v_root, v_owner,
            timestamptz '2026-11-12 09:01:00+08',
            timestamptz '2026-11-12 09:01:00+08')
    returning id into v_topic;

    insert into cards (title, body, folder_id, mastery, owner_id, created_at, updated_at)
    values
        ('What is a requirement?',
         'A condition or capability needed by the user.',
         v_root, 'mastered', v_owner,
         timestamptz '2026-11-12 09:02:00+08',
         timestamptz '2026-11-12 09:02:00+08'),
        ('What is integration?',
         'Assembling components into one system.',
         v_topic, 'unmastered', v_owner,
         timestamptz '2026-11-12 09:03:00+08',
         timestamptz '2026-11-12 09:03:00+08'),
        ('What is configuration?', '', v_topic, 'unmarked', v_owner,
         timestamptz '2026-11-12 09:04:00+08',
         timestamptz '2026-11-12 09:04:00+08');
end;
$$;
