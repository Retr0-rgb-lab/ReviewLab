# ReviewLab 普通视图规格

状态：2026-11-30 待实现。作者：学生 Huang Haoran（24101322D）。

这份文档只规定**普通视图**（地址 `/folder/:folderId[/:itemId]`）的布局、控件、交互与状态。它补充 `2026-11-21-reviewlab-file-overview-spec.md` 第 5 节，并把 `2026-11-30-reviewlab-file-view-adjustments.md` 整合进来；与前两者冲突时以本文为准。它**不改**产品行为、路由、数据规则、掌握状态的含义，也**不写**禅模式和统计视图的细则（禅模式见 `2026-11-30-reviewlab-zen-mode-spec.md`，统计见 `2026-11-30-reviewlab-stats-view-spec.md`）。颜色、字体、间距、厚度、阴影、动效、层级、焦点环、触控目标一律以 `2026-11-30-reviewlab-design-system-spec.md` 为准，本文只引用、不另立。

> **行号怎么读。** 本文引用的 `文件:行号` 对应 2026-11-30 的工作区（HEAD `3fc9cfd` 加未提交改动）。仓库里另有 AI 正在改 `source/client/src/`，行号会漂移 —— **以符号名和类名为准，行号只用来定位**。凡是本文提出的新东西，一律标「**新增**」。

---

## 1. 范围与已定决策

### 1.1 这份规格管什么

管：顶栏、左栏（卡片轮盘 + 掌握圆环）、主卡片、右栏（收藏位 + 禅模式入口）、底部 Dock、文件树面板，以及它们在 1440 / 1024 / 720 / 360 四档宽度下的摆法。

不管：禅模式的内部、统计视图的内部、编辑板长什么样（`2026-11-23-reviewlab-edit-view-spec.md`）、收藏过滤的语义（另立规格）、数据与 SQL、主题令牌本身。

**核对：** 打开禅模式 `/zen/...` 和统计 `/stats/...`，本文的条款一条都不适用；本文的条款在 `/folder/...` 上一条条都能点到。

### 1.2 已定决策在本文件里的落点

| 决策 | 落在哪一节 |
|---|---|
| D1 拖拽任意方向松手都下一张 | §6.4 |
| D2 禅模式不加新按钮 | 本文不写禅模式；普通视图只保留右栏那一个入口（§5.4） |
| D3 收藏过滤要真正实现，本文只定入口位置与状态 | §7.4 |
| D4 视觉以暖纸令牌为准 | §1.3、§13 |
| D5 不加新页面、不加账号 | §15 |
| D6 统计清单点一条进普通视图 | 不在本文范围（统计视图规格负责） |
| D7 子文件夹改名接进文件树面板，双击条目 = 改名 | §4.4 |

**核对：** D1 → §6.4；D3 → §7.4；D7 → §4.4。§4.4、§6.4、§7.4 三节各自带一条可执行的核对动作。

### 1.3 令牌

**规定：** 普通视图只使用设计系统规格第 3 节的令牌（`--rl-canvas` `--rl-surface` `--rl-surface-raised` `--rl-ink` `--rl-ink-muted` `--rl-line` `--rl-line-strong` `--rl-accent` `--rl-danger` `--rl-scrim` `--mastery-master` `--mastery-not-mastered` `--rl-favorite`）。**不得**使用只存在于 Moss 覆盖块里的 `--rl-brand` `--rl-ink-soft` `--rl-success` `--rl-surface-subtle` `--rl-accent-soft` `--rl-focus-ring` `--rl-warning*`。

**核对：** `grep -rn -- '--rl-brand\|--rl-ink-soft\|--rl-success\|--rl-surface-subtle\|--rl-accent-soft' source/client/src/views/FileView.css source/client/src/components/CardWheel.css source/client/src/components/Dock.css source/client/src/components/MasteryDial.css source/client/src/components/FavoritesRail.css` 返回 0 行。

---

## 2. 整体布局与网格

### 2.1 四个区

普通视图有四个区，自上而下、自左而右：

1. **顶栏**（`.file-view__topbar`）：侧栏按钮、层名、面包屑 + 计数、搜索、明暗开关。
2. **左栏**（`.file-view__left`）：卡片轮盘 + 掌握圆环。
3. **主卡区**（`.file-view__stage` + `.file-view__marks`）：一张牌 + 两个掌握按钮。
4. **右栏**（`.file-view__right`）：收藏位（星 + 数量）+ 禅模式入口。

**底部 Dock**（`.dock`）是第五个元素，但它浮在屏幕底部，不占布局流。

**规定：** 左栏、主卡区、右栏三者在宽屏上是三列；列宽、列间距按 §2.3 的表。Dock 固定在屏幕底部中���。

**核对：** 1440px 下 `.file-view__columns` 的 `grid-template-columns` 计算值是三列（`256px minmax(0,1fr) 76px` 一类），第三列是右栏。

### 2.2 两套骨架

**规定：** 普通视图有**两套骨架**，按视口宽度切换，切换点固定在 **900px**。

- **骨架 A（≥901px）**：三列。左栏竖排（轮盘在上、圆环在下），主卡区在中间，右栏在右。卡与掌握按钮**绝对定位**在 `.file-view__stage` / `.file-view__marks` 上，两者共用同一个偏移量（§2.4）。
- **骨架 B（≤900px）**：单列，自上而下：顶栏 → 轮盘条 → 圆环条（右侧并入两个动作按钮）→ 卡片 → 掌握按钮。**全部在正常文档流里**，不使用 `--file-stage-top`、不使用绝对定位。

**规定：** 骨架 B 下必须**移除** `--file-stage-top` 这套机制：`.file-view__stage` 与 `.file-view__marks` 回到 `position: relative` / `position: static`，`.file-view__stage` 的 `top` 不再由左栏的 `offsetHeight + 28` 推导。

**核对：** `grep -rn 'file-stage-top' source/client/src` 只在 ≤900px 的媒体查询里出现一次；把窗口拖窄到 800px 再拖回 1440px，卡片位置不跳变（不再跟着左栏高度抖动）。

### 2.3 四档宽度

| 档 | 视口宽度 | 骨架 | 卡片尺寸 | 左栏 | 右栏 | 掌握按钮 |
|---|---|---|---|---|---|---|
| **W** | ≥1280px | A | 520×360 | 256px 竖排 | 76px 竖排 | 卡片下沿正中 |
| **D** | 1100–1279px | A | 460×320 | 228px 竖排 | 68px 竖排 | 卡片下沿正中 |
| **M** | 901–1099px | A | 400×280 | 228px 竖排 | 68px 竖排 | 卡片下沿正中 |
| **N** | 721–900px | B | 400×280 | 44px 横条 | 两个按钮并入圆环行 | 卡片下沿正中 |
| **S** | ≤720px | B | 280×200 | 44px 横条 | 两个按钮并入圆环行 | 卡片下沿正中 |

**规定：** 卡片尺寸取自 `ArcGallery.jsx` 的 `rowSizeFor(viewport)`（`ROW_WIDE` / `ROW_DESK` / `ROW_MID` / `ROW_NARROW`，见 `ArcGallery.jsx:93-96` 与 `rowSizeFor` 在 `ArcGallery.jsx:241-252`），但**分档边界必须与 CSS 的媒体查询一致**：现在 `rowSizeFor` 用 `viewport < 720`，而 CSS 用 `max-width: 720px`，于是正好 720px 时 CSS 已进窄屏、尺寸却还是 400×280。**新增：** 把 `rowSizeFor` 的窄屏判据改成 `viewport <= 720`，使 720px 落进 S 档。

**规定：** 骨架 A 的卡片横向偏移：≥1100px 时为 **+140px**（这是 1440 构图的关键，§2.4），901–1099px 时为 **0**。

**核对：** 1440px 下卡片的左缘落在 600px（±2px）；1024px 下卡片的左缘落在 312px（±4px），且比左栏右缘（250px）靠右 ≥24px。

### 2.4 卡片与掌握按钮共用一个偏移量

**现状缺陷：** `views/FileView.css:268-272` 那条 `@media (min-width: 1280px)` 规则是**死的** —— 它写的是后代选择器 `.file-view__stage .arc-gallery--row .arc-gallery__card`，但 `.file-view__stage` 与 `.arc-gallery--row` 在**同一个元素**上（`ArcGallery.jsx:678` 把 `className` 和 `arc-gallery--row` 拼在一起）。真正在起作用的是 `views/FileView.css:257-265` 的 `@media (min-width: 1100px)` 那条，它用的是复合选择器 `.file-view__stage.arc-gallery--row .arc-gallery__card`。

**规定：** 卡片与掌握按钮必须**共用同一个 CSS 变量**作为横向偏移，新增 `--file-card-offset`：

```css
.file-view__columns { --file-card-offset: 0px; }
@media (min-width: 1100px) { .file-view__columns { --file-card-offset: 140px; } }
```

两条规则都用它，且选择器写成复合形式：

```css
.file-view:not(.file-view--editing) .file-view__stage.arc-gallery--row .arc-gallery__card {
    margin-left: calc(var(--row-w) / -2 + var(--file-card-offset));
}
.file-view:not(.file-view--editing) .file-view__marks .mastery-marks {
    margin-left: calc(var(--mark-w) / -2 + var(--file-card-offset));
}
```

**规定：** 删掉 `views/FileView.css:268-272` 那条死规则；不允许再出现第二条改这个偏移的媒体查询。

**规定：** 掌握按钮与卡片下沿的间距固定为 **16px**（卡片底 → 按钮顶）。现在由 `MasteryMarks.css:14` 的 `bottom: -68px` 与 52px 的按钮高共同得出（68 − 52 = 16），这个关系必须保持：两个按钮是 52×52，两按钮之间净距 16px，因此它们的中点连线与卡片中点对齐。

**核对：** 1440px 下量 `.mastery-marks__button--mastered` 的右缘与 `.mastery-marks__button--unmastered` 的左缘，间距 = 16px（±1px）；两按钮整体的中心 x 与卡片中心 x 相差 ≤4px；按钮顶边在卡片底边之下 16px（±1px）。

### 2.5 360px 的具体摆法（S 档）

**问题：** 现在 ≤900px 时 `.file-view__stage` 用 `top: var(--file-stage-top)` 定位，而这个值是左栏的 `offsetHeight + 28`（`views/FileView.jsx:559-575` 的 `useLayoutEffect`）。左栏里堆着轮盘 + 圆环，于是 `--file-stage-top` 被顶到 400px 以上，留给卡片的高度不够，`.file-view__marks` 的按钮按 `bottom: -68px` 落到视口之外，并且压在固定 Dock 底下。

**规定：** S 档（≤720px）**必须**用骨架 B，从上到下：

```
┌────────────────────────────────┐  ← 0    （右侧数字是距顶栏上沿的累计高度）
│ 顶栏第 1 行                     │  44px
│ [侧栏] 层名… [搜索] [明暗]      │
├────────────────────────────────┤  52    ← 行间距 8
│ 顶栏第 2 行：面包屑 · 计数       │  18px
├────────────────────────────────┤  70
│ 轮盘条（横向，可横滚）           │  44px
├────────────────────────────────┤  126   ← 行间距 12
│ 圆环条          [收藏] [禅模式]  │  56px
├────────────────────────────────┤  198   ← 行间距 16
│            卡片 280×200          │  200px
├────────────────────────────────┤  414   ← 行间距 16
│        [✓]      [✗]             │  52px
└────────────────────────────────┘  482
                                   ← Dock 顶边在 720，余量 238px
```

内容区高 482px，加上外壳的 16px 上边距，末行落在视口的 498px 处。

- 轮盘条：高度 44px，横向排列，可横向滚动（§5.3）。
- 圆环条：圆环缩到 **56px**，百分比写在环心；两个数字（掌握 / 未掌握）**横排**在圆环右侧，各带对勾 / 叉；右栏的两个按钮（收藏星 + 禅模式）**并入这一行的右端**。
- 卡片：`280×200`，在 332px 宽的列里**居中**（左右各 26px）。
- 掌握按钮：`52×52` 两个，间距 16px，在卡片下方 16px，**在正常流里**。

**规定：** S 档下 `.file-view__right` 这一列**从网格里去掉**，它的两个按钮由顶栏/圆环条那一行承载；收藏数量仍显示在这两个按钮旁边。

**规定：** S 档下主卡区不得再是绝对定位的 `.file-view__stage`；卡片与按钮在普通流里，所以按钮**不可能**跑到视口外，也**不可能**被 Dock 盖住。

**规定：** S 档下卡片与按钮之间的 16px 间距、按钮与 Dock 顶边之间至少 16px 的余量，必须在 360×640 到 360×1000 的视口里都成立（视口更矮时页面滚动，Dock 按 §8.2 收起）。

**核对：** 360×800 下量 `.mastery-marks__button` 的下缘 ≤ 720px（Dock 的上缘）；量 `.arc-gallery__card` 的左右缘，落在 **40px 与 320px** 之间（内容列是 14px 到 346px，两侧余量各 26px）；`document.documentElement.scrollWidth === document.documentElement.clientWidth`（无横向滚动）；把视口高改成 640，结论不变。

### 2.6 其它档的骨架 B 摆法（N 档，721–900px）

**规定：** N 档与 S 档同骨架，只有三处不同：卡片 400×280；轮盘条高 44px 但每张小卡 120×44；圆环 72px。卡片在**内容列**里居中（内容列宽 = 视口宽减去外壳的内边距，721px 视口下约 689px、900px 视口下约 860px）。

**核对：** 800px 宽的视口下，卡片左右缘到内容列两边的距离相等（差 ≤2px）；掌握按钮的下缘 ≤ 视口高 − 80px。

---

## 3. 顶栏

### 3.1 元素顺序

**规定：** 顶栏的可见顺序固定为：**侧栏按钮 → 层名 → 搜索 → 明暗开关**。面包屑与计数是**第二行的次要信息**，排在层名下面，不参与第一行的顺序。

**规定：** 层名可以换行到第二行吗？不行 —— 层名必须**一行**，宽度不够时用省略号截断，完整名字放进 `title`。

**核对：** 1440px 下从左到右依次是：侧栏图标、层名、`Search` 按钮、明暗开关；页面上**没有**「子文件夹那一列」（11-30 第 4 节）。

### 3.2 各档的排布

| 档 | 排布 |
|---|---|
| W / D / M（≥901px） | 一行 flex：侧栏按钮 → 层名（flex:1）→ 搜索 → 明暗开关；层名下面接面包屑 + 计数 |
| N / S（≤900px） | 两行网格。**第 1 行**：侧栏按钮 → 层名（flex:1，单行省略）→ 搜索 → 明暗开关。**第 2 行**：面包屑 + 计数，跨满整行 |

**规定：** 窄屏第 1 行的顺序**不得**变成「搜索 + 明暗在第 1 行、层名在第 2 行」——那样就把搜索排到了层名前面，与 11-30 第 4 节的顶栏顺序冲突。第 2 行留给面包屑和计数。

**规定：** 窄屏下搜索按钮变成**纯图标**（16px 图标 + `aria-label="Search"`），省下 `Search` 文字；明暗开关保持 `role="switch"` + `aria-checked` 的形状。

**核对：** 360px 下顶栏第 1 行的四个元素从左到右是侧栏、层名、搜索、明暗；第 2 行是面包屑和计数。层名只占一行（`getClientRects().length === 1`）。

### 3.3 层名改名

**规定：** 双击层名进入改名。规则与卡片标题相同（`fileActions.js` 的 `validateName`）：

- 去掉首尾空白后不能为空，否则不保存并说明是空的；
- 去掉首尾空白后不超过 **120 个码位**（`[...name].length`，一个码位算一个字符），超过不保存并说明超长；
- 保存时写入去掉首尾空白后的文字。

**规定：** `Enter` 提交，`Esc` 取消，失焦提交。保存失败时焦点回到输入框。

**核对：** 双击层名 → 输入框出现 → 清空后按 Enter → 出现错误提示且名字没变；输入 121 个字符 → 提示超长。

### 3.4 面包屑

**规定：** 面包屑从**最外层**到**当前层**，段与段之间用 `›`。最后一段是当前层，**不可点**（`aria-current="page"`）；前面每一段可点，跳到那一层。

**规定：** 点面包屑跳层时，地址先写 `/folder/<该层 id>`，等该层加载完再落到该层最早的一张卡。**不得**把上一层的卡片 id 带进新层的地址（11-21 第 19.2 节第 11 条的老毛病）。

**核对：** 在两层深的目录里点最外层那一段，中间地址不出现任何 card id。

### 3.5 计数

**规定：** 计数写成 `N folders · M cards`，单复数分别处理（`views/FileView.jsx:88-90` 的 `plural`）：`1 folder` / `0 folders` / `1 card` / `3 cards`。

**规定：** 计数统计的是**当前层的直接子项**：文件夹数 = 当前层的子文件夹数，卡片数 = 当前层的卡片数（不含更深层）。

**核对：** 一层里 1 个文件夹、3 张卡时显示 `1 folder · 3 cards`；0 个文件夹时显示 `0 folders`。

### 3.6 图标与尺寸

**规定：** 顶栏三个图标按钮用**同一档尺寸**（18px），线宽 `strokeWidth={1.5}`。现在侧栏是 18px、搜索是 16px（`views/FileView.jsx:1041` 与 `:1098`），相邻控件视觉重量不一致。

**规定：** ≤720px 时侧栏按钮、搜索按钮、明暗开关的可点区域**不小于 44×44**（设计系统规格 §9.3 的 `--rl-tap-min`）。现在侧栏是 40×40（`views/FileView.css:40-53`）、搜索与明暗是 40px 高（`views/FileView.css:1046-1052`），文件夹条目按钮是 42px（`views/FileView.css:1070-1076`），都要在 ≤720px 的媒体查询里加到 44px。

**规定：** 16px 的纯图标按钮必须有 `aria-label`。

**核对：** 360px 下量顶栏三个按钮的边界框，最小边 ≥44px；侧栏图标与搜索图标的 `size` 属性相同。

---

## 4. 文件树面板

### 4.1 打开、关闭与动效

**规定：** 侧栏按钮打开面板；面板从**左侧滑入**。再点侧栏按钮、点遮罩、或按 `Esc`，面板向左滑出。

**规定：** 滑入 / 滑出用设计系统规格 §7.1 的 `--rl-dur-slow`（320ms）和 `--rl-ease-standard`（`cubic-bezier(0.2, 0, 0, 1)`）。现在 `components/FileTree.css:31` 用的是 280ms 和 `cubic-bezier(0.16,1,0.3,1)`（强调曲线），改成进入 / 退出两条曲线（退出用 `--rl-ease-exit`）。

**规定：** 遮罩用 `--rl-scrim`，不用 `color-mix`。

**规定：** `prefers-reduced-motion: reduce` 时面板**不滑动**，直接出现和消失（设计系统规格 §7.3）。

**规定：** 面板的层级用 `--rl-z-tree`（75），遮罩用 `--rl-z-scrim`（50）。现在 `components/FileTree.css:4` 写的是字面量 `z-index: 70`。

**核对：** 打开和关闭时面板的水平位置会变化（不是瞬间出现或消失）；把系统的「减少动态效果」打开后再开关一次，没有位移。

### 4.2 焦点

**规定：** 面板打开时，焦点移到面板内（第一个可聚焦元素或面板本身，`tabIndex={-1}`）。

**规定：** 面板关闭时，**焦点必须回到打开它的那个按钮**（顶栏的侧栏按钮）。现在 `components/FileTree.jsx` 打开时聚焦 `Close` 按钮（`:85` 的 `autoFocus`），关闭后不还焦点。

**规定：** `Esc` 在**面板正在滑出的那 320ms 里也要能关**（现在 `components/FileTree.jsx:58-70` 的监听条件是 `open`，滑出时 `open` 已是 false，Esc 无效）。做法：监听条件改成「面板已挂载」，而不是「面板已打开」。

**核对：** 打开面板 → `Esc` → 焦点回到顶栏的侧栏按钮（用 DevTools 看 `document.activeElement`）。

### 4.3 面板内容与顺序

**规定：** 面板列出**整棵树**：全部文件夹和全部卡片。

**规定：** 顺序：**按层级走**，一层一层往下（现在是 `components/FileTree.jsx:9-43` 的 `rowsOf`）。同一层的文件夹按**名字**排（`localeCompare`，现在是 `:20`）；同一层的卡片按**创建时间从早到晚**排（与 11-12 规格 §3「文件视图」的顺序一致），卡片排在该层文件夹的**下面**。

**规定：** 层级用**缩进**表示，一级 16px（现在是 `components/FileTree.css:82` 的 `--tree-depth * 16px`），保持不变。

**规定：** 面板里的**卡片**点开 = 普通视图落在那张卡（地址 `/folder/<该卡所在文件夹>/<该卡 id>`），面板关闭。**子文件夹**点开 = 进入那一层的普通视图（地址 `/folder/<该文件夹 id>`），面板关闭。**最外层文件夹**点开 = 进入那一层。

**规定：** 当前这张卡在面板里要有标记（现在是 `file-tree__item--current` + `aria-current`），保留。

**规定：** 树可能很长，面板**自己滚动**（`components/FileTree.css:32` 已经是 `overflow: auto`），滚动条不遮内容。

**核对：** 面板里从上到下能看到最外层文件夹、它的子文件夹、属于该子文件夹的卡片、下一层的文件夹；缩进一级比一级多 16px。

### 4.4 改名：双击文件夹条目（D7）

**问题：** 11-30 把左栏的子文件夹列表去掉之后，用户**没有任何入口**给子文件夹改名。`components/FileTree.jsx` 只有打开和删除两个动作，而改名逻辑完整地留在 `views/FileView.jsx:816-880`（`beginFolderRename` / `commitFolderRename` / `onRenameKeyDown` / `onRenameBlur`）却从不被调用。

**规定：** 给 `FileTree` 加一个 prop `onRenameFolder(folder, name)`，由 `FileView` 接上现有的 `commitFolderRename`（`views/FileView.jsx:826-844`）。

**规定：** **双击文件夹条目 = 改名**。单击仍然是「进入那一层」，双击不能被单击吃掉：沿用 `views/FileView.jsx:806-814` 的 `openFolder` 那种「单击延迟 220ms、双击取消延迟」的做法，或者用 `onDoubleClick` 并在单击上做同样的延迟。二选一，但两种点击的结果必须分别明确：**单击 = 打开那一层；双击 = 改名（不打开那一层）**。

**规定：** 改名输入框出现在条目里（替换条目文字），规则与层名改名完全一致（§3.3）：去空白后非空、≤120 码位、`Enter` 提交、`Esc` 取消、失焦提交、失败时焦点留在输入框。

**规定：** 正在改名的文件夹条目**不能**同时被删除；条目上的删除按钮在改名期间隐藏。

**规定：** 改名成功后，文件名、面包屑（如果它在路径上）、树面板里的名字三处同步更新。

**核对：** 在文件树面板里双击一个子文件夹 → 条目变成输入框 → 改名字 → `Enter` → 面板里、面包屑里、那一层的标题三处都变了；单击同一个条目只打开那一层，不进改名。

### 4.5 删除

**规定：** 每个**非最外层**的文件夹条目右侧有一个删除按钮（垃圾桶图标）。最外层文件夹**不显示**这个按钮（现在 `components/FileTree.jsx:104` 用 `folder.parent_id` 判断，规则对，保留）。

**规定：** 点了走删除确认，文案写出将去掉的文件夹数量和卡片数量（11-12 规格 §3）。删掉一个文件夹时，它下面所有层级的文件夹和卡片一起去掉，并计入这两个数。

**规定：** 确认框盖在文件树面板**上面**（`--rl-z-dialog` 80 > `--rl-z-tree` 75）。现在 `components/FileTree.css:4` 是 70、`views/FileView.css:611` 的提示层是 50，都要换成令牌。

**规定：** ≤720px 时删除按钮的可点区域不小于 44×44（现在是 32×32，`components/FileTree.css:110-119`）。

**核对：** 打开文件树 → 点删除 → 确认框完整可见、盖在面板上面；取消不删。

### 4.6 inert 用 React 属性

**问题：** 现在 `views/FileView.jsx:990-1004` 用 `document.querySelector('.file-view--panel')` 找到页面根，再遍历它的子节点设 `child.inert = ...`。这是全仓库唯一一处绕过 React 的 DOM 操作，而且依赖 `.file-tree` 是 `.file-view--panel` 的直接子节点 —— 面板一旦挪位置就失效。

**规定：** 用 **React 的 `inert` 属性**。在 `FileView.jsx` 的返回里给需要被屏蔽的兄弟节点加 `inert={treeOpen ? '' : undefined}`（React 19 支持布尔 `inert`；若用布尔值报属性警告，就用 `inert={treeOpen || undefined}`）。

**规定：** 面板打开时，顶栏、主卡区、右栏、Dock 都 `inert`；面板本身不 `inert`。

**规定：** **删掉** `document.querySelector('.file-view--panel')` 那段 effect。

**核对：** `grep -rn "querySelector('.file-view--panel')" source/client/src` 返回 0 行；面板打开时用 Tab 走一圈，焦点只在面板里转。

---

## 5. 左栏：卡片轮盘与掌握圆环

### 5.1 轮盘的几何（骨架 A）

**规定：** 当前层的卡片沿**一段圆弧**排开，圆心在**屏幕左侧之外**，所以看到的是右半圆：当前那张在最右边，往上下两端走，卡片逐渐向左退。

**规定：** 几何照 `components/CardWheel.jsx:189-205` 的 `layout`：`TILT = 6°`、`ROW_H = 52`、半径 `ROW_H / tan(6°) ≈ 496px`，锚点由 `SHIFT_X = 72` 决定。半径远大于列宽，所以圆心整个在视口外。

**规定：** 透明度下限 **0.72**（`MIN_OPACITY`，`components/CardWheel.jsx:23`），模糊上限 **1px**。现在 `blur = |distance| * BLUR`（`BLUR = 0.35`，`:21`），距离 3 时是 1.05px，超过上限。**新增：** 给模糊加一个上限 `Math.min(1, |distance| * BLUR)`。

**规定：** 当前那张卡完整露出并带一圈 2px 描边（`card-wheel__card--active`）。

**规定：** 轮盘是**导航器**：点某一张卡 → 画廊聚焦它；点当前这张 → 翻面（`onActiveClick`，`views/FileView.jsx:1125`）。

**规定：** 轮盘可以沿弧拖动切卡，滚轮也能转（`components/CardWheel.jsx:98-125`），保留。

**核对：** 1440px 下量轮盘里相邻两张卡的 `opacity` ≥0.72、`filter` 的 blur ≤1px；当前卡的左缘不小于轮盘的左缘。

### 5.2 轮盘每张卡上显示什么

**规定：** 每张小卡三样东西：**图标（16px 卡片图标）+ 标题 + 状态点**。图标在左、标题在中间（单行省略）、状态点在右。

**规定：** 状态点按**设计系统规格 §4.2 的形状**区分，不能只靠颜色：

| 状态 | 形状 | 颜色 |
|---|---|---|
| 掌握 | 实心圆 + 对勾 | 绿 `--mastery-master` |
| 未掌握 | 实心方块 + 叉 | 红 `--mastery-not-mastered` |
| 未标记 | 空心圆 | 灰 `--rl-ink-muted` |

现在 `components/CardWheel.css:82-101` 里掌握和未掌握**都是实心圆**，只靠颜色分；按设计系统规格改成实心圆 + 对勾 / 实心方块 + 叉。

**规定：** 轮盘里的标题字号 **13px**（设计系统规格 §5.2）。现在是 12px（`components/CardWheel.css:75`）。

**规定：** 状态点带 `aria-label`（`Mastered` / `Not mastered` / `Unmarked`），保留 `components/CardWheel.jsx:28-32` 的文案。

**核对：** 把轮盘截图转灰度，三种状态点仍能分开。

### 5.3 轮盘在窄屏的形态（骨架 B）

**规定：** N / S 档下轮盘**变成一条横向的带**：高度 44px，卡片横排，可横向滚动。

**规定：** 横条里**保持本层的顺序**（创建时间从早到晚），当前那张自动滚到可见位置。

**规定：** 每张小卡 96×44（N 档 120×44）：图标 16px + 标题（单行省略）+ 状态点（形状同 §5.2）。

**规定：** 点一张 → 聚焦它。横条**不再**支持拖动切卡和滚轮切卡（那是弧形形态的交互），横向滚动用系统滚动条 / 触摸滑动。

**规定：** **新增：** `CardWheel` 增加一个形态开关（`orientation="arc" | "row"`），骨架 B 用 `row`。

**核对：** 360px 下轮盘是一条 44px 高的横条，不是竖排；点横条里的第三张卡，主卡区的标题换成它。

### 5.4 掌握圆环

**规定：** 圆环用 `CometDial`，**不显示** `Master` 和 `Not Mastered` 两个词（11-30 第 7 节）。现在 `views/FileView.jsx:1136` 已经传 `showLabels={false}`，保留。

**规定：** 几何：弧长 **≥270°**，开口朝下，描边 **≥14px**。现在的实现是 `size={168} thickness={16} sweep={310}`（`views/FileView.jsx:1130-1139`），满足这两条，保留；`components/MasteryDial.css:125-131` 里那条 10px 的英文标签样式整段删掉（标签不再渲染）。

**规定：** 圆环**中心**显示掌握占比的百分比，数字随 M / N 的变化动（`CometDial` 自带）。

**规定：** 圆环**下方**（骨架 A）或**右侧**（骨架 B）有**两个数**：左边是掌握的张数，右边是未掌握的张数。

**规定：** 两个数**各自带一个对勾和叉的图形**，不能只是光秃秃的数字（设计系统规格 §4.3）。现在 `components/MasteryDial.jsx:79-82` 是两个纯数字，要改。

**规定：** 颜色：掌握绿 `--mastery-master`、未掌握红 `--mastery-not-mastered`。**赭石只以轮廓出现**（设计系统规格 §4.4），圆环不用赭石。

**规定：** 圆环的绿弧是**实心扫掠**，红弧（轨道剩余部分）是**短划线段**（设计系统规格 §4.3），保证灰度下可分。

**规定：** **点圆环进统计页**（`/stats/<folderId>`），保留 `views/FileView.jsx:1137` 的 `onOpen`。

**规定：** 骨架 B 下圆环缩到 56px（N 档 72px），百分比写在环心，两个数横排在右侧。

**核对：** 普通视图的圆环旁**没有** `Master` / `Not Mastered` 两个单词；两个数字各自旁边有对勾 / 叉的图形；点圆环跳到 `/stats/<folderId>`；圆环的描边宽度 ≥14px；灰度截图里绿弧是连续带、红弧是断续带。

---

## 6. 主卡片

### 6.1 尺寸与位置

**规定：** 卡片宽度 **≤560px**。现在 W 档是 520px（`ROW_WIDE`，`ArcGallery.jsx:93`），满足，保留。

**规定：** 骨架 A 下卡片**靠右**，左缘不碰左栏：卡片的左缘比左栏的右缘至少靠右 **24px**。

**规定：** 骨架 A 下卡片**不盖住**左下角的圆环。

**规定：** 骨架 A 下卡片的横向偏移用 §2.4 的 `--file-card-offset`；骨架 B 下卡片在内容列里居中。

**核对：** 1440px 下卡片左缘 600px、左栏右缘 288px（两者相差 312px ≥24px）；卡片宽 ≤560px。

### 6.2 正反面

**规定：** 正面是**标题**（问题），反面是**正文**（内容）。正面只显示标题。

**规定：** 正文为空时反面显示 `This card has no content yet.`（现在 `ArcGallery.jsx:729` 就是这句），不是一片空白。

**规定：** 正文超长时**反面内部滚动**（`.arc-gallery__face--back` 已有 `overflow-y: auto`），不撑破卡片。

**规定：** 两面的字号按设计系统规格 §5.4：两面**共用一个缩放系数**，答案不得大于题干；正文不得小于 20px，放不下就滚动。

**规定：** 正面的题干左对齐还是居中？保持现在的居中（`.arc-gallery__title` 的 `text-align: center`），字号按设计系统规格 §5.2 的卡面题干（360px 22px 起、1440px 30px 起）。

**核对：** 造一张「短答案 + 长题干」的卡，答案的字号不大于题干；造一张超长答案，反面出现滚动条而不是字缩到 20px 以下。

### 6.3 厚度与下一张露出的边

**规定：** 牌面按 11-25 规格第 3 节：两层影子（贴边 `0 1px 2px` + 远处软阴影）、牌的上沿一条 1px 亮边。

**规定：** **下一张牌只向右露出一条边**，露出的那条上加约 **2px 深边**，读成下一张纸的侧面。不把那条画成又一张完整的卡。现在 `ArcGallery.jsx:97-98` 的 `DECK_PEEK_X = 26` / `DECK_PEEK_Y = -20` 决定露出的宽度，保留；`ArcGallery.css:59-64` 的 `inset -2px 0 0 var(--rl-edge-deep)` 就是那条深边，保留。

**规定：** **叠放仍只向右**，前面那张盖住后面的。

**规定：** 牌面圆角与 `FlipCard` 的 `radius` 一致，都用 `--rl-radius-xl`（24px）。现在 `ArcGallery.jsx:745` 传 `radius={16}`，而 `.arc-gallery__face` 是 22px（`ArcGallery.css:117`）—— 圆角被切掉，改成 24px（设计系统规格 §6.2）。

**规定：** 不在牌面上打固定的光。`FlipCard` 的 `--fc-glare` 改成 0 或最多 0.06（设计系统规格 §6.3）。

**核对：** 右边露出的那一条看得出是下一张纸的边；牌面圆角没有被父容器切掉。

### 6.4 拖拽

**规定（D1）：** 拖动卡片，**任意方向松手都等同于 ArrowRight**（下一张）。位移不足时**回到原位**。

**现状：** `ArcGallery.jsx:601-626` 按「更强的轴 + 方向」判断：向左或向上松手是下一张，向右或向下是上一张。这与 11-12 规格 §3「拖拽把当前项带走，任意方向松手都与 ArrowRight 相同」不一致。

**规定：** 改成只看**位移大小**，不看方向：`travel ≥ DRAG_COMMIT`（56px）或甩动速度 ≥ `DRAG_FLICK`（0.8px/ms）就算完成，一律 `stepCard(1)`。位移不够就回到原位。

**规定：** 拖动时卡面跟着手指走（任何方向都跟），远处的影子变长、变淡（11-25 第 3 节）；松手落回或换到下一张时影子回到静止高度。

**规定：** 拖动时**掌握按钮不动**（它们在卡外，不在 mover 里）。

**规定：** `prefers-reduced-motion: reduce` 时不做影子变长，静止的厚度留下。

**核对：** 把卡片向右拖 60px 松手 → 地址变成下一张；向上拖 60px 松手 → 同样变成下一张；拖 20px 松手 → 回到原位，地址不变。

### 6.5 翻面

**规定：** 点牌面翻面；`Enter` 也翻面（11-21 规格 §4.2）。

**规定：** 正在输入时 `Enter` 属于输入框，不翻面。

**规定：** 骨架 B 下点牌面同样翻面；横条里点小卡是**选中**，不是翻面。

**核对：** 点牌面 → 看到正文；`Enter` → 回到标题。

---

## 7. 掌握与收藏

### 7.1 掌握按钮的位置与形态

**规定：** 两个按钮在**卡片下沿的正中**，**不在卡片内部**（11-30 第 2 节）。间距：两按钮之间 16px；卡片下沿到按钮上沿 16px（§2.4）。

**规定：** 骨架 B 下按钮在正常流里，紧接在卡片下方 16px。

**规定：** 图标是**对勾**（掌握，`Tick02Icon`）和**叉**（未掌握，`MultiplicationSignIcon`），各 **52×52**（`components/MasteryMarks.jsx:12-33`、`components/MasteryMarks.css:18-19`），满足设计系统规格 §9.3 的 52×52。

**规定：** 形状按设计系统规格 §4.2：未标记时两个按钮都是**空心轮廓**；按下的一边是**实心**（掌握绿 / 未掌握红）。现在 `components/MasteryMarks.css:53-63` 用 `color-mix` 淡底，保留描边 + 颜色的区别，但**按下态要看得见是哪一个**（绿描边 + 绿底 / 红描边 + 红底）。

**规定：** 两个按钮**都要有文字提示**：无障碍名 `Mastered` / `Not mastered`（现在已有），并按设计系统规格 §4.2 在按钮旁写出状态词。

**核对：** 1440px 下量两个按钮：各 52×52，间距 16px，中点与卡片中点相差 ≤4px，按钮顶边在卡片底边之下 16px。

### 7.2 三种状态与点击语义

**规定：** 每张卡只有三种状态：未标记、掌握、未掌握。

| 当前状态 | 点「掌握」 | 点「未掌握」 |
|---|---|---|
| 未标记 | 变掌握，掌握数 +1 | 变未掌握，未掌握数 +1 |
| 掌握 | **不变**（两个数都不动） | 变未掌握：掌握 −1，未掌握 +1 |
| 未掌握 | 变掌握：未掌握 −1，掌握 +1 | **不变** |

**规定：** 两个数是**当前层里这两种状态的张数**，不是点击次数。再点当前状态不改变计数。

**核对：** 一张未标记的卡点掌握 → 掌握数 1；再点掌握 → 仍是 1；点未掌握 → 掌握 0、未掌握 1。

### 7.3 乐观更新与回滚

**问题：** 现在 `views/FileView.jsx:461-478` 的 `applyMastery` 是**先发请求、成功后才写本地状态** —— 网络往返期间圆环和状态点不动，界面像没反应。

**规定：** 改成**乐观更新**：

1. 先写本地状态（`setOverrides`），圆环、状态点、按钮立刻变；
2. 再发请求；
3. 请求失败 → **回滚到点之前的值**，并**提示**（`reportError`），回滚后的界面必须和点之前完全一致。

**规定：** 回滚的是**这一张卡**的状态，不是整层。

**规定：** 收藏的写入（`applyFavorite`，`views/FileView.jsx:480-496`）用同一套乐观更新 + 回滚。

**规定：** 连点同一个按钮时，请求按顺序发，后到的响应不覆盖先到的结果（用请求序号或直接串行化）。

**核对：** 断网后点掌握 → 界面立刻变绿 → 随后回滚成灰色并出现错误提示。

### 7.4 收藏

**规定（D3 的普通视图部分）：** 收藏有两个**不同**的入口，不要混：

| 入口 | 位置 | 作用 | 状态表示 |
|---|---|---|---|
| **Dock 的星标** | 底部 Dock 的第一个按钮 | 切换**当前这张卡**的收藏 | `aria-pressed` + 实心/空心星 |
| **右栏的星 + 数量** | 右栏（或骨架 B 的圆环行右端） | **收藏过滤**的开关 + 本层收藏张数 | `aria-pressed` + 实心/空心星 |

**规定：** 右栏的星标**必须接上真的状态**：现在 `views/FileView.jsx:1235-1236` 传的是 `filterActive={false}` 和 `onToggleFilter={() => {}}`，点了什么都不发生。改成真的 `filterActive` 状态 + 真的回调。

**规定：** 右栏星标旁边的数字是**本层被收藏的卡片张数**（现在 `views/FileView.jsx:406` 的 `favoriteCount` 就是这个口径，保留）。

**规定：** 过滤的**语义**（开着时显示什么、文件夹怎么办、跨层怎么办、空了怎么表示）全部由 `2026-11-30-reviewlab-favorites-spec.md` 定义，本文件只定：**入口位置**（右栏 / 骨架 B 的圆环行）、**状态表示**（`aria-pressed` + 星形填充 + `--rl-favorite` 颜色）、**状态归属**（`favoritesOnly` 住在普通视图里）。**换层时过滤保持开着** —— 以收藏规格第 5.2 节为准；离开普通视图（进禅模式 / 统计）时清空，刷新回到关。

**规定：** 开着过滤时，普通视图**必须**在界面上看得出过滤是开着的（星形实心 + `aria-pressed="true"`），关着时也看得出是关着的。

**规定：** 收藏星的颜色用 `--rl-favorite`（浅色 `#b57a06`、深色 `#f0a500`），不用写死的 `#f0a500`（现在 `components/Dock.css:91-97`、`components/FavoritesRail.css:49` 都是写死的）。

**核对：** 点右栏的星 → `aria-pressed` 变 true、星变实心、计数不变（计数是收藏张数，不是过滤结果）；点 Dock 的星 → 当前卡的星标状态翻转，右栏的计数跟着 ±1。

---

## 8. 底部 Dock

### 8.1 四个动作

**规定：** Dock 的顺序固定：**Favorite / Create / Edit / Delete**（`components/Dock.jsx:13-18`），保持。

**规定：** 每个图标下面有一个小字标签：`Favorite` / `Create` / `Edit` / `Delete`，字号 **12px**（设计系统规格 §5.2 的下限）。现在 `components/Dock.css:82` 是 `0.68rem`（10.88px）、`:142` 的 Moss 块是 `0.66rem`（10.56px），都要改成 12px。

**规定：** 图标用 `@hugeicons/react`，尺寸 24 一档（现在 `components/Dock.jsx:61` 是 20），线宽 `strokeWidth={1.5}`（已有）。

**核对：** Dock 里的标签字号 ≥12px；四个按钮的顺序是收藏、创建、编辑、删除。

### 8.2 收起与回来

**规定：** 向下滚动 → Dock 向下滑出屏幕；向上滚动 → 回来；**指针移到底部 80px 以内 → 回来**（`views/FileView.jsx:432-436` 的 `pointermove`，保留）。

**规定（WCAG 2.2 SC 2.4.11）：** Dock 隐藏时，容器必须 `visibility: hidden`（或 `inert`），**四个按钮不能留在 Tab 顺序里**。现在 `components/Dock.css:32-36` 的 `.dock--hidden` 只有 `opacity: 0` 和 `pointer-events: none`，**没有** `visibility: hidden` 也没有 `inert` —— 焦点框会落在视口外。

**规定：** 加一条 `.dock:focus-within { transform: none; opacity: 1; visibility: visible; }` —— **聚焦到它时它自己回来**（设计系统规格 §9.2）。这条同时满足 11-21 规格 §5.4「Dock 藏起来的时候，键盘用户可以用 `Tab` 聚焦到它」。

**规定：** 页面根加 `scroll-padding-bottom: <Dock 高度 + 8px>` 和 `scroll-padding-top: <顶栏高度>`，键盘滚动时焦点元素不被顶栏或 Dock 盖住。

**核对：** 向下滚到底 → Dock 消失 → 按 Tab → 焦点框**在视口内**（Dock 自己回来了），而不是落在屏幕外。

### 8.3 没有卡片时 Edit / Delete 要 disabled

**问题：** Dock 的 Edit / Delete **从不设 `disabled`**（`components/Dock.jsx:48-68` 没有 `disabled` 属性）。没有卡片时它们看起来可按，实际什么都不做。

**规定：** Dock 接受 `canEdit` / `canDelete` 两个布尔 prop（**新增**），当前层没有卡片时为 false，此时 Edit 与 Delete 渲染成 `disabled` 的按钮（`disabled` 属性 + `aria-disabled`），并且**样式上看得出来**（降低不透明度，用 `--rl-ink-muted` 的描边，不用红色 —— 红色是删除的填充形态，设计系统规格 §4.4）。

**规定：** Favorite 在没有卡片时同样不可用（没有当前卡可收藏），也 `disabled`。

**规定：** Create 任何时候都可用（当前层可以建卡、建文件夹）。

**核对：** 打开一个空文件夹 → Dock 的 Favorite / Edit / Delete 都是 `disabled`（DevTools 里能看到 `disabled` 属性），点它们没有任何反应。

### 8.4 编辑态

**规定：** 进入编辑态时 Dock **收起**（现在 `views/FileView.jsx:1244` 的 `visible={dockVisible && !editing}`，保留），避免挡住编辑板左下角的保存按钮。

**核对：** 点 Edit → Dock 向下滑出屏幕。

---

## 9. 编辑态的边界

**规定：** 本文件**不写**编辑板的样子。编辑视图的细则见 `2026-11-23-reviewlab-edit-view-spec.md`。本文件只定普通视图与编辑态之间的三条边界。

### 9.1 换卡前要问

**规定：** 在编辑态里，方向键**仍然能换卡**（11-23 规格 §6），但换卡前若当前这张卡有未保存的修改，先弹未保存提示（`Save changes to “当前标题”?`，按钮 `Save` / `Discard` / `Cancel`）。复用现有的 `askOrRun`（`views/FileView.jsx:689-699`）与 `confirmUnsaved`（`:701-721`）。

**规定：** `Cancel` 留在编辑态，`Discard` 丢掉未保存的字并换卡，`Save` 先存再换卡。

**核对：** 编辑态里改了标题但不保存 → 按 `ArrowRight` → 弹出未保存提示 → `Cancel` → 还在原来这张卡、改动还在。

### 9.2 `keysEnabled` 必须真的生效

**问题：** `ArcGallery.jsx:531-551` 的方向键 effect **缺了** `if (!keysEnabled) return undefined`（Enter 的 effect 在 `:499-502` 有）。所以 `views/FileView.jsx:1183` 的 `keysEnabled={!editing}` 只挡住了翻面，**没挡住换卡** —— 编辑态里按方向键，画廊和 FileView 自己的 handler 会各处理一次。

**规定：** 给那个方向键 effect 补上 `if (!keysEnabled) return undefined`，与 Enter 的 effect 一样。

**规定：** 编辑态里换卡由 `views/FileView.jsx:604-643` 的 keydown handler 独家负责（它会先问未保存）。

**核对：** 编辑态里按 `ArrowRight` → 弹未保存提示（若有改动）或直接换卡；不出现两次跳转。

### 9.3 换层 / 跳走时不丢未保存的修改

**问题：** `views/FileView.jsx:590-602` 的 effect 一旦发现 `active` 变成另一张卡，就**无条件重置草稿**，同时改写 `savedEdit.current` —— 于是 `editDirty()` 立刻返回 false。**换层或跳走时未保存的修改被静默丢弃，没有提示。**

**规定：** 离开当前卡的三条路径 —— 换层（点面包屑、点文件树里的另一个文件夹）、点文件树面板、点搜索结果 —— 在有未保存修改时，**先弹未保存提示**，和 §9.1 同一个对话框。`Save` 先存再走，`Discard` 丢字再走，`Cancel` 留在原地。

**规定：** 改名的 effect 不再改写 `savedEdit.current`。基线只在**成功保存**时更新（`commitEdit` 里已经有：`views/FileView.jsx:669-671`）。

**规定：** 换卡成功之后，基线换成新那张卡已保存的内容。

**核对：** 在编辑态里改了标题但不保存 → 点面包屑的上一层 → 弹出未保存提示；选 `Cancel` → 留在原层、改动还在；选 `Save` → 存下再跳层。

---

## 10. 空层、加载与错误态

### 10.1 三种状态要长得不一样

**问题：** `state--empty` 和 `state--error` 两个修饰类**在 CSS 里根本没有定义**（`views.css` 只有 `.state` / `.state__title` / `.state__text` / `.state__message`，`views.css:150-172`）。现在三个分支是：

- 「没有打开任何层」：`views/FileView.jsx:1017-1026`，用 `state state--empty`；
- 「这一层读不出来」：`:1151-1156`，用 `state state--error`；
- 「这一层没有卡片」：`:1158-1169`，用 `.file-view__empty`（自己的另一套标记）。

后两者用的是**不同的标记**，但错误态和空态**都是那个虚线框**（`.state` 的 `border: 1px dashed`）。

**规定：** 定义三个互不相同的修饰类，并让它们在视觉上分开：

| 状态 | 类名 | 必须区别于其它两样的东西 |
|---|---|---|
| 这一层没有卡片 | `.state--empty` | 中性描边、**没有**警告色；给一个 `Create card` 按钮 |
| 这一层读不出来 | `.state--error` | 描边用 `--rl-danger`，**图标**用警告形；给一个 `Try again` 按钮和一个「打开文件树」按钮 |
| 正在读 | `.state--loading` | **没有**边框，只有一行次要文字（`Loading this level…`，现在是 `views/FileView.jsx:1148`） |

**规定：** 空文件夹和读不出来的文件夹**不得**共用同一个视觉容器。

**核对：** 空层、错层、加载中三屏截图放在一起，边框样式和图标各不相同；读失败那一屏有 `Try again`。

### 10.2 读失败了怎么办

**规定：** 错误态里写出**具体原因**（现在写 `loadError`，保留），并提供两条出路：`Try again`（重新读这一层）和「打开文件树」（回到能操作的地方）。

**规定：** 错误态**不**用遮罩，不吞掉顶栏 —— 顶栏的搜索和明暗开关始终可用。

**核对：** 把 `fetchLevel` 改成失败（或断网），错误态出现，顶栏仍可点。

---

## 11. 键盘与焦点

### 11.1 键位表（普通视图）

| 键 | 行为 |
|---|---|
| `ArrowLeft` | 上一张 |
| `ArrowRight` | 下一张 |
| `Enter` | 翻面（焦点不在输入框时） |
| `Esc` | 关闭文件树面板 / 关闭编辑态 / 取消改名 |
| `Ctrl+K` / `Cmd+K` | 打开或关闭搜索层 |

**规定：** 正在输入标题或正文时，方向键、`Enter`、`Esc` 只作用于输入框。

**规定：** 方向键在**本层的卡片**里循环（到头回到另一头）。文件夹不参与。

**核对：** 键盘逐个按一遍：方向键换卡、`Enter` 翻面、`Esc` 关面板 / 关编辑态、`Ctrl+K` 开搜索层，全部符合上表。

### 11.2 焦点

**规定：** 焦点环一律用设计系统规格 §9.1 的 `outline: 2px solid var(--rl-accent); outline-offset: 3px`。现在 `views.css:269` 写的是 `var(--rl-focus, var(--rl-accent))` —— `--rl-focus` 从来没定义过（设计系统规格 §9.1 已要求删掉这层 fallback）。

**规定：** 焦点框**永远不能落在视口外**（SC 2.4.11）。涉及三处：Dock 隐藏时（§8.2）、文件树面板关闭后（§4.2）、`.file-view__stage` 绝对定位时主卡区被移出视口的部分。

**核对：** 用 Tab 从头走到尾，**没有任何**焦点框落在视口外；焦点走到 Dock 时 Dock 自己回来。

---

## 12. 响应式判据

每一档都要**逐条**成立。

### 12.1 全档通用（360 / 720 / 1024 / 1440）

- [ ] 没有横向滚动：`document.documentElement.scrollWidth === document.documentElement.clientWidth`。
- [ ] 所有可点的元素最小边 ≥44px（≤720px 时；其它档 ≥24px，SC 2.5.8）。
- [ ] 没有任何 `font-size` 小于 12px。
- [ ] 焦点框不落在视口外（SC 2.4.11）。
- [ ] 掌握按钮的两个数与实际张数一致；改完刷新，状态还在。
- [ ] 白 / 暗两套主题下正文 ≥4.5:1，图形 ≥3:1。
- [ ] 拖动卡片任意方向松手都到下一张；位移不够回到原位。

**核对：** 上面七条在 360 / 720 / 1024 / 1440 四个视口各走一遍，逐条打勾；有一条不成立就不算做完。

### 12.2 W 档（1440px）

- [ ] 卡片的左缘落在 600px（±2px），左栏的右缘 ≤288px。
- [ ] 卡片宽 ≤560px。
- [ ] 掌握按钮在卡片下沿正中，两按钮间距 16px，卡片底到按钮顶 16px。
- [ ] 卡片不盖住左下角的圆环。
- [ ] 顶栏顺序是侧栏 → 层名 → 搜索 → 明暗。
- [ ] 轮盘里相邻卡的透明度 ≥0.72、模糊 ≤1px。

**核对：** 1440px 下量左边四个数（卡片左缘、左栏右缘、卡片宽、按钮间距），逐条打勾。

### 12.3 M 档（1024px）

- [ ] 卡片的左缘比左栏右缘靠右 ≥24px。
- [ ] 卡片右缘不越过右栏的左缘。
- [ ] 掌握按钮完整在视口内。
- [ ] 左栏的圆环和轮盘都在首屏里。

**核对：** 1024px 下量卡片左缘、右缘和左栏右缘，逐条打勾。

### 12.4 S 档（720px 与 360px）

- [ ] 没有横向滚动。
- [ ] 卡片 280×200，左右缘在内容列内，左右余量相等（差 ≤2px）。
- [ ] **掌握按钮完整在视口内**，且**不被 Dock 压住**（按钮的下缘 ≤ 视口高 − 80px）。
- [ ] 题干可读（字号 ≥22px），正文 ≥20px。
- [ ] 层标题**不截断成两行**（单行 + 省略号）。
- [ ] Dock 不遮住卡片正文。
- [ ] 轮盘是一条横条，能点、能滚。
- [ ] 圆环的两个数看得见，各带对勾 / 叉。
- [ ] 收藏星和禅模式入口够得着（≥44px 的可点区域）。

**核对：** 360×800 和 720×900 两个视口各走一遍，逐条打勾；特别量掌握按钮的下缘，它必须小于视口高减 80px。

---

## 13. 与既有规格的冲突

| # | 既有规格的原文 | 出处 | 本规格改成 | 为什么 |
|---|---|---|---|---|
| 1 | 顶栏「左：搜索按钮…右：主题开关」 | 11-21 §5.1 | 侧栏 → 层名 → 搜索 → 明暗 | 11-30 第 4 节 |
| 2 | 窄屏顶栏「搜索 + 明暗在第 1 行，层名和面包屑在第 2 行」 | `views/FileView.css:758-782` | 第 1 行 = 侧栏 + 层名 + 搜索 + 明暗；第 2 行 = 面包屑 + 计数 | 否则搜索排到了层名前面，违反第 1 条 |
| 3 | 左栏「当前层的子文件夹以紧凑条目列出」「双击条目 = 改名」 | 11-21 §5.2(a) | 子文件夹从左栏移走；改名移到文件树面板（§4.4） | 11-30 第 4 节 + D7 |
| 4 | 右栏收藏位「这一轮只做成只读占位……不做过滤」 | 11-21 §5.3 第 2 条 | 收藏位接上真的过滤状态；语义另立规格 | D3 |
| 5 | 「编辑窗从侧边滑出」 | 11-21 §9.2 | 编辑态按 11-23 规格（左右两块） | 11-23 是更新的规格 |
| 6 | 圆环「左边标 Master，右边标 Not Mastered」 | 11-21 §8.1 | 不显示这两个词；两个数各带对勾 / 叉 | 11-30 第 7 节 + 设计系统 §4.3 |
| 7 | 圆环 270° 弧、90° 开口 | 11-21 §8.1 | 弧长 ≥270°，开口朝下，描边 ≥14px（现 `sweep={310}` / `thickness={16}`） | 11-30 第 7 节「开口更大」 |
| 8 | 拖动「横向甩动，松手切换到下一张」 | 11-21 §4.2 | **任意方向**松手都是下一张 | 11-12 §3 的原文 + D1 |
| 9 | 「两个按钮放在大卡上（左下角）」 | 11-21 §10；11-12 §4 | 在**卡片下沿的正中**，不在卡片内部 | 11-30 第 2 节 |
| 10 | 「窄屏上左栏折到顶部，收藏栏折成一条窄边」 | 11-21 §13.3 | 骨架 B：轮盘横条 + 圆环条（收藏 / 禅模式并入同一行）+ 卡片 + 按钮，全在正常流 | §2.5；11-21 那句没有给可执行的几何 |
| 11 | 验收清单「双击左栏的文件夹条目能改名」 | 11-21 §16 | 双击**文件树面板**里的文件夹条目 | 11-30 把子文件夹从左栏拿走了 |
| 12 | 「层名 34px 半粗」 | 11-21 §5.1 | 按设计系统 §5.2 的层名一档 | 设计系统规格是排版的唯一真相 |
| 13 | 设计系统 §5.2 的层名表（360/768/1440 = 18/21/26px）与它自己给的 `clamp(1.125rem, 1.1rem + 1.2vw, 1.625rem)`（同宽下算出 21.9/26.8/34.9px）**对不上** | 设计系统 §5.2 | 本文件**不重述层名字号**，只要求「层名一行 + 省略号」的行为 | 这两处冲突在别人的文件里，本文件不能改；布局对两种取值都成立 |
| 14 | `--rl-brand` `--rl-ink-soft` `--rl-success` `--rl-surface-subtle` `--rl-accent-soft` 等 Moss 专有令牌 | `views/FileView.css`、`Dock.css`、`CardWheel.css`、`MasteryDial.css`、`FavoritesRail.css`、`ArcGallery.css` | 普通视图只用设计系统 §3 的令牌（§1.3） | D4；删掉 `views.css` 的 Moss 块之后这些令牌会不存在 |
| 15 | z-index 字面量（`70` 文件树、`50` 提示层、`39` 创建菜单、`38` 遮罩） | `FileTree.css:4`、`FileView.css:565,572,611` | 换成设计系统 §8 的令牌 | 设计系统 §8 |
| 16 | Dock 标签 10.56px / 轮盘标题 12px / 圆环标签 10px | `Dock.css:142`、`CardWheel.css:75`、`MasteryDial.css:127` | 12px / 13px / 标签不渲染 | 设计系统 §5.2 的 12px 下限 |
| 17 | 设计系统 §14 的核对项 `grep -c '^\.app-root' source/client/src/views.css` 返回 1 | 设计系统 §14 | 改成 `grep -c '^\.app-root {' source/client/src/views.css` | 前者现在返回 35（`.app-root--dark`、`.app-root button` 等也算），这条核对会误报 |

---

## 14. 验收清单

**布局**

- [ ] 1440px 下卡片左缘 600px（±2px），左栏右缘 ≤288px，卡片宽 ≤560px。
- [ ] 1440px 下两个掌握按钮间距 16px、卡片底到按钮顶 16px、按钮中点与卡片中点相差 ≤4px。
- [ ] 卡片与掌握按钮用**同一个** `--file-card-offset`；`views/FileView.css` 里没有第二条改这个偏移的媒体查询。
- [ ] 1024px 下卡片左缘比左栏右缘靠右 ≥24px，卡片右缘不越过右栏左缘。
- [ ] 360px 下卡片 280×200 居中，左右余量相差 ≤2px。
- [ ] 360px 下掌握按钮完整在视口内，下缘 ≤ 视口高 − 80px。
- [ ] 360px 下轮盘是一条 44px 横条；圆环 56px，两个数在右侧。

**顶栏**

- [ ] 顶栏顺序是侧栏 → 层名 → 搜索 → 明暗（360px 也一样）。
- [ ] 窄屏第 2 行是面包屑 + 计数。
- [ ] 面包屑最后一段不可点，前面的段可点且跳转时不带上一层的 card id。
- [ ] 计数是 `1 folder · 3 cards` 这样的单复数。
- [ ] 双击层名能改名；空名不保存；121 个码位不保存；`Esc` 取消。
- [ ] 顶栏相邻的图标尺寸一致；≤720px 时可点区域 ≥44px。

**文件树面板**

- [ ] 打开和关闭时面板的水平位置会变化；减少动效时不滑动。
- [ ] 点遮罩、再点侧栏按钮、按 `Esc` 都能关；滑出动画期间按 `Esc` 也有效。
- [ ] 关闭后焦点回到顶栏的侧栏按钮。
- [ ] 面板按层级列出整棵树，一级 16px 缩进；同层文件夹按名字排，同层卡片按创建时间排。
- [ ] **双击文件夹条目 = 改名**；单击 = 打开那一层。
- [ ] 最外层文件夹没有删除按钮；子文件夹有；确认框盖在面板上面。
- [ ] 点卡片 → `/folder/<该卡所在文件夹>/<该卡>`；点子文件夹 → `/folder/<该文件夹>`。
- [ ] 面板打开时用 Tab 走一圈，焦点只在面板里。
- [ ] `grep -rn "querySelector('.file-view--panel')" source/client/src` 返回 0 行。

**左栏**

- [ ] 轮盘的卡片沿圆弧排开，圆心在屏幕左侧之外；当前那张在最右边。
- [ ] 相邻卡的透明度 ≥0.72、模糊 ≤1px。
- [ ] 轮盘里三种状态点转成灰度仍能分开。
- [ ] 圆环旁没有 `Master` / `Not Mastered` 两个单词；两个数各带对勾 / 叉。
- [ ] 圆环描边 ≥14px，弧长 ≥270%；点圆环进 `/stats/<folderId>`。

**主卡片**

- [ ] 正面只有标题，反面是正文；正文为空时反面有明确提示。
- [ ] 点牌面翻面，`Enter` 也翻面。
- [ ] **向右、向上、向下拖动松手都是下一张**；位移不够回到原位。
- [ ] 下一张牌只向右露出一条边，那条边上有 2px 深边。
- [ ] 牌面的圆角没有被父容器切掉。

**掌握与收藏**

- [ ] 未标记点掌握 → 掌握 +1；再点掌握 → 不变；点未掌握 → 掌握 −1、未掌握 +1。
- [ ] 点掌握后圆环**立刻**动（乐观更新）；断网时回滚并提示。
- [ ] Dock 的星标切换当前卡的收藏；右栏的星切换过滤，且**不再是一个点了没反应的死按钮**。
- [ ] 右栏星旁边的数字是本层收藏张数。

**Dock**

- [ ] 顺序是 Favorite / Create / Edit / Delete，标签字号 ≥12px。
- [ ] 向下滚 Dock 收起，向上滚或指针到底部它回来。
- [ ] Dock 收起后 Tab 到它时它自己回来，焦点框在视口内。
- [ ] 空层里 Favorite / Edit / Delete 是 `disabled`。

**编辑态边界**

- [ ] 编辑态里按方向键先问未保存，不出现两次跳转。
- [ ] 编辑态里改了字再点面包屑，会问未保存。

**空层与错误**

- [ ] 空层、读失败、加载中三屏长得不一样；读失败那一屏有 `Try again`。
- [ ] 读失败时顶栏仍可用。

**响应式（每档）**

- [ ] 360 / 720 / 1024 / 1440 四档都没有横向滚动。
- [ ] 四档下可点元素都满足各自的最小边。
- [ ] 四档下焦点框都不落在视口外。
- [ ] 四档下白 / 暗两套主题的文字都够对比度。

---

## 15. 不做的事

- 不写禅模式的细则（另立规格）；普通视图里只保留右栏那一个禅模式入口，不加新按钮（D2）。
- 不写统计视图的内部（另立规格）；圆环只负责「点它能进统计页」。
- 不定义收藏过滤的语义（另立规格）；本文件只定入口位置和状态表示。
- 不写编辑板的样子（`2026-11-23-reviewlab-edit-view-spec.md`）；本文件只定普通视图与编辑态的三条边界。
- 不加新页面、不加账号、不加独立地址的搜索页（D5）。
- 不在普通视图里改数据规则：名字去空白后非空、≤120 码位；正文 ≤4000 码位；掌握三态。
- 不加间隔重复、不加学习计划、不加拖拽排序、不改父级。
- 不新增图标语义；右栏禅模式入口现在用的是 `FullscreenIcon`（「全屏」不在 11-12 规格 §6 的图标白名单里），**在报告里写明这一处例外**，或换成白名单内的图标。
- 不改颜色、字体、间距、阴影、动效时长、z-index、焦点环、触控目标 —— 那些一律引用设计系统规格。
- 不在普通视图里另立一套搜索规则。

---

## 16. 代码位置与参考

**本文引用的文件**（2026-11-30 工作区，HEAD `3fc9cfd` + 未提交改动）：

| 文件 | 本文用到的符号 |
|---|---|
| `source/client/src/views/FileView.jsx` | `applyMastery` `applyFavorite` `editDirty` `askOrRun` `confirmUnsaved` `beginFolderRename` `commitFolderRename` `onRenameKeyDown` `onRenameBlur` `beginTitleRename` `commitLevelTitle` `onTitleKeyDown` `onTitleBlur` `openFolder` `plural` `orderLevel` |
| `source/client/src/views/FileView.css` | `.file-view__topbar` `.file-view__columns` `.file-view__left` `.file-view__center` `.file-view__right` `.file-view__stage` `.file-view__marks` `.file-view__name` `.file-view__search` `.file-view__theme` `.file-view__sidebar` `.file-view__folder-button` `.file-view__folder-delete` `.file-view__create-menu` `.file-view__prompt-layer` `.state` |
| `source/client/src/components/ArcGallery.jsx` | `rowSizeFor` `ROW_WIDE` `ROW_DESK` `ROW_MID` `ROW_NARROW` `DECK_PEEK_X` `DECK_PEEK_Y` `deckPlace` `cardLayout` `keysEnabled` |
| `source/client/src/components/ArcGallery.css` | `.arc-gallery--row .arc-gallery__card` `.arc-gallery__face` `.arc-gallery__status` `.arc-gallery__extra` `.arc-gallery__card--behind .arc-gallery__face` |
| `source/client/src/components/CardWheel.jsx` | `ROW_H` `TILT` `BLUR` `FADE` `MIN_OPACITY` `SHIFT_X` `layout` `masteryState` `STATUS_LABEL` |
| `source/client/src/components/CardWheel.css` | `.card-wheel` `.card-wheel__card` `.card-wheel__title` `.card-wheel__status` |
| `source/client/src/components/MasteryMarks.jsx` / `.css` | `MasteryMarks` `.mastery-marks` `.mastery-marks__button` |
| `source/client/src/components/MasteryDial.jsx` / `.css` | `MasteryDial` `masteryShare` `.mastery-dial__label` `.mastery-dial__count` |
| `source/client/src/components/FileTree.jsx` / `.css` | `FileTree` `rowsOf` `.file-tree` `.file-tree__panel` `.file-tree__scrim` `.file-tree__item` `.file-tree__delete` |
| `source/client/src/components/Dock.jsx` / `.css` | `Dock` `DOCK_ACTIONS` `.dock` `.dock--hidden` `.dock__label` |
| `source/client/src/components/FavoritesRail.jsx` / `.css` | `FavoritesRail` `.favorites-rail__button` `.favorites-rail__count` |
| `source/client/src/views/fileActions.js` | `validateName` `renameFolder` `setMastery` `setFavorite` `removalConfirmText` |
| `source/client/src/views.css` | `.app-root` `.state` `.state__title` `.state__text` |

**参考**

- `docs/specs/2026-11-12-reviewlab-requirements.md` —— 基准规格，产品行为以它为准。
- `docs/specs/2026-11-21-reviewlab-file-overview-spec.md` —— 文件概览的原始形态（第 5、8、13、16 节）。
- `docs/specs/2026-11-25-reviewlab-warm-paper-spec.md` —— 暖纸色与厚度。
- `docs/specs/2026-11-30-reviewlab-file-view-adjustments.md` —— 本周普通视图的调整（第 1–7 节）。
- `docs/specs/2026-11-30-reviewlab-design-system-spec.md` —— 颜色、字体、间距、厚度、动效、层级、焦点、触控目标。
- `docs/specs/2026-11-23-reviewlab-edit-view-spec.md` —— 编辑视图。
- WCAG 2.2 SC 1.4.1 / 1.4.11 / 2.4.11 / 2.4.13 / 2.5.5 / 2.5.7 / 2.5.8。
