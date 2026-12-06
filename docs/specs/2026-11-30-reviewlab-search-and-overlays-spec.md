# ReviewLab 搜索与浮层规格

状态：2026-11-30 待实现。作者：学生 Huang Haoran（24101322D）。

这份文档只规定**搜索层**和**全部覆盖层（模态）**的行为、键盘、焦点和外观。它补充 `2026-11-12-reviewlab-requirements.md` 第 3 节的「搜索」一节和 `2026-11-21-reviewlab-file-overview-spec.md` 第 13 节，不改**三个视图各自的布局**、地址、掌握状态的含义和取数规则。颜色、字体、间距、厚度、阴影、动效时长、z-index、焦点环、触控目标一律以 `2026-11-30-reviewlab-design-system-spec.md` 为准；取数、缓存、错误契约一律以 `2026-11-30-reviewlab-data-layer-spec.md` 为准。本文档里出现的界面文案是英文，代码标识符和类名也是英文。

文中提到的行号是 2026-11-30 下午读到的那一版。**另一个 AI 同时在改 `source/client/src/`，行号会漂**；所以每一处引用都同时给了符号名（组件名、函数名、状态名、CSS 类名），**以符号名为准，行号只作定位用**。

---

## 1. 这一轮要解决什么

搜索层现在能搜，但不是一个合格的无障碍浮层：它能让眼睛找到东西，但让键盘和读屏用户找不到。逐条列出已核实的问题：

| # | 问题 | 证据（2026-11-30） |
|---|---|---|
| 1 | 搜索层没有焦点陷阱，也没有归还焦点 | `SearchPalette.jsx` 的 `SearchPalette` 组件：面板声明了 `role="dialog" aria-modal="true"`（约 172-181 行），但没有 Tab 循环；Tab 可以走出面板走到背后的页面。关闭后焦点不还给打开它的按钮 |
| 2 | `aria-selected` 用错了角色 | `SearchPalette.jsx` 约 216 行，给一个 `<button>` 加了 `aria-selected="true"`。`aria-selected` 只对 `option` / `row` / `tab` 有意义，用在 button 上无效 |
| 3 | 搜索层是个异类面板 | `SearchPalette.css`：面板底色用 `--search-layer-surface`（`views.css` 约 32 行定义为 `#fffdf8`），而现在生效的 Moss 覆盖块把 `--rl-surface` 设成 `#ffffff`（`views.css` 约 191 行）—— 面板和其它卡片不是同一张纸；阴影是 `0 24px 48px -24px rgba(0,0,0,0.6)`（纯黑、不带暖调）；面板没有 1px 边框；分隔线是 `rgba(127,127,127,0.25)` 的冷灰 |
| 4 | 搜索层没有加载态 | 树还在读的时候，`SearchPalette.jsx` 约 203-205 行直接显示 `No results`。用户以为没有匹配项，而不是还在读 |
| 5 | Ctrl+K 的「先保存再开」是坏的 | `App.jsx` 的全局键盘处理（约 413 行）调 `runPendingCommit()`，但 `pendingCommit.js` 的 `registerPendingCommit` 只有 `CardTile.jsx` 和 `FolderTile.jsx` 两个注册者，**这两个文件没有任何 import，是死代码**。在用的编辑器是 `EditBoard`（`FileView.jsx` 约 1209 行使用），它从不注册。于是 `runPendingCommit()` 永远返回 ok：搜索直接打开，未保存的草稿留在编辑板里，非法标题也照样能开搜索 |
| 6 | 删除确认没有焦点陷阱，也不归还焦点 | `App.jsx` 的 `deleteDialog`（约 576-602 行）：只有 Cancel 上的 `autoFocus`，没有 Tab 循环；关闭后（`confirmDelete` 约 519 行 `setPendingDelete(null)`）焦点落到 `<body>` |
| 7 | 未保存提示的焦点是错的，Enter 会打在背后的卡片上 | `FileView.jsx` 的未保存提示（约 1352-1384 行）**完全没有 `autoFocus`**。弹出时焦点还在原处，Enter 被 `ArcGallery.jsx` 的捕获阶段 Enter 处理器（约 499-529 行，监听器在约 527 行用 `capture: true` 挂在 window 上）接住 → 背后的大卡翻面，而不是触发框里的 Save |
| 8 | 五个覆盖层都没有焦点管理 | 删除确认、新建文件夹小窗、未保存提示、搜索层、文件树面板。`FileTree.jsx` 约 75-82 行的面板有 `tabIndex={-1}` 但同样没有 Tab 循环 |
| 9 | 文件树的 Esc 在收拢动画期间无效 | `FileTree.jsx` 的 Esc 监听 effect（约 58-70 行）只在 `open` 为真时注册；`FileView.jsx` 的 `closeTree()`（约 1013 行）先置 `open` 为假，动画 280ms 后才卸载（`treeOn` 的 effect，约 982-988 行）→ 动画期间按 Esc 无反应 |
| 10 | 搜索结果点一张卡片进禅模式，统计清单点一条进普通视图 | `App.jsx` 的 `confirmSearchResult`（约 443-454 行，导航在约 453 行）是 `/zen/`；统计清单进 `/folder/`。两个入口不一致 |

这十条在下面逐条给出目标行为。

---

## 2. 名词与边界

### 2.1 搜索层不是第四个视图

规定：搜索层**没有地址**。它是一次「盖在当前视图中间的一层」，底下保持原样，关掉之后仍停在打开它之前的视图和那一项。

规定：搜索层**不进路由表**。`App.jsx` 的 `<Routes>`（约 616-624 行）里不许出现 `/search` 之类的路径。

规定：刷新之后搜索层是关上的。

核对：地址栏里出现 `/search` 就算失败；按 F5 之后搜索层不出现。

### 2.2 本文档管哪几层

规定：本文档管**五个模态**加一个非模态的菜单：

| 名称 | 组件 | 是不是模态 | 在哪 |
|---|---|---|---|
| 搜索层 | `SearchPalette` | 是 | `App.jsx` 的 `searchPalette` |
| 删除确认 | `App.jsx` 的 `deleteDialog` | 是 | `App.jsx` 约 576-602 行 |
| 新建文件夹小窗 | `FileView.jsx` 的 `folderPromptOpen` | 是 | `FileView.jsx` 约 1294-1350 行 |
| 未保存提示 | `FileView.jsx` 的 `unsaved` | 是 | `FileView.jsx` 约 1352-1384 行 |
| 文件树面板 | `FileTree` | 是 | `FileView.jsx` 约 1386-1414 行 |
| 创建菜单 | `FileView.jsx` 的 `createMenuOpen` | **否**（菜单） | `FileView.jsx` 约 1270-1292 行 |

规定：五个模态**共用同一个焦点陷阱机制**（第 6 节），不许各写一遍。

### 2.3 搜索层不受收藏过滤影响（D3）

规定：**搜索层不受收藏过滤影响。** 收藏过滤开着的时候，搜索照常列出整棵树里的全部文件夹和卡片。

理由写在这里，因为这是一个可以被推翻的判断：

1. **两者的范围不同。** 收藏过滤是**本层**的筛选，作用对象是「当前层里哪些卡片算数」（基准规格 §3 文件视图）。搜索是**整棵树**的查找，基准规格 §3 搜索一节写死了「范围是整棵树……包含更深层」。
2. **如果搜索受过滤影响，搜索的答案会随你站在哪一层而变。** 同一个查询在「收藏开着」和「收藏关着」两个层里给出不同的结果集，用户没法用搜索定位任何东西 —— 而搜索的全部意义就是「跳到树上的任意一项」。
3. **过滤是视图状态，搜索是全局导航。** 收藏过滤的状态住在普通视图里；搜索层是盖在三个视图上面的全局层，它不该读某一个视图的局部开关。

规定：搜索层**不读**收藏过滤的状态，也**不提供**收藏的筛选开关。树里的每一张卡都参与匹配。

核对：打开收藏过滤，搜一个只存在于别的层的词，结果里仍然有它。

### 2.4 搜索打开卡片进禅模式，统计清单点一条进普通视图

规定：两个入口的去向**就是不一样**，这是有意的：

| 入口 | 去向 | 地址 |
|---|---|---|
| 搜索层打开一张卡片 | 禅模式，落在那张卡上 | `/zen/:folderId/:itemId` |
| 统计清单点一条 | 普通视图，落在那张卡上 | `/folder/:folderId/:itemId` |

理由：

1. **11-21 规格在两处分别写死了这件事。** 第 6 节（禅模式）写「搜索在禅模式里打开一张卡 → 关闭搜索，进入 `/zen/:folderId/:itemId`」；第 7 节（统计视图）写「点一条进入普通视图 `/folder/:folderId/:itemId`……2026-11-25 起这条覆盖基准规格 §3『打开 Focus』」，第 12 节的地址表也写「禅模式（定位）……**搜索用这个。统计清单用普通视图的地址**」。
2. **两者的任务不同。** 搜索是「跳到树上的任意一项」，跳过去是为了**复习那一项**，禅模式是复习发生的地方。统计清单是「这一层里还没掌握的卡」，它是**一层之内的活儿清单**，回到这一层的普通视图才拿得到这一层的轮盘、编辑、删除和面包屑。
3. **改这一条要改 11-21 规格的两处，不能在这里单方面改。** 本文档只记录现状。

核对：搜索打开一张卡 → 地址是 `/zen/…`；统计清单点一条 → 地址是 `/folder/…`。

### 2.5 界面文案

规定：界面上出现的文字一律英文。基准规格里的「今天 / 昨天 / 更早」「没有结果」是中文描述，落到界面上是 `Today` / `Yesterday` / `Earlier` 和 `No results`。

规定：分组标签用 `Today`、`Yesterday`、`Earlier` 三个英文词，不要用中文，也不要自造同义词。

---

## 3. 搜索层的行为

本节逐条照抄基准规格 §3「搜索」，每条给出**核对动作**。这一节是硬要求，实现完要能一条一条点过去。

### 3.1 打开

规定：`Ctrl+K` 打开搜索层；再按一次关掉。macOS 上 `Cmd+K` 做同一件事。

规定：普通视图、禅模式、统计视图**三个视图里各有一个搜索按钮**，效果与 `Ctrl+K` 完全相同。360px 宽度下用触摸也能打开。

规定：三个视图的搜索按钮已经存在（`FileView.jsx` 的 `file-view__search`、`ZenView.jsx` 的 `zen-view__button`、`StatsView.jsx` 的 `stats-view__search`），本轮不改它们的行为，只要求按钮上带 `data-search-trigger` 属性（见 6.4）。

核对：三个视图里分别点一次搜索按钮，三次都打开同一个搜索层；360px 下点搜索按钮能打开。

### 3.2 它是一层，不是新的一页

规定：搜索层盖在**当前视图中间**，底下的视图保持原样。

规定：点击这一层以外的区域关掉它。

规定：关掉之后，仍停在打开它之前的视图和那一项。

核对：在普通视图打开搜索 → 关闭 → 地址没变，聚焦的还是同一张卡；在禅模式打开搜索 → 关闭 → 还在禅模式的同一张卡。

### 3.3 键盘归搜索层

规定：搜索打开时，方向键、`Enter`、`Esc` **只作用于搜索**，底下的视图收不到。

核对：搜索开着时按 `ArrowRight` —— 背后的卡片不翻面；按 `Enter` —— 背后的卡片不翻面，搜索里选中的那一行被打开。

### 3.4 输入

规定：输入框获得焦点。

规定：键入的文字**不写进底下的卡片**。搜索的输入不进数据库（基准规格 §5）。

核对：搜索开着时打字，关闭后底下的卡片标题和正文一个字都没变。

### 3.5 编辑中按 Ctrl+K

规定：正在编辑标题或正文时按下 `Ctrl+K` 或 `Cmd+K`：**已有修改且合法，先保存，再打开搜索。**

规定：修改不合法，**不打开搜索**，并说明原因（是空的还是超长）。

核对：把标题改成空白 → 按 Ctrl+K → 搜索不开，出现一句说明；改成 121 个字符 → 同样不开并说明；改成合法内容 → 按 Ctrl+K → 先存下去（刷新后还在），再打开搜索。

### 3.6 删除确认开着时

规定：删除确认开着时，`Ctrl+K` 和 `Cmd+K` **不打开搜索**。

规定：`Esc` **只取消删除**，不关搜索（那时搜索本来就没开）。

核对：打开删除确认 → 按 Ctrl+K → 什么都没有；按 Esc → 删除确认关掉，东西没删。

### 3.7 搜索开着时

规定：搜索开着时，`Esc` **只关闭搜索**。

规定：搜索开着时，再按一次 `Ctrl+K` / `Cmd+K` **关闭搜索**。

核对：搜索开着时按 Esc → 搜索关掉，底下的视图还在原处；再打开，按 Ctrl+K → 搜索关掉。

### 3.8 空查询

规定：输入去掉首尾空白后为空时，列出**全部**文件夹和卡片，**包括最外层**。

规定：按最后修改时间分组，组别顺序为 `Today`、`Yesterday`、`Earlier`。没有项的组别不显示。

规定：组内按最后修改时间**从新到旧**。时间相同的，按创建时间**从早到晚**。

规定：今天和昨天按**这台浏览器的本地日期**计算。

核对：清空输入框 → 根文件夹出现在结果里；把系统日期往后拨一天 → `Today` 和 `Yesterday` 那一组的内容跟着换。

### 3.9 非空查询

规定：输入去掉首尾空白后不为空时，只列出匹配项，分组规则与 3.8 相同。

规定：匹配是**不区分大小写的子串匹配**。文件夹看**名字**，卡片看**标题和正文**。

规定：范围是整棵树，包含更深层。

规定：没有匹配时显示 `No results`。

核对：搜 `INTEG` → 命中 `Integration`；搜一个只出现在某张卡正文里的词 → 那张卡出现在结果里；搜 `zzzz` → 显示 `No results`，**不是** `Loading…`。

### 3.10 每一行显示什么

规定：每一行显示该项的**图标**、**名字**，以及**路径**。

规定：路径是从**最外层到它的父文件夹**，名字用 ` / ` 连接。

规定：最外层的直接子项，路径**只有最外层的名字**。

规定：**最外层自己那一行不显示路径**（路径位留空，不显示占位符）。

核对：一个两层深的卡片，路径是 `Root / Middle`；根文件夹那一行路径位是空的。

### 3.11 选择

规定：打开时**选中第一行**。

规定：`ArrowUp`、`ArrowDown` 移动选中行，**到头就停，不循环**。

规定：`Enter` 或**点击**打开选中行。

规定：没有行时，`Enter` 什么也不做。

核对：打开后第一行是高亮的；连按 `ArrowUp` → 一直停在第一行；到最后一行再按 `ArrowDown` → 停住。

### 3.12 打开去哪里

规定：**打开文件夹** → 关闭搜索，进入该文件夹的**文件视图**（普通视图）。

规定：**打开卡片** → 关闭搜索，进入这张卡**所属文件夹**的 **Focus**，并落在这张卡上。11-21 规格把 Focus 改成了禅模式，所以地址是 `/zen/:folderId/:itemId`。

核对：搜一个文件夹 → 关闭后地址是 `/folder/<该文件夹 id>`；搜一张卡 → 关闭后地址是 `/zen/<该卡所属文件夹 id>/<该卡 id>`，并且屏幕上就是那张卡。

### 3.13 不做的

规定：不做「仅搜标题」「创建者」「在页面中」「筛选」。不做在新标签页打开、复制链接、命令搜索。

核对：搜索层里没有这些按钮、开关或菜单项。

---

## 4. 搜索层的规则层

### 4.1 规则住在哪

规定：**纯规则**住在 `source/client/src/views/searchActions.js`，它不许 import React、不许读数据库、不许导航。**画**的部分住在 `source/client/src/components/SearchPalette.jsx`。

规定：`searchActions.js` 里**保留**下面这些函数，签名和语义都不改（`source/tests/cases.mjs` 的 S.1–S.11 直接测它们）：

| 函数 | 位置（符号名） | 作用 |
|---|---|---|
| `isSearchShortcut(event, options)` | `searchActions.js` 约 5 行 | 判断这次按键是不是要开搜索。`options.confirmOpen` 为真时返回 false |
| `normalizeQuery(raw)` | 约 20 行 | 去掉首尾空白 |
| `matchesQuery(item, query)` | 约 28 行 | 空查询命中一切；非空时不区分大小写的子串匹配 |
| `dayGroup(updatedAt, now)` | 约 45 行 | 今天 / 昨天 / 更早 |
| `groupSearchResults(items, query, now)` | 约 67 行 | 匹配 + 分组 + 组内排序 |
| `pathLabel(item, ancestors)` | 约 92 行 | 从最外层到父文件夹的路径 |
| `moveSelection(index, direction, count)` | 约 105 行 | 选中行的移动，到头停 |
| `openSearchResult(item)` | 约 127 行 | 这一行打开什么 |

规定：`searchActions.js` 里**新增**两个纯函数：

| 函数 | 签名 | 作用 |
|---|---|---|
| `searchRows(tree)` | `(tree) => row[]` | 把树摊成带 `kind`、`ancestors` 的行。现在这个函数在 `App.jsx` 的 `searchRows`（约 76-103 行），**搬到 `searchActions.js`**，名字不变 |
| `flattenSearchGroups(groups)` | `(groups) => { label, rows: [{ item, index }] }[]` | 把分组摊平成带**连续下标**的顺序表，组的顺序就是 Today、Yesterday、Earlier，空组不出现。现在这段逻辑在 `SearchPalette.jsx` 的 `rendered`（约 68-82 行），**搬到 `searchActions.js`** |

规定：`searchRows` 和 `pathLabel` 必须在同一个文件里 —— 一个拼祖先链，一个把祖先链变成字符串，分开放迟早对不上。`App.jsx` 改成从 `searchActions.js` 导入 `searchRows`。

规定：`SearchPalette.jsx` 里导出给测试用的 `rowName`、`rowPath`（约 15、29 行）也**搬到 `searchActions.js`**，并把 `source/tests/cases.mjs` 第 39 行的 import 改成从 `searchActions.js` 取。

规定：`SearchPalette.jsx` 只剩下「画」的事：读输入、维护选中下标、渲染分组和行、把选中行滚进可视区。

核对：`grep -rn "searchRows" source/client/src` 只有 `searchActions.js` 的定义和 `App.jsx` 的导入；`grep -rn "import.*from.*searchActions" source/client/src/views/searchActions.js` 无结果（它不 import 任何东西）。

### 4.2 分组怎么算

规定：`dayGroup(updatedAt, now)` 按**本地日历日**算：

1. 取 `updatedAt` 的本地日历日 `d`。
2. 取 `now` 的本地日历日 `t`。
3. `d == t` → `Today`。
4. `d == t - 1 天` → `Yesterday`。
5. 其余 → `Earlier`。

规定：**不许用 UTC 的日期算。** 现在 `searchActions.js` 的 `dayGroup`（约 45-65 行）先按本地时间取日界，再用毫秒差除以 `86400000` 再 `Math.round` —— 跨夏令时的那一天会算出 0.875 或 1.125 天，`Math.round` 之后仍然正确，但这是碰巧对的。规定**改成直接比较日历日**：`new Date(y, m, d)` 的年月日三元组相等即同一天，不做毫秒除法。

规定：`now` 由调用方传进来（`SearchPalette.jsx` 现在传 `new Date()`，约 63 行）。**不要在 `searchActions.js` 内部调 `Date.now()`**，函数要能测。

规定：组内排序：先按 `updated_at` 从新到旧；相同则按 `created_at` 从早到晚；再相同则按 `id` 字典序（保证同一份数据每次渲染的顺序一样）。

核对：`source/tests/cases.mjs` 的 S.6、S.7、S.8 继续过；新增一条用例，覆盖跨夏令时的那一天。

### 4.3 「最后修改时间」从哪来

规定：分组用的时间是数据库里的 **`updated_at`**，不是前端记的时间。

规定：`updated_at` 在**创建、改名、改标题、改正文、改掌握状态、改收藏**时更新（基准规格 §5 最后一句）。

规定：树的那一次读（`api_list_tree`）已经带 `updated_at`，所以搜索不需要额外的一次读。取数细节按数据层规格第 2.3 节：树是懒读的，**搜索层打开时**才读树。

规定：`SearchPalette` 从 `useTree()`（数据层规格 2.1 的 hook）拿树，不自己 `fetchTree()`。

核对：网络面板里按 Ctrl+K，出现一次 `api_list_tree`；点一次掌握，**不**出现 `api_list_tree`。

### 4.4 路径怎么拼

规定：路径 = **最外层到父文件夹**这一串文件夹的**名字**，用 ` / ` 连接。

规定的具体算法（`searchRows` 里）：

1. 树的文件夹列表建成 `id → folder` 的表。
2. 对每一行，算出它的**祖先链**：从它的父文件夹往上走到底（最外层），沿途的文件夹按**从外到内**的顺序排好。
   - 文件夹行的父是 `parent_id`；卡片行的父是 `folder_id`。
   - 最外层文件夹自己没有父，祖先链是空的。
3. `pathLabel(item, ancestors)` 把祖先链里的名字用 ` / ` 连起来；祖先链为空时返回空串。

规定：**最外层自己那一行的路径是空串**，界面上不显示路径位（不留占位符、不显示 ` / `）。

规定：名字为空（理论上不会发生，因为数据库不允许空名字）时跳过那一段，不产生 ` / `。

核对：S.9 继续过；新增一条：根文件夹的行路径是 `''`，根的直接子项路径是根的名字，两层深的卡是 `Root / Middle`。

### 4.5 打开去哪里

规定：`openSearchResult(item)` 返回两形状之一，形状不变：

```js
{ target: 'folder', folderId }            // 文件夹
{ target: 'card', cardId, folderId }      // 卡片
```

规定：**卡片的 `folderId` 必须来自树里的 `folder_id`**，因为禅模式的地址要落到「这张卡所属文件夹」。

规定：导航由 `App.jsx` 的 `confirmSearchResult` 做（现在约 443-454 行）：`target === 'folder'` → `navigate('/folder/' + folderId)`；`target === 'card'` → `navigate('/zen/' + folderId + '/' + cardId)`。

规定：**先关搜索，再导航**。顺序反了会出现「地址变了但搜索还开着」。

核对：见 3.12。

---

## 5. 键盘与焦点的完整契约

### 5.1 搜索层关着时

| 键 | 普通视图 | 禅模式 | 统计视图 |
|---|---|---|---|
| `Ctrl+K` / `Cmd+K` | 见 5.3 的前置条件 | 同左 | 同左 |
| `Esc` | 关编辑窗；有未保存提示时先取消那次操作 | 退出禅模式，回普通视图的当前那张卡 | 无动作（统计视图没有 Esc 行为） |
| `ArrowLeft` / `ArrowRight` | 上一张 / 下一张，本层卡片内循环 | 同左 | 无动作 |
| `Enter` | 在大卡上翻面 | 全景档放大聚焦当前卡；聚焦档翻面 | 无动作 |
| `Tab` | 在页面里正常移动焦点 | 同左 | 同左 |
| 在输入框里打字时 | 方向键、`Enter`、`Esc` 只作用于输入 | 同左 | 同左 |

规定：这一张表描述的是**底下视图自己的行为**，前提是**没有浮层开着**。

### 5.2 搜索层开着时

| 键 | 作用 |
|---|---|
| 打印字符 | 只进搜索输入框 |
| `Backspace` / `Delete` | 只改搜索输入框 |
| `ArrowDown` | 选中下一行；已在最后一行时**不动** |
| `ArrowUp` | 选中上一行；已在第一行时**不动** |
| `Enter` | 打开选中的那一行；没有行时什么也不做 |
| `Esc` | 关闭搜索层 |
| `Ctrl+K` / `Cmd+K` | 关闭搜索层 |
| `Tab` | 焦点在层内**循环**（从最后一个 Tab 回第一个，`Shift+Tab` 从第一个回最后一个） |
| `Shift+Tab` | 同上，方向相反 |
| 其它键 | 不传到底下的视图 |

规定：底下视图的键盘**全部失效**。实现办法是第 6 节的浮层栈：任何视图级的全局键盘处理，在动手之前先问 `isOverlayOpen()`，为真就直接返回。

规定：这一条**必须**覆盖这三处现在会抢键的地方：

| 位置 | 现在做什么 | 改成 |
|---|---|---|
| `ArcGallery.jsx` 约 499-529 行的捕获阶段 Enter 处理器 | 翻面 | 浮层开着时直接返回 |
| `ArcGallery.jsx` 约 531 行起的方向键处理器 | 换卡 | 同上 |
| `FileView.jsx` 约 604-643 行的编辑期键盘 effect | Esc 关编辑窗、方向键换卡 | 同上 |
| `ZenView.jsx` 的全局键盘处理 | 换卡、退出 | 同上 |
| `FileTree.jsx` 约 58-70 行的 Esc 监听 | 关面板 | 交给浮层机制，删掉这段 |

核对：搜索开着时按 `ArrowRight` → 背后的卡不换；按 `Enter` → 背后的卡不翻；按 `Esc` → 只关搜索。

### 5.3 Ctrl+K 的前置条件

规定的完整流程（`App.jsx` 的全局键盘处理，现在约 402-437 行）：

1. 这次按键不是 `Ctrl+K` / `Cmd+K` → 不由这里处理。
2. 是 `Ctrl+K` / `Cmd+K`：
   a. **删除确认开着** → 吞掉，什么都不做（基准规格 §3）。
   b. **新建文件夹小窗开着** → 吞掉，什么都不做（第 10.3 节）。
   c. **未保存提示开着** → 吞掉，什么都不做（第 10.4 节）。
   d. **文件树面板开着** → 先关掉文件树面板，再往下走（第 10.5 节）。
   e. **搜索层开着** → 关闭搜索层，结束。
   f. 其它情况 → 走「先保存再开」：
      - 调 `runPendingCommit()`（`pendingCommit.js` 约 25 行）。
      - 返回 `{ ok: false, message }` → **不开搜索**，把 `message` 显示在应用级横幅上，结束。
      - 返回 `{ ok: true }` → 打开搜索层。

规定：第 f 步里的 `runPendingCommit()` 必须在**打开搜索之前 await 完**。现在是 `.then(...)`（`App.jsx` 约 413-419 行），保持这个形状。

规定：**这条路径是唯一的。** `FileView.jsx` 现在自己在标题输入框和文件夹改名输入框上处理 `Ctrl+K`（`onTitleKeyDown` 约 782-790 行、`onRenameKeyDown` 约 860-868 行），这两段**删掉** —— 它们绕过了浮层栈和保存前置，会出现两条路径给出两种结果。删掉之后，`Ctrl+K` 一律由 `App.jsx` 的全局处理接，走 `runPendingCommit()`。

核对：在标题输入框里按 Ctrl+K → 先保存（刷新后还在）→ 搜索打开；标题非法 → 不开搜索，出现说明。

### 5.4 关闭时焦点还给谁

规定：搜索层关闭后，焦点还给**打开它的那个按钮**。

规定：这个按钮由三处提供，缺一不可：

| 打开方式 | 归还给 |
|---|---|
| 点某个视图的搜索按钮 | **那个按钮自己**。视图调 `onOpenSearch` 时把 `event.currentTarget` 传上来 |
| 按 `Ctrl+K` | 焦点当时所在的那个元素；它已经不在了就退到**当前视图的搜索按钮**（用 `data-search-trigger` 找，见 6.4） |
| 搜索层自己打开的结果（点结果） | 不适用（搜索层已经没了，导航走了） |

规定：归还时如果目标元素已经不在文档里（视图被换掉了），**不许**把焦点丢给 `<body>` —— 退到当前视图的搜索按钮。

核对：用鼠标点搜索按钮 → 打开 → 用 `Esc` 关闭 → 焦点回到那个搜索按钮（DevTools 里 `document.activeElement` 是它）。

---

## 6. 共用的焦点陷阱机制

### 6.1 选型：一个组件 + 一个 hook

规定：**新建两个文件**：

| 文件 | 内容 |
|---|---|
| `source/client/src/overlayStack.js` | 浮层栈 + `useFocusTrap` hook。纯 JS，不含 JSX |
| `source/client/src/components/Overlay.jsx` | `<Overlay>` 组件，画遮罩和面板 |

规定：**五个模态全部用 `<Overlay>`**，不许再有第二套。

规定：`FileView.jsx` 约 990-1004 行那段自己写的 `inert` effect **删掉**，改由 `<Overlay>` 统一做 —— 现在这段逻辑和新的机制会互相覆盖（一个把 `inert` 设成 false，另一个刚设成 true）。

### 6.2 浮层栈

规定：`overlayStack.js` 导出：

```js
export function pushOverlay(id)      // 返回一个出栈的函数
export function isOverlayOpen()      // 栈非空就是 true
export function topOverlayId()       // 栈顶的 id，没有就是 null
```

规定：栈是**后进先出**的。浮层按 `id` 入栈，出栈函数只移除**自己那一个**（和 `pendingCommit.js` 的 `registerPendingCommit` 同一个写法：比较身份再清空，见 `pendingCommit.js` 约 13-20 行）。

规定：`isOverlayOpen()` 是视图级键盘处理的**唯一**判据。任何视图在处理全局按键之前先问它。

### 6.3 `<Overlay>` 的 props

```jsx
<Overlay
    active={open}                 // 还在 DOM 里就是 true
    id="search"                   // 进浮层栈的 id
    layerClassName="search-layer"
    panelClassName="search-layer__panel"
    inertContainer={containerRef} // 背景所在的容器（见 6.5）
    initialFocus="[data-overlay-initial-focus]"   // 见 6.4
    restoreFocus={triggerRef}    // 打开它的那个按钮（见 6.4、5.4）
    label="Search"                // aria-label
    labelledBy={undefined}        // 或 aria-labelledby 的 id
    onDismiss={closeSearch}       // 点外面
    onEscape={closeSearch}        // Esc（默认用 onDismiss）
    dismissOnOutside={true}       // 点外面要不要关
>
    {children}
</Overlay>
```

规定：`<Overlay>` 画两样东西：遮罩层（`role="presentation"`，点它调 `onDismiss`）和面板（`role="dialog" aria-modal="true"`）。

规定：面板的 `aria-label` 用 `label`，有 `labelledBy` 时改用 `aria-labelledby`。

### 6.4 初始焦点

规定：面板打开时，焦点放在下面这个顺序里**第一个**满足条件的元素上：

1. `initialFocus` 选择器匹配到的、**没有 `disabled`** 的元素；
2. 匹配到的第二个（选择器可以匹配多个，按文档顺序）；
3. 面板容器本身（面板带 `tabIndex={-1}`，可以接收焦点）。

规定：标记方式是在元素上加 `data-overlay-initial-focus` 属性。五个浮层各标什么：

| 浮层 | 标在谁身上 | 理由 |
|---|---|---|
| 搜索层 | 输入框 | 打开就能打字 |
| 删除确认 | **Cancel** 按钮 | 破坏性操作，默认焦点在安全的一边 |
| 新建文件夹小窗 | 输入框 | 打开就能命名 |
| 未保存提示 | **Save** 按钮；Save 被 `disabled` 时用 **Cancel** | 见下 |
| 文件树面板 | **面板容器**（`tabIndex={-1}`） | 面板是一棵可滚动的树，落在容器上而不是某一个条目上 |

规定：未保存提示的 Save 按钮**可能被 `disabled`**（`FileView.jsx` 的 `editCanSave()` 约 537 行，Save 的 `disabled={!editCanSave()}` 约 1376 行）。`disabled` 的按钮收不到焦点，所以规则是「Save 不可用时焦点落在 Cancel」。实现方式：Save 标 `data-overlay-initial-focus`，Cancel 标 `data-overlay-initial-focus-fallback`（或者用选择器 `'[data-overlay-initial-focus]:not([disabled]), [data-overlay-initial-focus-fallback]'`），由 `<Overlay>` 按 6.4 的顺序挑。

规定：**新建文件夹小窗的输入框现在有 `autoFocus`**（`FileView.jsx` 约 1308 行）。改成 `<Overlay>` 的初始焦点机制，**删掉 `autoFocus`** —— 两套机制同时用会打架。

规定：**删除确认的 Cancel 上的 `autoFocus`**（`App.jsx` 约 593 行）同样删掉。

规定：**文件树面板的 Close 按钮上的 `autoFocus`**（`FileTree.jsx` 约 85 行）删掉，焦点落在面板容器上。

核对：打开删除确认 → 焦点在 Cancel；打开未保存提示（Save 可用）→ 焦点在 Save；打开未保存提示（标题非法，Save 被禁用）→ 焦点在 Cancel；打开搜索 → 焦点在输入框。

### 6.5 焦点陷阱的三件事

规定：**打开时记住** `document.activeElement`，**关闭时归还**。

规定：归还的前提是这个元素**还在文档里**（`isConnected`）。不在了就退到 `restoreFocus` 指定的元素；再不行就不动（不许主动 `blur()`，也不许把焦点丢给 `<body>`）。

规定：**Tab / Shift+Tab 在层内循环。** 实现：在 `document` 上挂一个 `keydown` 监听（**捕获阶段**），`event.key === 'Tab'` 时：

1. 取面板里所有可聚焦元素（`a[href]`、`button:not([disabled])`、`input:not([disabled])`、`select`、`textarea`、`[tabindex]:not([tabindex="-1"])`，按文档顺序）。
2. 一个都没有 → `preventDefault()`，焦点留在面板容器上。
3. `Shift+Tab` 且当前焦点是**第一个**（或不在列表里）→ `preventDefault()`，焦点移到**最后一个**。
4. 不按 `Shift+Tab` 且当前焦点是**最后一个**（或不在列表里）→ `preventDefault()`，焦点移到**第一个**。

规定：捕获阶段监听**只处理 Tab**。方向键、`Enter`、`Esc` 由面板自己的 `onKeyDown` 处理（冒泡阶段），不要在捕获阶段拦。

规定：**背景内容加 `inert`。** 规则是「把 `inertContainer` 里**不包含面板自己**的那些元素子节点**全部**设成 `inert`」：

- 搜索层：`inertContainer` = `.app-shell`；面板在 `.search-layer__host` 里（`display: contents`，见 `views.css` 约 93-95 行），所以 `.app-shell__content` 被设成 inert，搜索层自己不受影响。
- 删除确认：`inertContainer` = `.app-root`；`AppShell` 那一块被设成 inert，删除确认是 `.app-root` 的另一个子节点，不受影响。
- 新建文件夹小窗、未保存提示：`inertContainer` = `.file-view--panel`（`FileView.jsx` 约 1032 行的根）；顶栏、舞台、Dock、编辑板都被设成 inert，小窗自己不受影响。
- 文件树面板：`inertContainer` = `.file-view--panel`；同理。

规定：`inert` 用**属性**设置（`element.inert = true`），不要用 `aria-hidden` —— `aria-hidden` 不会移出焦点顺序，还要另外配焦点陷阱；`inert` 两件事一起做（不可聚焦、不可点击、读屏跳过）。

规定：浮层关闭时把设过 `inert` 的元素**全部还原**（`element.inert = false`），包括浮层被中途卸载的情况（cleanup 函数里还原）。

规定：`<Overlay>` 的 `active` 为假时**卸载**遮罩和面板。`active` 的含义是「还在 DOM 里」，不是「动画播完了」—— 这一条是修 9 号缺陷（文件树 Esc 在动画期间无效）的关键。

### 6.6 焦点陷阱的接线

规定：五个模态的组件都改成用 `<Overlay>` 包住自己的面板：

| 组件 | 现在 | 改成 |
|---|---|---|
| `SearchPalette` | 自己画 `.search-layer` + `.search-layer__panel` | `<Overlay layerClassName="search-layer" panelClassName="search-layer__panel">` |
| `App.jsx` 的 `deleteDialog` | 自己画 `.confirm-layer` + `.confirm-dialog` | `<Overlay layerClassName="confirm-layer" panelClassName="confirm-dialog">` |
| `FileView.jsx` 的新建文件夹小窗 | 自己画 `.file-view__prompt-layer` + `.file-view__prompt` | `<Overlay layerClassName="file-view__prompt-layer" panelClassName="file-view__prompt">` |
| `FileView.jsx` 的未保存提示 | 同上 | 同上 |
| `FileTree` | 自己画 `.file-tree` + `.file-tree__panel` | `<Overlay layerClassName="file-tree" panelClassName="file-tree__panel">` |

规定：`.file-tree` 现在的结构是「外层 `.file-tree` 里放 `.file-tree__scrim` 和 `.file-tree__panel`」，和 `<Overlay>` 的结构不同。改成 `<Overlay>` 的结构后，**遮罩单独一个元素**（`.file-tree__scrim`），面板是它的兄弟。

核对：五个模态逐一打开 → Tab 一直在层内转，焦点永远不落到背后的页面上；关闭 → 焦点回到打开它的那个按钮。

---

## 7. 每个覆盖层的契约

### 7.1 总表

| | 搜索层 | 删除确认 | 新建文件夹小窗 | 未保存提示 | 文件树面板 |
|---|---|---|---|---|---|
| **触发** | `Ctrl+K` / `Cmd+K`；三个视图的搜索按钮 | Dock 的删除按钮；文件树里的文件夹删除按钮 | Dock 的「创建 → 创建文件夹」 | 编辑中换卡或关编辑窗，草稿有改动 | 顶栏的侧栏按钮 |
| **要确认吗** | 否 | **是**（它就是确认） | 否（提交前校验） | **是**（保存 / 丢弃 / 取消） | 否 |
| **标题** | 无标题（只有输入框） | `Delete card “X”?` / `Delete folder “X”?` | `New folder` | `Save changes to “X”?` | `Files` |
| **正文** | 无 | `removalConfirmText(...)` 的句子（写明将去掉几个文件夹、几张卡） | 无（只有输入框） | `editProblem()` 的原因（非法时） | 无 |
| **控件文字** | placeholder `Search folders and cards`；关闭 `Close search`；分组 `Today` / `Yesterday` / `Earlier`；空态 `No results` | `Cancel`、`Delete` | placeholder / `aria-label` `Folder name`；`Cancel`、`Create` | `Cancel`、`Discard`、`Save` | `Close` |
| **初始焦点** | 输入框 | **Cancel** | 输入框 | **Save**（不可用时 Cancel） | **面板容器** |
| **Esc** | 关闭搜索 | 取消删除，不删 | 关闭小窗，不创建 | 取消那次操作，回到编辑板 | 关闭面板 |
| **点外面** | 关闭搜索 | 取消删除，不删 | 关闭小窗，不创建 | **什么都不做**（关掉等于丢草稿） | 关闭面板（点遮罩） |
| **关闭后焦点还给** | 打开它的那个搜索按钮 | 触发它的那个删除按钮 | Dock 的「创建」按钮 | 编辑板里的标题输入框 | 顶栏的侧栏按钮 |
| **z-index** | `--rl-z-palette`（70） | `--rl-z-dialog`（80） | `--rl-z-dialog`（80） | `--rl-z-dialog`（80） | `--rl-z-tree`（75） |
| **面板底 / 边框 / 阴影** | `--rl-surface` / `--rl-line-strong` / `--rl-shadow-dialog` | `--rl-surface` / `--rl-line-strong` / `--rl-shadow-dialog` | 同左 | 同左 | `--rl-surface` / `--rl-line-strong` / `--rl-shadow-dialog` |

规定：文案里引号统一用 `“”`（现在 `App.jsx` 约 589 行和 `FileView.jsx` 约 1361 行已经是这样）。

规定：删除确认的正文用 `removalConfirmText`（`source/client/src/views/fileActions.js`，数据层规格 7.1 说它保留），**不另写一句**。这句话要写出将去掉的文件夹数量和卡片数量，被选中的那项自己算进去。

规定：删除确认的标题和正文**分开**：标题是被删项的名字，正文是数量。

### 7.2 不是模态的一层

规定：**创建菜单**（`FileView.jsx` 约 1270-1292 行，`role="menu"`）**不是模态**，不进浮层栈，不做焦点陷阱，不加 `inert`。

规定：创建菜单开着的时候按 `Ctrl+K` → **关掉创建菜单，然后开搜索**。理由：菜单里没有草稿要丢（它只有两个入口），而它是底层的一个浮层，按 5.3 的规则（文件树面板开着时先关面板再开搜索）同样处理。

规定：创建菜单开着的时候按 `Esc` → 关菜单。

核对：打开创建菜单 → 按 Ctrl+K → 菜单关了，搜索开了。

---

## 8. 搜索层的外观

### 8.1 令牌

规定：搜索层的颜色、字体、间距、圆角、阴影、动效**全部用设计系统规格的令牌**，不许写字面量。

| 位置 | 令牌 |
|---|---|
| 面板底色 | `--rl-surface` |
| 面板边框 | `--rl-line-strong`，1px |
| 面板圆角 | `--rl-radius-md`（12px） |
| 面板阴影 | `--rl-shadow-dialog` |
| 遮罩 | `--rl-scrim` |
| 搜索栏下的分隔线 | `--rl-line` |
| 名字 | `--rl-ink` |
| 路径 | `--rl-ink-muted` |
| 选中的那一行 | `--rl-surface-raised` |
| 分组标签 | `--rl-ink-muted` |
| 焦点环 | `--rl-accent`，`outline: 2px solid var(--rl-accent); outline-offset: 3px` |
| 层级 | `--rl-z-palette`（70） |
| 字体 | `--rl-font-sans` |
| 动效 | 进入/退出 `--rl-dur-slow`（320ms）+ `--rl-ease-standard`；悬停 `--rl-dur-fast`（120ms） |

规定：**`--search-layer-surface` 和 `--search-layer-text` 两个令牌删掉**（`views.css` 约 32-33 行和约 57-58 行）。搜索层和别的卡片是同一张纸，不该有专门的底色令牌。

规定：**面板的阴影换成 `--rl-shadow-dialog`**。现在 `SearchPalette.css` 约 21 行的 `0 24px 48px -24px rgba(0,0,0,0.6)` 是纯黑、不带暖调，和牌面的暖影不是一个体系（设计系统规格第 6.4 节点名了它）。

规定：**面板加 1px 边框**，用 `--rl-line-strong`。现在搜索层没有边框，别的面板都有。

规定：**搜索栏下的分隔线换成 `--rl-line`**。现在 `SearchPalette.css` 约 29 行是 `rgba(127,127,127,0.25)` 的冷灰。

规定：**选中的那一行的底色换成 `--rl-surface-raised`**。现在约 100 行是 `rgba(127,127,127,0.18)`。

规定：`.search-layer` 的 `z-index` 从字面量 `50`（`SearchPalette.css` 约 6 行）换成 `var(--rl-z-palette)`。

核对：`grep -rn 'z-index' source/client/src --include='*.css' | grep -v 'var(--rl-z'` 返回 0 行；`grep -rn 'search-layer-surface\|search-layer-text' source/client/src` 返回 0 行。

### 8.2 尺寸

规定：

| 东西 | 值 |
|---|---|
| 面板宽度 | `min(640px, 100% - 32px)` |
| 面板最大高度 | `70vh` |
| 搜索栏高度 | 至少 56px（输入框 44px + 上下各 8px 留白） |
| 输入框高度 | 至少 44px（触控目标底线） |
| 输入框字号 | 16px |
| 结果行高 | 至少 44px（触控目标），行内文字 15px |
| 路径字号 | 13px |
| 分组标签字号 | 12px，大写，字距 `0.05em` |
| 分组标签上下留白 | 8px |
| 结果列表上下留白 | 8px |
| 行与行之间 | 2px |
| 关闭按钮 | 桌面 28px；≤720px 时 44px（设计系统规格 9.3 节点名了「搜索层的关闭 28px」不合格） |

规定：结果行是**两行**结构：第一行是图标 + 名字，第二行（缩进对齐图标右边）是路径。现在路径和名字在同一行（`SearchPalette.jsx` 约 228-231 行是 `flex` 的一行），窄屏上名字和路径会挤在一起。

核对：搜一个路径很长的结果，路径在名字下面一行，不截断名字。

### 8.3 360px 下

规定：≤720px 时：

| 东西 | 值 |
|---|---|
| 遮罩层的内边距 | 12px（四边） |
| 面板宽度 | `100%`（占满去掉 12px 边距后的宽度） |
| 面板最大高度 | `calc(100dvh - 24px)` |
| 面板顶端 | 12px（**不是**现在的 `10vh` —— 640px 高的屏幕上 10vh 是 64px，列表就没地方了） |
| 搜索栏 | 56px，吸顶（滚动时不动） |
| 结果列表最小高度 | 120px（空态时面板不塌成一条） |
| 分组标签 | 上下 8px，12px |
| 结果行 | 48px（比 44px 的底线更宽裕，照顾触摸） |
| 空态 / 加载态文字 | 上下 24px 留白，16px |

规定：360px 下**不出现横向滚动**。

规定：结果列表自己滚动，搜索栏和面板都不动。

核对：360px 打开搜索层 → 输入框在最上面、占满宽、能看到至少两行结果；列表能滚到底；没有横向滚动条。

### 8.4 滚动条

规定：搜索层的结果列表用和其它次要滚动容器一样的细滚动条。现在 `views.css` 约 320-368 行已经给 `.stats-view__list`、`.arc-gallery__face--back`、`.edit-board` 做了，**搜索层没做**。

规定：把 `.search-layer__rows` 加进那四组选择器（浅色、深色、`::-webkit-scrollbar` 的宽度、轨道、拇指、悬停），**沿用现有的值**，不另写一套。

规定：滚动条的颜色也跟着换成暖纸令牌（设计系统规格第 6 节：`rgba(24, 53, 46, 0.18)` 是 Moss 一代的字面量，要换成 `--rl-ink` 的透明度变体）。这一条由设计系统规格那一轮统一改，本规格只要求**搜索层在列表里**。

核对：结果超过一屏 → 出现细滚动条，样式和其它列表一样。

---

## 9. 加载态、空态、无结果

现在这三件事被混成了一件事：`SearchPalette.jsx` 约 203-205 行只要 `rowCount === 0` 就显示 `No results`。规定拆成三种：

| 状态 | 条件 | 显示 |
|---|---|---|
| **加载中** | 树还在读（store 的树快照 `status === 'loading'` 或 `'idle'`） | `Loading…` |
| **读失败** | 树读失败（`status === 'error'`） | `The tree could not be read.`（同时按数据层规格 4.3 由 store 报一次横幅） |
| **就绪，没有匹配** | 树读完了，查询非空，结果是 0 行 | `No results` |
| **就绪，空查询** | 树读完了，查询为空 | 列出全部（3.8） |

规定：`SearchPalette` 增加一个 `status` prop，取 `'loading' | 'error' | 'ready'`。

规定：**加载态和错误态都替换整个结果区**（不显示分组标题，不显示 `No results`）。

规定：加载态的文案是 `Loading…`（三个点是一个字符 `…`，不是三个 `.`；现在 `App.jsx` 约 176 行用的是 `Loading the tree…`）。

规定：查询为空**且**树还在读的时候，显示 `Loading…`，不是空列表也不是 `No results`。

核对：断网后按 Ctrl+K → 显示 `Loading…` 或 `The tree could not be read.`，**不是** `No results`；恢复网络 → 自动变成全部结果。

---

## 10. Ctrl+K 的完整契约

### 10.1 一条原则

规定：**一条浮层要不要接管 `Ctrl+K`，看它有没有「未决的东西」。**

| 浮层 | 有没有未决的东西 | `Ctrl+K` | `Esc` |
|---|---|---|---|
| 删除确认 | 有：一个待定的破坏性决定 | **不打开搜索**（基准规格 §3） | 只取消删除 |
| 新建文件夹小窗 | 有：一个待定的名字 | **不打开搜索** | 关闭小窗（名字不保留） |
| 未保存提示 | 有：一份待定的草稿 | **不打开搜索** | 取消那次操作（草稿还在） |
| 文件树面板 | 没有：只是导航 | **关掉面板，然后打开搜索** | 关掉面板 |
| 搜索层 | 没有 | **关闭搜索** | 关闭搜索 |

理由：前三个层握着用户的一点点心血或者一个要确认的决定，第二个浮层抢键盘会让用户丢掉它；后两个没有草稿，挡住 `Ctrl+K` 只会让用户按了没反应。

### 10.2 三个视图里

规定：三个视图里 `Ctrl+K` / `Cmd+K` 的效果**完全一样**：开搜索（走 5.3 的前置条件）。

规定：三个视图的搜索按钮和 `Ctrl+K` 的效果**完全一样**。

核对：在普通视图、禅模式、统计视图里分别按 Ctrl+K，三次都打开同一个搜索层。

### 10.3 正在编辑标题或正文

规定的流程：

1. 调 `runPendingCommit()`。
2. 有草稿且合法 → 存下去 → 打开搜索。
3. 有草稿但不合法 → **不开搜索**，把原因显示在**应用级横幅**上（`.app-error`，`App.jsx` 约 608-615 行）。
4. 没有草稿 → 直接打开搜索。

规定：**存草稿不关掉编辑板。** 编辑板留在原处，搜索盖在上面；关掉搜索回到编辑板时，内容已经是存好的。

规定：`runPendingCommit()` 的注册**必须接到在用的编辑器上**。现在 `pendingCommit.js` 约 13 行的 `registerPendingCommit` 只有 `CardTile.jsx` 和 `FolderTile.jsx` 两个注册者，**这两个文件是死代码，没有任何 import**。

规定：**删掉 `CardTile.jsx` 和 `FolderTile.jsx`**（连同它们自己的 CSS），改由 `FileView.jsx` 注册。

规定：在用的三个编辑器都要注册：

| 编辑器 | 在哪 | 注册什么 |
|---|---|---|
| 卡片标题 + 正文 | `FileView.jsx` 的 `editDraft` / `commitEdit`（约 645-674 行） | 标题或正文有改动时，返回 `{ ok: true }`（存下去）或 `{ ok: false, message }`（非法） |
| 层名 | `FileView.jsx` 的 `titleEditing` / `commitLevelTitle` | 同上 |
| 文件夹改名 | `FileView.jsx` 的 `renamingFolderId` / `commitFolderRename` | 同上 |

规定的注册写法（在 `FileView.jsx` 里，用一个 effect）：

```js
useEffect(() => {
    if (!editing && !titleEditing && !renamingFolderId) {
        return undefined
    }
    return registerPendingCommit(async () => {
        if (editing) return commitEdit()
        if (titleEditing) return commitLevelTitle()
        if (renamingFolderId) return commitFolderRename(renamingFolder)
        return { ok: true }
    })
}, [editing, titleEditing, renamingFolderId, editDraft, titleDraft, renameDraft])
```

规定：注册函数**返回的出栈函数就是 cleanup**，编辑器关掉就注销。

规定：commit 函数的返回值形状统一成 `{ ok: true }` 或 `{ ok: false, message }`。`commitEdit` 现在返回布尔值（`FileView.jsx` 约 645-674 行），**改成这个形状**；`commitLevelTitle` 和 `commitFolderRename` 同理（它们现在返回布尔值并各自 `reportError`）。改成返回 `{ ok, message }` 之后，**报告错误的责任上移到 `App.jsx`**（横幅），编辑器自己不报。

规定：**没有改动时 commit 函数立刻返回 `{ ok: true }`，不发请求。**

规定：`App.jsx` 拿到 `{ ok: false, message }` 时的横幅文案，用 `message`；`message` 为空时用 `The change cannot be saved.`

核对：编辑板里把标题清空 → 按 Ctrl+K → 搜索不开，横幅出现原因；把标题改成合法的 → 按 Ctrl+K → 存下去，搜索打开；关掉搜索 → 焦点回到编辑板，内容是存好的；刷新 → 标题是新的。

### 10.4 删除确认开着

规定：删除确认开着时 `Ctrl+K` / `Cmd+K` **什么都不做**（基准规格 §3）。

规定：`Esc` **只取消删除**，不关搜索（那时搜索没开），也不做别的。

规定：这一条由 `isSearchShortcut(event, { confirmOpen: true })` 保证（`searchActions.js` 约 5-18 行，S.2 直接测它）。保留这个调用形状。

核对：S.2 继续过；浏览器里打开删除确认按 Ctrl+K，屏幕上没有任何变化。

### 10.5 文件树面板开着

规定：**关掉文件树面板，然后打开搜索。**

规定：文件树的关闭走它自己的动画（`--rl-dur-slow`，320ms），搜索层在面板开始收拢时就可以出现 —— 两者不在同一个 z-index 层上（文件树 75，搜索 70，但文件树是 `position: fixed` 盖全屏，搜索的遮罩在它下面）。

规定：为了不出现「文件树收拢动画盖在搜索上面」，**文件树的收拢期间**把 `.file-tree` 的 `z-index` 降到 `--rl-z-base`（0），或者在收拢期间给它加 `pointer-events: none`。

规定：搜索打开后，文件树面板**卸载**（`treeOn` 置假），不在 DOM 里。

核对：打开文件树 → 按 Ctrl+K → 面板滑出、搜索出现，面板不挡着搜索；关掉搜索 → 回到普通视图，文件树没有再出现。

### 10.6 未保存提示开着

规定：**不开搜索。**

规定：`Esc` 取消那次操作（换卡或关编辑窗），**回到编辑板**，草稿还在。

规定：这一条和现在 `FileView.jsx` 约 612-617 行的行为一致（`Esc` → `setUnsaved(null)`），保留。

核对：编辑板里有改动 → 换卡 → 出现未保存提示 → 按 Ctrl+K → 什么都没有；按 Esc → 提示关掉，回到编辑板，草稿还在。

---

## 11. 打开卡片为什么进禅模式（补记）

规定：搜索打开一张卡片进 `/zen/:folderId/:itemId`。

理由和 2.4 一样，这里补一条实现上的：**`openSearchResult` 返回的 `folderId` 是卡片的 `folder_id`**，禅模式的地址要靠它。`App.jsx` 的 `confirmSearchResult`（约 443-454 行）现在就是这么导航的，保持。

规定：统计清单的入口**不共用**这条路径。统计清单在 `StatsView.jsx` 里，它自己导航到 `/folder/...`。

---

## 与既有规格的冲突

| 本规格 | 既有规格原文 | 结论 |
|---|---|---|
| 5.1 键盘表：搜索开着时底下视图的键盘全部失效 | `2026-11-21-reviewlab-file-overview-spec.md` 第 13.1 节：「`Esc`｜关闭编辑窗 / 关闭搜索层｜退出禅模式」 | **以本规格为准**：搜索开着时 `Esc` 只关搜索，退出禅模式要等搜索关掉 |
| 5.3 `Ctrl+K` 走 `runPendingCommit()` 一条路径 | 现在 `FileView.jsx` 的 `onTitleKeyDown`（约 782-790 行）和 `onRenameKeyDown`（约 860-868 行）各自处理 `Ctrl+K` | **以本规格为准**：这两段删掉，统一走浮层栈 + `runPendingCommit()` |
| 10.3 删掉 `CardTile.jsx` 和 `FolderTile.jsx` | 它们现在是 `pendingCommit.js` 的唯一注册者 | **以本规格为准**：两个文件是死代码（没有任何 import），注册改由 `FileView.jsx` 做 |
| 4.1 `searchRows` 搬到 `searchActions.js` | `2026-11-30-reviewlab-data-layer-spec.md` 2.3 节：「`App.jsx` 里的 `searchRows`（76-103 行）**继续留在 `App.jsx`**，它是一个纯函数，输入换成 store 的树」 | **以本规格为准**：那条规定的理由是**输入**要换成 store 的树（这一点照办），位置改搬 —— `searchRows` 拼的祖先链和 `pathLabel` 拼的路径必须在一起，两个文件分开迟早对不上 |
| 4.1 `rowName` / `rowPath` 搬到 `searchActions.js` | 现在在 `SearchPalette.jsx`（约 15、29 行），`source/tests/cases.mjs` 第 39 行从那里导入 | **以本规格为准**：两个函数是纯规则，搬走；测试的 import 跟着改 |
| 6.5 背景加 `inert` | `2026-11-30-reviewlab-design-system-spec.md` 9.2 节只规定了底部栏的 `inert` | **不冲突**：本规格把同一手法推广到浮层，规则一致 |
| 8.1 搜索层用 `--rl-surface`，删掉 `--search-layer-surface` | `2026-11-25-reviewlab-warm-paper-spec.md` 第 2 节：「卡片、搜索层、对话框继续用 `--rl-surface`」 | **维持既有**：暖纸规格本来就是这个意思，实现里多出来的 `--search-layer-surface` 是走偏，现在改回来 |
| 2.3 搜索不受收藏过滤影响 | `2026-11-21-reviewlab-file-overview-spec.md` 第 5.3 节：收藏位「这一轮**只做成只读占位**：显示数量，**不做过滤**」；D3 要求收藏过滤真正实现 | **维持既有**：过滤是本层的事，搜索是整棵树的事，两者范围不同，见 2.3 的三条理由 |
| 2.4 搜索打开卡片进禅模式；统计清单点一条进普通视图 | 11-21 规格第 6 节（禅模式）「搜索在禅模式里打开一张卡 → 关闭搜索，进入 `/zen/:folderId/:itemId`」；第 7 节（统计）「点一条进入普通视图 `/folder/:folderId/:itemId`……2026-11-25 起这条覆盖基准规格 §3」；第 12 节地址表：「搜索用这个。统计清单用普通视图的地址」 | **维持既有**：两个入口的去向是 11-21 规格分别写死的，本规格只记录，不改 |
| 3.5 / 10.3 编辑中按 Ctrl+K：先保存再开 | 基准规格 §3 搜索：「正在编辑标题或正文时按下 Ctrl+K 或 Cmd+K：已有修改且合法，先保存，再打开搜索。修改不合法，不打开搜索，并说明原因」 | **维持既有**：本规格补的是**怎么接上**（现在接不上，见 1 号表第 5 行） |
| 10.1 新建文件夹小窗和未保存提示吞掉 `Ctrl+K` | 基准规格 §3 只写了「删除确认开着时，Ctrl+K 和 Cmd+K 不打开搜索」 | **以本规格为准**：这是新增的一条，理由见 10.1。基准规格没写这两处，本规格补齐 |
| 9 三态分开（加载 / 读失败 / 无结果） | 基准规格 §3 只写了「没有匹配时显示『没有结果』」 | **以本规格为准**：新增加载态和读失败态。现在三种情况都显示 `No results`（见 1 号表第 4 行） |
| 8.1 搜索层用 `--rl-shadow-dialog` | 现在 `SearchPalette.css` 约 21 行是 `0 24px 48px -24px rgba(0,0,0,0.6)`；`2026-11-30-reviewlab-design-system-spec.md` 6.4 节点名了它 | **以设计系统规格为准**：换掉 |
| 8.2 / 8.3 尺寸与 360px 排版 | 现在 `SearchPalette.css` 约 10 行 `padding: 10vh 16px 16px`，360px 下几乎占满全屏 | **以本规格为准**：新增这一节 |
| 6.1 五层共用一个焦点陷阱 | 现在五层各自为政（见 1 号表第 8 行） | **以本规格为准**：新增这一节 |
| 5.2 底下视图的键盘失效 | `2026-11-21-reviewlab-file-overview-spec.md` 第 13.1 节的键盘表按视图分列，没有浮层这一列 | **以本规格为准**：新增 5.2 的表 |
| 5.2 / 10.3 浮层栈 | `2026-11-30-reviewlab-data-layer-spec.md` 没有提浮层 | **不冲突**：数据层管取数和错误，不管浮层 |
| 搜索层没有地址 | 基准规格 §3：「搜索层没有地址。刷新之后搜索层是关着的」；`2026-11-21-reviewlab-file-overview-spec.md` 第 12 节的地址表里搜索层那一行是「没有地址」 | **维持既有**：本规格一条也不改 |
| 配色、字号、间距、动效、层级 | `2026-11-30-reviewlab-design-system-spec.md` | **以设计系统规格为准**：本规格一个色值、一个像素都不另定，只引用令牌 |

---

## 验收清单

每一条都能在浏览器或终端里做。

**搜索层的行为**

- [ ] 普通视图、禅模式、统计视图里分别按 `Ctrl+K`，三次都打开同一个搜索层。
- [ ] 三个视图的搜索按钮各点一次，效果与 `Ctrl+K` 相同。
- [ ] 360px 宽下点搜索按钮能打开搜索层。
- [ ] 搜索开着时点外面关掉；关掉后地址没变，聚焦的还是原来那一张卡。
- [ ] 搜索开着时打字，关闭后底下的卡片标题和正文一个字都没变。
- [ ] 空查询时根文件夹出现在结果里。
- [ ] 空查询时分组是 `Today`、`Yesterday`、`Earlier`，空的组不出现；组内从新到旧。
- [ ] 搜 `INTEG` 命中 `Integration`；搜一个只出现在正文里的词命中那张卡。
- [ ] 搜一个不存在的词显示 `No results`，**不是** `Loading…`。
- [ ] 结果行有图标、名字、路径；根文件夹那一行没有路径。
- [ ] 两层深的卡，路径是 `Root / Middle`。
- [ ] 打开时第一行选中；连按 `ArrowUp` 停在第一行；到最后一行按 `ArrowDown` 停住。
- [ ] 打开一个文件夹 → 地址 `/folder/<id>`；打开一张卡 → 地址 `/zen/<所属文件夹 id>/<卡 id>`，屏幕上就是那张卡。
- [ ] 搜索层里没有「仅搜标题」「创建者」「在页面中」「筛选」「在新标签页打开」「复制链接」「命令搜索」中的任何一项。

**键盘与焦点**

- [ ] 搜索层里 Tab 在层内循环，焦点走不到背后的页面上；`Shift+Tab` 也循环。
- [ ] 搜索层里按 `ArrowRight` / `Enter`，背后的卡片不换、不翻。
- [ ] 搜索层里按 `Esc` 只关搜索。
- [ ] 搜索开着时再按 `Ctrl+K` 关掉搜索。
- [ ] 用鼠标点搜索按钮打开、用 `Esc` 关闭后，焦点回到那个搜索按钮（`document.activeElement` 是它）。
- [ ] 删除确认打开时焦点在 Cancel；Tab 在 Cancel 和 Delete 之间循环；关闭后焦点回到触发它的删除按钮。
- [ ] 未保存提示打开时焦点在 Save；标题非法（Save 被禁用）时焦点在 Cancel；关闭后焦点回到编辑板的标题输入框。
- [ ] 新建文件夹小窗打开时焦点在输入框；关闭后焦点回到 Dock 的「创建」按钮。
- [ ] 文件树面板打开时焦点在面板容器上；**在收拢动画期间按 Esc 也能关掉**。
- [ ] 五个浮层里，背景内容的 `inert` 在浮层关闭后被还原（页面能正常点、能 Tab）。

**Ctrl+K 的前置**

- [ ] 编辑板里把标题清空 → 按 `Ctrl+K` → 搜索不开，横幅说明原因。
- [ ] 编辑板里改成合法标题 → 按 `Ctrl+K` → 先存下去（刷新后还在），再打开搜索；关掉搜索后编辑板还在，内容是存好的。
- [ ] 打开删除确认 → 按 `Ctrl+K` → 屏幕上没有任何变化；按 `Esc` → 只取消删除。
- [ ] 打开新建文件夹小窗 → 按 `Ctrl+K` → 屏幕上没有任何变化。
- [ ] 编辑板有改动 → 触发未保存提示 → 按 `Ctrl+K` → 屏幕上没有任何变化；按 `Esc` → 回到编辑板，草稿还在。
- [ ] 打开文件树面板 → 按 `Ctrl+K` → 面板关掉，搜索打开。

**三态**

- [ ] 断网后按 `Ctrl+K` → 显示 `Loading…` 或 `The tree could not be read.`，**不是** `No results`。
- [ ] 恢复网络 → 结果区自动变成全部结果。
- [ ] 树读完之后搜一个不存在的词 → 显示 `No results`。

**外观**

- [ ] 搜索面板的底色和其它卡片是同一张纸（改主题时一起变）。
- [ ] 搜索面板有 1px 边框，阴影和其它对话框是同一个体系。
- [ ] 搜索栏下的分隔线是暖色系，不是冷灰。
- [ ] `grep -rn 'z-index' source/client/src --include='*.css' | grep -v 'var(--rl-z'` 返回 0 行。
- [ ] `grep -rn 'search-layer-surface\|search-layer-text' source/client/src` 返回 0 行。
- [ ] `grep -rn 'aria-selected' source/client/src` 返回 0 行（选中状态改用 `role="option"` + `aria-selected`，见下一条）。
- [ ] 搜索结果列表的 `role="listbox"`，行是 `role="option"`，listbox 上有 `aria-activedescendant` 指向选中行；读屏软件念得出「选中」。
- [ ] 360px 下搜索层：输入框在最上面、占满宽、能看到至少两行结果；列表能滚到底；没有横向滚动。
- [ ] ≤720px 时搜索层的关闭按钮不小于 44×44。
- [ ] 结果列表的滚动条和其它次要滚动容器一样细。

**代码**

- [ ] `grep -rn "registerPendingCommit" source/client/src` 只剩 `FileView.jsx`（或 `EditBoard.jsx`）一处注册和 `pendingCommit.js` 的定义。
- [ ] `grep -rn "CardTile\|FolderTile" source/client/src` 返回 0 行。
- [ ] `grep -rn "searchRows" source/client/src` 的定义只在 `searchActions.js`。
- [ ] `grep -rn "aria-modal" source/client/src` 的每一处都在 `<Overlay>` 里面，没有自己手写的 `role="dialog"`。
- [ ] `cd source && npm test` 全过（含 S.1–S.12 和新增的用例）。
- [ ] `cd source && npm run build` 没有错误。

**要加的用例**（加进 `source/tests/cases.mjs`）

- [ ] `S.13` `flattenSearchGroups` 保顺序、下标连续、空组不出现。
- [ ] `S.14` `searchRows` 给根文件夹的路径是空串，给两层深的卡是 `Root / Middle`。
- [ ] `S.15` `searchRows` 把根文件夹也当成一行（空查询要列出它）。
- [ ] `S.16` `dayGroup` 跨夏令时的那一天仍算「昨天」。
- [ ] `O.1` 浮层栈：`pushOverlay` 之后 `isOverlayOpen()` 是真，出栈之后是假；栈是后进先出。

---

## 不做的事

- **搜索层没有地址。** 它不是第四个视图，路由表里不加 `/search`，刷新之后是关上的。
- **不做「仅搜标题」「创建者」「在页面中」「筛选」。** 基准规格 §3 明确排除。
- **不做在新标签页打开、复制链接、命令搜索。** 基准规格 §3 明确排除。
- **不做搜索历史、不做搜索建议、不做模糊匹配或拼音。** 只做不区分大小写的子串匹配。
- **不做多选。** 一次只开一项。
- **不把搜索做成第四个视图，不给它单独一份状态。** 它是盖在三个视图上面的一层。
- **不加账号、不加协作。** 跟基准规格 §2 一致。
- **不改三个视图的布局。** 普通视图、禅模式、统计视图的排版各有各的规格。
- **不改掌握状态的三种含义、不改拖拽、不改收藏过滤的语义。** D1、D2、D3 不动。
- **不改取数。** 树的懒读、缓存、失效规则按数据层规格；本规格只规定搜索层在树读的时候显示什么。
- **不在搜索层里做写入。** 搜索层只读、只导航；改内容都在普通视图和编辑板里。
- **不给搜索层做独立的滚动容器管理。** 列表自己滚，搜索栏不动。
- **不新建第四种模态的交互范式。** 五层共用 `<Overlay>` 和浮层栈，不给某一层开特例。
