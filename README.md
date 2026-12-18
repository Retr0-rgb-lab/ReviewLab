# ReviewLab

ReviewLab is a study app for the COMP3421 project of Huang Haoran
(24101322D). Each account has its own workspace: a user only ever sees and
changes their own folders and cards. A file tree holds folders and cards. The ordinary view browses one
level, the zen mode reviews one card at a time, and the statistics view shows
the marks of the current level. Going through every card of a level once closes
a pass in the zen mode, and the statistics view can clear the marks of a level
so that another round can start.

The browser talks to Supabase only. There is no second server. Accounts come
from Supabase Auth (email and password), and the database functions filter
every read and write on the signed-in account, so workspaces are isolated in
the database and not only in the interface.

## Prerequisites

- Node.js 22.x (the development machine used 24.x; the build targets the ES2020
  output of Vite 7).
- A Supabase project with Auth enabled (email provider) and the two tables
  of `source/database/schema.sql`.
- A Vercel account, only for a deployment.
- A current Chrome, Firefox, Edge or Safari. The layout is usable from 360px
  wide.

## Install

```bash
cd source
npm install
```

`source/package-lock.json` is in the submission, so `npm ci` works as well.

## Environment Variables

Copy `source/.env.example` to `source/.env` and fill the two keys:

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>
```

The file in the repository holds the two empty keys and nothing else. The
publishable key is the only key the browser ever sees. A service role key is
never put in the front end and never in the repository. `.env` is ignored by
git; `.env.example` is committed.

## Database Setup

Run the three files in the Supabase SQL editor, in this order. The order
matters: `policies.sql` grants execute on the functions that `api.sql`
creates, so it must come after it.

1. `source/database/schema.sql` — the two tables with their `owner_id`
   columns, the constraints, the triggers and the indexes.
2. `source/database/api.sql` — the fourteen endpoints and the five helper
   functions. Every endpoint requires a signed-in account and filters on its
   `owner_id`.
3. `source/server/policies.sql` — the access rules and the grants. Only the
   `authenticated` role may execute the endpoints.

No seed run is needed: the first time an account signs in, `api_get_root`
builds its starter tree. `source/database/seed.sql` remains for building the
same starter tree for one named account by hand.

Check the result:

```sql
select count(*) from pg_proc where proname like 'api\_%';
```

The answer must be 19: fourteen endpoints, three validation helpers,
`api_fail` and `api_require_user`.

A database that already runs the older shared-tree version is upgraded in
this order:

1. Create the account that should own the existing tree (Supabase dashboard,
   Authentication → Users), and put its email into
   `source/database/migrations/20261218_add_auth.sql` where the file says
   `REPLACE_WITH_YOUR_EMAIL`.
2. Run that migration. It adds `owner_id`, claims every existing row for
   that account, and makes the column required.
3. Run `source/database/api.sql`, then `source/server/policies.sql`.

A database that already runs the API and only needs the way to clear the
marks of a level can run
`source/database/migrations/20261207_add_clear_level_marks.sql` instead. It
adds one function and its grant, and it can be run more than once.

## Run

Development:

```bash
cd source
npm run dev
```

Production build:

```bash
cd source
npm run build
npx vite preview
```

## Test Accounts

Register in the application with any email address and a password of at
least six characters, then sign in. If the Supabase project asks for email
confirmation, confirm the address first (Authentication → Providers → Email
controls this; turning confirmation off makes registration sign in at once,
which is convenient for a demonstration).

The first sign-in builds the account's starter tree: one root folder
`Software Engineering`, a child folder `Integration`, and three cards: one
mastered, one not mastered, one unmarked with an empty body. The data is
fictional and contains no real names or personal information.

To check the isolation, register a second account: it gets its own starter
tree, and neither account can see or change the other's folders or cards —
not in the ordinary view, the search, the zen mode or the statistics, and
not by calling the API functions directly with the other account's ids.
Anonymous calls are refused.

No test account password is written in this repository. Create the accounts
you need in the application or in Authentication → Users.

The API checks read the publishable key from the local `source/.env`; the key is
not written into this document.

## Deployment URL

The application is built for Vercel. The Vercel project `review-lab` sets its
root directory to `source`, and `source/vercel.json` holds the build command,
the output directory (`client/dist`) and the single-page rewrite fallback. Add
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the project
settings; they are not committed.

The deployed address is `https://review-lab-nine.vercel.app`.

Supabase pauses a free project after seven days of inactivity, so wake the
project before a demonstration.

## Known Limitations

1. **Email accounts only.** Sign-in is email and password through Supabase
   Auth. There is no password reset page, no social login and no sharing:
   a workspace belongs to exactly one account and cannot be shared or
   transferred.
2. **No spaced repetition and no history.** A card has three states: unmarked,
   mastered and not mastered. Rounds are not stored, and a review pass lives in
   the browser only while the zen mode is open.
3. **Plain text.** Card bodies support five lightweight formatting marks (`**bold**`, `*italic*`, `__underline__`, `~~strikethrough~~`, and bullet/numbered lists) with no rich text or images.
4. **360px floor.** The three views, the search layer and the editor are all
   usable from 360px wide.
5. **The favorites filter** shows only the favorite cards of the current level.
   Folders stay enterable, the ring keeps counting the whole level, the filter
   stays on when the level changes, and it is off again after a refresh or after
   leaving the ordinary view.
6. **The zen mode is narrow-screen limited.** Tap, drag and the arrow keys
   change the card; the overview arc and pinch zoom are not implemented.

## Project Structure

| Path | What it holds |
|---|---|
| `source/client/` | The browser application, deployed on Vercel |
| `source/client/src/views/` | The three views, their hooks and the pure helpers |
| `source/client/src/components/` | The shared components and the overlays |
| `source/server/` | The SQL grants and policies of Supabase |
| `source/database/` | `schema.sql`, `api.sql`, `seed.sql` and the migrations |
| `source/tests/` | The check runner and the pure-function checks |
| `docs/specs/` | The specifications the implementation follows |

## Third-Party Components and Licences

| Component | Where | Author | Licence |
|---|---|---|---|
| React Bits: Flip Card, Comet Dial, Warm Tooltip | `source/client/src/components/react-bits/` | David Haz | MIT + Commons Clause. The components are used inside this application and are not sold or redistributed on their own. |
| React Bits: Folder, Spotlight Card, Branched Menu, Shape Grid, Option Wheel | Removed on 30 November 2026 | David Haz | MIT + Commons Clause. Tried, then removed. |
| React Bits: Specular Button | Removed on 6 December 2026 | David Haz | MIT + Commons Clause. Replaced by a warm-paper Save button. |
| Hugeicons | `node_modules/@hugeicons/react`, `@hugeicons/core-free-icons` | Hugeicons | MIT |
| Astryx | Removed on 6 December 2026 | Meta | MIT. Removed after the card corner menu was retired. |
| StyleX | Removed on 6 December 2026 | Meta | MIT. Removed with Astryx. |
| React, React DOM, React Router | `node_modules` | Meta, Remix Software | MIT |
| Supabase JavaScript client | `node_modules/@supabase/supabase-js` | Supabase | MIT |
| Motion | `node_modules/motion` | Framer | MIT |
| Vite, `@vitejs/plugin-react` | `node_modules` | Evan You and contributors | MIT |
| Newsreader, Plus Jakarta Sans, JetBrains Mono | `source/client/index.html` (Google Fonts) | Production Type, Tokotype, JetBrains | SIL Open Font License 1.1 |
