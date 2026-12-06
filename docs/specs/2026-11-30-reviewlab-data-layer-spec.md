# ReviewLab 数据层规格

状态：2026-11-30 待实现。作者：学生 Huang Haoran（24101322D）。

这份文档只规定数据层：怎么读、怎么缓存、怎么写、失败了谁说话。它补充 `2026-11-21-reviewlab-implementation-contracts.md` 的数据层部分（第 1 节、3 节的 prop 列表）和 `2026-11-12-reviewlab-requirements.md` 的数据一节，不改产品行为：三个视图的地址、掌握的三种状态、拖拽换卡、禅模式的按钮、颜色的令牌、统计清单点一条去普通视图，都按已有规格走，本文件一条也不推翻。颜色不在这里定。

文中提到的行号是 2026-11-30 上午读到的那一版。**另一个 AI 同时在改 `source/client/src/`，行号会漂**；所以每一处引用都同时给了符号名（函数名、状态名、SQL 函数名），以符号名为准。

---

## 1. 读：一个入口，一层一次

### 1.1 一层要带哪些字段

规定：一个「层」= 一个文件夹 + 它的直接子文件夹 + 它的直接卡片。一层的卡片必须带齐这些字段，缺一不可：

| 字段 | 用途 |
|---|---|
| `id` | 地址里的 `:itemId`，改动的目标 |
| `title` | 卡片标题，轮盘、清单、搜索都用它 |
| `body` | 正文。普通视图的卡背、编辑板、统计清单的答案行、禅模式的卡背 |
| `mastery` | `unmarked` / `mastered` / `unmastered`，圆环和两个计数都从它算 |
| `favorite` | 收藏过滤（D3）用它筛本层的卡片 |
| `folder_id` | 这张卡属于哪一层 |
| `ord` | 同一条 `created_at` 时的先后 |
| `created_at` / `updated_at` | 层的顺序（`created_at`）和搜索的分组（`updated_at`） |

规定：层里的文件夹带 `id`、`name`、`parent_id`、`ord`、`created_at`、`updated_at`。

规定：**正文属于卡片，不属于某一个视图。** 三个视图要读同一层，就该拿到同一份正文，不许一个视图有正文、另一个视图没有。

核对：普通视图、禅模式、统计视图打开同一层时，卡片的字段集合相同；在开发者工具里打印 `level.cards[0]`，三个视图里是同一组键。

### 1.2 `api_list_level` 带上正文

规定：改 `source/database/api.sql` 里的 `api_list_level`（定义在 241 行），让它的卡片聚合带上 `'body', c.body`。改动只有一处，在 `api_list_level` 的 `v_cards` 聚合里（现在 278-296 行），字段顺序跟 `api_list_tree` 的卡片聚合（375-388 行）保持一致：

```sql
    select coalesce(
        jsonb_agg(
            jsonb_build_object(
                'id', c.id,
                'ord', c.ord,
                'title', c.title,
                'body', c.body,
                'folder_id', c.folder_id,
                'mastery', c.mastery,
                'favorite', c.favorite,
                'created_at', c.created_at,
                'updated_at', c.updated_at
            )
            order by c.created_at asc, c.ord asc
        ),
        '[]'::jsonb
    )
    into v_cards
    from cards c
    where c.folder_id = p_folder;
```

规定：改掉 `api.sql` 里 239-240 行那条注释（「Cards in this response do not carry the body: api_get_card is the function that returns the body of the card being reviewed.」），换成一句：层读带正文，所以打开一层只要一次请求。

规定：**`api_list_level` 的签名不动**，还是 `api_list_level(p_folder uuid)`。不要加 `p_with_body` 参数。理由：三个视图都要正文，加了参数只有一个取值（`true`），那是一个没人用第二个值的开关；`source/server/policies.sql` 里给 `anon` 的授权（73 行 `grant execute on function api_list_level(uuid) to anon;`）也不用改，少一处签名漂移。

核对：`grep -n "p_with_body" source/database/api.sql` 无结果；`source/server/policies.sql` 里 `api_list_level` 的授权行仍是 `api_list_level(uuid)`。

核对：在 Supabase SQL 编辑器跑 `api_list_level`，返回的 `cards[0]` 里能读到 `body`。

### 1.3 `api_get_card` 删除，`api_list_tree` 只留给搜索

规定：删除 `api_get_card`（`source/database/api.sql:313-342`，函数名 `api_get_card`）。理由：客户端的 `fetchCard`（`source/client/src/views/levelActions.js:32-39`）从来没有被调用过，而层读现在就带正文，这个函数没有任何用途。

规定：删除动作落在三处，缺一不可。

| 文件 | 改什么 |
|---|---|
| `source/database/api.sql` | 在迁移块里（现在 83-96 行那一段，紧跟 `drop sequence` 之后）加 `drop function if exists api_get_card(uuid);` |
| `source/database/migrations/20261130_drop_api_get_card.sql` | 新建，只放同一句 `drop function if exists api_get_card(uuid);`，给只跑迁移、不重跑 `api.sql` 的数据库用 |
| `source/server/policies.sql` | 删掉 74 行 `grant execute on function api_get_card(uuid) to anon;`。留着它，`policies.sql` 在一个已经删掉该函数的库上会报错 |

规定：**`source/database/migrations/20261122_add_favorite.sql` 不动。** 那是历史迁移，删掉函数以后它不再有意义，但历史文件不改。

规定：`api_list_tree`（`source/database/api.sql:348-400`）保留，但它的用途收窄成三处：搜索的匹配与路径、文件树面板（`FileTree` 组件要的「全部文件夹和卡片」）、面包屑与统计页的祖先链。它仍然是唯一一份整棵树的读。

规定：改 `source/API.md`：删掉端点表里的第 3 行（116 行 `api_get_card`）、把后面各行重新编号、删掉 148-149 行和 169-175 行关于「层不带正文 / 用 api_get_card 取正文」的说明、把 266 行的函数计数从 18 改成 17。改 `source/TEST-PLAN.md`：删掉 249 行那条 `api_get_card` 的检查，把 275-276 行的「fourteen endpoints」改成十三个并去掉 `api_get_card`。

核对：`grep -rn "api_get_card" source/database source/server source/API.md source/TEST-PLAN.md` 只剩 `source/database/migrations/20261122_add_favorite.sql` 一处（历史文件）。在 Supabase 里 `select count(*) from pg_proc where proname like 'api\_%';` 返回 17。

### 1.4 客户端的调用点清单

规定：读只有三个入口函数，全部住在 `source/client/src/views/levelActions.js`：

| 函数 | 调到哪个 SQL | 谁用 |
|---|---|---|
| `fetchRootFolder()` | `api_get_root` | store 的根文件夹缓存 |
| `fetchLevel(folderId)` | `api_list_level` | store 的一层缓存 |
| `fetchTree()` | `api_list_tree` | store 的搜索索引 |
| `fetchDeleteImpact(folderId)` | `api_delete_impact` | 删除确认 |

规定：删掉 `fetchCard`（`levelActions.js:32-39`）。规定：`fetchLevel` 返回的卡片对象现在多了 `body` 字段，其它字段不变。

规定：**这三个视图都不再自己调 `fetchLevel` / `fetchTree`**。现在调它们的地方要改掉：

| 地方 | 现在做什么 | 改成 |
|---|---|---|
| `App.jsx` 的树 effect（333-354 行，`fetchTree` 在 335 行） | 应用自己存一份树 | 从 store 取（见 2.1） |
| `FileView.jsx` 的树 effect（270-294 行，`fetchTree` 在 275 行） | 视图自己再存一份树 | 用 `useLevel(folderId)`，正文从层里来 |
| `ZenView.jsx` 的取数 effect（172-207 行，`Promise.all([fetchLevel(folderId), fetchTree()])` 在 177 行） | 一次读层一次读树 | 用 `useLevel(folderId)` |
| `StatsView.jsx` 的树 effect（124-147 行，`fetchTree` 在 127 行） | 统计视图自己存一份树 | 层从 store 来，正文从层里来 |

核对：`grep -rn "fetchTree\|fetchLevel" source/client/src` 里，`fetchLevel` / `fetchTree` 的调用点只剩 `source/client/src/dataStore.js` 一个文件。

---

## 2. 缓存：一份树，一份层

### 2.1 缓存放在一个模块里

规定：新建 `source/client/src/dataStore.js`（放在 `source/client/src/` 下，跟 `api.js`、`pendingCommit.js` 平级，不要新建目录）。它是**唯一**持有数据的模块，用普通的模块级变量 + 订阅回调实现，**不引入任何第三方库**（不引 react-query、swr、zustand、redux）。

规定：store 里只有三份缓存：

| 缓存 | 键 | 内容 | 谁用 |
|---|---|---|---|
| 根 | 无 | 一个根文件夹 | 删除确认里判断「是不是根」 |
| 层 | `folderId` | `{ folder, folders, cards }` | 三个视图 |
| 树 | 无 | `{ folders, cards }` | 搜索层、文件树面板、面包屑 |

规定：层按 `folderId` 存，所以**同一层只读一次**。三个视图读同一个 `folderId` 时拿到的是同一个对象，不是三份副本。

规定：给 store 写两个 React hook，放在同一个文件里：`useLevel(folderId)` 和 `useTree()`。用 `useSyncExternalStore` 实现；快照对象在数据没变时**必须是同一个引用**，否则视图会白白重渲染。

规定：store 的公开接口固定成这九个函数，别的名字不要加：

```
getRoot()                  → { status, folder, error }
getTree()                  → { status, folders, cards, error }
getLevel(folderId)         → { status, folder, folders, cards, error, stale }
loadRoot()                 → Promise<snapshot>
loadTree({ force })        → Promise<snapshot>
loadLevel(folderId, { force }) → Promise<snapshot>
writeCard(folderId, cardId, patch) → Promise<{ ok } | { error }>
subscribe(listener)        → 取消订阅的函数
```

规定：读侧只有 `load*` 会发请求。`get*` 永远不发请求，只给快照。

### 2.2 快照的形状

规定：层快照的 `status` 只有四个值：

| `status` | 含义 | 视图怎么画 |
|---|---|---|
| `idle` | 还没开始读 | 空态 |
| `loading` | 正在读，**手里还没有数据** | 装载中 |
| `ready` | 有数据 | 画内容 |
| `error` | 读失败，**手里没有数据** | 错误态 |

规定：加一个 `stale` 布尔。`stale === true` 表示「手上的数据是旧的，后台正在重读」。视图在 `stale` 的时候**继续画手上的内容**，不换装载态，不清空。

规定：树快照里，卡片和文件夹的字段跟层快照一样（`api_list_tree` 的卡片本来就带 `body`）。

核对：刷新一个层之后，在开发者工具的 Network 里看到 `api_list_level` 返回时，画面上已有的卡片不消失、不闪。

### 2.3 失效规则

规定：**一次写入只失效它碰到的那一层，加上搜索索引。** 精确的表：

| 写什么 | 失效哪一层 | 失效树吗 |
|---|---|---|
| 卡片掌握 / 收藏 / 标题 / 正文 | 卡片所在的层（`folder_id`） | 是 |
| 新建卡片 | 父层 | 是 |
| 删除卡片 | 卡片所在的层 | 是 |
| 文件夹改名 | 父层 | 是 |
| 新建文件夹 | 父层 | 是 |
| 删除文件夹 | 父层；被删子树里所有层从缓存里删掉 | 是 |

规定：失效 = 把那一层标成 `stale`，然后**静默重读**（`loadLevel(folderId, { force: true })`）。静默重读期间，视图继续画旧数据，新数据到了才换。

规定：**树是懒读的。** 失效树只是打个标记，不立刻发请求。只有下面三个时刻才真的读树：

1. 搜索层打开时（`openSearch` 之后、搜索层第一次显示之前）；
2. 文件树面板打开时；
3. 应用启动后的第一次搜索/面板打开。

规定：因此「点一次掌握」在网络面板里**看不到** `api_list_tree`。只有打开搜索层或文件树面板才看得到。

规定：树的读是**一次**，三个用途共用：搜索层、文件树面板、祖先链（面包屑和统计页的面包屑）。`App.jsx` 里的 `searchRows`（76-103 行）继续留在 `App.jsx`，它是一个纯函数，输入换成 store 的树。

规定：根文件夹用 `loadRoot()` 单独缓存一次。`App.jsx` 里现在从树里找根的代码（458-462 行，`rootFolderId`）改成用 `getRoot()`。

核对：网络面板里点一次掌握，只有一次 `api_set_mastery` 和一次 `api_list_level`（同一层），没有 `api_list_tree`；按 Ctrl+K 打开搜索层，才出现一次 `api_list_tree`。

### 2.4 `dataVersion` 删除

规定：**删掉全局递增的 `dataVersion`。** 现在它住在 `App.jsx:308`（`const [dataVersion, setDataVersion] = useState(0)`），由 `onDataChanged`（369-371 行）自增，被三个视图当依赖用。它的问题不是慢，是**粗**：任何一次写入都让所有视图重读，于是「一次写入 = 一次写 + 三到四次读」。

规定：改成 store 自己的版本号。每一份缓存（根、每一个层、树）各有一个版本号，只有它自己变了才通知订阅者。

规定：删掉 `shared` 里传给视图的 `dataVersion` 和 `onDataChanged` 两个 prop（`App.jsx:549-559`）。视图改用 `useLevel` / `useTree`，不再靠 prop 收到「数据变了」的信号。

规定：`onDataChanged` 在视图里的调用点全部删掉：普通视图的 `applyMastery`（`FileView.jsx:477`）、`applyFavorite`（495 行）、`saveCard`（735 行）、`commitLevelTitle`（764 行），禅模式的 `applyMastery`（`ZenView.jsx:275`）。写完以后由 store 自己失效。

核对：`grep -rn "dataVersion" source/client/src` 无结果；`grep -rn "onDataChanged" source/client/src` 无结果。

---

## 3. 写：只有一种 patch

### 3.1 patch 的形状

规定：全应用只有一种乐观更新的形状，就是**一个字段的补丁**：

```js
// 一个 patch 只带一个字段。
{ mastery: 'mastered' }
{ favorite: true }
{ title: 'Neural networks' }
{ body: 'A neuron is a cell that...' }
```

规定：**一次写 = 一个字段。** 不许出现「一次写同时改标题和正文」的 patch。SQL 那边本来就是分开的（`api_rename_card` 只写 `title`，`api_update_card_body` 只写 `body`，`api_set_mastery` 只写 `mastery`，`api_set_favorite` 只写 `favorite`），客户端跟它对齐。

规定：patch 的存放和合并由 store 负责，**视图不许自己再存一份覆盖层**。现在普通视图的 `overrides`（`FileView.jsx:111` 的 state、298-304 行的合并、219-242 行的对账）整套删掉。禅模式的 `setCards` 直接改 state（`ZenView.jsx:272-274`）也删掉。统计视图现在没有乐观更新，改完就有了。

规定：store 拿到的层快照里，`cards` 已经带上了还没被服务器确认的 patch。视图直接用快照里的卡片，**不许再自己 merge 一层**。

核对：三个视图里都搜不到 `overrides`；搜不到 `setCards((previous) =>` 这种直接改卡片的写法。

### 3.2 一次写入的流程

规定：所有写入都走 store 的 `writeCard(folderId, cardId, patch)`。它按这十步走，一步都不能少：

1. 校验 patch 只有一个字段，字段名在 `mastery` / `favorite` / `title` / `body` 里，值合法（名字/正文的规则见 `source/client/src/views/fileActions.js` 里的 `validateName` 和 `updateCardBody`）。不合法就**不发请求**，直接返回 `{ error }`。
2. 记下这张卡这个字段的写序号 `seq`（自增）。
3. 把这个字段排进这张卡的写队列。同一张卡的写**按顺序一个一个来**，后面的等前面的结束。
4. **立刻**把这个 patch 记进 store 的 pending 表（`pending[folderId][cardId] = { field, value, state: 'sending', seq }`），并通知订阅者。**这一刻界面就变了**，不等服务器。
5. 发那一次 RPC 请求（`mastery` → `setMastery`，`favorite` → `setFavorite`，`title` → `renameCard`，`body` → `updateCardBody`）。
6. 请求回来，如果 `seq` 小于这个字段已经用过的最新序号（说明期间有更新的写），**丢弃这个响应**：不改界面、不对账、不清 pending。但**失败一定要报**（见 3.4）。
7. 请求失败（有 `error`）：把这个 patch 从 pending 里拿掉（回滚，界面回到服务器的值），把这个错误报给应用级横幅，返回 `{ error }`。同一张卡这个字段的**写队列继续往下走**。
8. 请求成功：把服务器返回的那张卡（`result.card`）按字段核对——`result.card[field]` 必须等于刚写进去的 `value`。不相等就是**静默失败**（见 3.4）。
9. 核对通过：pending 里把这个 patch 删掉（服务器已经承认了），用 `result.card` 替换层快照里这张卡，层的 `stale` 置真，然后按 2.3 的表失效（重读那一个层 + 把树标脏）。
10. 返回 `{ ok: true, card }`。

核对：点一次「掌握」，网络面板里**只有一次** `api_set_mastery` 和**一次** `api_list_level`（同一层）。

### 3.3 回滚与对账

规定：pending 里的每个 patch 都带 `state`：`'sending'`（请求还没回来）或 `'sent'`（请求回来了、成功、但服务器返回的那张卡被别的写改掉了）。

规定：每次一层重读回来，对该层的 pending 做一次对账，逐条：

| 情况 | 处理 |
|---|---|
| `state === 'sending'` | 跳过。在飞的写不参与对账 |
| 服务器的卡里 `field` 等于 `value` | 写成功了，删掉 pending |
| 服务器的卡里 `field` 不等于 `value` | **写没生效**：删掉 pending（界面退回服务器的值），并报一个错（见 3.4） |
| 服务器的这一层里已经没有这张卡 | 卡片被删了：删掉 pending，**不报错**（3.5 的删除竞态） |

规定：pending 永远存在 store 里，不在视图里。视图拿不到 pending 表，也不需要它。

规定：请求成功、但服务器返回的卡跟写进去的值不一致时（第 8 步），**先把 pending 拿掉再报错**。报错用这个形状：

```js
{ status: 0, code: 'NOT_APPLIED', message: 'The change was not saved.' }
```

核对：把网络断掉再点「掌握」，横幅出现，标记退回原样；刷新页面后标记也是原样（服务器上本来就没改）。

### 3.4 静默失败必须看得见

规定：**任何一次「本来该写进去、结果没写进去」，都必须让用户看见。** 判据是服务器返回的那张卡：写进去的值和返回的值不一致，就是没写进去。

规定：这一条有三个出口，一个都不能少：

| 出口 | 条件 | 表现 |
|---|---|---|
| 应用级横幅 | 请求带 `error` 回来 | 横幅显示服务器给的句子 |
| 应用级横幅 | 请求成功但值没进去（`NOT_APPLIED`） | 横幅显示 "The change was not saved." |
| 不报错 | 卡片已经不在这一层里 | 卡被删了，结果看得见 |

规定：**报错只报一次。** 由 store 报（它调用 App 注册的报错函数），视图不许再报一遍同一个错误。视图拿到 `{ error }` 结果后，只决定「要不要留着草稿、要不要关掉编辑器」，不再调用 `onError`。

规定：现在会静默失败的地方是普通视图的 `overrides` 对账（`FileView.jsx:219-242`）。注意现在的实际行为跟直觉相反：服务器的值和 override 不同时，代码**保留** override（229-233 行 `if (server[key] !== value) { kept[key] = value }`），所以写入没生效时，界面会一直显示一个根本没存上的状态，而且没有任何提示。整套 `overrides` 按 3.1 删掉，这个洞自然堵上。

核对：断网点掌握 → 横幅出现；恢复网络 → 界面上的标记退回服务器的值；刷新后标记没变。

### 3.5 收藏过滤要的数据

规定：收藏过滤（D3）由另一份规格设计交互，数据层只保证下面三件事：

1. 层快照里每张卡带 `favorite` 布尔（`api_list_level` 已经返回它，见 1.1 的表）。
2. 收藏的写入走 3.2 的同一个 patch 形状（`{ favorite: true }`），走 `api_set_favorite`（`source/database/api.sql:729`，客户端包装 `apiSetFavorite` 在 `source/client/src/api.js:64-69`）。
3. 树的卡片也带 `favorite`，所以搜索层能按收藏筛。

规定：过滤是**视图层**的事：在层快照的 `cards` 上按 `favorite` 筛。数据层不提供「只返回收藏的卡」这种读，也不加参数。

规定：普通视图现在算收藏数的那行（`FileView.jsx:406`，`favoriteCount`）改成从层快照算——现在算的是 `cards`（已经带 override），改完算的是快照里的 `cards`，形状一样。

核对：收藏过滤打开时，层里收藏的卡都还在，别的卡被筛掉；切到别的层再切回来，收藏状态还在（服务器上存着）。

---

## 4. 错误契约

### 4.1 `callApi` 永不抛

规定：`callApi`（`source/client/src/api.js:33-60`）**永远不抛异常**。它必须包 try/catch，把任何抛出来的东西变成一个错误对象返回：

```js
export async function callApi(name, params = {}) {
    try {
        const { data, error } = await supabase.rpc(name, params)
        if (error) {
            // 现在的 PGRST202 / PGRST203 / 读错误码的分支照旧
            return { error: ... }
        }
        return { data }
    } catch (caught) {
        return { error: { status: 0, code: 'NETWORK', message: 'The server could not be reached.' } }
    }
}
```

规定：**网络故障要单独认出来。** 装着的 `@supabase/postgrest-js` 是 2.119.0，它的网络失败**不 reject**，而是 resolve 成 `{ data: null, error: { message: 'TypeError: Failed to fetch', code: '', ... }, status: 0 }`（见 `source/node_modules/@supabase/postgrest-js/src/PostgrestBuilder.ts:290-363`）。现在的 `readApiError`（`api.js:21-31`）会把这种错误读成 `{ status: 500, code: 'TypeError', message: 'Failed to fetch' }`——把「连不上」说成「服务器出错」。规定：`readApiError` 在 `error.code` 为空（不是 `PT` 前缀、也不是 PGRST 码）时，返回 `{ status: 0, code: 'NETWORK', message: ... }`。

规定：所以 `callApi` 的调用方**只写 `if (result.error)` 就够了**，不许再包 try/catch、不许再写 `.catch` 兜底。

核对：`grep -rn "\.catch(" source/client/src/views source/client/src/App.jsx` 里跟 API 调用有关的那些全部删掉；断网时页面不白屏，出现横幅。

### 4.2 错误对象的形状

规定：全应用的错误都是同一个对象，**不许有字符串**：

```js
{ status: number, code: string, message: string }
```

| `status` | 含义 |
|---|---|
| `0` | 没能到达服务器（网络断了、DNS 失败、CORS 失败），或者写进去了但没生效（`NOT_APPLIED`） |
| `400` | 服务器说输入不合法（`EMPTY_NAME`、`NAME_TOO_LONG`、`BODY_TOO_LONG`、`INVALID_MASTERY`、`INVALID_FAVORITE`） |
| `403` | 这个目标不许动（`ROOT_DELETE_FORBIDDEN`） |
| `404` | 这一行已经不在了（`NOT_FOUND`） |
| `409` | 冲突 |
| `500` | 服务器的其它错误 |

规定：**`source/client/src/views/fileActions.js` 的写函数不许再把错误压成字符串。** 现在是 `{ error: response.error.message }`（`fileActions.js` 的 39、56、67、83、125、134、150、166、180 行），改成 `{ error: response.error }`——原样把 `{ status, code, message }` 传出去。

规定：`message` 是**给人看的一句英文**，界面上的话都用它；`code` 给程序看。

核对：`grep -n "error: response.error.message" source/client/src/views/fileActions.js` 无结果。

### 4.3 谁报告，谁显示

规定：分四个去处，一个错误只去一个地方。

| 去处 | 装什么 | 谁往里写 |
|---|---|---|
| 应用级横幅（`App.jsx:608-615` 的 `.app-error`） | **所有写失败**，加上「已有内容时的后台刷新失败」 | store（写失败）、App（它自己的失败，比如删除确认的准备） |
| 视图内的错误态 | **初次装载失败**（手里没有东西可画） | 视图自己画，不进横幅 |
| 输入框旁的小字 | **客户端校验失败**（标题空了、标题超长、正文超长） | 视图自己画，不进横幅 |
| 行内的降级文案（"Answer unavailable."） | 树读不到正文时的占位 | **删掉** —— 正文改成从层快照来（见 1.2），树读失败不再产生空正文，这个占位已经不可能为真。统计视图以 `2026-11-30-reviewlab-stats-view-spec.md` 第 8.4 节为准 |

规定：**初次装载失败不进横幅。** 禅模式现在两样都做（`ZenView.jsx:185-186`：`setStatus('error')` 之后又 `callbacks.current.onError?.(text)`），同一个错误显示两次。改成只画错误态。

规定：**后台刷新失败进横幅，界面保留旧内容。** 普通视图现在读树失败时只 `reportError`（`FileView.jsx:281`）但内容还在，这个做法对；统计视图现在读树失败只把行内换成 "Answer unavailable."（`StatsView.jsx:132-135`），没有横幅，改成**进横幅**。正文的行内占位按上表删掉 —— 树读失败时正文来自层快照，不受影响。

规定：**横幅是 store 唯一的出口。** App 在挂载时把自己的 `setError` 注册给 store；store 报错就调它。视图不再直接调 `onError`，所以 `shared` 里的 `onError` / `onClearError` 两个 prop 删掉（`App.jsx:549-559`）。

核对：三个视图的 props 里没有 `onError` / `onClearError`；一次写失败只出现一条横幅；一次装载失败只出现视图内的错误态，没有横幅。

### 4.4 现在会抛和会吞的地方

规定：逐条处理下面这份清单。

| # | 位置（符号名） | 现在 | 改成 |
|---|---|---|---|
| 1 | `callApi`（`api.js:33-60`） | 没有 try/catch | 加 try/catch，返回 `{ status: 0, code: 'NETWORK' }`（4.1） |
| 2 | `readApiError`（`api.js:21-31`） | 网络故障被读成 500 + `code: 'TypeError'` | `code` 为空时给 `status: 0` / `code: 'NETWORK'` |
| 3 | `applyMastery`（`ZenView.jsx:263-276`） | 失败时 `if (result && result.error) { return }`，**不提示、不回滚** | 走 store 的 `writeCard`，失败由 store 报横幅 |
| 4 | 禅模式的取数 effect（`ZenView.jsx:172-207`） | 装载失败既进横幅又画错误态 | 只画错误态 |
| 5 | `overrides` 对账（`FileView.jsx:219-242`） | 写入没生效时保留假状态，无提示 | 整套删掉（3.1），改由 store 对账（3.3） |
| 6 | 正文从树里取（`FileView.jsx:309-322`） | 树读失败时正文退回空串 | 层读带正文，这条路径没有了 |
| 7 | 统计视图的树 effect（`StatsView.jsx:124-147`） | 失败只降级成 "Answer unavailable." | 加横幅；正文从层快照来 |
| 8 | 视图里写失败的报告（`FileView.jsx` 的 `reportError` 调用点：`applyMastery` 469、`applyFavorite` 487、`saveCard` 726 与 731、`commitLevelTitle` 759、`handleCreateCard` 889、`commitCreateFolder` 933） | 报的是字符串，状态码丢了 | 走 store，报告 `{ status, code, message }` |
| 9 | `.catch` 兜底（`App.jsx:264、346、474、510、536`，`FileView.jsx:248、286`，`ZenView.jsx:194`，`StatsView.jsx:139`） | 按新契约不可达 | 删掉 |
| 10 | `createClient`（`source/client/src/supabase.js:3`） | 环境变量缺失时在**模块加载**时抛，整个应用起不来 | `callApi` 接不住，也不用接。写进 `source/.env.example` 的注释里，本规格不改它 |

核对：断网后依次点掌握、改名、收藏、删除，各出现一条横幅；界面不白屏，不出现未捕获的 Promise 异常。

---

## 5. 并发与竞态

### 5.1 读

规定：每一次层读和每一次树读都带一个**自增序号**。响应回来时：

- 它的序号 **小于** 这个缓存已经用过的最新序号 → **丢弃**（这是过期响应）。
- 否则 → 应用它，并把「最新序号」更新成它。

规定：层按 `folderId` 分开存，所以 A 层的响应不会串到 B 层。视图永远按当前的 `folderId` 取快照。

规定：写完之后**先等写完**，再失效并重读。顺序是「写成功 → 失效 → 重读」，不是「写的同时重读」。

核对：连点几个不同的层，Network 面板里请求可以交错，但每个层最后显示的都是它自己那一次的结果。

### 5.2 写

规定：同一张卡的写**排成一条队列**，一个一个来。

规定：**每个字段一个写序号**（按 `cardId + field`）。响应回来时，如果这个字段已经有更新的序号在飞，这个响应就**过期**：不改界面、不对账、不清 pending。

规定：**失败永远要报**，哪怕这个失败已经过期。规定：成功的响应才可以被序号规则丢掉。

规定：一条写**只碰一个字段**，所以两个不同的字段的写互不覆盖（见 3.1）。

### 5.3 四种竞态

规定：下面四种情况各有明确的处理，实现照抄。

| 竞态 | 处理 |
|---|---|
| 连点掌握（先掌握、后没掌握） | 第二个 patch 立刻生效（界面马上变）。两条写按队列顺序发出。第一个写回来时，这个字段已有更新的序号 → 它的响应被丢弃，界面不动。刷新后服务器上是最后一次点的那一个 |
| 标记的同时改名 | 两个字段、两条独立的写、各自的 patch。两条都成功后层里两个字段都对 |
| 删除的同时改掌握 | 删除成功 → 层的重读里没有这张卡 → 标记写的 404 被解释成「卡已经不在了」→ 丢掉 patch，**不报横幅**。反过来（标记先成功）→ 正常，两次写都对 |
| 切卡的同时保存 | 保存绑在**开始编辑的那张卡**的 id 上（`FileView.jsx` 的 `saveCard` 用的是 `editDraft.id`，不是当前下标），所以保存写的是开始编辑的那张，跟当前焦点无关 |

规定：写失败后，**pending 里对应的 patch 一定要拿掉**（3.2 第 7 步）。pending 漏掉一个，就会永远盖着服务器的值。

核对：连点「掌握」再点「没掌握」，刷新页面，最后的状态是「没掌握」；改名和标记同时做，刷新后两个都在。

---

## 6. 禅模式的取数

### 6.1 静默刷新

规定：禅模式用 `useLevel(folderId)`，不用自己发请求。

规定：**禅模式在已经有数据的时候，永远不进 `loading` 态。** 现在的取数 effect（`ZenView.jsx:172-207`）第一件事就是 `setStatus('loading')`（174 行），而 `ArcGallery` 只在 `status === 'ready'` 时渲染（351 行）——所以任何一次写入（`onDataChanged` → `dataVersion++` → effect 重跑）都会把整张画廊卸载再挂上，禅模式点一下掌握就闪一下。

规定：改成跟普通视图的 `loadedKey` / `silent` 写法一致：

- 手里有这一层的数据 → 有新数据就换，没有就继续用旧的；**不卸载画廊**。
- 手里没有这一层的数据（第一次进这一层）→ 才画装载态。

规定：`ArcGallery` 组件**不因为数据刷新而卸载**。只要 `cards` 数组有内容就渲染它。

规定：禅模式的掌握写入走 store 的 `writeCard`（3.2），所以点「掌握」的顺序是：界面立刻变 → 一次 `api_set_mastery` → 一次同层的 `api_list_level` 静默重读。**没有树的读**。

核对：在禅模式点「掌握」，画面不闪（不出现 "Loading the cards…"），标记立刻变；Network 面板里没有 `api_list_tree`。

### 6.2 禅模式没有的东西

规定：禅模式不加任何新按钮（已定决定 D2）。数据层不因此多读任何东西。

规定：现在够不到的「全景弧形 / 双指缩放」**不实现**，相关死代码删掉；数据层不为此加参数（`api_list_level` 的字段见 1.1）。

---

## 7. 现有符号的去留表

### 7.1 去留表

规定：下面这张表逐条执行。

| 符号 | 位置 | 决定 | 理由 |
|---|---|---|---|
| `fetchCard` | `source/client/src/views/levelActions.js:32-39` | **删** | 从来没有调用者；层读现在带正文 |
| `api_get_card` | `source/database/api.sql:313-342` | **删** | 同上（1.3） |
| `countRemoval` | `source/client/src/views/fileActions.js:88-106` | **删** | 它的入参形状（`nestedFolders` / `nestedCards`）是旧数据模型留下的，删除确认的数字现在来自 `api_delete_impact`（`App.jsx:466-496` 的 `requestDelete`）。它的四个分支里没有一个还在用 |
| `removalConfirmText` | `source/client/src/views/fileActions.js:108-114` | **留** | 删除确认那句话的唯一出处（`App.jsx:111`） |
| `defaultRemovalText` | `source/client/src/App.jsx:105-107` | **删** | `removalConfirmText` 永远返回一句非空的话，所以 `removalSentence`（`App.jsx:110-113`）里的 `||` 右边永远走不到 |
| `errorText` | `source/client/src/views/FileView.jsx:36-50` | **搬走** | 视图不该给应用根导出工具。搬到 `source/client/src/api.js` 里，导出名改成 `errorText(error, fallback)`，`App.jsx` 改成从 `api.js` 导入，不再从 `views/FileView.jsx` 导入（现在是 `App.jsx:28`） |
| `errorMessage` | `source/client/src/views/ZenView.jsx:110-118` | **删** | 和 `errorText` 是同一个东西的第二份。禅模式改用搬走后的 `errorText` |
| `createCardInLevel` | `source/client/src/App.jsx:529-547` | **删** | 从来没有被调用。新建卡片在普通视图里（`FileView.jsx` 的 `createCard` 调用，887 行），那里新建完会进编辑态（`pendingEditId`，897 行） |
| `readyFolders` | `source/client/src/App.jsx:312`（读处在 530 行） | **删** | 只喂 `createCardInLevel` |
| `onLevelReady` | `shared` 的 prop（`App.jsx:549-559`），调用点在 `App.jsx:262`、`FileView.jsx:194、246、255、265`、`ZenView.jsx:192` | **删** | 只喂 `readyFolders`。层准备好了没有，由 store 的 `status` 说 |
| `dataVersion` / `onDataChanged` | `shared` 的 prop（`App.jsx:549-559`） | **删** | 见 2.4 |
| `onError` / `onClearError` | `shared` 的 prop（`App.jsx:549-559`） | **删** | 见 4.3：横幅只由 store 写 |
| `overrides` | `FileView.jsx:111、219-242、298-304` | **删** | 见 3.1 |
| `fetchLevel` / `fetchTree` / `fetchRootFolder` / `fetchDeleteImpact` | `source/client/src/views/levelActions.js` | **留** | 四个都留；调用点收敛到 store（1.4） |
| `fetchDeleteImpact` 的客户端用法 | `App.jsx:466-496` | **留** | 删除确认的数字来自服务器 |
| `apiSetFavorite` | `source/client/src/api.js:64-69` | **留** | 收藏写入的底层包装 |
| `setMastery` / `setFavorite` / `renameCard` / `updateCardBody` | `source/client/src/views/fileActions.js` | **留** | store 的 `writeCard` 调它们；错误对象改形状（4.2） |
| `searchRows` | `source/client/src/App.jsx:76-103` | **留** | 纯函数，输入换成 store 的树 |
| `errorText` 的第二个来源 `ZenView` 的 `errorMessage` | `ZenView.jsx:110-118` | **删** | 同上 |

规定：删 `countRemoval` 的同时，`source/tests/cases.mjs` 里引用它的用例 **U.3**（第 21 行的 import、第 297-300 行的检查）一起删掉。用例总数从 36 变成 35。

核对：`cd source && npm test` 输出 35 passed, 0 failed；`source/tests/cases.mjs` 里没有 `countRemoval`。

### 7.2 `ai-use.md` 同步

规定：这一轮改过或删掉的每一个文件，都要记进 `ai-use.md`（工具、文件、用途）。至少包括：

- `source/client/src/dataStore.js`（新建）
- `source/client/src/api.js`（`callApi` 的 try/catch、`errorText` 搬进来）
- `source/client/src/views/levelActions.js`（删 `fetchCard`）
- `source/client/src/views/fileActions.js`（错误对象改形状）
- `source/client/src/App.jsx`、`source/client/src/views/FileView.jsx`、`source/client/src/views/ZenView.jsx`、`source/client/src/views/StatsView.jsx`
- `source/database/api.sql`、`source/database/migrations/20261130_drop_api_get_card.sql`（新建）、`source/server/policies.sql`
- `source/API.md`、`source/TEST-PLAN.md`
- `source/tests/cases.mjs`（删 U.3）
- 本文件 `docs/specs/2026-11-30-reviewlab-data-layer-spec.md`

规定：报告和贡献声明里要写明这些内容是生成的，不许写成「只做了指导，全部由本人手写」。

核对：`ai-use.md` 里能 grep 到上面每一个文件路径。

---

## 8. 要改的文件

规定：这一轮的文件清单，照这张表做。

| 文件 | 改什么 |
|---|---|
| `source/database/api.sql` | `api_list_level` 的卡片聚合加 `body`（1.2）；改 239-240 行的注释；迁移块里加 `drop function if exists api_get_card(uuid);`；删 `api_get_card` 的定义（313-342 行） |
| `source/database/migrations/20261130_drop_api_get_card.sql` | 新建，只放那句 drop |
| `source/server/policies.sql` | 删 74 行 `api_get_card` 的授权 |
| `source/API.md` | 端点表删一行并重新编号；删「层不带正文」的两段说明；函数计数 18 → 17（266 行） |
| `source/TEST-PLAN.md` | 删 249 行那条 `api_get_card` 检查；275-276 行的端点清单改成十三个 |
| `source/client/src/api.js` | `callApi` 加 try/catch；`readApiError` 认网络故障；把 `errorText` 搬进来并导出 |
| `source/client/src/dataStore.js` | **新建**：三份缓存、pending 表、`writeCard`、序号、订阅、两个 hook |
| `source/client/src/views/levelActions.js` | 删 `fetchCard`；`fetchLevel` 的注释补上「卡片带 body」 |
| `source/client/src/views/fileActions.js` | 写函数的错误改成 `{ error: response.error }`；删 `countRemoval` |
| `source/client/src/App.jsx` | 删 `tree` / `dataVersion` / `readyFolders` / `createCardInLevel` / `defaultRemovalText` / `errorText` 的视图导入；搜索层和统计路由改从 store 取；注册报错函数 |
| `source/client/src/views/FileView.jsx` | 删两个取数 effect、删 `overrides`、删 `errorText` 的本地定义（改从 `api.js` 导入）、写操作改走 store、删 `dataVersion` / `onDataChanged` / `onLevelReady` / `onError` / `onClearError` 这些 prop 的用法 |
| `source/client/src/views/ZenView.jsx` | 取数改用 `useLevel`；删 `errorMessage`；删 `setStatus('loading')` 的重跑；掌握写入走 store |
| `source/client/src/views/StatsView.jsx` | 层从 store 来；删自己的 `fetchTree` effect 和 `bodyById`；写失败进横幅 |
| `source/tests/cases.mjs` | 删用例 U.3 和 `countRemoval` 的 import |
| `ai-use.md` | 补这一轮的文件（7.2） |
| `source/package.json` | **不动**。不引新依赖 |

规定：`cd source && npm run build` 必须没有错误；`cd source && npm test` 必须全过（35 条）。

---

## 与既有规格的冲突

| 本规格 | 既有规格原文 | 结论 |
|---|---|---|
| 1.2 层读带正文 | `source/API.md` 4.1 节：「`folders` and `cards` are the direct children only. Cards in this response do not carry `body`; use `api_get_card` for the card that is being reviewed.」（149 行） | **以本规格为准**：层读带正文，`api_get_card` 删除 |
| 1.2 层读带正文 | `source/database/api.sql:239-240` 的注释同上 | **以本规格为准**：注释改掉 |
| 1.2 `api_list_level` 签名不动，不加 `p_with_body` | 本轮要求里建议给 `api_list_level` 加 `p_with_body boolean` | **不采用**：三个视图都要正文，这个参数只有一个取值（`true`），等于一个没人用第二个值的开关；加它还要改 `source/server/policies.sql` 的授权签名 |
| 1.3 `api_get_card` 删除 | `source/API.md` 端点表第 3 行（116 行）、`source/TEST-PLAN.md` 249 行 | **以本规格为准**：三处一起删 |
| 2.4 删掉 `dataVersion` 全局递增 | `2026-11-21-reviewlab-implementation-contracts.md` 3 节：「三个视图都从 `App.jsx` 收到同一组 props `{ theme, dataVersion, onOpenSearch, onRequestDelete, onError, onClearError, onDataChanged, onLevelReady }`」（320 行） | **以本规格为准**：prop 列表改成 `{ theme, onOpenSearch, onRequestDelete, onToggleTheme }`；`dataVersion` / `onDataChanged` / `onLevelReady` / `onError` / `onClearError` 五个去掉 |
| 3.1 乐观更新只有一种 patch 形状（存在 store 里） | 文件概览规格 10 节：「点一下，左下角圆环立刻动。这是整个界面最该被看见的实时反馈。」（335 行） | **维持既有**：圆环立刻动 = 乐观更新，这条产品行为不变；**形状**由本规格定，view 里的 `overrides` 删掉 |
| 3.4 静默失败必须看得见 | 12 号基准规格没有写失败提示；实现里禅模式把错误吞掉 | **以本规格为准**：新增这条硬规则 |
| 4.3 横幅只由 store 写；视图不再直接报告 | 实现契约 3 节的 prop 列表含 `onError` / `onClearError` | **以本规格为准**：见上一行 |
| 4.3 初次装载失败只进视图内的错误态 | 实现里禅模式同时画错误态又进横幅（`ZenView.jsx:185-186`） | **以本规格为准**：同一条错误只显示一次 |
| 6.1 禅模式静默刷新，不卸载画廊 | 文件概览规格 6 节：「全屏，去掉一切外围……只有弧形廊和卡片」（189 行）；基准规格 §3 | **维持既有**产品行为，本规格给出数据层的做法（不闪） |
| 2.3 树按需读（懒读） | 文件概览规格 5.2 节左栏文件树、13 节搜索 | **维持既有**：搜索和文件树面板的行为不变，只改取数时机 |
| 1.3 / 7.1 删 `countRemoval` 与用例 U.3 | 实现契约 6 节：「`cd source && npm test` 必须全过（现有的 36 个不能坏）」（388 行） | **以本规格为准**：U.3 随 `countRemoval` 一起删，用例总数 36 → 35，其余 35 条一条都不能坏 |
| 7.1 `errorText` 搬到 `api.js` | 11-21 文件概览规格 17 节的相关文件表 | **以本规格为准**：工具函数不再由视图导出给应用根 |
| 3.5 收藏过滤由层快照支持 | 11-21 实现契约 2.8 节：「收藏位的过滤行为是待设计项（规格 P4）。这一轮只实现外观和开关状态，过滤语义先不做」（313 行） | **维持既有**：交互由另一份规格定；本规格只保证层里带 `favorite`、写入走同一个 patch |
| 统计清单点一条 → 普通视图落在那张卡 | 11-21 文件概览规格 7 节：「点一条进入普通视图 `/folder/:folderId/:itemId`，落在那一张上」（216 行，2026-11-25 修订） | **维持既有**：本规格不改这条；层读带正文后统计清单的答案行也不需要额外读树 |
| 拖拽任意方向松手 = 下一张 | 12 号基准规格 §3 | **维持既有**：本规格不碰拖拽 |
| 禅模式不加新按钮 | 已定决定 D2 | **维持既有**：本规格不碰按钮 |
| 颜色令牌 | 11-25 暖纸规格 2 节 | **维持既有**：本规格不定义任何颜色 |

---

## 验收清单

每一条都能在浏览器或终端里做。

**读**

- [ ] 打开一层，网络面板里只有一次 `/rest/v1/rpc/api_list_level`，没有 `/rpc/api_list_tree`。
- [ ] 层的卡片里能读到 `body`；普通视图的卡背显示的是这一层的正文。
- [ ] `grep -rn "fetchTree\|fetchLevel" source/client/src` 的调用点只在 `source/client/src/dataStore.js`。
- [ ] `grep -rn "fetchCard" source/client/src` 无结果。
- [ ] `grep -rn "api_get_card" source/database source/server source/API.md source/TEST-PLAN.md` 只剩 `source/database/migrations/20261122_add_favorite.sql`。
- [ ] Supabase 里 `select count(*) from pg_proc where proname like 'api\_%';` 返回 17。
- [ ] `source/server/policies.sql` 在一个已经跑过新 `api.sql` 的库上执行不报错。

**缓存与失效**

- [ ] 点一次「掌握」，网络面板里是一次 `api_set_mastery` 加一次同层的 `api_list_level`；没有 `api_list_tree`。
- [ ] 按 Ctrl+K 打开搜索层，才出现一次 `api_list_tree`；关掉再打开，不再出现第二次（除非中间有写入）。
- [ ] 三个视图打开同一层时读的是同一个 `folderId` 的缓存（网络面板里不会因为切视图而多读）。
- [ ] `grep -rn "dataVersion" source/client/src` 无结果。
- [ ] `grep -rn "onDataChanged\|onLevelReady\|readyFolders" source/client/src` 无结果。

**写**

- [ ] 点「掌握」，圆环和两个计数立刻动，不等网络。
- [ ] 断网后点「掌握」，横幅出现，标记退回原样；恢复网络后刷新页面，标记没变。
- [ ] 禅模式点「掌握」，画面不闪，不出现 "Loading the cards…"，标记立刻变。
- [ ] 连点「掌握」再点「没掌握」，刷新页面后是「没掌握」。
- [ ] 改名和标记同时做，刷新后两个都在。
- [ ] `grep -rn "overrides" source/client/src` 无结果。

**错误**

- [ ] 断网后依次点掌握、改名、收藏、删除，各出现**一条**横幅；不出现两次，也不出现零次。
- [ ] 禅模式装载失败时，错误态出现在视图里，**不**再有一条横幅。
- [ ] `grep -rn "error: response.error.message" source/client/src` 无结果。
- [ ] `grep -rn "\.catch(" source/client/src/views` 里跟 API 调用有关的全部删掉。

**功能不回退**

- [ ] 删除确认里写的两个数字跟删除前 `api_delete_impact` 的返回一致。
- [ ] 搜索能搜到卡片的正文。
- [ ] 文件树面板列出全部文件夹和卡片，点一张卡地址变成 `/folder/<该卡所在文件夹>/<该卡>`。
- [ ] 统计清单点一条进普通视图，落在那一张上；答案行显示正文。
- [ ] 面包屑从最外层到当前层都对。

**工程**

- [ ] `cd source && npm run build` 没有错误。
- [ ] `cd source && npm test` 输出 35 passed, 0 failed。
- [ ] `source/package.json` 和 `source/package-lock.json` 没有改动。
- [ ] `ai-use.md` 里能 grep 到这一轮改过的每一个文件。
- [ ] `source/database/schema.sql` 没有改动（表结构不变）。

---

## 不做的事

- **不引入缓存库**。不装 react-query、swr、@tanstack/react-query、swr-cache。缓存是 `source/client/src/dataStore.js` 里手写的三份 Map。
- **不引入状态管理库**。不装 redux、zustand、jotai、mobx。store 是一个普通模块 + `useSyncExternalStore`。
- **不引入新依赖**。`source/package.json` 和 `source/package-lock.json` 不动。不装 TypeScript、不装测试框架。
- **不改表结构**。`source/database/schema.sql` 不动，不加列、不加表、不加索引、不加记录表。掌握状态还是卡片上的一个字段，M / N / 完成率还是算出来的。
- **不引入登录**。`anon` 还是唯一的角色，`source/server/policies.sql` 还是「表不给 anon，只给函数」。
- **不加新页面、不加地址**。还是三个视图三个地址，搜索层还是没有地址。
- **不做间隔重复**、不做账号、不做设置页。
- **不定义颜色**。暖纸令牌按 11-25 那份，CSS 里的 "Moss" 覆盖层由改 CSS 的那一轮删掉，本规格不碰。
- **不改 SQL 的写函数**。`api_set_mastery` / `api_set_favorite` / `api_rename_card` / `api_update_card_body` 的行为不变，不加乐观锁字段，不加版本列。
- **不改搜索的匹配规则**。`source/client/src/views/searchActions.js` 的匹配、分组、路径规则不动。
- **不做离线写入队列**。网络断了就报错、让用户再点一次，不在本地攒着以后补写。
- **不做实时订阅**。不装 realtime、不用 websocket。数据靠显式的读。
- **不改拖拽、不改禅模式的按钮、不改统计清单的去向**。这些是产品行为，按已有规格。
