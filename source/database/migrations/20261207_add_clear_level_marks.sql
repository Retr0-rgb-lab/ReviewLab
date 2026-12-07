-- ReviewLab migration: clearing the marks of one level.
--
-- Date: 2026-12-07.
--
-- What it does:
--
--   1. Adds the function api_clear_level_marks, which sets the marked cards
--      of one level back to unmarked and returns how many cards it cleared.
--      It is written like api_set_mastery: security definer, pinned search
--      path, the same 404 for a folder that does not exist.
--   2. Grants execute on the new function to the anon role.
--
-- Only the cards that sit directly in the level are touched, because the
-- statistics of a level count those cards only.
--
-- The script can be run more than once. Both statements are idempotent by
-- themselves (create or replace function, grant).

create or replace function api_clear_level_marks(p_folder uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_cleared int;
begin
    perform 1 from folders f where f.id = p_folder;

    if not found then
        perform api_fail(404, 'NOT_FOUND', 'That folder does not exist.');
    end if;

    update cards c
    set mastery = 'unmarked'
    where c.folder_id = p_folder
      and c.mastery <> 'unmarked';

    get diagnostics v_cleared = row_count;

    return jsonb_build_object('cleared', v_cleared);
end;
$$;

grant execute on function api_clear_level_marks(uuid) to anon;
