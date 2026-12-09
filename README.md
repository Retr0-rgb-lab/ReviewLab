# ReviewLab

ReviewLab is a single-user study app for the COMP3421 project of Huang Haoran
(24101322D). A file tree holds folders and cards. The ordinary view browses one
level, the zen mode reviews one card at a time, and the statistics view shows
the marks of the current level. Going through every card of a level once closes
a pass in the zen mode, and the statistics view can clear the marks of a level
so that another round can start.

The browser talks to Supabase only. There is no second server and no login.

## Prerequisites

- Node.js 22.x (the development machine used 24.x; the build targets the ES2020
  output of Vite 7).
- A Supabase project with the two tables of `source/database/schema.sql`.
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

Run the four files in the Supabase SQL editor, in this order. The order matters:
`policies.sql` grants execute on the functions that `api.sql` creates, so it
must come second.

1. `source/database/schema.sql` — the two tables, the constraints, the triggers
   and the indexes.
2. `source/database/api.sql` — the fourteen endpoints and the four helper
   functions.
3. `source/server/policies.sql` — the access rules and the grants.
4. `source/database/seed.sql` — only when the tree is empty.

Check the result:

```sql
select count(*) from pg_proc where proname like 'api\_%';
```

The answer must be 18: fourteen endpoints, three validation helpers and
`api_fail`. The seed builds one new tree, so do not run it on a tree that
already has data.

A database that already runs the API and only needs the way to clear the marks
of a level can run
`source/database/migrations/20261207_add_clear_level_marks.sql` instead of the
four files. It adds one function and its grant, and it can be run more than
once.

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

There are no accounts. The product has no login by design, so the deployment is
one shared tree: anyone with the address can read and change it. That is a known
limitation, not a missing feature.

To see data, either run `source/database/seed.sql` for a fresh tree or open the
deployed address and use the tree that is already there. The seed holds one root
folder `Software Engineering`, a child folder `Integration`, and three cards: one
mastered, one not mastered, one unmarked with an empty body. The data is
fictional and contains no real names or personal information.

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

1. **No login.** The deployment is a shared tree; anyone with the address can
   change it. The database rules still hold for every client, because the
   browser can only call the functions of `source/database/api.sql`.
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
