# AI use

Coding route: **vibe coding**. AI tools generated parts of the code that is
submitted. Every file that an AI tool wrote or changed is listed here, with the
tool, the file and the purpose. The rows are in the order the work happened.

Model versions: Grok (xAI) ran as the agent of the 30 November 2026 rounds and
the 30 November 2026 cache and overlay work. MiniMax Code ran the 20 November
2026 API round, the 7 December 2026 review-pass round and the 9 December 2026
round; the model of the last two was MiniMax-M4. The Antigravity rounds of 6
and 7 December 2026 are recorded as Antigravity (Gemini). The exact build
number of the earlier rounds was not recorded; the tools are named, the files
they touched are listed below, and the checks are in the verification section.

The rows of Grok describe the first part of the project. Where a later change
made a row untrue, the row says so. The rows of MiniMax Code describe the
change of 20 November 2026, when the API layer was written and the empty
components were filled in.

## Grok

| Tool | File | Purpose |
|---|---|---|
| Grok | `source/client/src/components/react-bits/FlipCard.jsx` | Copied from React Bits. The two faces of a card. |
| Grok | `source/client/src/components/react-bits/FlipCard.css` | Styles copied with Flip Card. |
| Grok | `source/client/src/components/Dock.jsx` | The bar at the bottom: favourite, create, edit, delete. |
| Grok | `source/client/src/components/FavoritesRail.jsx` | The narrow rail on the right: the favourite count and the way into the zen mode. |
|---|---|---|
| Grok | `source/client/src/views/fileActions.js` | Exercise scaffold for create and rename, and later for delete and for the card body. The five function bodies were written by the student first. On 20 November 2026 MiniMax Code rewrote them so that they call the API instead of the tables. |
| Grok | `source/client/src/views/FileView.jsx` | Form that calls those functions. The read functions were written by the student. Later, Grok laid out the file view with DotGrid behind the page and BranchedMenu on the left. On 20 November 2026 MiniMax Code rewrote the file on top of the API. |
| Grok | `source/client/src/index.css` | Layout for the file view: background, sidebar, and spaced controls. |
| Grok | `source/client/src/components/AppShell.jsx` | Exercise scaffold for the page shell. The function body was written by the student. On 20 November 2026 MiniMax Code implemented `shellOverlay`, which hosts the search layer. |
| Grok | `source/client/src/components/Sidebar.jsx` | Exercise scaffold for the collapsible sidebar. The function bodies were written by the student. On 20 November 2026 MiniMax Code put the create-card button in the sidebar and the theme and search buttons in its footer. |
| Grok | `source/client/src/components/FileToolbar.jsx` | Exercise scaffold for the file-view toolbar. The four function bodies were written by the student. The file was removed on 20 November 2026, because the file view took over the level heading and the create controls, and nothing imported it any more. |
| Grok | `source/client/src/components/FolderTile.jsx` | Wrote the folder tile's double-click rename and focus handling, then connected the React Bits Folder graphic. The student asked for this code. On 20 November 2026 MiniMax Code added the delete button. |
| Grok | `source/client/src/components/react-bits/Folder.jsx` | Copied the Folder component from React Bits. Author David Haz. License MIT + Commons Clause. |
| Grok | `source/client/src/components/react-bits/Folder.css` | Styles copied with the Folder component. Author David Haz. License MIT + Commons Clause. |
| Grok | `source/client/src/components/react-bits/BranchedMenu.jsx` | Removed a sample data block that had been pasted over the component. Author David Haz. License MIT + Commons Clause. |
| Grok | `source/client/src/components/react-bits/SpotlightCard.jsx` | Copied Spotlight Card from React Bits. Author David Haz. License MIT + Commons Clause. |
| Grok | `source/client/src/components/react-bits/SpotlightCard.css` | Styles copied with Spotlight Card. Author David Haz. License MIT + Commons Clause. |
| Grok | `source/client/src/components/CardTile.jsx` | Wrote the card tile on Spotlight Card, including double-click title editing. The student asked for this code. On 20 November 2026 MiniMax Code hosted the card menu in it and added the delete action. |
| Grok | `source/client/src/components/react-bits/DotGrid.jsx` | Added the source and license comment. The component was copied by the student. Author David Haz. License MIT + Commons Clause. The file was removed on 20 November 2026; the file view uses ShapeGrid instead. |
| Grok | `source/client/src/components/react-bits/DotGrid.css` | Added the source and license comment. The styles were copied by the student. Author David Haz. License MIT + Commons Clause. The file was removed on 20 November 2026 with the component. |
| Grok | `source/client/src/components/react-bits/ShapeGrid.jsx` | Added the source and license comment. The component was copied by the student. Author David Haz. License MIT + Commons Clause. |
| Grok | `source/client/src/components/LevelMenu.jsx` | Exercise scaffold for the card right-click level menu. Function bodies were left for the student. The file was removed before the first commit; the card menu lives in `CardMenu.jsx`. |
| Grok | `source/client/src/components/CreateControls.jsx` | Exercise scaffold for the sidebar create-card button and the create-folder button. Function bodies were left for the student. On 20 November 2026 MiniMax Code implemented both. |
| Grok | `source/client/src/components/ItemGrid.jsx` | Exercise scaffold for the mixed folder and card grid. The function body was left for the student. On 20 November 2026 MiniMax Code translated the comments into English. |
| Grok | `source/client/src/components/CardMenu.jsx` | Exercise scaffold for the card corner menu. Function bodies were left for the student. On 20 November 2026 MiniMax Code implemented it. |
| Grok | `source/client/src/components/SearchPalette.jsx` | Exercise scaffold for the search layer. The function body was left for the student. On 20 November 2026 MiniMax Code implemented it in plain HTML and CSS, because the package the comment named is not a dependency of the project. |
| Grok | `source/client/src/views/searchActions.js` | Exercise scaffold for search matching, grouping, and opening. Function bodies were left for the student. On 20 November 2026 MiniMax Code implemented all eight of them. |
| Grok | `source/client/src/views/FocusView.jsx` | Exercise scaffold for the Focus title and body layout. Function bodies were left for the student. On 20 November 2026 MiniMax Code implemented it. |
| Grok | `source/client/src/views/fileActions.js` | Added empty scaffolds for delete confirmation and updating a card body. Existing create and rename bodies were not changed. |
| Grok | `source/client/src/components/Sidebar.jsx` | Added an empty `persistentSidebarClass` scaffold. The existing sidebar body was not changed. The property is gone in the rewritten sidebar. |
| Grok | `source/client/src/components/FileToolbar.jsx` | Added an empty `levelTitleStyle` scaffold. The existing toolbar body was not changed. The file was removed on 20 November 2026. |
| Grok | `source/client/src/components/CardTile.jsx` | Added empty scaffolds for the title text and title editing. The existing tile body was not changed. |
| Grok | `source/client/src/components/AppShell.jsx` | Added an empty `shellOverlay` scaffold. The existing shell body was not changed. |
| Grok | `source/client/src/components/FileToolbar.jsx` | Added empty scaffolds for renaming the current level from its heading. Revised where the heading stays. The existing toolbar body was not changed. The file was removed on 20 November 2026; the level rename lives in `FileView.jsx` now. |
| Grok | `source/client/src/components/CreateControls.jsx` | Revised the scaffolds so create card and create folder each have one entrance. Function bodies were still empty. |
| Grok | `source/client/src/components/FolderTile.jsx` | Revised the folder rename scaffold so only a double-click starts editing. The function body was still empty. |
| Grok | `source/client/src/components/LevelMenu.jsx` | Removed the right-click level menu scaffold. Those actions are not a card context menu. |
| Grok | `source/client/src/views/FileView.jsx` | Revised the next-step comment. The existing file view behavior was not changed. |
| Grok | `source/client/src/components/AppShell.jsx` | Noted that the current-level heading stays out of the shell. The existing shell body was not changed. |
| Grok | `source/client/src/components/FileToolbar.jsx` | Wired the current-level heading edit: editing state, title draft, double-click check, input focus, and cancel. The file was removed on 20 November 2026; the same behaviour lives in `FileView.jsx`. |
| Grok | `source/client/src/views/FileView.jsx` | `onRenameLevel` accepted the heading text and used `commitLevelTitle` before `renameFolder`. The rewritten file view does the same in `commitLevelTitle`. |
| Grok | `source/client/src/index.css` | Sans-serif size for the current-level heading only. |
| Grok | `source/client/src/views/FileView.jsx` | `onRenameLevel` awaited `commitLevelTitle` and used its folder result. |
| Grok | `source/client/src/components/FileToolbar.jsx` | Removed the duplicate heading style object. The font stays in `index.css`. The file was removed on 20 November 2026. |
| Grok | `docs/specs/2026-11-21-reviewlab-file-overview-spec.md` | 2026-11-22. Added section 19, the file-view problem list from a Chrome DevTools pass. A later note records which of those items were fixed. |
| Grok | `source/client/src/components/ArcGallery.jsx` | 2026-11-22. Enter flips the focused card, a flick follows the pointer, and `flipRequest` flips the active card. |
| Grok | `source/client/src/components/ArcGallery.css` | 2026-11-22. The card face uses border-box so the question is not clipped. Mastery buttons sit on the card, outside the flip control. |
| Grok | `source/client/src/views/FileView.css` | 2026-11-22. Narrow layout: two-row top bar, shorter wheel, rail beside the card, room under the fixed dock, card aligned to the top of its cell. |
| Grok | `source/client/src/views/FileView.jsx` | 2026-11-22. Stale level no longer rewrites the address. Zen opens on the current card. Wheel re-click flips. Window scroll hides the dock. A new card opens in the edit panel. |
| Grok | `source/client/src/views/ZenView.jsx` | 2026-11-22. Reads the card id handed over in history state, without putting it in the address. Later the same day the zen card uses the file-view deck and the Mastered / Not mastered buttons. |
| Grok | `source/client/src/views/ZenView.css` | Dark theme colours for the mastery buttons on the zen card. |
| Grok | `source/client/src/components/CardWheel.jsx` | 2026-11-22. Clicking the already selected card calls `onActiveClick`. |
| Grok | `source/client/src/views/fileActions.js` | 2026-11-22. Delete confirmation states both the folder count and the card count. |
| Grok | `source/tests/cases.mjs` | 2026-11-22. U.2 expects both counts, including zero folders. |
| Grok | `source/client/src/components/ArcGallery.jsx` | Later the same day. The file view lays cards in a wide horizontal row. A drag follows the pointer in any direction, and the mastery buttons move with the card. |
| Grok | `source/client/src/components/ArcGallery.css` | Later the same day. Row sizing, and a flat mover so the buttons stay on the card while it is dragged. |
| Grok | `source/client/src/views/FileView.css` | Later the same day. Removed the gray panel behind the cards. More space between the wheel and the gallery. |
| Grok | `source/client/src/views/FileView.jsx` | Later the same day. The file view asks the gallery for the horizontal row. |
| Grok | `source/client/src/components/CardWheel.jsx` | Later the same day. Shorter rows so more cards fit on the wheel. |
| Grok | `source/client/src/components/CardWheel.css` | Later the same day. Smaller wheel cards, shifted left, away from the gallery. A polish pass then gave each row a 44px target and kept the dial next to the wheel. |
| Grok | `source/client/src/views/FileView.css` | Polish pass. Dark-theme mastery colors, a taller mastery hit area, and a larger folder delete target. |
| Grok | `source/client/src/components/ArcGallery.css` | Polish pass. Reduced motion also stops the drag layer, and mastery dots lighten in the dark theme. |
| Grok | `source/client/src/components/ArcGallery.jsx` | The file view is one card with the others peeking only to the right. While dragging, that card is portaled to the top of the page, inside the app root so its colours survive. |
| Grok | `source/client/src/components/ArcGallery.css` | The floating card keeps a perspective, so the flip faces stay visible instead of leaving only the shadow. |
| Grok | `source/client/src/views/FileView.jsx` | The gallery is no longer inside the middle panel, so nothing clips the card. |
| Grok | `source/client/src/views/FileView.css` | The middle panel has no boundary. The gallery floats over the page. |
| Grok | `source/client/src/components/CardWheel.css` | The wheel cards sit on the left edge of their column. |
| Grok | `source/client/src/components/MasteryDial.jsx` | The mastered and not-mastered counts sit under the ring, not under the wider label row. |
| Grok | `source/client/src/components/MasteryDial.css` | The two counts are centered on the ring. The side labels stay level with the ring. |
| Grok | `docs/specs/2026-11-23-reviewlab-edit-view-spec.md` | Draft of the edit view: a large card beside a large editor, Warm Tooltip on the style controls, Specular Button for Save. Not implemented. |
| Grok | `source/client/src/components/react-bits/WarmTooltip.jsx` | Copied from React Bits. Tooltip group for the Bold, Italic and List controls. |
| Grok | `source/client/src/components/react-bits/WarmTooltip.css` | Copied with Warm Tooltip. |
| Grok | `source/client/src/components/react-bits/SpecularButton.jsx` | Copied from React Bits. The Save button on the edit board. |
| Grok | `source/client/src/components/react-bits/SpecularButton.css` | Copied with Specular Button. |
| Grok | `source/client/src/components/EditBoard.jsx` | The edit panel: title, styled body, and Save. |
| Grok | `source/client/src/components/EditBoard.css` | Layout of the edit panel. |
| Grok | `source/client/src/views/cardBody.jsx` | Renders bold, italic and bullets from the card body. |
| Grok | `source/client/src/views/FileView.jsx` | Edit mode hides the side columns, keeps the card and the editor side by side, and asks before discarding changes. |
| Grok | `source/client/src/views/FileView.css` | The two edit panes fill the space under the top bar. |
| Grok | `source/client/src/components/ArcGallery.jsx` | The edit view can hold the card face, show a live draft, and turn drag and arrow keys off. A later pass keeps drag and click-to-flip on, and sizes the card to the editor pane. |
| Grok | `source/tests/cases.mjs` | Check E.1 for the three marks in a card body. |
| Grok | `source/client/src/views/StatsView.jsx` | Statistics is a ring plus two matching lists. A click opens one interactive card on this page. |
| Grok | `source/client/src/views/StatsView.css` | Shared row style: bold question, smaller answer, ellipsis. The row entrance and the gliding highlight follow React Bits Animated List, without its frame or icons. An empty list is not drawn. A later pass lets the ring column fit the dial, opens the card by growing the row, and uses the dark mastery colours. |
| Grok | `source/client/src/views/StatsView.jsx` | The current folder name returns to the file view. Answers and the folder count wait for the tree read. A list row opens that card in the ordinary file view. |
| Grok | `source/client/src/App.jsx` | The statistics list no longer opens zen. |
| Grok | `docs/specs/2026-11-25-reviewlab-warm-paper-spec.md` | Warm paper colours and a card-stack thickness. Later marked as the spec being implemented. |
| Grok | `source/client/src/views.css` | Warm paper tokens for both themes: canvas, card, ink, ochre, mastery, and the two-layer shadow. |
| Grok | `source/client/src/components/ArcGallery.css` | Card top edge, the darker edge of the card behind, and a longer shadow while a card is held. |
| Grok | `source/client/src/components/ArcGallery.jsx` | The cards behind the front one are marked so only they show the paper edge. A later pass steps those cards up and to the right, then makes the front card larger on a wide screen. The question and the answer wrap and pick a font size that fits the card. |
| Grok | `source/client/src/components/ArcGallery.css` | The question is centered. A block that still overflows at the smallest size can scroll. |
| Grok | `source/client/src/views/FileView.jsx` | Folder rename and new-folder Enter ignore an input-method confirmation. |
| Grok | `source/client/src/components/CardTile.jsx` | The same Enter check on a card title. |
| Grok | `source/client/src/components/FolderTile.jsx` | The same Enter check on a folder name. |
| Grok | `source/client/src/views/StatsView.jsx` | Mastered and not-mastered lists are sorted with toSorted, without copying the array first. |
| Grok | `source/client/src/components/MasteryMarks.jsx` | A tick and a cross sit under the card. They mark mastered and not mastered. |
| Grok | `source/client/src/components/MasteryMarks.css` | The two marks are circles at the lower corners of the resting card. |
| Grok | `source/client/src/views/FileView.jsx` | The marks stay above the dock and do not travel with a dragged card. |
| Grok | `source/client/src/views/FileView.css` | The marks share the card's place on the page, including the wide-screen shift. |
| Grok | `source/client/src/views/ZenView.jsx` | Zen uses the same two marks under the card. |
| Grok | `source/client/src/views/ZenView.css` | The zen marks cover the stage without taking pointer events from the card. |
| Grok | `docs/specs/2026-11-30-reviewlab-file-view-adjustments.md` | Checks for the smaller card, the centered marks, the wheel, the file tree, the editor type, and the dial. |
| Grok | `source/client/src/components/FileTree.jsx` | A sliding panel lists every folder and card and opens the ordinary view. |
| Grok | `source/client/src/components/FileTree.css` | The panel slides in from the left and slides back out. |
| Grok | `source/client/src/views/FileView.jsx` | The top bar leads with the file tree. Search sits beside the theme switch. Child folders leave the left column. |
| Grok | `source/client/src/views/FileView.css` | The main card shifts right. The dial sits at the bottom of the left column. |
| Grok | `source/client/src/components/CardWheel.jsx` | The wheel moves right, and the cards beside the current one stay readable. |
| Grok | `source/client/src/components/MasteryDial.jsx` | The file view dial can hide its words and draw a thicker, longer arc. |
| Grok | `source/client/src/components/MasteryMarks.css` | The tick and the cross sit together under the middle of the card. |
| Grok | `source/client/src/components/EditBoard.css` | The title and the body in the editor use larger type. |
| Grok | `source/client/src/components/ArcGallery.jsx` | The ordinary card is smaller, and a short answer stays close to the question's size. |
| Grok | `source/client/src/views/FileView.css` | On a wide screen the larger card is shifted into the open middle, clear of the wheel. |
| Grok | `source/client/src/components/react-bits/CometDial.jsx` | The percentage arc gets a darker underside and a light edge so the bar has thickness. |
| Grok | `source/client/src/components/react-bits/CometDial.css` | Styles for that underside and the light edge. |
| Grok | `source/client/src/components/MasteryDial.css` | A short dark copy under the ring. |
| Grok | `source/client/src/components/MasteryDial.jsx` | The ring uses the mastery tokens. |
| Grok | `source/client/src/components/Dock.css` | The bar uses the card shadow and a dark bottom lip. The favorite star stays gold. |
| Grok | `source/client/src/components/EditBoard.css` | The editor uses the same shadow and top edge as the card. |
| Grok | `source/client/src/views/FileView.css` | Mastery buttons use the tokens. Ochre marks the open folder and the focus ring. |
| Grok | `source/client/src/views/StatsView.css` | Ochre marks the open folder on the statistics heading. |
| Grok | `source/client/src/views/ZenView.css` | Zen uses the shared paper tokens instead of a second gray palette. |
| Grok | `source/client/src/components/CardWheel.css` | Mastery dots use the tokens. The active card edge is ink. |
| Grok | `source/client/src/components/FavoritesRail.css` | The rail no longer keeps a cold dark palette. The star stays gold. |
| Grok | `docs/specs/2026-11-21-reviewlab-file-overview-spec.md` | A statistics row opens the ordinary file view on that card. |
| Grok | `docs/specs/2026-11-21-reviewlab-implementation-contracts.md` | The same handoff, so the contract matches the file overview. |
| Grok | `source/client/src/views/FileView.css` | Entering and leaving Edit both move the card. On a narrow page the card sits under the wheel, and Edit stacks the two panes. |
| Grok | `source/client/src/components/ArcGallery.jsx` | A short drag eases back. Switching cards moves instead of jumping. The large card is measured before paint. |
| Grok | `source/client/src/components/ArcGallery.css` | The card position and the drag release use a short ease. |
| Grok | `source/client/src/App.jsx` | The statistics page reports a mastery change so the rest of the app reloads. |

## MiniMax Code, 20 November 2026

The API layer and the components that were still empty.

| Tool | File | Purpose |
|---|---|---|
| MiniMax Code | `source/API.md` | The API contract: the thirteen endpoints of that round (fourteen since 7 December 2026) with their arguments, their answers and their status codes, the error codes, the rules the database enforces and the access model. The endpoint table is the same table the report uses. |
| MiniMax Code | `source/TEST-PLAN.md` | The test plan: the manual test table for the path a new user takes, the rule tests, the responsive checks, the persistence and deployment checks and the checks of the access rules. |
| MiniMax Code | `source/client/src/api.js` | The wrapper around `supabase.rpc`. It turns the answer of the API into `{ data }` or `{ error }`, and it turns a missing function into the instruction to run `api.sql`. |
| MiniMax Code | `source/client/src/pendingCommit.js` | The registry that lets the application save the change that is being edited before the search layer opens. |
| MiniMax Code | `source/client/src/App.jsx` | The application root: the router with the routes `/`, `/folder/:folderId`, `/focus/:folderId/:itemId` and `/stats/:folderId`, the global theme, the search layer and the delete confirmation. |
| MiniMax Code | `source/client/src/views/FileView.jsx` | Rewritten on top of the API. It loads a level, creates, renames and deletes, shows the unsaved folder row and keeps `orderLevel` for the grid. |
| MiniMax Code | `source/client/src/views/FocusView.jsx` | Implemented from the stub: the two halves of a card, the flip, the keys, the drag, the edit of the title and the body, the mastery buttons and the two counters. |
| MiniMax Code | `source/client/src/views/StatsView.jsx` | Implemented from an empty file: the completion rate with its numerator and denominator, the list of the cards that are not mastered and the empty level. |
| MiniMax Code | `source/client/src/views/levelActions.js` | The read side of the API: the root folder, one level, one card, the whole tree and the counts of a delete. |
| MiniMax Code | `source/client/src/views/searchActions.js` | The eight search rules: the shortcut, the query, the matching, the grouping by day, the path of a result, the movement of the selection and what to open. |
| MiniMax Code | `source/client/src/views/fileActions.js` | The write side of the API: create, rename, delete, the card body and the mastery, plus the sentence of the delete confirmation. The Chinese scaffold comments were replaced by English ones. |
| MiniMax Code | `source/client/src/views.css` | The new styles: the level heading, the tile actions, the sidebar buttons, the delete confirmation and the narrow screen rules. |
| MiniMax Code | `source/client/src/views/FocusView.css` | The styles of the Focus view. |
| MiniMax Code | `source/client/src/views/StatsView.css` | The styles of the statistics view. |
| MiniMax Code | `source/client/src/components/SearchPalette.jsx` | The search layer in plain HTML and CSS: the groups by day, the selected row, the path of each row and the empty answer. |
| MiniMax Code | `source/client/src/components/SearchPalette.css` | The styles of the search layer. |
| MiniMax Code | `source/client/src/components/CardMenu.jsx` | The corner menu of a card with the entries Rename and Delete. Delete only opens the confirmation. |
| MiniMax Code | `source/client/src/components/CardMenu.css` | The styles of the corner menu. |
| MiniMax Code | `source/client/src/components/CardTile.jsx` | The card tile hosts the corner menu, the click on the menu does not open the card, and the title edit registers itself for the search shortcut. |
| MiniMax Code | `source/client/src/components/FolderTile.jsx` | The delete button of a folder, which is hidden while the name is edited, and the registration of the rename for the search shortcut. |
| MiniMax Code | `source/client/src/components/AppShell.jsx` | `shellOverlay` renders the search layer over the whole shell, so the view underneath stays as it is. |
| MiniMax Code | `source/client/src/components/CreateControls.jsx` | The create-card button of the sidebar and the create-folder button of the file view. |
| MiniMax Code | `source/client/src/components/Sidebar.jsx` | The create-card button as the first child of the sidebar, the theme toggle and the search button in the footer. The props of the branch menu were not changed. |
| MiniMax Code | `source/client/src/components/ItemGrid.jsx` | The Chinese scaffold comments were translated into English. The rendering was not changed. |
| MiniMax Code | `source/client/src/components/CardTile.css` | The Chinese scaffold comments were translated into English. The rules were not changed. |
| MiniMax Code | `source/client/src/main.jsx` | The entry point renders `App.jsx` instead of the file view alone. |
| MiniMax Code | `source/client/src/index.css` | The import of `views.css` and the removal of the rule of the deleted `FileToolbar`. |
| MiniMax Code | `source/database/api.sql` | The API layer: seventeen Postgres functions, thirteen of them the endpoints of `source/API.md`, with the validation, the error codes and the recursive count of a delete. |
| MiniMax Code | `source/database/schema.sql` | The column `ord` and the sequence `reviewlab_ord_seq` that carry the insertion order, and the ordering indexes that use them. |
| MiniMax Code | `source/server/policies.sql` | The access rules: the two blanket policies for the `anon` role were removed, the role has no grants on the tables, and it may only execute the API functions. On 20 November 2026 the file was changed again, after the live test found that a policy named `folders_anon_all` had survived: the policies are now looked up and every one of them on the two tables is dropped. |
| MiniMax Code | `source/tests/run.mjs` | The runner of the checks of the functions. It bundles the application with esbuild and replaces the icon package, the Astryx components and the Supabase client with stubs. |
| MiniMax Code | `source/tests/cases.mjs` | The first checks of the pure functions: the rules of the search, the validation of the names, the titles and the bodies, the counters of the statistics, the sentence of the delete confirmation and the calls that the client sends to the API. The file now holds 81 checks. |
| MiniMax Code | `source/tests/stubs/supabase.js` | The stand-in for the Supabase client. It records the calls, so a test can check the name of the function and the arguments that the client sends. |
| MiniMax Code | `source/tests/stubs/hugeicons.js` | The stand-in for the icon package. |
| MiniMax Code | `source/tests/stubs/astryx.js` | The stand-in for the Astryx components. |
| MiniMax Code | `source/client/src/components/CardMenu.jsx` | The corner menu of a card is built on the DropdownMenu of the Astryx design system. The two entries and what they do are written here. The search layer is not built on the design system, because the product specification asks for the search to be written by hand. |
| MiniMax Code | `source/client/src/main.jsx` | The entry point renders `App.jsx` instead of the file view alone, and it loads the stylesheets of the design system. |
| MiniMax Code | `source/client/src/index.css` | The import of `views.css` and the removal of the rule of the deleted `FileToolbar`. |
| MiniMax Code | `source/client/index.html` | The tag that tells a phone how wide the page is, and the icon of the page, so that the browser does not ask for a file that is not there. |
| MiniMax Code | `.gitignore` | `dist` was added, so the build output stays out of the repository. The `docs` rule was changed earlier, so that the product spec is published and the course requirements are not. |

## MiniMax Code, 21 November 2026

The visual pass of the file view and one design mockup.

| Tool | File | Purpose |
|---|---|---|
| MiniMax Code | `docs/articrafts/before-fileview-1440.png`, `docs/articrafts/before-fileview-360.png` | Two screenshots of the running application, taken during the visual pass of 21 November 2026 that the earlier section had left out. They show the file view at a desktop width and at 360px. |
| MiniMax Code | `docs/articrafts/reviewlab-normal-view-mockup.jpg` | A design mockup of the proposed file view. It was generated with the image-generation tool from the hand-drawn sketch of the student, so that the layout could be discussed as a picture. It is a design artefact, not application code, and it is not part of the submitted application. |
| MiniMax Code | `docs/specs/2026-11-21-reviewlab-file-overview-spec.md` | The specification of the new file overview interface: the layout of the ordinary view, the zen mode, the statistics view, the shared card gallery, the card flip, the mastery dial and its geometry, the dock, the data change and the routes. It records the decisions that were taken while the student and the assistant discussed the design. |
| MiniMax Code | `docs/specs/2026-11-12-reviewlab-requirements.md` | The sections on the components and on the assessment table were rewritten on 21 November 2026, because the course now accepts AI generated code and no longer requires a part of the application to be written by hand. The other sections were not changed. |
| MiniMax Code | `source/client/src/components/CardMenu.jsx` | The comment that explained why the search layer is not built on the design system. It named the rule that was removed from the specification, so it was rewritten to give the technical reason instead. The code of the component was not changed. |
| MiniMax Code | `source/database/schema.sql` | The column `favorite` on the cards table, so a card can be marked as a favourite apart from its mastery. |
| MiniMax Code | `source/database/api.sql` | The field `favorite` in the answer of every function that returns cards, and the new function `api_set_favorite`, which is written like `api_set_mastery`. |
| MiniMax Code | `source/database/migrations/20261122_add_favorite.sql` | A migration that adds the column, replaces the card functions and grants the new function. It can be run more than once. It was applied to the live project on 22 November 2026. |
| MiniMax Code | `source/server/policies.sql` | The grant of `api_set_favorite` to the anon role, in the same block as the grants of the other functions. |
| MiniMax Code | `source/client/src/api.js` | The wrapper `apiSetFavorite` around the new database function. |
| MiniMax Code | `source/client/src/views/fileActions.js` | The write `setFavorite`, next to `setMastery`, with the same shape and the same error handling. |
| MiniMax Code | `source/API.md` | The endpoint `api_set_favorite` in the endpoint table, its description, and the note that the answer of a card carries the field `favorite`. |
| MiniMax Code | `source/tests/cases.mjs` | The import of the renamed view file. The view Focus is now called the zen mode, so the path changed. |

## Grok, 30 November 2026

The architecture specification of 30 November 2026, then the favourites filter on the ordinary view. The data-layer cache, the design-system token sweep and the submission documents are not finished in this pass.

| Tool | File | Purpose |
|---|---|---|
| Grok | `source/client/src/views/routes.js` | The only place that builds a folder, zen or statistics address. |
| Grok | `source/client/src/views/validation.js` | The title, body and folder-name checks, and the one sentence for a draft. The limits match the database. |
| Grok | `source/client/src/views/treeHelpers.js` | One copy of body merging, folder chains, card order, plural words and error sentences. |
| Grok | `source/client/src/views/levelState.js` | Which card comes next after a removal, and which local marks the server has already confirmed. |
| Grok | `source/client/src/views/useLevel.js` | Reads one level, keeps local marks, and follows the card in the address. |
| Grok | `source/client/src/views/useCardEditor.js` | The draft, the face, the unsaved question and the save of one card. |
| Grok | `source/client/src/views/useLevelTitle.js` | Renaming the current level from the top bar. |
| Grok | `source/client/src/views/useCreateItem.js` | Creating a card or a folder in the current level. |
| Grok | `source/client/src/views/useTreePanel.js` | Opening and closing the file-tree panel. |
| Grok | `source/client/src/views/FileView.jsx` | The ordinary view after the split. It lays out the level, the favourites filter and the dialogs. |
| Grok | `source/client/src/components/CreateMenu.jsx` | The create menu of the dock. |
| Grok | `source/client/src/components/NewFolderDialog.jsx` | The small window that asks for a folder name. |
| Grok | `source/client/src/components/UnsavedDialog.jsx` | The question shown when a card still has unsaved edits. |
| Grok | `source/client/src/components/FileTree.jsx` | Double-click rename, a star on a favourite card, and the count of favourites. |
| Grok | `source/client/src/components/ArcGallery.jsx` | The deck only. The unused zoom and the arc layout were removed. |
| Grok | `source/client/src/App.jsx` | The tree is read once and passed to the three views. |
| Grok | `source/client/src/views/ZenView.jsx` | The zen mode reads the shared tree. `newCardFocus` and `itemKind` were renamed. |
| Grok | `source/client/src/views/StatsView.jsx` | The statistics view reads the shared tree. |
| Grok | `source/tests/cases.mjs` | The checks for order, routes, error sentences and CSS class names. The old arc checks were removed. |
| Grok | `source/tests/run.mjs` | The test bundle can read `schema.sql` so the client limits can be compared with the database. |
| Grok | `ai-use.md` | This record. |
| Grok | `source/client/src/dataStore.js` | The one cache for the root, each level and the tree, and the single-field card write. |
| Grok | `source/client/src/api.js` | Network failures stay a network error, and `errorText` lives next to `callApi`. |
| Grok | `source/database/api.sql` | A level read includes the card body. `api_get_card` is dropped. |
| Grok | `source/database/migrations/20261130_drop_api_get_card.sql` | The same drop, for a database that only runs migrations. |
| Grok | `source/server/policies.sql` | The grant for `api_get_card` is removed. |
| Grok | `source/API.md` | The endpoint table no longer lists `api_get_card`. A level card includes `body`. |
| Grok | `source/TEST-PLAN.md` | The `api_get_card` check is removed. The endpoint count is thirteen. |
| Grok | `source/client/src/overlayStack.js` | The overlay stack and the focus trap that the five modals share. |
| Grok | `source/client/src/components/Overlay.jsx` | One modal shape: scrim, panel, initial focus, inert background. |
| Grok | `source/client/src/components/SearchPalette.jsx` | The search layer on the shared overlay, with the listbox semantics. |
| Grok | `source/client/src/components/FileTree.jsx` | The panel on the shared overlay. The delete button is gone from the statistics view. |
| Grok | `source/client/src/components/NewFolderDialog.jsx` | The dialog on the shared overlay. |
| Grok | `source/client/src/components/UnsavedDialog.jsx` | The dialog on the shared overlay. Focus starts on Save, or on Cancel when Save is disabled. |
| Grok | `source/client/src/views/searchActions.js` | The rows of the tree and the flattening of the groups move here. |
| Grok | `source/client/src/views/StatsView.jsx` | The level comes from the store. The file tree panel opens from the top bar. The rows move with the arrow keys. |
| Grok | `source/client/src/views/useCardEditor.js` | The open editor registers its save with the search shortcut. |
| Grok | `source/client/src/views.css` | The warm-paper tokens, the state classes, the overlay scrims and the motion tokens. |
| Grok | `README.md` | The eight required sections, the two extra sections and the known limitations. |

## MiniMax Code, 30 November 2026

The specifications written for the next round of work. No application code
was changed in this round; these documents describe the target state and are
handed to another round of work to implement.

| Tool | File | Purpose |
|---|---|---|
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-design-system-spec.md` | The visual foundation: the warm-paper token set, the surface levels, the type scale, the card-thickness rules, the motion tokens, the layer scale, focus and target sizes. It also rules that the later "Moss prototype" layer is dropped and that the 24 tokens it alone defines are backfilled first. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-data-layer-spec.md` | One read entry and one cache for a level, one shape of optimistic write, the error contract, the races, and the table of symbols to keep or delete. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-architecture-spec.md` | The dead code list and what happens to each item, the split of `FileView.jsx` into hooks and pure modules, the shared helper modules, the decision on where each piece of state lives, and the order of the commits. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-file-view-spec.md` | The ordinary view: the four areas, the top bar, the sliding file-tree panel, the wheel, the ring, the main card, the dock, and the layout at each width from 360px up. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-zen-mode-spec.md` | The zen mode: the three card gestures, the drag rules, the silent refresh, the address rules, and the removal of the zoom and arc code that the product does not use. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-stats-view-spec.md` | The statistics view: the ring geometry shared with the ordinary view, the three counts, the two lists, and the layout at each width. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-favorites-spec.md` | The favourites: the answer to the three open questions of the file-overview specification, the two places that mark a card and the one place that filters, and the empty state. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-search-and-overlays-spec.md` | The search layer and the five overlays: the search rules, the shared focus trap, the table of key to behaviour, and the fix for the save-before-search rule. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-interaction-spec.md` | The keyboard, the focus contract, the screen reader semantics, the touch targets, and the whole new-user path walked through at 360px. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-submission-spec.md` | The submission: the chapters of `README.md` and of the report, the gaps in `ai-use.md`, the test plan to be walked again, the deployment configuration, and the access-rule grants. |

## Antigravity (Gemini), 6 December 2026

Three-batch UI/UX, interaction physics, accessibility, and CSS consolidation pass.

| Tool | File | Purpose |
|---|---|---|
| Antigravity (Gemini) | `source/package.json`, `source/client/src/main.jsx`, `source/tests/run.mjs` | Removed unused `@astryxdesign/core`, `@astryxdesign/theme-neutral`, and `@stylexjs/stylex` dependencies, imports, and `source/tests/stubs/astryx.js`. |
| Antigravity (Gemini) | `source/client/src/App.jsx` | Unwrapped the Astryx `<Theme>` wrapper, added warm-paper loading skeleton and `online`/`offline` status banner. |
| Antigravity (Gemini) | `source/client/src/components/TopBar.jsx`, `TopBar.css` | Extracted shared top bar across `FileView` and `StatsView` with explicit rename trigger, uniform sizing, and `tabular-nums` counts. |
| Antigravity (Gemini) | `source/client/src/views.css`, `index.css`, `FileView.css`, `StatsView.css`, `ZenView.css`, `ArcGallery.css`, `CardWheel.css`, `Dock.css`, `EditBoard.css`, `FavoritesRail.css`, `MasteryDial.css`, `MasteryMarks.css`, `SearchPalette.css`, `FileTree.css` | Consolidated stacked override blocks into single sheets, removed leftover Moss shadows, corrected typography/color hierarchy (`--rl-ink` headings, `--rl-favorite` stars, left-aligned back body), added `:active` feedback, skeleton/offline styles, and 44px touch targets. |
| Antigravity (Gemini) | `source/client/src/components/react-bits/FlipCard.jsx` | Skipped pointer capture and hover lift when `draggable={false}` and `flipOnClick={false}` so `ArcGallery` owns pointer gestures cleanly. |
| Antigravity (Gemini) | `source/client/src/components/ArcGallery.jsx` | Replaced `createPortal` drag with motion-value springs, exclusive pointer capture, touch/mouse slop, vertical scroll disambiguation, natural drag direction (`dragStepDirection`), deck virtualization, zero-reflow `FittedCopy`, and color-blind safe mastery status icons. |
| Antigravity (Gemini) | `source/client/src/components/CardWheel.jsx` | Added pointer capture cleanup, 0.62-row drag hysteresis deadzone, momentum projection on release, and removed dynamic blur. |
| Antigravity (Gemini) | `source/client/src/views/useCardEditor.js`, `EditBoard.jsx` | Replaced `SpecularButton` with `.edit-board__save`, added `Ctrl+B`/`Ctrl+I`/`Ctrl+Shift+L` formatting shortcuts, `sessionStorage` draft recovery, and diff-aware saving. |
| Antigravity (Gemini) | `source/client/src/components/CreateMenu.jsx` | Hosted `CreateMenu` inside `Overlay` with `Esc` handling, focus trap, and arrow-key navigation. |
| Antigravity (Gemini) | `source/client/src/components/Dock.jsx`, `MasteryDial.jsx`, `FavoritesRail.jsx`, `MasteryMarks.jsx` | Added favorite star fill & tooltips, `Statistics ›` affordance and filter hint on the dial, `Zen` micro-label, card progress counter, and prev/next buttons. |
| Antigravity (Gemini) | `source/client/src/views/FileView.jsx`, `ZenView.jsx` | Added `dragEnabled={!editor.editing}`, tuned Dock scroll hysteresis, `1`/`m` and `2`/`u` mastery shortcuts, `aria-live="polite"` announcements, and overlay-guarded `Escape` in Zen mode. |
| Antigravity (Gemini) | `source/client/src/views/searchActions.js`, `SearchPalette.jsx` | Added `highlightParts` and `bodySnippet` match excerpts, plus `tabIndex={-1}` on options for `combobox` focus semantics. |
| Antigravity (Gemini) | `source/client/src/components/FileTree.jsx` | Removed 220ms folder click delay, added collapsible folders (`visibleTreeRows`), explicit rename buttons, and auto-scroll to active card. |
| Antigravity (Gemini) | `source/tests/cases.mjs` | Added checks `G.2`, `S.17`, and `U.11` (69 checks total). |
| Antigravity (Gemini) | `source/client/index.html`, `source/client/src/components/EmptyCardMark.jsx` | Added three-voice Google Fonts (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`) and minimalist empty index-card line illustration. |
| Antigravity (Gemini) | `source/client/src/views.css`, `TopBar.css`, `CardWheel.css`, `FavoritesRail.css`, `Dock.css`, `EditBoard.css`, `FileTree.css`, `MasteryDial.css`, `MasteryMarks.css`, `SearchPalette.css`, `StatsView.css`, `ZenView.css`, `ArcGallery.css`, `ArcGallery.jsx`, `FileView.jsx`, `StatsView.jsx` | Warm Paper art-direction refinement: three-voice editorial typography, subtle SVG desk paper grain, distinct front/back index-card anatomy with ruled answer header and flip micro-hint, receding peripheral chrome, paper-crisp spring damping, and lifted drag shadows. |
| Antigravity (Gemini) | `README.md`, `ai-use.md` | Updated third-party asset removals, Google Fonts attribution, and verification records. |

## Antigravity (Gemini), 7 December 2026

Material Design 3 pill formatting toolbar and underline/strikethrough/ordered-list support in `EditBoard`.

| Tool | File | Purpose |
|---|---|---|
| Antigravity (Gemini) | `source/client/src/views/editFormatting.js` | Pure formatting helpers (`toggleWrap`, `toggleBulletList`, `toggleNumberedList`, `clearFormatting`, `detectActiveMarks`). |
| Antigravity (Gemini) | `source/client/src/components/EditBoard.jsx`, `EditBoard.css` | Material Design 3 pill toolbar (`.md-toolbar`) with Hugeicons, active tonal shape morphing, keyboard shortcuts (`Ctrl+U`, `Ctrl+Shift+X`, `Ctrl+Shift+O`, `Ctrl+\`), and roving arrow navigation. |
| Antigravity (Gemini) | `source/client/src/views/cardBody.jsx`, `StatsView.jsx`, `ArcGallery.css` | Added `__underline__`, `~~strikethrough~~`, and numbered `<ol>` rendering, preview stripping, and typography styles. |
| Antigravity (Gemini) | `source/tests/cases.mjs`, `ai-use.md` | Added checks `E.2` and `E.3` (71 checks total) and updated verification record. |
| Antigravity (Gemini) | `source/vercel.json`, `.gitignore`, `README.md` | Added Vercel SPA build/rewrite config for `Root Directory: source`, ignored `.vercel`, and recorded live deployment URL `https://review-lab-nine.vercel.app`. |
| Antigravity (Gemini) | `source/client/src/components/ArcGallery.jsx`, `ArcGallery.css`, `views.css` | Enlarged card dimensions across viewports (with responsive `360px` clamping), removed dynamic font-size shrinking (`ScrollableCopy`), and added warm-paper card-matched scrollbars with scrollbar-track pointer exclusion. |
| Antigravity (Gemini) | `source/client/src/components/MasteryMarks.jsx`, `MasteryMarks.css`, `source/client/src/views/FileView.css`, `ZenView.jsx` | Scaled and aligned the four bottom card action buttons, updated desktop/mobile stage offsets and center heights, and synchronized narrow `ZenView` mark dimensions (`zenSizeFor`). |
| Antigravity (Gemini) | `source/tests/cases.mjs`, `ai-use.md` | Added check `C.6` for `rowSizeFor` viewport bounds (72 checks total) and updated the verification record. |

## MiniMax Code, 7 December 2026

The review pass. A UX review of the statistics view found three gaps: there was
no way to start a new round, the zen mode never said that a pass was over, and
the statistics view was a dead end. This round closes those three gaps on the
branch `feature/review-pass`. No round history is stored; the statistics still
count the cards as they are now.

| Tool | File | Purpose |
|---|---|---|
| MiniMax Code | `source/database/api.sql` | The function `api_clear_level_marks(p_folder)`, which sets the marked cards of one level back to unmarked and returns how many cards it cleared. |
| MiniMax Code | `source/server/policies.sql` | The grant of `api_clear_level_marks` to the anon role. |
| MiniMax Code | `source/database/migrations/20261207_add_clear_level_marks.sql` | New file. The same function and its grant, for a database that is already live. |
| MiniMax Code | `source/API.md` | Endpoint 14 in the table, its description, the count of functions (18) and the note about the new migration. |
| MiniMax Code | `source/client/src/views/fileActions.js` | `clearLevelMarks` and the sentence `clearMarksText` of the confirmation. |
| MiniMax Code | `source/client/src/dataStore.js` | `clearMarks`, which drops the pending marks of the level and reads the level again. |
| MiniMax Code | `source/client/src/views/reviewPass.js` | New file. The pure functions of a pass: `passIsClosed`, `passSummaryText`, `firstCardWithMastery`. |
| MiniMax Code | `source/client/src/views/StatsView.jsx` | `unmarkedCount`, the unmarked line, the `Mastery share` caption, the actions that start a review, and the confirmation that clears the marks of the level. |
| MiniMax Code | `source/client/src/views/StatsView.css` | The unmarked line and the action buttons. |
| MiniMax Code | `source/client/src/components/MasteryDial.jsx`, `MasteryDial.css` | The optional `caption` under the ring, and a sentence for screen readers that carries the two numbers in words. |
| MiniMax Code | `source/client/src/views/ZenView.jsx`, `ZenView.css` | The pass: the cards that were seen, the dialog that appears when the pass closes, and the three actions in it. |
| MiniMax Code | `source/tests/cases.mjs` | Seven checks: `U.12`, `P.1`, `P.2`, `P.3`, `A.11`, `U.13` and `V.7`. |
| MiniMax Code | `docs/specs/2026-11-12-reviewlab-requirements.md` | Section 10, the revision of 7 December 2026: what a pass is, the dialog at the end of a pass, the entries that start a review, and clearing the marks of a level. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-stats-view-spec.md` | The revision of 7 December 2026: the action area, the unmarked line, the caption, the screen reader sentence, the confirmation, and the two "not done" items that were amended. |
| MiniMax Code | `docs/specs/2026-11-30-reviewlab-zen-mode-spec.md` | The revision of 7 December 2026: the end of a pass, the exception to D2, the position indicator that is now allowed, and what is still not done. |
| MiniMax Code | `ai-use.md` | This record. |
| Antigravity (Gemini) | `source/client/src/views/ZenView.jsx`, `ZenView.css` | Code review fix on `feature/review-pass`: exported `resolveInitialIndex`, replaced effect-based index initialization with visit-derived index to eliminate 1-frame `seenRef` false positives and `itemId` snap-back after navigating from stats, and added primary hover feedback. |
| Antigravity (Gemini) | `source/client/src/dataStore.js`, `source/client/src/views/StatsView.jsx`, `StatsView.css`, `views.css` | Bumped `fieldSeq` inside `clearMarks` to guard against stale in-flight mastery writes, closed/reset the clear confirmation on folder switch, added `.confirm-dialog__error` danger styling, and refined action button hover states. |
| Antigravity (Gemini) | `source/tests/cases.mjs`, `ai-use.md` | Added check `P.4` for `resolveInitialIndex` (80 checks total) and updated the verification record. |

## MiniMax Code, 9 December 2026

The wrap-up before the report. The walkthrough of section 13 of the test plan
found two defects, so this round changed application code as well: one fix in
the keyboard handling and one in a style sheet.

| Tool | File | Purpose |
|---|---|---|
| MiniMax Code | `source/database/migrations/20261207_add_clear_level_marks.sql` | Applied to the live Supabase project `byxvejnivrlomobcgztt` through the Management API, and checked with one query afterwards. |
| MiniMax Code | `README.md` | The endpoint count (fourteen) and the function count (18), the migration for a database that already runs the API, the review pass in the introduction and in the known limitations. |
| MiniMax Code | `source/TEST-PLAN.md` | Rows 7.25 and 7.27 and the list of endpoints now name fourteen endpoints. The results of the sixteen rows of section 13, the rows that complete the table of section 9, and the run of 9 December 2026. |
| MiniMax Code | `source/client/src/overlayStack.js` | `viewOwnsKey`, which tells a view that a key press an overlay already took does not belong to it. |
| MiniMax Code | `source/client/src/views/ZenView.jsx` | The `Esc` handler of the zen mode asks `viewOwnsKey` instead of reading the overlay stack, so the dialog of the end of a pass no longer takes the zen mode with it. |
| MiniMax Code | `source/client/src/views.css` | The buttons of a confirmation are 44px tall at 720px and below, as the design system asks of every control. |
| MiniMax Code | `source/tests/cases.mjs` | Check `O.2` for `viewOwnsKey`. |
| MiniMax Code | `docs/screenshots/` | The eight pictures of the walkthrough of section 13, taken with the browser tool. |
| MiniMax Code | `docs/report/report.tex`, `docs/report/figures/`, `report.pdf` | The report, rewritten in LaTeX. The architecture, component and entity diagrams are drawn with TikZ, the endpoint table carries the fourteen endpoints with their status codes, the testing chapter carries the 81 checks and the walkthrough of section 13, and the appendices carry the user manual, this record and the thirteen pictures. The compiled PDF is `report.pdf` in the repository root. |
| MiniMax Code | `ai-use.md` | The model of this round and of 7 December 2026, the fourteen endpoints in the contract check, the record that the SQL was applied and verified, the report, and this list. |
| Antigravity (Gemini) | `docs/report/figures/`, `docs/report/report.tex`, `report.pdf`, `README.md`, `ai-use.md` | Seeded clean demo data via Supabase RPC, ran live headless Chromium CDP verification on `https://review-lab-nine.vercel.app` (1440/768/360 px overflow, 44 px tap targets, blank-title guard, hard-reload persistence, zero console errors), captured 12 fresh screenshots, overhauled `report.tex` to fix specification/code mismatches and cite all figures/tables/listings cleanly, compiled `report.pdf`, and synced `README.md`. |

## Muse (Meta AI), 18 December 2026

The accounts round, on the branch `feature/auth`. The student asked for
user login whose purpose is workspace isolation: each account sees and
changes only its own folders and cards. The work was done by Muse Spark
(Meta AI) in one session; the student reviewed the branch before merging.
Nothing was applied to the live Supabase project in this round: the
database changes are SQL files only, to be run by the student.

| Tool | File | Purpose |
|---|---|---|
| Muse | `source/database/schema.sql` | `owner_id` on both tables (foreign key to `auth.users`), one root per owner, owner indexes. |
| Muse | `source/database/api.sql` | `api_require_user` (401 for anonymous callers); all fourteen endpoints filter on `owner_id`; `api_get_root` builds a new account's starter tree on first sign-in. |
| Muse | `source/server/policies.sql` | Execute on the endpoints for the `authenticated` role only; the default grant to `public` and the old `anon` grants revoked. |
| Muse | `source/database/migrations/20261218_add_auth.sql` | Upgrade for the existing shared-tree database: adds `owner_id`, claims the existing rows for one named account, makes the column required. |
| Muse | `source/database/seed.sql` | Rewritten for the account model: builds the starter tree for one named account by hand; normally not needed. |
| Muse | `source/client/src/auth.js` | The Supabase Auth wrapper: session, sign in, register, sign out, form checks and error sentences. |
| Muse | `source/client/src/views/AuthView.jsx`, `source/client/src/views/AuthView.css` | The sign-in and registration page, in the existing warm-paper design tokens. |
| Muse | `source/client/src/App.jsx` | Session gate: the workspace is shown only with a session; account bar with sign out. |
| Muse | `source/client/src/dataStore.js` | `resetDataStore`, so a cached tree is forgotten when the account changes. |
| Muse | `source/tests/cases.mjs`, `source/tests/stubs/supabase.js` | Checks AU.1 to AU.6 and the auth stub they run against. |
| Muse | `README.md`, `source/API.md`, `ai-use.md` | Accounts, test-account and isolation documentation; this record. |

## Antigravity (Gemini), 18 December 2026

Reviewed `feature/auth`, fixed design-system violations and account-switching bugs, synced the live Supabase database, and updated the project documentation and report.

| Tool | File | Purpose |
|---|---|---|
| Antigravity (Gemini) | `source/database/api.sql` | Added `exception when unique_violation` fallback inside `api_get_root()` so concurrent first-time sign-ins resolve cleanly in SQL. |
| Antigravity (Gemini) | `source/client/src/App.jsx` | Lifted `theme` / `toggleTheme` to `App` as single source of truth, reset URL to `/` and keyed `ReviewLab` by user ID on session change, moved sign-out into `TopBar` (omitted in zen mode), and removed the floating `.app-account` bar. |
| Antigravity (Gemini) | `source/client/src/components/TopBar.jsx`, `TopBar.css`, `source/client/src/views/FileView.jsx`, `StatsView.jsx` | Added account email and `Sign out` button (`LogOutIcon`) to `TopBar` with 44 px mobile tap targets, 360 px two-row grid layout, and `prefers-reduced-motion` support. |
| Antigravity (Gemini) | `source/client/src/views/AuthView.jsx`, `AuthView.css` | Added White/Dark theme switch to the sign-in card; fixed input contrast (`--rl-surface-raised`, `--rl-line-strong`), submit text (`--rl-surface`), focus rings, 44 px tap targets, and `prefers-reduced-motion` support; removed `.app-account`. |
| Antigravity (Gemini) | `source/tests/cases.mjs`, `source/tests/stubs/hugeicons.js` | Added checks `AU.7` and `AU.8` and stubbed `LogOutIcon`. |
| Antigravity (Gemini) | `source/TEST-PLAN.md`, `docs/report/report.tex`, `report.pdf`, `ai-use.md` | Applied auth schema/API/policies to live Supabase project `byxvejnivrlomobcgztt` (verified 19 `api_*` functions and live 401 anonymous refusal), recorded Row 14.6, updated `report.tex` and recompiled `report.pdf`. |

## How the code was verified

The specification and the assessment guide ask how the AI written code was
checked. These are the checks that were run.

- The build: `cd source && npx vite build` succeeds with no error.
- The contract: a script compares the fourteen endpoints of `source/API.md` with
  the functions in `source/database/api.sql`, with the grants in
  `source/server/policies.sql` and with every call in the client. The names and
  the arguments match on all four sides.
- The SQL: the three SQL files are parsed with a PostgreSQL parser, and they
  were applied to the live Supabase project with the Supabase CLI on
  20 November 2026. All three files were accepted by the database.
- The API against the live database: the access rules of
  `source/TEST-PLAN.md` section 7, called with the publishable key the way the
  browser does. The table of section 7 carries a result on nineteen of its
  twenty-eight rows, and every one of them answers what the row expects: the
  status codes, the error codes, the limits of the names and of the bodies, the
  count of a delete, the refusal of a direct write to the tables, the grants
  and the policies. The nine rows that write a row were not called, and the
  table says so.
- The functions of the client: `cd source && npm test` runs 72 checks of the
  pure functions, with the Supabase client replaced by a stub that records the
  calls. 72 passed, 0 failed on 7 December 2026. They cover the rules of the
  search (including match highlighting and body snippets), the validation, the
  counters of the statistics, the sentence of the delete confirmation, the
  arguments that the client sends to the API, the order of a level, gesture
  direction rules, collapsible file-tree rows, card formatting helpers, the
  route helpers and the CSS class names.
- The functions of the client on `feature/review-pass`: `cd source && npm test` runs
  80 checks. 80 passed, 0 failed on 7 December 2026. The eight new ones cover the
  count of the unmarked cards, the closing of a pass, the sentence of a pass, the
  first card of a state, the initial zen card index (`P.4`), the call that clears the
  marks, the sentence of that confirmation, and the presence of the new endpoint in
  `api.sql`, in `policies.sql` and in `API.md`.
- The new SQL of `feature/review-pass` was applied to the live database on
  9 December 2026 with `source/database/migrations/20261207_add_clear_level_marks.sql`,
  run through the Supabase Management API with the access token of the Supabase
  CLI. The database answers with 18 `api_%` functions, `api_clear_level_marks`
  is `security definer` with a pinned `search_path`, and the `anon` role may
  execute it. The same query shows that `api_list_level` and `api_list_tree`
  now return `body` and `favorite`, that `cards` has the `favorite` column,
  that row level security is on and that no policy is left on the two tables.
- The application in a browser: on 21 November 2026 the built application was
  served and the path of the test plan was walked through against the live
  database, at the level of the document and of the state of the controls. The
  network log shows that every request went to `/rest/v1/rpc/...` and that
  none went to the tables. The only error in the console was a missing
  `favicon.ico`, and the icon is now drawn in the page itself.
- The picture was looked at. On 22 November 2026 the file view was walked
  through in Chrome with the developer tools open, and the findings were
  written into section 19 of the file-overview specification. On 30 November
  2026 the layout of the ordinary view was checked against the measurements in
  that section and the adjustments specification, and the design-system
  specification was written from the same pass. The round before this one was
  the only one that was left out on purpose.
- The functions of the client on 9 December 2026: `cd source && npm test` runs
  81 checks. 81 passed, 0 failed. The new one is `O.2`, which holds the rule
  that a key press an overlay took does not belong to the view.
- The review pass in a browser: the sixteen rows of section 13 of
  `source/TEST-PLAN.md` were walked through on 9 December 2026 in Chrome
  DevTools, on the dev server against the live database, at 1440 px and again
  at 360 px. Fifteen rows pass. Row 13.15 was not walked through, because the
  function it needs to be missing is applied to the live database. The
  walkthrough found the two defects that this round fixed. The marks of the
  shared tree were put back afterwards, and the database was compared with the
  state before the walkthrough.
- The access rules on 9 December 2026: rows 7.3 to 7.8, 7.16, 7.18 to 7.24,
  7.26, 7.27 and 7.28 of section 7 of `source/TEST-PLAN.md` were called again
  with the publishable key of the running application. Every one of them
  answers what the table expects. The rows that write a row were not called.
- The build after the two fixes: `cd source && npx vite build` succeeds, 6633
  modules, `dist/assets/index-Dse9jgrH.js` 794 kB.
- The report: `docs/report/report.tex` compiles with `pdflatex`, run twice, with
  no error and no overfull box, and the result is `report.pdf` in the repository
  root. Its figures are the five pictures of the views of 30 November 2026 and
  the eight pictures of the walkthrough of section 13.
- The deployment after the push of 9 December 2026: the address serves the
  bundle `assets/index-Dse9jgrH.js`, the same asset name as the local build of
  the same source.

- The accounts polish and live sync round (18 December 2026): `cd source &&
  npm test` runs 89 checks, 89 passed, 0 failed (adding `AU.7` for `AuthView`
  design-system compliance and `AU.8` for `api_get_root` race handling), and
  `cd source && npx vite build` succeeds cleanly. The auth schema,
  `source/database/api.sql` and `source/server/policies.sql` were applied to
  the live Supabase project `byxvejnivrlomobcgztt` via the Supabase CLI,
  verified via SQL (19 `api_%` functions, non-null `owner_id`, `anon` execute
  revoked, `authenticated` execute granted), and verified over HTTP (`POST
  /rest/v1/rpc/api_get_root` with only the publishable key returns `401`
  `permission denied for function api_get_root`). Browser walkthrough rows
  14.1--14.5 and 14.7--14.9 in `source/TEST-PLAN.md` remain `NOT WALKED THROUGH`.

## Third-party code

| Asset | Where | Author | Licence |
|---|---|---|---|
| React Bits: Folder | Removed on 30 November 2026 | David Haz | MIT + Commons Clause. The Folder component was removed after trying it. It had no entry in the application. |
| React Bits: Spotlight Card | Removed on 30 November 2026 | David Haz | MIT + Commons Clause. Spotlight Card was removed after trying it. |
| React Bits: Branched Menu | Removed on 30 November 2026 | David Haz | MIT + Commons Clause. Branched Menu was removed after trying it. |
| React Bits: Shape Grid | Removed on 30 November 2026 | David Haz | MIT + Commons Clause. Shape Grid was removed after trying it. |
| React Bits: Option Wheel | Removed on 30 November 2026 | David Haz | MIT + Commons Clause. Option Wheel was removed after trying it. The card wheel replaced it. |
| React Bits: Flip Card | `source/client/src/components/react-bits/FlipCard.jsx`, `FlipCard.css` | David Haz | MIT + Commons Clause, same terms. |
| React Bits: Comet Dial | `source/client/src/components/react-bits/CometDial.jsx`, `CometDial.css` | David Haz | MIT + Commons Clause, same terms. |
| React Bits: Warm Tooltip | `source/client/src/components/react-bits/WarmTooltip.jsx`, `WarmTooltip.css` | David Haz | MIT + Commons Clause, same terms. |
| React Bits: Specular Button | Removed on 6 December 2026 | David Haz | MIT + Commons Clause. Replaced by a warm-paper Save button in `EditBoard.jsx`. |
| Motion | `node_modules/motion` | Motion | MIT. The animation of the copied components and card gestures. |
| Vite and `@vitejs/plugin-react` | `node_modules` | Vite, React Team | MIT. The build step. |
| Hugeicons | `node_modules/@hugeicons/react`, `@hugeicons/core-free-icons` | Hugeicons | MIT. The free package only, the Pro styles are not used. |
| Astryx | Removed on 6 December 2026 | Meta | MIT. Removed after the card corner menu was retired. |
| StyleX | Removed on 6 December 2026 | Meta | MIT. Removed with Astryx. |
| React, React DOM, React Router | `node_modules` | Meta, Remix Software | MIT |
| Supabase JavaScript client | `node_modules/@supabase/supabase-js` | Supabase | MIT |
| Newsreader, Plus Jakarta Sans, JetBrains Mono | `source/client/index.html` (Google Fonts) | Production Type, Tokotype, JetBrains | SIL Open Font License 1.1 |
