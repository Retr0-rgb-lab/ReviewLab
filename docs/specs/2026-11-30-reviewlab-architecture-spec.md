# ReviewLab 架构与重构规格

状态：2026-11-30 待实现。作者：学生 Huang Haoran（24101322D）。

这份文档只规定代码的形状：死代码怎么处置、`FileView.jsx` 怎么拆、共享工具放在哪、状态归谁、命名怎么统一、这一轮补哪几条测试。它补充 `2026-11-21-reviewlab-file-overview-spec.md`、`2026-11-25-reviewlab-warm-paper-spec.md`、`2026-11-30-reviewlab-file-view-spec.md` 和 `2026-11-30-reviewlab-design-system-spec.md`，不改这几份规格已经定下的视觉、布局、路由形状、掌握状态的含义和收藏的产品决定，也不改数据层（表、约束、SQL 函数、访问规则由 `2026-11-30-reviewlab-data-layer-spec.md` 负责）。

本规格说「代码长什么样」，`2026-11-30-reviewlab-file-view-spec.md` 说「普通视图摆成什么样」。两者分得清：那份规定控件的位置和交互，这份规定文件怎么拆、状态住在哪、名字叫什么。冲突的地方按第 10 节那张表走。

## 0. 读法与基线

### 0.1 这份规格怎么用

照第 9 节的 13 步顺序做，每一步做完都能构建、能过测试。每一步都写明关掉了哪个问题。

### 0.2 基线数字

这些数字是 2026-11-30 16:30（GMT+8）工作区的实测值，是后面验收的对照。

| 项目 | 现在 |
|---|---|
| `source/client/src` 里的 JS/JSX | 38 个文件，11384 行 |
| 其中从 `main.jsx` 出发够不到的文件 | 12 个，4157 行（36.5%） |
| 够得到的 JS/JSX | 7229 行 |
| 同样够不到的 CSS | 8 个文件，941 行 |
| `views/FileView.jsx` | 1417 行；28 个 `useState`、14 个 `useEffect`、1 个 `useLayoutEffect`、12 个 `useRef` |
| `App.jsx` / `views/ZenView.jsx` / `views/StatsView.jsx` / `components/ArcGallery.jsx` | 638 / 376 / 388 / 786 行 |
| 手拼的路由字符串 | `navigate()` 20 处，分布在 4 个文件；另有 `RootRoute` 的 2 处和 `App.jsx` 的 5 个 `useMatch` |
| 别的文件里一次也没提到的导出 | 16 个 |
| 用了但 CSS 里没有定义的类 | 7 个（见 12.3） |
| `source/tests/cases.mjs` | 49 条检查，全绿 |

核对：`cd source && npm test` 输出 `49 passed, 0 failed, 49 checks in total`。

### 0.3 行号与版本

**以符号名为主，行号为辅。** 本规格里的行号对应 0.2 说的那次工作区快照。`source/client/src/views/FileView.jsx`、`views/StatsView.jsx`、`views/ZenView.jsx`、`components/ArcGallery.jsx`、`components/CardTile.jsx`、`components/CardWheel.jsx`、`components/MasteryDial.jsx`、`components/react-bits/CometDial.jsx` 和它们的 CSS 在写这份规格的时候正被另一条工作线改动，所以行号会漂。找东西用符号名：

| 符号 | 位置 |
|---|---|
| `errorText` | `views/FileView.jsx` 的具名导出 |
| `orderLevel` / `rowOrder` | `views/FileView.jsx` 的具名导出 / 私有函数 |
| `neighbourIndex` / `plural` | `views/FileView.jsx` 的私有函数 |
| `cardsWithBodies` / `earliestIndex` / `errorMessage` | `views/ZenView.jsx` 的私有函数 |
| `ancestorChain` / `byCreated` | `views/StatsView.jsx` 的私有函数 |
| `chainAbove` / `searchRows` | `App.jsx` 的私有函数 |
| `createCardInLevel` / `readyFolders` | `App.jsx` 的 `useCallback` / `useState` |
| `openFolder` / `beginFolderRename` / `commitFolderRename` / `onRenameKeyDown` / `onRenameBlur` / `renamingFolderId` / `renameDraft` / `renamingFolder` / `cancelRename` / `folderTimer` | `views/FileView.jsx` 里一整套没有入口的改名逻辑 |
| `countRemoval` / `isCard` / `asImpact` | `views/fileActions.js` 的导出 / 私有函数 |
| `fetchCard` | `views/levelActions.js` 的导出 |
| `newCardFocus` / `itemKind` / `validateTitle` / `validateBody` / `TITLE_LIMIT` / `BODY_LIMIT` | `views/ZenView.jsx` 的导出 |
| `cardLayout` / `offsetOf` / `zoomName` / `zoomValue` / `wrapIndex` / `onZoomChange` / `focusExtra` | `components/ArcGallery.jsx` |

`AGENTS.md` 在 `.gitignore` 的第 3 行，不进 git，也不进提交压缩包。7.4 里对它的改动只是本地整理，不影响交付物。

## 1. 死代码清单与处置

### 1.1 处置的三种，只有三种

- **删除**：从 `main.jsx` 出发够不到，或者同一个文件里没有入口的代码。
- **接线**：功能是规格要的、逻辑写好了、只差一个入口。接进已有的界面，不新开页面。
- **保留**：够得到、或者第三方代码。

每一条处置都要在同一个提交里把 `ai-use.md` 和 `source/tests/cases.mjs` 一起改掉（1.6）。

### 1.2 删除：12 个够不到的文件

从 `main.jsx` 出发走不到的文件，一共 12 个 4157 行。**全部删除，连同它们的 CSS。**

| 文件 | 行数 | CSS | 为什么删 |
|---|---|---|---|
| `components/CardMenu.jsx` | 60 | `CardMenu.css` 69 | 只有死掉的 `CardTile.jsx` 引用它 |
| `components/CardTile.jsx` | 180 | `CardTile.css` 18 | 11-30 规格把卡片格子换成了 `MasteryMarks` + `CardWheel` |
| `components/CreateControls.jsx` | 36 | — | 只有死掉的 `Sidebar.jsx` 引用它 |
| `components/EditPanel.jsx` | 156 | `EditPanel.css` 176 | 编辑板已经换成 `EditBoard.jsx` |
| `components/FolderTile.jsx` | 143 | — | 11-30 规格把左栏的子文件夹列移进了文件树面板 |
| `components/ItemGrid.jsx` | 23 | — | 只有它自己从 `views/FileView.jsx` 导入 `orderLevel`，是反向依赖 |
| `components/Sidebar.jsx` | 48 | — | 11-30 规格把左栏换成文件树面板 |
| `components/react-bits/BranchedMenu.jsx` | 183 | `BranchedMenu.css` 196 | 只有死掉的 `Sidebar.jsx` 引用它 |
| `components/react-bits/Folder.jsx` | 1936 | `Folder.css` 358 | **见 1.3** |
| `components/react-bits/OptionWheel.jsx` | 332 | `OptionWheel.css` 52 | 11-21 §5.2(b) 的弧形轮盘换成了 `components/CardWheel.jsx` |
| `components/react-bits/ShapeGrid.jsx` | 768 | `ShapeGrid.css` 15 | 够不到 |
| `components/react-bits/SpotlightCard.jsx` | 292 | `SpotlightCard.css` 57 | 只有死掉的 `CardTile.jsx` 引用它 |

核对：

```
grep -rn "ItemGrid\|CardMenu\|CardTile\|CreateControls\|EditPanel\|FolderTile\|Sidebar\|BranchedMenu\|react-bits/Folder\|OptionWheel\|ShapeGrid\|SpotlightCard" source/client/src | wc -l
```
结果必须是 0（`source/client/src` 之外只剩 `source/tests/cases.mjs` 和 `ai-use.md` 的改动，12.3 处理）。

### 1.3 `react-bits/Folder.jsx` 的取舍：删

**删。1936 行，一个够不到的三维文件夹组件。**

答辩时这三句话够用：

1. 它在本应用里没有入口。`components/FolderTile.jsx` 是它唯一的引用者，而 `FolderTile.jsx` 自己也没有入口——11-30 规格把左栏的子文件夹列移进了文件树面板，它就成了孤儿。
2. 阅卷的人打开源码，看到一个 1936 行的第三方三维文件夹组件，第一反应是「这是抄来凑行数的」。文件里没有一行注释说明它为什么在，版权表 `ai-use.md` 里却把它列成「用到的第三方组件」。删掉比留着好。
3. 删掉之后代码从 11386 行降到 7229 行，可达代码的比例从 63.5% 变成 100%。一个能讲的数字。

保留它的代价是：要在 `ai-use.md` 里解释「这个 1936 行的组件试用后没有采用」，而一个单人课程项目没有「试用大件再放弃」这个叙事。

同样删掉的第三方文件还有 `OptionWheel.jsx`（332 行，弧形轮盘，被 `CardWheel.jsx` 取代）、`ShapeGrid.jsx`（768 行）、`SpotlightCard.jsx`（292 行）、`BranchedMenu.jsx`（183 行）。`ai-use.md` 的第三方代码表要照 1.6 改。

### 1.4 删除：活文件里的死代码

| 位置 | 符号 | 处置 |
|---|---|---|
| `App.jsx` | `createCardInLevel` | 删除。它从来没被调用。 |
| `App.jsx` | `readyFolders` 和 `onLevelReady` | 删除。两个视图把 `onLevelReady` 一路传到 `App`，`App` 用它维护 `readyFolders`，而 `readyFolders` 只有 `createCardInLevel` 用。删掉 `createCardInLevel` 之后整条链没有消费者，`onLevelReady` 这个 prop 也从三个视图的签名里删掉。 |
| `App.jsx` | `RootRoute` 里的 `fetchLevel` | 保留，它要找根层的第一张卡。 |
| `views/FileView.jsx` | `openFolder`、`beginFolderRename`、`commitFolderRename`、`onRenameKeyDown`、`onRenameBlur`、`renamingFolderId`、`renameDraft`、`renamingFolder`、`cancelRename`、`folderTimer` | **删除**。这是一整套没有入口的文件夹改名逻辑。**改名这个功能本身要留**——11-21 §5.2(a) 要它，入口按第 5 节接到文件树面板。 |
| `views/FileView.jsx` | `localTheme`、`hasThemeSwitch`、`effectiveTheme` | 删除。见 4.1。 |
| `views/levelActions.js` | `fetchCard` | 删除。`api_get_card` 在客户端没有调用者；正文走树读。 |
| `views/fileActions.js` | `countRemoval`、`isCard`、`asImpact` | 删除。`countRemoval` 只有 `source/tests/cases.mjs` 在测，生产路径是 `fetchDeleteImpact` + `removalConfirmText`。`isCard` 和 `asImpact` 只为它服务。 |
| `views/ZenView.jsx` | `localTheme`、`hasThemeToggle` | 删除。见 4.1。 |
| `views/StatsView.jsx` | `localTheme` | 删除。见 4.1。 |
| `components/ArcGallery.jsx` | `onZoomChange`、`focusExtra` 和它们牵出的整段代码 | 删除。见 1.5。 |

核对：

```
grep -rn "createCardInLevel\|readyFolders\|onLevelReady\|countRemoval\|fetchCard\|localTheme" source/client/src | wc -l
```
结果必须是 0。

### 1.5 `ArcGallery.jsx`：删掉够不到的缩放和弧形

**规定**：删掉 `ArcGallery` 里够不到的那一半。

- 删 `onZoomChange` 这个 prop 和它带的两段监听：触控板的 `ctrl+滚轮` 缩放（约 30 行）和双指捏合（约 55 行）。两段都在 `typeof onZoomChange !== 'function'` 时直接返回，而没有调用者传过这个 prop，所以它们从来没有挂过监听。
- 删 `focusExtra` 这个 prop 和它带的 `arc-gallery__face--with-extra`、`arc-gallery__extra` 两处渲染。
- 删 `zoom` 这个 prop、`t` / `tRef` 这两个状态和把 `t` 推向目标的动画。两个调用方都传 `zoom="focused"`，`t` 永远是 1。
- 删 `arrangement` 这个 prop 和 `cardLayout`、`offsetOf` 两个函数。两个调用方都传 `arrangement="deck"`，`layouts` 走的是 `deckPlace`，`cardLayout` 这条弧形分支永远不画。
- 保留 `wrapIndex`：它被 `stepCard` 用着，方向键换卡和拖拽换卡都走它。
- 保留 `rowSizeFor`：两个视图都用它算牌面大小。
- 键盘的 `Enter` 现在只有一种结果：翻面。删掉 `tRef.current < 0.5` 那个分支。

**为什么这么定**：11-21 §4.1 写了「两个缩放档」，但 overview 档（全景弧形）从上线起就没有入口——两个视图都传 `zoom="focused"`。这是 D2 说的「够不到的『全景弧形 / 双指缩放』功能删除为死代码」。

**注意**：`ArcGallery` 里拖拽松手的方向判断（`stepCard(forward ? 1 : -1)`，拖向左就上一张）和 D1「任意方向松手 = 下一张」不一致。**本规格不动它**，D1 由禅模式规格负责；两处冲突时以 D1 为准。

核对：

```
grep -rn "onZoomChange\|focusExtra\|cardLayout\|offsetOf\|zoomName\|arrangement=" source/client/src | wc -l
```
结果必须是 0。

### 1.6 删除之后要一起改的三样东西

**规定**：每删一批代码，同一个提交里改这三样。

1. **`ai-use.md`**。被删掉的文件原来都有一行「谁写的、为什么」。改成「试用后移除」：写清工具、文件、用途，以及「这个组件在本应用里没有入口，2026-11-30 移除」。第三方代码表里 `React Bits: Folder`、`Spotlight Card`、`Branched Menu`、`Shape Grid` 四行改成「试用后移除」，并写明移除日期。`ai-use.md` 现在的「How the code was verified」一节写着 `npm test` 跑 36 条检查，这个数字要跟着改（第 12 步和第 13 步）。
2. **`source/tests/cases.mjs`**。删掉对被删文件的导入：`cardMenuActions`（来自 `CardMenu.jsx`）。`U.9` 那条检查（「卡片菜单有 Rename 和 Delete」）整条删掉——菜单组件没有了，这条检查测的是不存在的功能。
3. **`source/client/dist/`**。这个目录是 2026-11-22 的旧构建产物（`index.html` 和 `assets/` 里的两个文件）。它在 `.gitignore` 的第 2 行，所以没进 git，**但会被打进提交压缩包**。提交前删掉整个目录。

核对：

```
grep -n "cardMenuActions" source/tests/cases.mjs | wc -l      # 0
grep -n "试用后移除\|removed after trying" ai-use.md | wc -l    # ≥ 5
test ! -d source/client/dist && echo "dist gone"
```

## 2. `FileView.jsx` 的拆分

### 2.1 拆分后的形状

**规定**：`FileView.jsx` 从 1417 行降到 **560 行以内**，`useState` 从 28 个降到 **10 个以内**。它只做三件事：把数据交给子组件、把用户的动作交给 hook、画布局。

拆出来的东西分三类：

- **纯函数模块**（4 个）：没有 React，能被 `source/tests/cases.mjs` 直接测。
- **hook**（5 个）：一个 hook 管一件会变的事。
- **组件**（3 个）：只画，不取数。

### 2.2 新建的文件

| 新文件 | 放什么 | 谁用 |
|---|---|---|
| `views/validation.js` | 长度上限和标题/正文/名字的校验 | `FileView`、`ZenView`、`fileActions.js` |
| `views/treeHelpers.js` | `mergeBodies`、`folderChain`、`ancestorChain`、`orderLevel`、`plural`、`errorText` | 三个视图 + `App.jsx` + `fileActions.js` |
| `views/routes.js` | 地址的拼法和 6 个路由模式 | `App.jsx`、三个视图 |
| `views/levelState.js` | `fallbackIndex`、`neighbourIndex`、`reconcileOverrides`、`applyOverrides` | `views/useLevel.js` |
| `views/useLevel.js` | 这一层的读取、覆盖值、地址和当前卡的同步、一个 `reload()` | `FileView` |
| `views/useCardEditor.js` | 编辑板的状态机：草稿、正反面、错误、未保存、保存 | `FileView` |
| `views/useLevelTitle.js` | 顶栏层名的改名 | `FileView` |
| `views/useCreateItem.js` | 新建卡片、新建文件夹 | `FileView` |
| `views/useTreePanel.js` | 文件树面板的开合、离开的延时、单击/双击的计时器 | `FileView` |
| `components/NewFolderDialog.jsx` | 「新建文件夹」那个小窗口 | `FileView` |
| `components/UnsavedDialog.jsx` | 「保存改动吗」那个小窗口 | `FileView` |
| `components/CreateMenu.jsx` | Dock 的「创建」菜单 | `FileView` |

不新建 `views/useDockVisibility.js`：Dock 的滚动显隐（25 行）和左栏高度的测量（20 行）是普通视图自己的版面，留在 `FileView.jsx` 里更短。

### 2.3 搬哪些行

行号是 0.3 说的那次快照。以符号名定位。

| 现在在哪 | 搬到哪 | 改成什么 |
|---|---|---|
| `views/FileView.jsx` 的 `errorText`（第 34-50 行） | `views/treeHelpers.js` | 签名不变 |
| `views/FileView.jsx` 的 `orderLevel`、`rowOrder`（第 52-73 行） | `views/treeHelpers.js` | `orderLevel(cards)` 改成只收一个数组 |
| `views/FileView.jsx` 的 `neighbourIndex`（第 75-86 行） | `views/levelState.js` | `neighbourIndex(nextIds, previousIds, position, step)` |
| `views/FileView.jsx` 的 `plural`（第 88-90 行） | `views/treeHelpers.js` | 签名不变 |
| `views/FileView.jsx` 的 `bodyById` + `cardsWithBody` 两个 `useMemo`（第 309-322 行） | `FileView.jsx` 里换成一行 `mergeBodies(cards, tree.cards)` | — |
| `views/FileView.jsx` 的取层 `useEffect`（第 168-261 行） | `views/useLevel.js` | 里面的对账逻辑挪到 `views/levelState.js` |
| `views/FileView.jsx` 的地址同步 `useEffect`（第 326-372 行） | `views/useLevel.js` | 行为不变 |
| `views/FileView.jsx` 的 `pendingEditId` 清理（第 374-378 行） | `views/useLevel.js` | — |
| `views/FileView.jsx` 的 `breadcrumb` `useMemo`（第 380-396 行） | `FileView.jsx` 里换成 `folderChain(tree.folders, folder.id)` | — |
| `views/FileView.jsx` 的 `codePoints`、`editBaseline`、`editProblem`、`editDirty`、`editCanSave`（第 498-543 行） | `views/validation.js` + `views/useCardEditor.js` | `codePoints` 进 `validation.js`，其余进 hook |
| `views/FileView.jsx` 的编辑板生命周期（第 545-554 行）、草稿同步（第 590-602 行）、键盘（第 604-643 行）、`commitEdit`（第 645-674 行）、`finishClose`、`switchCard`、`askOrRun`、`confirmUnsaved`、`beginEdit`、`saveCard` | `views/useCardEditor.js` | — |
| `views/FileView.jsx` 的 `beginTitleRename`、`commitLevelTitle`、`onTitleKeyDown`、`onTitleBlur`（第 739-802 行） | `views/useLevelTitle.js` | — |
| `views/FileView.jsx` 的 `handleCreateCard`、`beginCreateFolder`、`commitCreateFolder`（第 882-942 行） | `views/useCreateItem.js` | — |
| `views/FileView.jsx` 的 `treeOpen`、`treeOn`、`deckSize`、`openTree`、`closeTree` 和两个 `useEffect`（第 973-1015 行） | `views/useTreePanel.js` | `deckSize` 留在 `FileView`（它给牌面算大小） |
| `views/FileView.jsx` 那个用 `document.querySelector('.file-view--panel')` 找页面根、再逐个设 `child.inert` 的 `useEffect`（第 990-1004 行） | 删掉，不搬 | 改用 React 的 `inert` 属性：`2026-11-30-reviewlab-file-view-spec.md` §4.6 已经定了。本规格只补一句：那串 `document.querySelector` 是全仓库唯一一处绕过 React 的 DOM 操作，删干净 |
| `views/FileView.jsx` 的「新建文件夹」窗口（第 1294-1350 行） | `components/NewFolderDialog.jsx` | 只收 props，不取数 |
| `views/FileView.jsx` 的「保存改动吗」窗口（第 1352-1384 行） | `components/UnsavedDialog.jsx` | — |
| `views/FileView.jsx` 的「创建」菜单（第 1270-1292 行） | `components/CreateMenu.jsx` | — |
| `views/ZenView.jsx` 的 `cardsWithBodies`（第 75-87 行） | `views/treeHelpers.js` 的 `mergeBodies` | — |
| `views/ZenView.jsx` 的 `earliestIndex`（第 89-106 行） | `views/treeHelpers.js` 的 `orderLevel` | `orderLevel(cards)[0]` 就是最早的那张 |
| `views/ZenView.jsx` 的 `errorMessage`（第 108-118 行） | `views/treeHelpers.js` 的 `errorText` | — |
| `views/ZenView.jsx` 的 `validateTitle`、`validateBody`、`TITLE_LIMIT`、`BODY_LIMIT`（第 24-60 行） | `views/validation.js` | — |
| `views/ZenView.jsx` 的 `newCardFocus`、`itemKind` | 改名，见 7.4 | — |
| `views/StatsView.jsx` 的 `ancestorChain`（第 75-92 行） | `views/treeHelpers.js` 的 `folderChain` + `ancestorChain` | — |
| `views/StatsView.jsx` 的 `byCreated`（第 40-46 行） | `views/treeHelpers.js` 的 `orderLevel` | — |
| `views/StatsView.jsx` 的 `bodyById` + 内联的 `levelCards` 映射（第 153-166 行） | `views/treeHelpers.js` 的 `mergeBodies` | — |
| `App.jsx` 的 `chainAbove`（第 81-93 行） | `views/treeHelpers.js` 的 `folderChain` | — |
| `App.jsx` 的 `errorText` 的导入（第 28 行） | `views/treeHelpers.js` | **方向反过来**：`App` 不再从视图导入工具 |
| `views/fileActions.js` 的 `validateName`（第 6-26 行） | `views/validation.js` | `fileActions.js` 内部导入它 |
| `views/fileActions.js` 的 `plural`（第 220-222 行） | `views/treeHelpers.js` | — |

### 2.4 搬完之后的 `FileView.jsx` 长什么样

**规定**：`FileView.jsx` 的组件体只做这三件事。

1. 调 hook 拿数据和动作：`const level = useLevel({ folderId, itemId, dataVersion, tree })`、`const editor = useCardEditor({...})`、`const title = useLevelTitle({...})`、`const creator = useCreateItem({...})`、`const panel = useTreePanel()`。
2. 算派生值：`orderedCards`、`active`、`masteredCount`、`unmasteredCount`、`favoriteCount`、`visibleCards`、`breadcrumb`。
3. 画：顶栏、左栏、牌面区、右栏、Dock 和三个对话框。

JSX 里的每个区域都要能一眼说出它是什么：

- 顶栏 = 侧栏按钮 + 层名 + 面包屑 + 计数 + 搜索 + 主题。
- 左栏 = `CardWheel` + `MasteryDial`。
- 中间 = `ArcGallery`。
- 右栏 = `FavoritesRail`。
- 底下 = `Dock`。
- 浮层 = `NewFolderDialog`、`UnsavedDialog`、`CreateMenu`、`FileTree`。

`FileView.jsx` 里**不允许**再出现：路由字符串（用 `routes.js`）、长度数字 120 / 4000（用 `validation.js`）、正文合并的 `Map`（用 `treeHelpers.js`）、`navigate(` 后面手写的 `/folder/`。

核对：

```
grep -n "navigate(\|120\|4000\|bodyById\|new Map()" source/client/src/views/FileView.jsx
```
结果必须只有 `120` 和 `4000` 出现在注释里（说明这两个数字搬到了哪里）。

## 3. 共享工具模块

### 3.1 `views/validation.js`

**规定**：新建 `source/client/src/views/validation.js`，只放纯函数，导出下面这些，一个不多。

```js
// The limits of the client. They are the same numbers as the CHECK
// constraints of source/database/schema.sql.
export const TITLE_LIMIT = 120
export const BODY_LIMIT = 4000
export const NAME_LIMIT = 120

// The length of a text in code points, not in units of UTF-16.
export function codePoints(value) -> number

// A folder name. Trimmed, not empty, at most 120 code points.
// { ok: true, name } | { ok: false, error }
export function validateName(raw) -> { ok: boolean, name?: string, error?: string }

// A card title. Trimmed, not empty, at most 120 code points.
// { ok: true, value } | { ok: false, error }
export function validateTitle(raw) -> { ok: boolean, value?: string, error?: string }

// A card body. May be empty, trimmed, at most 4000 code points.
// { ok: true, value } | { ok: false, error }
export function validateBody(raw) -> { ok: boolean, value?: string, error?: string }

// The one sentence that says what is wrong with a draft, or '' when it is fine.
// A draft is { title, body }. The title is required and at most 120 code
// points, the body may be empty and is at most 4000.
export function draftProblem(draft) -> string
```

**规定**：`draftProblem` 是编辑器唯一的判断入口。`FileView` 和 `useCardEditor` 都不再自己比较 `120` 和 `4000`。

**规定**：`views/ZenView.jsx` 不再导出 `TITLE_LIMIT`、`BODY_LIMIT`、`validateTitle`、`validateBody`；`views/fileActions.js` 不再导出 `validateName`。这三样都从 `views/validation.js` 来。

### 3.2 `views/treeHelpers.js`

**规定**：新建 `source/client/src/views/treeHelpers.js`，只放纯函数，导出下面这些。

```js
// The cards of a level with the body of every one of them.
//
// The level read (api_list_level) does not carry the body of a card, so the
// tree read (api_list_tree) is the only source of it. A card that is in the
// level but not in the tree keeps an empty body. The favorite flag comes from
// the level and is normalised to a boolean.
export function mergeBodies(cards, treeCards) -> Array<card>

// The chain of the folder with this id and the folders above it, from the
// outermost folder down to the folder itself.
//
// A parent that points back into the chain stops the walk, so a cycle in
// parent_id cannot hang the browser.
export function folderChain(folders, folderId) -> Array<folder>

// The folders above a folder, from the outermost folder down to its parent.
// The folder itself is not in the answer.
export function ancestorChain(folders, folder) -> Array<folder>

// The order of a level: the oldest card first. Cards that were written in the
// same instant keep the order of their sequence number, and cards without a
// usable time keep the order they came in.
export function orderLevel(cards) -> Array<card>

// "1 card", "3 cards".
export function plural(count, noun) -> string

// The sentence of a failed call. The API reports the reason; the fallback is
// used when there is none.
export function errorText(error, fallback = 'Something went wrong.') -> string
```

**规定**：时间一律用 `new Date(value).getTime()` 比，不比字符串。`views/ZenView.jsx` 现在的 `earliestIndex` 用字符串比时间戳，本规格把它换成 `orderLevel(cards)[0]`。

**规定**：`orderLevel` 收到没有 `created_at` 或者时间不合法的卡片时，把那张当作最早的一张，不让它排在 NaN 位置上。

### 3.3 谁该用它

| 函数 | 现在的用户 | 改完之后的用户 |
|---|---|---|
| `mergeBodies` | `FileView`（`bodyById` + `cardsWithBody`）、`ZenView`（`cardsWithBodies`）、`StatsView`（`bodyById` + 内联映射）——三份，优先级还相反 | `FileView`、`ZenView`、`StatsView` 各一处 |
| `folderChain` / `ancestorChain` | `FileView`（`breadcrumb`，有环保护）、`StatsView`（`ancestorChain`，没有环保护）、`App.jsx`（`chainAbove`，没有环保护）——三份 | `FileView` 用 `folderChain`，`StatsView` 用 `ancestorChain`，`App.jsx` 用 `folderChain` |
| `orderLevel` | `FileView`（`orderLevel`）、`ZenView`（`earliestIndex`，比字符串）、`StatsView`（`byCreated`）——三份 | `FileView`、`ZenView`、`StatsView` 各一处 |
| `plural` | `FileView`、`fileActions.js`——两份 | 两处都从这里来 |
| `errorText` | `FileView`（导出）、`ZenView`（`errorMessage`）——两份 | `App.jsx`、`FileView`、`ZenView`、`StatsView` 都从这里来 |

**规定**：`App.jsx` 不再从 `views/FileView.jsx` 导入 `errorText`。工具在 `views/` 下的公共模块里，视图不向 `App` 供货。

核对：

```
grep -rn "from './FileView.jsx'\|from '../views/FileView.jsx'" source/client/src
grep -rn "bodyById\|cardsWithBodies\|byCreated\|earliestIndex\|chainAbove\|errorMessage" source/client/src | wc -l
```
两条都必须是 0。

### 3.4 客户端的数和数据库的数互相印证

**规定**：客户端只认 `views/validation.js` 里的三个常量，数据库的数写在 `source/database/schema.sql` 的 CHECK 约束里。两边必须能互相印证，靠一条测试。

`source/database/schema.sql` 里现在写的是：

- `folders_name_length`：`name = btrim(name) and char_length(name) between 1 and 120`
- `cards_title_length`：`title = btrim(title) and char_length(title) between 1 and 120`
- `cards_body_length`：`body = btrim(body) and char_length(body) <= 4000`

Postgres 的 `char_length` 数的是字符（码位），和客户端的 `codePoints` 是一回事，所以 `120` 和 `4000` 两边是同一个意思。

**规定**：加一条检查 `V.6`，读 `source/database/schema.sql` 的原文，把三个约束里的数字抠出来，跟 `TITLE_LIMIT` / `BODY_LIMIT` / `NAME_LIMIT` 比。数字不一样就红。

**规定**：为了读到这个文件，`source/tests/run.mjs` 的 esbuild 配置里加一个 `define`：

```js
define: {
    __SOURCE_DIR__: JSON.stringify(resolve(here, '..')),
},
```

`cases.mjs` 里用 `resolve(__SOURCE_DIR__, 'database', 'schema.sql')` 读。`here` 是 `source/tests`，所以 `__SOURCE_DIR__` 是 `source`。

## 4. 状态归属的裁决

每一项写明：唯一真相在哪、别的副本怎么处理。

### 4.1 主题

**唯一真相**：`App.jsx` 里的 `theme` 状态和 `toggleTheme`。它本来就存在（`localStorage` 的键是 `reviewlab.theme`），三个视图的顶栏都调它。

**别的副本**：三个视图里的 `localTheme` 兜底**全部删掉**。

- `FileView`：删 `localTheme`、`hasThemeSwitch`、`effectiveTheme` 和把 `theme` 同步进 `localTheme` 的那个 `useEffect`。视图直接用 `theme` 这个 prop。
- `ZenView`：删 `localTheme`、`hasThemeToggle`、`currentTheme` 的兜底分支。同上。
- `StatsView`：删 `localTheme`、`toggleTheme` 的兜底分支。

**为什么**：`App` **永远**传 `onToggleTheme`（`App.jsx` 的 `shared` 对象里），所以 `hasThemeSwitch` 永远是 `true`，`localTheme` 只被写、从不被读——三份只写不读的死状态。

**顺带修掉一个闪烁**：`StatsView` 现在给根节点上的是 `data-theme={localTheme}`，而 `localTheme` 是在 `useEffect` 里同步的，所以切主题的时候会先画一帧旧主题。改成 `data-theme={theme}` 之后没有这一帧。

核对：

```
grep -rn "localTheme" source/client/src | wc -l
```
必须是 0。

### 4.2 错误

**唯一真相**：两层，各有各的位置。

1. **应用层错误**在 `App.jsx` 的 `error` 状态，出现在顶部的横幅 `.app-error` 里。它管的是「一次写操作失败了」「树读不到」「删除确认准备好了没有」这类跟当前层无关的失败。
2. **视图内错误**留在视图里，只管「这一层读不出来」这一件事：
   - `FileView` 的 `loadError` 配 `status === 'error'`，画 `.state.state--error`。
   - `ZenView` 的 `message` 配 `status === 'error'`，画 `.zen-view__message`。
   - `StatsView` 的 `treeStatus === 'error'`。

**别的副本**：`FileView` 现在有 `loadError`（视图内）和 `reportError`（应用到横幅）两套，规则是「读这一层失败 → 视图内；写失败 → 横幅」。这条规则写死，不再改。`App.jsx` 的 `RootRoute` 里的 `state.message` 留在那儿（那是根层读不到，属于视图内那一类）。

**规定**：视图里的 `onError` / `onClearError` 两个 prop 保留，它们是「把视图内的失败报给横幅」和「一次成功的写把旧横幅清掉」。

**规定**：`views/useLevel.js` 要给出一个 `reload()`——重跑这一层的读取。`2026-11-30-reviewlab-file-view-spec.md` §10.1 要错层那一屏有一个 `Try again` 按钮，这个按钮调的就是 `reload()`。**不要在 `FileView.jsx` 里再写一遍取层的逻辑**，否则重读和首读会走两条路。

### 4.3 树和层

**唯一真相**：

- **树**（全部文件夹和全部卡片）在 `App.jsx` 里读一次，通过 `shared` 往下传。四个视图和搜索层共用同一份。
- **层**（当前层的那一个文件夹、它的子文件夹、它的卡片）由每个视图自己读，因为层跟着地址走。

**别的副本**：`FileView`、`ZenView`、`StatsView` 现在各自调一次 `fetchTree()`，`App.jsx` 自己也调一次——一次刷新打四趟同一个请求。改成树在 `App` 里读之后：

- `App.jsx` 的 `useEffect` 依赖 `[dataVersion]`，不再依赖 `folderId`（树不跟着层变）。
- `FileView` 删掉自己那个 `fetchTree` 的 `useEffect`（`views/FileView.jsx` 里取树的 `useEffect`），改成收 `tree` 和 `treeStatus` 两个 prop。
- `ZenView` 的 `Promise.all([fetchLevel(folderId), fetchTree()])` 改成只等 `fetchLevel(folderId)`。
- `StatsView` 删掉自己的 `fetchTree` 的 `useEffect`。

**规定**：视图在 `treeStatus !== 'ready'` 的时候显示自己的加载那一行，不要先把牌画出来再补正文。`App.jsx` 把 `treeStatus` 一起往下传。

**规定**：`dataVersion` 的意义不变——一次写之后加一，整棵树重读，层也重读。

核对：

```
grep -rn "fetchTree" source/client/src | wc -l
```
必须是 1（只在 `App.jsx` 里）。

### 4.4 路由字符串和当前层

**唯一真相**：`source/client/src/views/routes.js`（第 6 节）。

**别的副本**：`App.jsx` 现在的 5 个 `useMatch`（`folderItemMatch`、`folderMatch`、`zenItemMatch`、`zenMatch`、`statsMatch`）换成一次 `parseFolderId(location.pathname)`。

**规定**：`currentFolderId` 只有这一个来源。`FileRoute` / `ZenRoute` / `StatsRoute` 里的 `useParams()` 保持不变——它们取的是自己那条路由的参数，不是全局的当前层。

### 4.5 收藏过滤

**规定**：收藏过滤必须真的做（D3）。本规格只定**状态归属和接线**，界面上长什么样、开着的时候显示什么，是收藏规格的事；`2026-11-30-reviewlab-file-view-spec.md` §7.4 已经定了入口的位置和状态表示。

- **状态**：`favoritesOnly`，一个布尔值，住在 `FileView` 里。默认 `false`。
- **接线**：`FavoritesRail` 的 `onToggleFilter` 现在在 `FileView` 里是 `() => {}`，一个空的壳。改成真的回调，把 `favoritesOnly` 翻过来。`filterActive` 传 `favoritesOnly`。
- **派生**：过滤之后这一层显示哪几张卡，由 `FileView` 从 `cards` 派生出 `visibleCards`。**过滤的语义本身**（开着时显示什么、文件夹怎么办、跨层怎么办、地址要不要跟着变）由收藏规格定义；本规格只保证它有一个真实的输入，不能是空壳。
- **地址**：过滤不改地址的形状。地址里的卡如果被过滤掉了，按 2.3 的回退规则落到这一层里看得见的第一张。

**规定**：`FavoritesRail` 组件本身不改，它已经是「只报，不做」的形状。

**规定**：`2026-11-30-reviewlab-file-view-spec.md` §7.4 说了「换层时过滤状态清空」。这条是界面规格的定论，实现的时候按它来；本规格不重复规定。

## 5. 文件夹改名的去留

### 5.1 结论

**接线。把文件夹改名接进文件树面板。**

这条和 `2026-11-30-reviewlab-file-view-spec.md` §1.2 的 **D7**（「子文件夹改名接进文件树面板，双击条目 = 改名」）是同一个决定。那份规格写交互和界面，这份写代码放哪儿、状态归谁。**两份不冲突，是同一件事的两半。**

### 5.2 理由

1. **规格要这个功能。** 11-21 §5.2(a) 写的是「双击条目 = 改名」，规则跟卡片标题一样（去空白后不能为空、≤120 字符）。11-30 规格把左栏换成文件树面板，**换的是宿主，不是这条要求**。删掉功能等于推翻一份已经确认的规格。
2. **逻辑已经写好了。** `views/fileActions.js` 的 `renameFolder` 能调 `api_rename_folder`，`source/database/api.sql` 里的函数、`source/server/policies.sql` 里的规则、`source/API.md` 里的说明都在。缺的只是一个入口。
3. **另一个选项做不到。** 「只在顶栏双击层名改名」只能改**当前层**。用户在父层里看到子文件夹，双击子文件夹的条目改名，是 11-21 §5.2(a) 明确要的。顶栏改名现在就有（`beginTitleRename`），它改的是当前层，两个都要留。
4. **答辩时更好讲。** 「规格要求双击文件夹条目改名，我把入口放进了新的文件树面板」是一句话。「规格要求的功能被我删了」要解释很多。

### 5.3 怎么做

**规定**：

1. `components/FileTree.jsx` 多一个 prop：`onRenameFolder(folder, name)`。它返回一个 Promise，结果是 `{ ok: true }` 或者 `{ ok: false, error }`。
2. 面板里双击一个文件夹的名字，那一行变成一个 `<input>`。回车或失焦保存，`Esc` 取消。保存失败时输入框不关，下面显示那句原因，**焦点留在输入框里**。
3. **单击和双击要分得开**：单击仍然是「进入那一层」，双击是「改名（不打开那一层）」。`2026-11-30-reviewlab-file-view-spec.md` §4.4 给了两个做法——沿用现在那种「单击延迟 220ms、双击取消延迟」，或者用 `onDoubleClick` 并在单击上做同样的延迟——**二选一**。本规格只管这条办法住在哪儿：**住在 `components/FileTree.jsx` 里**，是面板自己的本地状态和计时器。
4. 真正写库的是 `FileView`。它调 `views/fileActions.js` 的 `renameFolder`，名字先用 `views/validation.js` 的 `validateName` 查。写成了调 `changed()` 让树重读；写失败了调 `reportError` 让顶部的横幅说，同时把 `{ ok: false, error }` 还给面板。
5. 面板里那个输入框的状态（哪个文件夹在改名、草稿文本）是面板自己的 `useState`，不放在 `FileView` 里。
6. **正在改名的条目不能同时被删**：改名的这段时间里，这一行的删除按钮隐藏。
7. 给面板加一个类 `.file-tree__rename`，在 `components/FileTree.css` 里定义。

**规定**：`FileView.jsx` 里那一整套没有入口的改名逻辑（1.4 表里那一行）**全部删掉**，换成上面这个 `onRenameFolder` 回调。不要两套并存。

**规定**：单击/双击的计时器跟着搬进 `components/FileTree.jsx`。`views/FileView.jsx` 里那份 `openFolder`（单击延迟 220ms）**照删不误**——`2026-11-30-reviewlab-file-view-spec.md` §4.4 说的是「沿用那种做法」，不是「留在 `FileView.jsx` 里」。做法搬走，代码删掉。

**规定**：最外层的文件夹不能删，所以它的条目上不显示删除按钮；它**可以**改名（`api_rename_folder` 允许改根的名字），所以改名入口对根文件夹一样有。

**规定**：改名成功后，面板里的名字、顶栏的面包屑、那一层的层名三处都跟着变。树重读之后自然就是这样，不要为它单写代码。

### 5.4 顶栏的层名改名

**保留**。`views/FileView.jsx` 的 `beginTitleRename` / `commitLevelTitle` / `onTitleKeyDown` / `onTitleBlur` 搬到 `views/useLevelTitle.js`，行为不变：双击顶栏的层名改名，改的是当前层。

核对：

```
grep -rn "openFolder\|beginFolderRename\|commitFolderRename\|onRenameKeyDown\|onRenameBlur\|renamingFolderId\|renameDraft\|renamingFolder\|cancelRename\|folderTimer" source/client/src | wc -l
```
必须是 0。

```
grep -n "onRenameFolder" source/client/src/components/FileTree.jsx source/client/src/views/FileView.jsx
```
两条都要有。

## 6. 路由字符串集中化

### 6.1 `views/routes.js`

**规定**：新建 `source/client/src/views/routes.js`，导出下面这些。

```js
// The route patterns. They are the only place where the shape of an address
// is written down; App.jsx gives them to <Route>.
export const FOLDER_PATTERN = '/folder/:folderId'
export const FOLDER_ITEM_PATTERN = '/folder/:folderId/:itemId'
export const ZEN_PATTERN = '/zen/:folderId'
export const ZEN_ITEM_PATTERN = '/zen/:folderId/:itemId'
export const STATS_PATTERN = '/stats/:folderId'

// The address of the ordinary view. Without a card it is the level itself.
export function folderPath(folderId, cardId = null) -> string

// The address of the zen mode.
export function zenPath(folderId, cardId = null) -> string

// The address of the statistics.
export function statsPath(folderId) -> string

// The folder of an address, whatever view it belongs to. Null when the
// address is not one of the three.
export function parseFolderId(pathname) -> string | null
```

**规定**：`folderPath(folderId)` 是 `/folder/<id>`，`folderPath(folderId, cardId)` 是 `/folder/<id>/<cardId>`。`cardId` 是空的时候不加斜杠。`zenPath` 同理。

**规定**：`parseFolderId` 认 `/folder/`、`/zen/`、`/stats/` 三种前缀，取后面第一段。拿不到就返回 `null`。

### 6.2 替换规则

**规定**：把 20 处 `navigate()` 里的手拼字符串全部换掉。

| 现在在哪 | 现在写的 | 换成 |
|---|---|---|
| `App.jsx` | `/folder/${target.folderId}` | `folderPath(target.folderId)` |
| `App.jsx` | `/zen/${target.folderId}/${target.cardId}` | `zenPath(target.folderId, target.cardId)` |
| `App.jsx` | `/folder/${parentId}` | `folderPath(parentId)` |
| `App.jsx` | `/zen/${currentFolderId}/${result.card.id}` | `zenPath(currentFolderId, result.card.id)` |
| `App.jsx` 的 `RootRoute` | `/folder/${root.id}/${firstCardId}` 和 `/folder/${root.id}` | `folderPath(root.id, firstCardId)` 和 `folderPath(root.id)` |
| `views/FileView.jsx` | `/folder/${folderId}/${createdId}` | `folderPath(folderId, createdId)` |
| `views/FileView.jsx` | `/folder/${folderId}` | `folderPath(folderId)` |
| `views/FileView.jsx` | `/folder/${folderId}/${ids[index]}` | `folderPath(folderId, ids[index])` |
| `views/FileView.jsx` | `/folder/${folderId}/${card.id}` | `folderPath(folderId, card.id)` |
| `views/FileView.jsx` | `/zen/${folderId}`（带 `state`） | `zenPath(folderId)`（`state` 照旧） |
| `views/FileView.jsx` | `/folder/${entry.id}`（面包屑） | `folderPath(entry.id)` |
| `views/FileView.jsx` | `/stats/${folderId}` | `statsPath(folderId)` |
| `views/FileView.jsx` | `/folder/${folder.id}`、`/folder/${card.folder_id}/${card.id}`（文件树） | `folderPath(folder.id)`、`folderPath(card.folder_id, card.id)` |
| `views/StatsView.jsx` | `/folder/${folder.id}/${card.id}` | `folderPath(folder.id, card.id)` |
| `views/StatsView.jsx` | `/folder/${entry.id}`、`/folder/${folder.id}` | `folderPath(entry.id)`、`folderPath(folder.id)` |
| `views/ZenView.jsx` | `/folder/${folderId}/${card.id}`、`/folder/${folderId}` | `folderPath(folderId, card.id)`、`folderPath(folderId)` |

**规定**：`replace: true` 这类选项不动，`navigate(folderPath(...), { replace: true })`。

**规定**：`App.jsx` 的 5 个 `useMatch` 换成 `parseFolderId(location.pathname)`。`<Route path=...>` 的六条改成用 `routes.js` 的常量。

**规定**：`useMatch` 这个 import 从 `react-router-dom` 里去掉。

核对：

```
grep -rn "navigate(\`/\|navigate('/\|to={\`/" source/client/src | wc -l
grep -rn "useMatch" source/client/src | wc -l
grep -rn "'/folder/\|\`/folder/\|'/zen/\|\`/zen/\|'/stats/\|\`/stats/" source/client/src | wc -l
```
三条都必须是 0（`routes.js` 自己除外；它里面的字符串是常量定义，不是拼接）。

## 7. 代码风格与命名统一

### 7.1 唯一风格

**规定**：全仓库只有一种 JavaScript 风格。

- 不写分号。
- 单引号。
- 大括号另起一行（Allman）。
- 4 个空格缩进。
- 注释和界面上的文字都用英文。

### 7.2 要改的两个文件

**规定**：`source/client/src/views/fileActions.js`（222 行里 66 行带分号）和 `source/client/src/views/searchActions.js`（157 行里 56 行带分号）改成 7.1 的风格。这两个文件是全仓库最后两处不一致的地方。

**规定**：`source/client/src/views/searchActions.js` 里 `if (x){` 这种大括号不换行的写法也一起改成 Allman。

### 7.3 第三方文件不动

**规定**：`source/client/src/components/react-bits/*` 里剩下的文件（`CometDial.jsx`、`FlipCard.jsx`、`SpecularButton.jsx`、`WarmTooltip.jsx`）是 David Haz 的 MIT 代码，**不改它们的风格，也不改它们的实现**。它们在 `ai-use.md` 的第三方代码表里，一眼能看出不是学生写的。风格统一只管学生自己写的代码。

### 7.4 `Focus` → `zen mode` 的重命名清单

**规定**：2026-11-21 规格把 Focus 改叫禅模式，路由是 `/zen/…`，但代码里还留着旧名字。全部改掉。

| 现在 | 改成 | 在哪 |
|---|---|---|
| `newCardFocus` | `newZenCard` | `views/ZenView.jsx` 的导出 |
| `itemKind` | `rowKind` | `views/ZenView.jsx` 的导出 |
| `// The body of a card, saved from Focus. An empty body is valid, and the` | `// The body of a card, saved from the editor of the ordinary view. An empty` | `views/fileActions.js` 的 `updateCardBody` 上面的注释 |
| `// Focus can land on the card itself.` | `// The zen mode can land on the card itself.` | `views/searchActions.js` 的 `openSearchResult` 上面的注释 |
| `a title of the Focus view is trimmed…` | `a title of the zen mode is trimmed…` | `source/tests/cases.mjs` 的 `V.3` |
| `a body of the Focus view may be empty…` | `a body of the zen mode may be empty…` | `source/tests/cases.mjs` 的 `V.4` |
| `import { itemKind, newCardFocus, … }` | `import { rowKind, newZenCard, … }` | `source/tests/cases.mjs` 的导入 |

**规定**：`source/client/src/components/CreateControls.jsx` 和 `components/CardTile.css` 里也各有一处 "Focus"，这两个文件 1.2 里删掉了，不用改。

**规定**：`source/API.md` 和 `source/database/api.sql` 里各有一处 "Focus"（`api_get_card` 的说明）。`api.sql` 属于数据层，本规格不碰；`API.md` 的那句跟着 1.4 删 `fetchCard` 一起改成「returns one card including its body」，不再提哪个视图用它。

**规定**：`AGENTS.md` 的产品规则段整段还是 "Focus"（第 3、42、44、46、54、55、63 行）。全部改成「禅模式 / zen mode」。`AGENTS.md` 在 `.gitignore` 里，不进交付物，但它是每天指导改代码的那份文件，改了才不会再照着旧名字写代码。

**规定**：`autoFocus`、`onFocus`、`onFocusTitle`、`onFocusBody` 这些是 DOM 和 React 的名字，不改。

核对：

```
grep -rn "Focus" source/client/src source/tests source/API.md | grep -v autoFocus | grep -v onFocus | wc -l
```
必须是 0。

### 7.5 顺手清掉的 Moss 注释

**规定**：`source/client/src` 里的 CSS 有 15 处 `Moss prototype` / `Moss refinement` 的注释（`views.css`、`views/FileView.css`、`views/StatsView.css`、`views/ZenView.css`、`components/ArcGallery.css`、`components/CardWheel.css`、`components/Dock.css`、`components/EditBoard.css`、`components/FavoritesRail.css`、`components/MasteryDial.css`、`index.css`）。这些是 2026-11-25 暖纸规格之前的一套设计留下的词，暖纸规格里没有 Moss 这个东西。全部改成 `Warm paper` / `Paper`，或者直接删掉。

**规定**：`views/StatsView.css` 里的 `@keyframes stats-row-in-moss` 改名成 `stats-row-in-paper`，引用它的地方一起改。**规定**：这个动画本身不动。

**规定**：`source/client/src/index.css` 里如果有 `--rl-moss-*` 这样的变量，一并改名成 `--rl-*`。本规格不改任何色值。

## 8. 测试策略

### 8.1 位置、编号、怎么跑

**规定**：这一轮的检查全部写进 `source/tests/cases.mjs`，沿用它现在的编号体系。不新开测试文件，不换 runner。

| 前缀 | 管什么 |
|---|---|
| `S.*` | 搜索层 |
| `V.*` | 校验和长度上限 |
| `A.*` | 发给 API 的调用 |
| `U.*` | 界面上的句子和计数 |
| `D.*` | 掌握圆环 |
| `G.*` | 画廊的换卡 |
| `E.*` | 卡片正文 |
| `T.*` | **新增**：层和树的纯函数（排序、回退、覆盖值、合并、环保护） |
| `R.*` | **新增**：地址 |
| `C.*` | **新增**：CSS 里的类 |

**规定**：跑法还是 `cd source && npm test`（`source/package.json` 的 `test` 脚本是 `node tests/run.mjs`）。`source/tests/run.mjs` 保持现在的样子，只加 3.4 说的那一个 `define`。

### 8.2 这一轮补的检查

按答辩价值排，不按工作量排。

| 编号 | 查什么 | 为什么值 |
|---|---|---|
| `C.1` | `state--empty` 在 `views.css` 里有定义 | 现在「这一层加载失败」和「没有打开一层」画成同一个虚线框，阅卷的人一眼能看出来 |
| `C.2` | `state--error` 在 `views.css` 里有定义 | 同上 |
| `C.3` | `file-view__button` 在 `views/FileView.css` 里有定义 | 「新建文件夹」和「保存改动吗」两个窗口的按钮现在没有底色，是白纸上的字 |
| `C.4` | `arc-gallery--empty` 在 `components/ArcGallery.css` 里有定义 | 空层的画廊没有样式 |
| `C.5` | **扫一遍**：JSX 里用到的每一个类，CSS 里都有定义 | 一条顶四条，以后再写错类名会红 |
| `T.1` | `orderLevel` 按创建时间排，时间一样按序号排 | 层里的顺序是产品的第一句话（「上一张、下一张」） |
| `T.2` | `orderLevel` 遇到没有时间或者时间不对的卡片，不把它排到 NaN 位置上 | 现在的 `orderLevel` 会算出 NaN |
| `T.3` | `fallbackIndex`：删掉一张卡之后，下一张接上；没有下一张，上一张接上 | 11-21 §9.3 明确要的 |
| `T.4` | `reconcileOverrides`：服务器确认过的覆盖值丢掉，没确认的留着 | 现在这段逻辑在 `useEffect` 里，没法测 |
| `T.5` | `applyOverrides`：覆盖值盖在服务器的数据上 | 同上 |
| `T.6` | `mergeBodies`：树的正文盖住层的正文 | 现在 `FileView` 和 `ZenView` 的优先级相反，这条定死 |
| `T.7` | `mergeBodies`：树里没有的卡，正文是空串；`favorite` 归一成布尔 | — |
| `T.8` | `folderChain` 和 `ancestorChain` 在 `parent_id` 成环时停住 | 现在只有 `FileView` 那份有环保护，`StatsView` 那份遇到环会死循环 |
| `T.9` | `plural` 说出「1 card」和「3 cards」 | 现在有两份，一份在视图一份在动作里 |
| `U.3` | **改写**：`removalConfirmText` 走真实路径——`fetchDeleteImpact` 拿到的数 → 那句话 | 现在这条测的是 `countRemoval`，那个函数生产里根本不跑 |
| `U.10` | `errorText` 从一个错误对象、一个错误字符串和一个空值里取出那句话 | 四个文件用同一句话，来源不一样 |
| `V.6` | 客户端的三个上限和 `schema.sql` 的三个 CHECK 约束一致 | 「客户端和数据库用同一个上限」这句话要能指认一个地方 |
| `R.1` | `folderPath` / `zenPath` / `statsPath` 拼出来的地址对 | 地址是三个视图的公共约定 |
| `R.2` | `parseFolderId` 从三种地址里取出同一个层 id | `App.jsx` 现在用 5 个 `useMatch` 推同一个东西 |
| `R.3` | `parseFolderId` 对 `/` 和不认识的前缀返回 `null` | — |

**规定**：`C.5` 的扫法要写清楚，不能靠猜：

1. 读 `source/client/src` 下所有 `.jsx` 和 `.js`，从 `className="a b c"` 里取类名，从 `className={\`…\`}` 里取**字面部分**（把 `${…}` 整段拿掉，剩下的按空格分开）。
2. 名字以 `-` 结尾的跳过——那是插值的前缀，比如 `` `app-root--${theme}` `` 里的 `app-root--`。
3. 读 `source/client/src` 下所有 `.css`，把 `.名字` 选择器里的名字收起来。
4. 第 1 步的每个名字都要在第 3 步的集合里。差一个就红，报告差的那个。

**规定**：`C.1`–`C.4` 读的文件是 `source/client/src/views.css`、`source/client/src/views/FileView.css`、`source/client/src/components/ArcGallery.css`。

### 8.3 要删的检查

**规定**：

- `G.2`、`G.3`、`G.4`、`G.5`、`G.6`、`G.7` 全删。它们测的是 1.5 里删掉的弧形布局和缩放档（`offsetOf`、`zoomValue`、`zoomName`、`cardLayout`），函数没了，检查也没了。
- `G.1` 留。`wrapIndex` 还在用，方向键换卡和拖拽换卡都走它。
- `U.9` 删。`CardMenu` 组件 1.2 里删掉了，这条测的是不存在的东西。
- `U.3` 按 8.2 改写。`countRemoval` 删了，`countRemoval` 的导入也删。
- `U.7` 和 `U.8` 留在原地，函数改了名（`newZenCard`、`rowKind`），导入和调用一起改。

**规定**：`source/tests/cases.mjs` 的导入段最后是这样：

```js
import {
    dayGroup, groupSearchResults, isSearchShortcut, matchesQuery,
    moveSelection, normalizeQuery, openSearchResult, pathLabel,
} from '../client/src/views/searchActions.js'

import {
    createCard, createFolder, deleteCard, deleteFolder,
    removalConfirmText, renameCard, renameFolder, setMastery, updateCardBody,
} from '../client/src/views/fileActions.js'

import { readApiError } from '../client/src/api.js'
import { newZenCard, rowKind } from '../client/src/views/ZenView.jsx'
import { renderCardBody } from '../client/src/views/cardBody.jsx'
import { completionRate, markedCount, rateSummary, unmasteredCards } from '../client/src/views/StatsView.jsx'
import { masteryShare } from '../client/src/components/MasteryDial.jsx'
import { wrapIndex } from '../client/src/components/ArcGallery.jsx'
import { NAME_LIMIT, TITLE_LIMIT, BODY_LIMIT, codePoints, draftProblem, validateBody, validateName, validateTitle } from '../client/src/views/validation.js'
import { ancestorChain, errorText, folderChain, mergeBodies, orderLevel, plural } from '../client/src/views/treeHelpers.js'
import { applyOverrides, fallbackIndex, reconcileOverrides } from '../client/src/views/levelState.js'
import { folderPath, parseFolderId, statsPath, zenPath } from '../client/src/views/routes.js'
import { calls, resetCalls } from './stubs/supabase.js'
```

（`rowName`、`rowPath` 来自 `components/SearchPalette.jsx`，`S.12` 还在用，导入留着。）

### 8.4 这一轮不做 React 渲染测试

**规定**：这一轮**不**加 React 渲染测试，不装 `vitest`、`jest`、`@testing-library/react`、`jsdom`。

**理由**：

1. 现在的 runner 是 `source/tests/run.mjs`，它把 `cases.mjs` 用 esbuild 打成一份再跑，没有 DOM，没有 React 的测试渲染器。要做渲染测试就得再引一套东西和一套配置，这已经不是「重构」而是「换测试栈」。
2. 这一轮要关掉的问题（够不到的文件、重复的实现、缺的 CSS 类、没有入口的改名逻辑）**全部**能被纯函数断言和静态检查抓住。渲染测试抓不到「12 个文件里有 4157 行够不到」。
3. 时间花在 `T.*`、`C.*`、`R.*` 上，答辩时能一行一行指着说。渲染测试写起来慢，说不清楚。
4. `source/TEST-PLAN.md` §9 列的本来就是纯函数检查，这一轮的检查表和它对得上。

**规定**：等这一轮做完、`npm test` 全绿之后，再单开一轮做渲染测试，那时再决定用哪个框架。

### 8.5 跑

**规定**：`cd source && npm test`。这一轮结束时的目标是 **61 条全绿**。

现在的 49 条是这样变成 61 条的：

| 变化 | 条数 | 在第几步 |
|---|---|---|
| 现在的检查 | 49 | — |
| 删 `U.9`（`CardMenu` 没了） | −1 | 第 1 步 |
| 删 `U.3`（`countRemoval` 没了），第 12 步按真实路径写回来 | −1 | 第 2 步 → 第 12 步 |
| 删 `G.2`–`G.7`（弧形和缩放没了） | −6 | 第 11 步 |
| 新增 `C.1`–`C.5`、`T.1`–`T.9`、`U.3`、`U.10`、`V.6`、`R.1`–`R.3` | +20 | 第 12 步 |
| **最后** | **61** | |

## 9. 提交的顺序

**规定**：按下面 13 步做，一步一个提交。每一步做完之后：

- `cd source && npx vite build` 没有报错；
- `cd source && npm test` 全绿（条数按那一栏写）；
- 浏览器里三个视图都能打开。

哪一步失败了就在那一步停下来，不要往下走。后面的步骤都建立在前面步骤的结果上。

| 步 | 做什么 | 关掉了什么 | 判据 |
|---|---|---|---|
| 1 | 删 1.2 表里的 12 个 JSX 和 8 个 CSS；`source/tests/cases.mjs` 里删 `cardMenuActions` 的导入和 `U.9` 那条 | 4157 行够不到的代码；`react-bits/Folder.jsx` 的 1936 行留在源码里这件事 | `npm test` 49 → 48；`grep -rn "react-bits/Folder" source/client/src \| wc -l` → 0 |
| 2 | 删 1.4 表里的活文件死符号：三份 `localTheme`、`countRemoval`/`isCard`/`asImpact`、`fetchCard`、`createCardInLevel`、`readyFolders` 和 `onLevelReady` 那一串 prop；`cases.mjs` 里删 `countRemoval` 的导入和 `U.3` 那条 | 三份只写不读的主题状态；一条给死函数供电的 prop 链；一个只被测试用的删除计数 | `npm test` 48 → 47；`grep -rn "localTheme\|countRemoval\|fetchCard\|readyFolders" source/client/src \| wc -l` → 0 |
| 3 | 新建 `views/routes.js`；20 处 `navigate()` 换成 `folderPath`/`zenPath`/`statsPath`；`App.jsx` 的 5 个 `useMatch` 换成一次 `parseFolderId(location.pathname)`；`<Route path=…>` 用 `routes.js` 的常量 | 20 处手拼的路由字符串；同一个「当前层」被推导 5 次 | `npm test` 47 条不变；`grep -rn "navigate(\`/" source/client/src \| wc -l` → 0 |
| 4 | 新建 `views/validation.js`；`fileActions.js`、`ZenView.jsx`、`FileView.jsx` 里的校验全部换成它；顺手把 `fileActions.js` 的分号和 `if (x){` 改成 7.1 的风格 | 五份校验拷贝；`fileActions.js` 是全仓库最后两处风格不一致之一 | `npm test` 47 条不变；`grep -rn ";$" source/client/src/views/fileActions.js \| wc -l` → 0 |
| 5 | 新建 `views/treeHelpers.js`（`mergeBodies`、`folderChain`、`ancestorChain`、`orderLevel`、`plural`、`errorText`）；`FileView`、`ZenView`、`StatsView`、`App.jsx`、`fileActions.js` 全改用它；`App.jsx` 不再从 `views/FileView.jsx` 导入 `errorText` | 三份正文合并（其中两份优先级相反）；三份父链（其中两份没有环保护）；三份排序（其中一份比字符串）；两份 `plural`；两份错误句子；`App` 从视图导入工具的反向依赖 | `npm test` 47 条不变；`grep -rn "bodyById\|cardsWithBodies\|byCreated\|earliestIndex\|chainAbove\|errorMessage" source/client/src \| wc -l` → 0 |
| 6 | 新建 `views/levelState.js` 和 `views/useLevel.js`；把 `FileView.jsx` 的取层 `useEffect`、地址同步 `useEffect`、覆盖值对账搬进去 | `FileView.jsx` 里最长的两段 effect；一段没法测的覆盖值对账 | `npm test` 47 条不变；`FileView.jsx` 的 `useEffect` 从 14 个降到 8 个以内 |
| 7 | 新建 `views/useCardEditor.js`；编辑板的状态机（草稿、正反面、错误、未保存、保存、键盘）搬进去 | 六个互相咬合的 state 和五个互相调用的函数 | `npm test` 47 条不变 |
| 8 | 新建 `views/useLevelTitle.js`、`views/useCreateItem.js`、`components/NewFolderDialog.jsx`、`components/UnsavedDialog.jsx`、`components/CreateMenu.jsx`；`FileView.jsx` 里 113 行的浮层 JSX 换成组件 | 三个浮层长在视图里；`FileView.jsx` 的 JSX 从 386 行降到 290 行以内 | `npm test` 47 条不变 |
| 9 | 新建 `views/useTreePanel.js`；按第 5 节把文件夹改名接进文件树面板（`FileTree.jsx` 加 `onRenameFolder` 和 `.file-tree__rename`；单击/双击的计时器搬进面板；删掉 `document.querySelector('.file-view--panel')` 那段 effect，改用 React 的 `inert` 属性） | 一整套没有入口的改名逻辑；补上一个规格要的功能；全仓库唯一一处绕过 React 的 DOM 操作 | `npm test` 47 条不变；浏览器里能双击文件夹改名，单击仍然只是打开那一层 |
| 10 | 按 4.3 把树归到 `App.jsx`；按 4.2 把错误分成应用横幅和视图内联两层；按 4.5 把收藏过滤接到 `favoritesOnly` 状态上 | 一次刷新打四趟树请求；`FavoritesRail` 的 `onToggleFilter` 空壳 | `npm test` 47 条不变；`grep -rn "fetchTree" source/client/src \| wc -l` → 1 |
| 11 | 按 1.5 删 `ArcGallery` 的缩放和弧形；按 12.3 补 7 个缺的 CSS 类、删 11 个没人用的类；`cases.mjs` 里删 `G.2`–`G.7` | 约 150 行够不到的缩放代码；4 个看得见的样式 bug | `npm test` 47 → 41；`grep -rn "onZoomChange\|cardLayout\|offsetOf\|zoomName" source/client/src \| wc -l` → 0 |
| 12 | 按第 8 节补 20 条检查；按 7.4 改 `newCardFocus`/`itemKind` 和 6 处 "Focus"；按 7.5 清 15 处 Moss 注释；按 7.2 把 `searchActions.js` 的风格改掉；按 3.4 给 `run.mjs` 加那一个 `define` | 六份重复实现的最后一处；命名漂移；两处风格不一致 | `npm test` 41 → 61，0 failed |
| 13 | 删 `source/client/dist/`；按第 11 节的验收清单逐条打勾；按 1.6 把 `ai-use.md` 和 `source/API.md` 写完 | 提交压缩包里那个 2026-11-22 的旧构建产物 | 验收清单全部打勾；`git status` 只有预期的改动 |

**规定**：第 1、2、11 步动过 `source/tests/cases.mjs`，这三步跑完测试的条数会变，别拿 49 当标准。

**规定**：第 3 步和第 5 步改了 `App.jsx` 的导入和 `shared` 对象，这两步之后 `App.jsx` 会短暂地处于「导入改了但还有一处旧调用」的状态。做完一步就把 `npx vite build` 跑一遍，别攒着。

## 10. 与既有规格的冲突

| 本规格 | 既有规格的原文 | 结论 |
|---|---|---|
| 1.2 删掉 `components/react-bits/Folder.jsx`（1936 行）和另外 11 个够不到的文件 | 11-21 §17「相关文件」把 React Bits 的 Folder / Spotlight Card / Branched Menu / Shape Grid 列成用到的第三方组件；`ai-use.md` 的「Third-party code」表里也有这四行 | 以本规格为准：这些组件在本应用里没有入口，删除。11-21 §17 和 `ai-use.md` 的第三方表同步改成「试用后移除」，写明移除日期。 |
| 1.5 删掉 `ArcGallery` 的 overview 档和双指缩放 | 11-21 §4.1「两个缩放档」；§13.1 的键盘表里「全景档里放大聚焦当前卡」 | 以本规格为准（D2 已定）：overview 档和缩放手势不实现，focused 档保留。11-21 §4.1 和 §13.1 的对应行作废。 |
| 3.2 `mergeBodies` 一律以树的正文为准 | 现状 `views/FileView.jsx` 以树为准、`views/ZenView.jsx` 以层为准，方向相反 | 以本规格为准：统一以树为准。理由：`source/database/api.sql` 的 `api_list_level` 不返回 `body`，树是唯一的正文来源。 |
| 3.2 `ancestorChain` 和 `folderChain` 一律带环保护 | 现状只有 `views/FileView.jsx` 的 `breadcrumb` 那份有环保护，`views/StatsView.jsx` 的 `ancestorChain` 和 `App.jsx` 的 `chainAbove` 没有 | 以本规格为准：三处都用带环保护的那一份。 |
| 4.3 树在 `App.jsx` 里读一次 | 现状四个地方各读一次 `fetchTree()` | 以本规格为准：树读一次往下传。11-21 §11 的数据说明不冲突。 |
| 4.5 收藏过滤接到真实状态 | 11-21 §5.3(c)「这一轮只做成只读占位：显示数量，**不做过滤**」 | 以 D3 为准：过滤必须真的做。11-21 §5.3(c) 的「只读占位」作废；本规格只定状态归属和接线，过滤的语义由收藏规格定。 |
| 5.1 文件夹改名接进文件树面板 | 11-21 §5.2(a)「双击条目 = 改名」（条目在左栏）；11-30 §5「左边换成侧栏按钮」「点击侧栏按钮，面板从左侧滑入……面板列出全部文件夹和卡片」 | 以本规格为准：入口的宿主从左栏换成文件树面板，双击的规则和校验不变。11-30 §5 没有禁止面板里出现改名入口，也不是新页面。 |
| 5.1 文件夹改名接进文件树面板 | `2026-11-30-reviewlab-file-view-spec.md` §1.2 的 **D7**「子文件夹改名接进文件树面板，双击条目 = 改名」、§4.4「改名：双击文件夹条目（D7）」 | **不冲突，是同一个决定的两半**：那份写交互和界面（单击 = 打开那一层，双击 = 改名；改名期间隐藏删除按钮；失败时焦点留在输入框），这份写代码放哪儿、状态归谁。两份合起来才是完整的 D7。 |
| 1.4 删掉 `views/FileView.jsx` 的 `openFolder`（单击延迟 220ms） | `2026-11-30-reviewlab-file-view-spec.md` §4.4「沿用 `views/FileView.jsx:806-814` 的 `openFolder` 那种『单击延迟 220ms、双击取消延迟』的做法」 | 不冲突：那份说的是**沿用那种做法**，不是留在原处。做法搬进 `components/FileTree.jsx`（5.3），`FileView.jsx` 里那份照删。 |
| 2.3 删掉 `document.querySelector('.file-view--panel')` 那段 effect | `2026-11-30-reviewlab-file-view-spec.md` §4.6「inert 用 React 属性」「**删掉** `document.querySelector('.file-view--panel')` 那段 effect」 | 不冲突，两份要求一样。本规格只是把它列进要搬的清单。 |
| 4.5 收藏过滤的状态住在 `FileView` | `2026-11-30-reviewlab-file-view-spec.md` §7.4「右栏的星标**必须接上真的状态**」「过滤的**语义**……由收藏规格定义，本文件只定：入口位置、状态表示、与层级的关系」 | 不冲突：那份定界面和语义归属，这份定状态住在哪、回调不是空壳。 |
| 12.3 补 7 个缺的 CSS 类、删 11 个没人用的类 | `2026-11-30-reviewlab-design-system-spec.md` 管令牌和 `source/client/src/index.css` 的 Moss 覆盖块 | 不冲突：那份管**令牌的值**，这份只补**缺的类**、删**没人用的类**，一个色值都不改。补出来的规则照现有同类元素的写法写。 |
| 6 路由字符串集中到 `views/routes.js` | 11-21 §12 的地址表 | 不冲突：地址表不变，只是拼写集中到一个文件，地址本身一个都没改。 |
| 4.1 主题只有 `App.jsx` 一份 | 11-21 §13.2 主题是全局的，四个界面共用 | 不冲突：11-21 说主题全局，本规格说全局的那一份住在 `App.jsx`。 |
| 7.4 `Focus` 改叫 `zen mode` | 11-21 通篇用「Focus」；`AGENTS.md` 的产品规则段也用「Focus」 | 以本规格为准：11-21 里的 Focus 一律读作禅模式。`AGENTS.md` 不进交付物，但它是改代码时的依据，一并改掉。 |
| 8.4 这一轮不做 React 渲染测试 | `source/TEST-PLAN.md` §9 列的是纯函数检查 | 不冲突：这一轮继续纯函数检查，渲染测试留到下一轮单独做。 |
| 1.6 删掉 `source/client/dist/` | `.gitignore` 第 2 行 `dist` | 不冲突：这个目录没进 git，但会被打进提交压缩包，所以提交前删。 |
| 3.4 客户端的上限和 `schema.sql` 的 CHECK 约束一致 | `source/database/api.sql` 里函数自己的检查 | 不冲突：本规格只保证两个数字一样，不改 SQL 里的任何一条约束。 |

## 11. 验收清单

### 11.1 死代码

- [ ] `grep -rn "react-bits/Folder" source/client/src | wc -l` → 0
- [ ] `grep -rn "ItemGrid\|CardMenu\|CardTile\|CreateControls\|EditPanel\|FolderTile\|Sidebar\|BranchedMenu\|OptionWheel\|ShapeGrid\|SpotlightCard" source/client/src | wc -l` → 0
- [ ] `grep -rn "createCardInLevel\|readyFolders\|onLevelReady\|countRemoval\|fetchCard\|localTheme" source/client/src | wc -l` → 0
- [ ] `grep -rn "onZoomChange\|focusExtra\|cardLayout\|offsetOf\|zoomName" source/client/src | wc -l` → 0
- [ ] `grep -rn "openFolder\|beginFolderRename\|commitFolderRename\|onRenameKeyDown\|onRenameBlur\|renamingFolderId\|renameDraft\|renamingFolder\|cancelRename\|folderTimer" source/client/src | wc -l` → 0
- [ ] `grep -rn "fetchTree" source/client/src | wc -l` → 1（只在 `App.jsx`）
- [ ] `grep -rn "useMatch" source/client/src | wc -l` → 0
- [ ] `grep -rn "navigate(\`/\|navigate('/" source/client/src | wc -l` → 0
- [ ] `test ! -d source/client/dist && echo "dist gone"` → 打印 `dist gone`
- [ ] `grep -n "试用后移除\|removed after trying" ai-use.md` → 至少 5 处
- [ ] `grep -n "cardMenuActions" source/tests/cases.mjs | wc -l` → 0

### 11.2 拆分

- [ ] `wc -l source/client/src/views/FileView.jsx` → 560 以内
- [ ] `grep -c "useState(" source/client/src/views/FileView.jsx` → 10 以内
- [ ] `ls source/client/src/views/` → 有 `validation.js`、`treeHelpers.js`、`routes.js`、`levelState.js`、`useLevel.js`、`useCardEditor.js`、`useLevelTitle.js`、`useCreateItem.js`、`useTreePanel.js`
- [ ] `ls source/client/src/components/` → 有 `NewFolderDialog.jsx`、`UnsavedDialog.jsx`、`CreateMenu.jsx`
- [ ] `grep -rn "from './FileView.jsx'\|from '../views/FileView.jsx'" source/client/src` → 空
- [ ] `grep -rn "bodyById\|cardsWithBodies\|byCreated\|earliestIndex\|chainAbove\|errorMessage" source/client/src | wc -l` → 0
- [ ] `grep -rn "120\|4000" source/client/src/views/FileView.jsx` → 只在注释里

### 11.3 体积

- [ ] `find source/client/src -name "*.jsx" -o -name "*.js" | xargs wc -l | tail -1` → 8200 以内（现在 11384）
- [ ] 从 `main.jsx` 出发，每个文件都够得到：不可达的文件 0 个（用 11.1 的两条 grep 核对）

### 11.4 命名和风格

- [ ] `grep -rn "Focus" source/client/src source/tests source/API.md | grep -v autoFocus | grep -v onFocus | wc -l` → 0
- [ ] `grep -rn ";$" source/client/src/views/fileActions.js source/client/src/views/searchActions.js | wc -l` → 0
- [ ] `grep -rni "moss" source/client/src | wc -l` → 0
- [ ] `grep -n "禅模式" AGENTS.md` → 至少 8 处

### 11.5 接线

- [ ] `grep -n "onRenameFolder" source/client/src/components/FileTree.jsx source/client/src/views/FileView.jsx` → 两个文件都有
- [ ] `grep -n "file-tree__rename" source/client/src/components/FileTree.css` → 有
- [ ] `grep -n "onToggleFilter={() => {}}" source/client/src/views/FileView.jsx | wc -l` → 0
- [ ] `grep -n "state--empty\|state--error" source/client/src/views.css` → 两处都有
- [ ] `grep -rn "querySelector('.file-view--panel')" source/client/src | wc -l` → 0
- [ ] `grep -n "inert=" source/client/src/views/FileView.jsx` → 有（React 的 `inert` 属性）

### 11.6 测试和构建

- [ ] `cd source && npm test` → 61 条，0 failed
- [ ] `cd source && npx vite build` → 没有报错
- [ ] 浏览器里走一遍 11.7 的手动核对

### 11.7 手动核对（自动查不出来的）

- [ ] 打开一个空层：看到的是「空态」，不是「加载失败」。（`state--empty` 和 `state--error` 现在画成同一个框）
- [ ] 「新建文件夹」窗口里的两个按钮有底色，不是白纸上的字。（`file-view__button`）
- [ ] 点开文件树面板，双击一个文件夹的名字：名字变成输入框，回车存下，Esc 取消。
- [ ] 把当前层改个名（顶栏双击层名），再点文件树面板看：名字是新的。
- [ ] 切主题：统计页没有闪一帧旧主题。
- [ ] 在普通视图按 Ctrl+K：搜索层打开，界面文字是英文。
- [ ] 拖一张卡：牌跟着手指走，松手换到下一张。

## 12. 不做的事

### 12.1 不引新的状态管理

**不引入 React Context 之外的状态管理库**：不装 Redux、Zustand、Jotai、MobX、Valtio、Recoil。React 自带的 `useState`、`useReducer`、`useContext` 够用。这一轮拆出来的 hook 就是要替代一个全局状态库——把它引进来的话，拆 `FileView.jsx` 就白拆了。

### 12.2 不重写测试的 runner

**不引入测试框架重写 `source/tests/run.mjs`**：不换 vitest、jest、node:test，不装 @testing-library、jsdom、happy-dom。runner 保持现在这样（esbuild 打包 + stub），最多加 3.4 说的那一个 `define`。8.4 已经写了这一轮为什么不做渲染测试。

### 12.3 不改视觉

**不改视觉**：颜色、令牌、字体、字号、间距、圆角、阴影、动效一律按 `2026-11-25-reviewlab-warm-paper-spec.md` 和 `2026-11-30-reviewlab-file-view-adjustments.md`。本规格只碰两类样式：

- 补上**缺的**类（这是 bug，不是设计）：`state--empty`、`state--error`、`file-view__button`、`arc-gallery--empty`、`comet-dial__figure`、`favorites-rail__button--favorite`、`search-layer__group`。
  - `state--empty` / `state--error` / `state--loading` 这三个修饰类的**样子**由 `2026-11-30-reviewlab-file-view-spec.md` §10.1 定（空态中性描边、错态用 `--rl-danger`、加载态没有边框；三种不能长得一样）。本规格只要求它们**存在**，而且空态和错态不能共用同一个虚线框。
  - 新写的规则照现有同类元素的写法写，不另发明；`state--*` 三个除外，它们按上面那份规格走。
- 删掉**没人用**的类：11 个确认在 JSX 里一次都没出现过的类——`file-view__folders`、`file-view__folder-row`、`file-view__folder-button`、`file-view__folder-name`、`file-view__folder-input`、`file-view__folder-delete`、`file-view__mastery`、`file-view__mastery-button`、`file-view__mastery-button--mastered`、`file-view__mastery-button--unmastered`、`stats-view__subtitle`。它们是 11-30 规格移走左栏的子文件夹列和旧掌握按钮之后剩下的。

**不改**任何色值。7.5 的 Moss 注释改名只动注释和变量名。

### 12.4 不改数据层

**不改数据层语义**：表、CHECK 约束、SQL 函数、RLS 策略、迁移、`source/database/` 里的任何一行，都由数据层规格负责。本规格只保证客户端的三个上限和 `source/database/schema.sql` 的三个 CHECK 约束里的数字一样（3.4），并且用一条测试盯着。`api.sql` 里那处 "Focus" 注释也不在本轮改。

### 12.5 不加东西

- **不加页面**。还是三个视图：文件视图、禅模式、统计。搜索是叠加层，不是页面。
- **不加账号**、不加设置页、**不做间隔重复**。
- **不加禅模式的按钮**（D2）。禅模式的卡片交互只有：点按翻面、拖拽换卡、方向键切换。
- **不实现双指缩放、触控板缩放、全景弧形**（D2，1.5 已经删掉）。
- **不实现统计页的新形态**。D6 已经定了：统计清单点一条 → 进入普通视图落在那张卡。现状就是这样，不改。
- **不改地址的形状**。`/folder/:folderId[/:itemId]`、`/zen/:folderId[/:itemId]`、`/stats/:folderId` 一个都不动。

### 12.6 不动别的 AI 正在改的文件的语义

**不 commit、不 push**。`source/client/src/` 里正在被另一条工作线改的文件（`views/FileView.jsx`、`views/StatsView.jsx`、`views/ZenView.jsx`、`components/ArcGallery.jsx` 及其 CSS、`components/CardTile.jsx`、`components/CardWheel.jsx`、`components/MasteryDial.jsx`、`components/react-bits/CometDial.jsx`、`components/FileTree.jsx`）按本规格改的时候，**先 `git status` 看一眼现在是什么样**，以符号名定位，不要照着本规格里的行号硬改。本规格描述的是**目标状态**，不是对那些文件写法的评价。

**规定**：`docs/specs/` 下同时还有 `2026-11-30-reviewlab-file-view-spec.md`、`2026-11-30-reviewlab-design-system-spec.md`、`2026-11-30-reviewlab-data-layer-spec.md` 这三份同时在写的规格。本规格和它们的关系写在开头和第 10 节：**那份说界面摆成什么样，这份说代码长什么样**。动 `source/client/src/` 之前，先把四份对着看一遍；发现两份要求同一件事写得不一样，以第 10 节的表为准，表里没有的先问。
