# ReviewLab 设计系统规格

状态：2026-11-30 待实现。作者：学生 Huang Haoran（24101322D）。

这份文档只规定**颜色、字体、间距、厚度、动效和层级**这六样东西，也就是三个视图共用的那层底。它补充 `2026-11-25-reviewlab-warm-paper-spec.md` 和 `2026-11-12-reviewlab-requirements.md`，与两者冲突时以这份为准。它**不改**产品行为、路由、数据规则、掌握状态的含义，也不规定三个视图各自的布局——普通视图见 `2026-11-30-reviewlab-file-view-spec.md`，禅模式见 `2026-11-30-reviewlab-zen-mode-spec.md`，统计视图见 `2026-11-30-reviewlab-stats-view-spec.md`。

本文档里的每一个色值、每一个对比度、每一个字号都量过。量法写在第 12 节，实现者不要凭眼睛改。

---

## 1. 这一轮要解决什么

现在仓库里有**三套配色同时活着**：

| 代际 | 主色 | 出现在 |
|---|---|---|
| Zinc 灰（最早） | `#18181b` 一族 | `Dock.css`、`SearchPalette.css`、`FavoritesRail.css`、`Folder.css` 等 10 个文件 |
| 暖纸（11-25 规格） | `#2c261e` / `#f3eee6` | `views.css` 前半、`CardWheel.css`、`EditBoard.css` |
| Moss（只有一句 CSS 注释） | `#18352e` / `#f6f7f2` | `views.css:189-258` 的覆盖块，实际生效 |

`views.css` 里 `.app-root` 被定义了两次，后一次完整覆盖前一次。后果是：11-25 暖纸规格的令牌**全部是死代码**，但其中五个（`--rl-scrim`、`--mastery-master`、`--mastery-not-mastered`、`--search-layer-surface`、`--search-layer-text`）**没有被覆盖**，于是同一个界面里，弧线是暖纸的绿、弧下面的数字是 Moss 的绿，遮罩是暖纸的褐、页面是 Moss 的冷白。

而且现在生效的 Moss 覆盖块把 `--rl-surface-raised` 设成了和 `--rl-surface` **完全相同**的 `#ffffff`，于是「悬停、按下的底」这个令牌画出来是白的：编辑板的输入框是白框白底，删除确认的 Cancel 按钮是白按钮白底，统计页悬停时那圈 620ms 的弹簧高亮是白色画在白色上。

这一轮把方向定死：**暖纸是唯一方向**，删掉另外两代，修掉暖纸令牌里量不过来的那几个值。

---

## 2. 裁决

### 2.1 删掉 Moss 覆盖层

Moss 这一代**不只在 `views.css` 里**。它在**十一个文件**里各有一段，覆盖层里的色值和令牌名是同一个系统。逐个找出来（行号对应 2026-11-30 16:30 的快照，**以注释里的 `Moss` 字样为准**）：

| 文件 | 段落起点 | 段落性质 |
|---|---|---|
| `source/client/src/views.css` | `:185` 的 `2026-11-27 Moss prototype` 段、`:308` 的 `Moss refinement` 段 | **令牌块**。`:189` 的 `.app-root {` 和 `:230` 的 `.app-root--dark {` 整段删除；`:308` 那段（控件对齐 + 滚动条）可以保留，但要改用暖纸令牌 |
| `source/client/src/index.css` | `:29`（`Moss prototype shell`） | 重复定义 `.app-shell` / `.app-shell__content` / `.app-shell__main`，合并成一个 |
| `source/client/src/views/FileView.css` | `:811`（`Moss prototype: ordinary view`）、`:1041`（`Moss refinement`） | 普通视图的外观层 |
| `source/client/src/views/ZenView.css` | `:116`（`Moss prototype: quiet focus`） | 禅模式的外观层。**里面写了 `var(--rl-brand)` 和 `var(--rl-surface-subtle)`，而这两个令牌只在 `views.css` 那个将被删掉的 Moss 块里定义** —— 不改的话，禅模式的角落按钮会直接掉色 |
| `source/client/src/views/StatsView.css` | `:312`（`Moss prototype: statistics`）、`:433`/`:437`（`stats-row-in-moss` 动画）、`:551`（`Moss refinement`） | 统计视图的外观层 |
| `source/client/src/components/Dock.css` | `:113`、`:168` | Dock 的外观层 |
| `source/client/src/components/CardWheel.css` | `:110` | 轮盘的外观层 |
| `source/client/src/components/MasteryDial.css` | `:113` | 圆环的外观层 |
| `source/client/src/components/FavoritesRail.css` | `:65` | 右栏的外观层 |
| `source/client/src/components/ArcGallery.css` | `:276` | 牌面的外观层 |
| `source/client/src/components/EditBoard.css` | `:177`（`Moss refinement`） | 编辑板的外观层 |

**只删 `views.css` 那一段是不够的** —— 其它十个文件里的 Moss 层会继续把界面画成苔绿，而 `--rl-brand`、`--rl-ink-soft`、`--rl-success`、`--rl-surface-subtle` 这几个令牌会变成未定义。

**必须按这个顺序做，不能反：**

1. **先把暖纸块补全。** 现在暖纸块（`views.css:15-59`）只定义了 **13** 个令牌，而 Moss 块定义了 **36** 个 —— **其中 24 个是 Moss 独有的**，只被 Moss 块定义、却被一到八个文件在用：

   ```
   --rl-accent-soft   --rl-brand        --rl-brand-hover   --rl-brand-pressed
   --rl-danger-soft   --rl-focus-ring   --rl-font-sans     --rl-ink-soft
   --rl-line-strong   --rl-radius-lg    --rl-radius-md     --rl-radius-sm
   --rl-radius-xl     --rl-shadow-dialog --rl-shadow-popover --rl-success
   --rl-success-soft  --rl-surface-subtle --rl-warning      --rl-warning-soft
   --rl-z-dialog      --rl-z-dock       --rl-z-popover     --rl-z-toast
   ```

   这 24 个的值按本规格第 3.7 节的表给。**漏补任何一个，删掉 Moss 块的那一刻对应的界面就会掉色。**
2. **再删 Moss 块。**
3. **最后把其余十个文件里的 Moss 段落改写成暖纸令牌。**

暖纸块原本定义、而 Moss 块没有的只有 `--rl-scrim` 一个 —— 它**不受影响**，保留。

处理办法：**不是把 Moss 的值翻译成暖纸，而是把 Moss 段落删掉，让这些地方重新落回本规格的令牌。** Moss 段落里那些「refinement」的小节（对齐节奏、控件单元尺寸之类）如果与暖纸令牌不冲突，可以保留它们的**布局**部分，删掉**颜色**部分 —— 具体保留哪几行由实现者按本规格逐条核对，但**颜色一律以本规格第 3 节为准**。

删除后，全仓库只剩**一个** `.app-root` 令牌块，就是本规格第 3 节给出的那一套。

核对：`grep -c '^\.app-root {' source/client/src/views.css` 返回 1（注意要带 `{`，`grep -c '^\.app-root'` 会把 `.app-root--dark` 和 30 多条后代规则一起数进去，数字没有意义）。

### 2.2 `--rl-brand` 必须重新安置，不能跟着 Moss 一起删

**这一条是最容易把实现搞坏的地方，先看。**

`--rl-brand` 只在 Moss 覆盖块里定义（`views.css:197`、`:238`），但它在**八个文件里被用了 26 次**：

| 文件 | 行 | 用在哪 |
|---|---|---|
| `components/ArcGallery.css` | 305 | 牌面上的状态标记 |
| `components/CardWheel.css` | 118, 119 | 轮盘里当前那张卡的边框和外圈 |
| `components/Dock.css` | 135 | Dock 里某个动作的悬停 / 聚焦态 |
| `components/EditBoard.css` | 217, 218, 240, 241 | **Save 按钮的底色和边框**，以及悬停态 |
| `views/FileView.jsx` 侧的 `views/FileView.css` | 831, 839, 851, 854, 872, 892, 919, 951, 953, 973 | 搜索按钮悬停、**层名**、面包屑当前段、主题旋钮、文件夹按钮悬停、**主按钮**、创建菜单项悬停 |
| `views/StatsView.css` | 332, 344, 349, 354, 372, 403, 467 | 统计页标题、**面包屑当前段**、主题旋钮等 |
| `views/ZenView.css` | 134 | 禅模式的角标 |

其中 `CardWheel.css:118` 和 `EditBoard.css:217` 写的是 `var(--rl-brand, #18352e)` —— 带了 fallback。**删掉 Moss 块之后 `--rl-brand` 就没有定义了**，这两处会静默地退回 Moss 绿 `#18352e`，其余 22 处 `var(--rl-brand)` 会变成无效声明，颜色直接掉成继承值。

所以规定：**`--rl-brand` 这个名字本身删掉，26 处用法按下面的语义拆成两个新令牌。**

| 原用法 | 归到 | 理由 |
|---|---|---|
| 层名、面包屑当前段、统计页标题、轮盘里当前那张卡的边、选中的文件夹边 | `--rl-accent`（赭石） | 这正是 11-25 规格第 2 节说的「赭石只回答『你在哪』」 |
| Save 按钮、主按钮的填充底 | `--rl-primary`（墨） | 主按钮是「做什么」，不是「你在哪」。赭石不该被涂在按钮上 |
| 悬停 / 聚焦态（搜索、文件夹、创建菜单项、Dock 动作） | `--rl-ink` 的透明度变体 | 悬停不是位置标记，也不是主动作 |
| 主题开关的旋钮 | `--rl-surface` | 旋钮的位置表示状态，颜色不表示状态 |

`--rl-primary` 的值：浅色 `#2c261e`（纸面上的墨块），深色 `#f6f1e8`（深色纸面上的亮块）。按钮上的文字用 `--rl-surface`（浅色是墨底纸字，深色是纸底墨字）。

核对：`grep -rn -- '--rl-brand' source/client/src --include='*.css'` 返回 0 行；`grep -rn -- '--rl-primary' source/client/src --include='*.css'` 至少 3 行（Save 按钮、主按钮、Dock）。

### 2.3 删掉另外两代配色的残留

Zinc 一代的 `#18181b`、`#6b7280`、`#3d8bff`（那个亮蓝只活在已死的回退值里）和 `rgba(24, 24, 27, …)` 全部替换成本规格第 3 节的令牌。暖纸一代的 `rgba(44, 38, 30, …)` 字面量也换成令牌。

**唯一例外**：`react-bits/` 下抄来的第三方组件。它们按上游原样保留自己的调色板，不改，但**必须**是各自文件里唯一的颜色来源，不得与本系统的令牌混用。

核对：`grep -rn '#18181b\|#6b7280\|#3d8bff\|rgba(24, 24, 27' source/client/src --include='*.css' | grep -v react-bits` 返回 0 行。

### 2.4 不再有两套主题的兜底

`FileView.jsx`、`ZenView.jsx`、`StatsView.jsx` 三个视图里各自的 `localTheme` 和 `hasThemeSwitch` 兜底逻辑**删掉**。主题只有 `App.jsx` 一处真相：`App` 持有 `theme` 状态、写 `localStorage`、把 `theme` 和 `onToggleTheme` 传给三个视图。视图不再自己保存一份。

这一条会同时修掉一个可见缺陷：`StatsView` 现在用 `localTheme` 给根节点上 `data-theme`，切主题时会先闪一帧旧主题。

核对：`grep -rn 'localTheme\|hasThemeSwitch' source/client/src/views` 返回 0 行；三个视图的根节点 `data-theme` 直接来自 props。

---

## 3. 颜色令牌

令牌定义在 `source/client/src/views.css` 的**唯一一个** `.app-root` 块里。深色主题是 `.app-root--dark`，只覆盖值，不新增语义。

### 3.1 浅色（White）

| 角色 | 令牌 | 值 | OKLCH L | 用在哪 |
|---|---|---|---|---|
| 页面 | `--rl-canvas` | `#f3eee6` | 0.951 | 应用底色 |
| 卡片、对话框、编辑板 | `--rl-surface` | `#fffdf8` | 0.994 | 牌面、面板底 |
| 悬停、按下的底 | `--rl-surface-raised` | `#e7e0d4` | 0.909 | 输入框、按钮底、浮层选中行 |
| 正文 | `--rl-ink` | `#2c261e` | 0.273 | 标题、正文 |
| 次要文字 | `--rl-ink-muted` | `#675d51` | 0.484 | 面包屑、计数、标签 |
| 分隔线 | `--rl-line` | 墨色 14% 透明 | — | 纯装饰性的分隔 |
| 控件边框 | `--rl-line-strong` | `#9c9182` | 0.662 | 输入框、按钮的描边 |
| 赭石（只答「你在哪」） | `--rl-accent` | `#b4532a` | 0.557 | 焦点环、当前层名、当前面包屑段、当前视图在 Dock 里、选中的文件夹边、轮盘里当前那张卡的边 |
| 主按钮的填充 | `--rl-primary` | `#2c261e` | 0.273 | Save 按钮、新建卡片、创建文件夹 |
| 删除 / 未掌握 | `--rl-danger` = `--mastery-not-mastered` | `#c04032` | 0.552 | 删除按钮、未掌握 |
| 掌握 | `--mastery-master` | `#256038` | 0.439 | 掌握按钮、圆环的绿弧、状态点 |
| 收藏 | `--rl-favorite` | `#b57a06` | 0.625 | 星标 |
| 危险底色 | `--rl-danger-soft` | `color-mix(in srgb, var(--rl-danger) 12%, var(--rl-surface))` | — | 全局错误横幅的底 |

### 3.2 深色（Dark）

深色**单独配一套暖黑**，不是把浅色反过来（11-25 规格第 2 节）。

| 角色 | 令牌 | 值 | OKLCH L |
|---|---|---|---|
| 页面 | `--rl-canvas` | `#1a1612` | 0.203 |
| 卡片、对话框、编辑板 | `--rl-surface` | `#262119` | 0.251 |
| 悬停、按下的底 | `--rl-surface-raised` | `#312a22` | 0.290 |
| 正文 | `--rl-ink` | `#f6f1e8` | 0.960 |
| 次要文字 | `--rl-ink-muted` | `#b6ab9e` | 0.747 |
| 分隔线 | `--rl-line` | 暖白 16% 透明 | — |
| 控件边框 | `--rl-line-strong` | `#80776c` | 0.518 |
| 赭石 | `--rl-accent` | `#e4b07a` | 0.793 |
| 主按钮的填充 | `--rl-primary` | `#f6f1e8` | 0.960 |
| 删除 / 未掌握 | `--rl-danger` = `--mastery-not-mastered` | `#e08070` | 0.701 |
| 掌握 | `--mastery-master` | `#86d4a4` | 0.806 |
| 收藏 | `--rl-favorite` | `#f0a500` | 0.775 |
| 危险底色 | `--rl-danger-soft` | `color-mix(in srgb, var(--rl-danger) 14%, var(--rl-surface))` | — |

### 3.3 三个值相对 11-25 规格改了，改的理由

| 令牌 | 11-25 的值 | 本规格的值 | 为什么改 |
|---|---|---|---|
| `--rl-ink-muted`（浅） | `#6e6458` | `#675d51` | 原值在 `--rl-surface-raised` 上只有 **4.41:1**，差一点点不到 4.5:1。新值在 raised 上 4.91:1、canvas 上 5.58:1、surface 上 6.33:1。 |
| `--mastery-master`（浅） | `#2f6f45` | `#256038` | 原值与未掌握红的 OKLCH 亮度差只有 **0.042**，灰度化之后两个几乎同色（见第 4 节）。新值 L 降到 0.439。 |
| `--rl-danger` / `--mastery-not-mastered`（浅） | `#b9382b` | `#c04032` | 同上，亮度差从 0.042 提到 **0.113**。 |
| `--rl-danger` / `--mastery-not-mastered`（深） | `#f0a094` | `#e08070` | 深色下原来绿 `#86d4a4` 和红 `#f0a094` 的亮度差只有 **0.024**，比浅色还糟。新值拉到 0.105。 |
| `--rl-favorite`（浅） | `#f0a500` | `#b57a06` | 浅色下 `#f0a500` 在牌面上只有 **2.05:1**，星标是图标，属于 WCAG 2.2 SC 1.4.11「非文本对比」要求 3:1 的东西。深一档后是 3.59:1，仍是同一个金色。深色主题保持 `#f0a500`（在深色牌面上 7.68:1，本来就够）。 |

**未改的**：canvas、surface、surface-raised、ink、accent、scrim、深色的 ink / ink-muted / accent / mastery-master / favourite。11-25 规格定的暖纸基调不动。

### 3.4 表面层级只有三级

不要造第五个表面。层级靠**明度**分，不靠阴影堆：

- `--rl-canvas`：页面。比卡片暗一档、暖一档。
- `--rl-surface`：牌面、对话框、编辑板。画面里最亮的一张纸。
- `--rl-surface-raised`：悬停 / 按下 / 输入框底。比 surface 暗一档，**和 surface 必须能看出来**。

现在生效的 Moss 覆盖块把 raised 设成了和 surface 相同的 `#ffffff`，这一档整个消失了——这是「编辑板看不见输入框」的直接原因。

核对：浅色下 `#e7e0d4` 与 `#fffdf8` 的对比度是 1.13:1（肉眼可辨但要靠边线）；深色下 `#312a22` 与 `#262119` 是 1.32:1。**不许把 raised 设成和 surface 相同。**

### 3.5 分隔线和控件边框分开

- `--rl-line`（墨 14% / 暖白 16%）：纯装饰。比如面包屑和计数之间的竖线、面板之间的缝。
- `--rl-line-strong`：**控件的边界**。输入框、可按的按钮、卡片自己的描边用这个。SC 1.4.11 要求能看出边界的控件达到 3:1，`#9c9182` 在 surface 上是 3.04:1，深色 `#80776c` 在 surface 上是 3.63:1。

现在所有边框都用 14% 的 `--rl-line`，等于「这个框在这儿」这条信息只靠 1.5:1 的发丝线传达——输入框没有别的线索，所以看不出那是个可以打的框。

### 3.6 遮罩用 `--rl-scrim`，不要用 `color-mix`

`views.css` 现在写的是：

```css
.confirm-layer,
.file-view__prompt-layer {
    background: color-mix(in srgb, var(--rl-ink) 34%, transparent);
}
```

`--rl-ink` 是**文字色**。深色主题下它是 `#eef4ee`，所以遮罩实际是 `rgba(238,244,238,0.34)`——一层**白纱**，比它要压暗的页面还亮。删除确认框和新建文件夹的小窗在深色下像蒙了一层牛奶。

规定：所有遮罩一律用 `var(--rl-scrim)`。浅色 `#3d3226` 32% 透明，深色 `#000000` 55% 透明。

核对：深色主题打开删除确认，遮罩区域必须比周围页面**更暗**，不能更亮。

### 3.7 令牌总表：哪些留、哪些新增、哪些删

删掉 Moss 块之后，全仓库的令牌收敛成下面这张表。**表外的一个都不许再出现。**

**留（沿用 11-25 规格的值，或按 3.3 修正）**

```
--rl-canvas  --rl-surface  --rl-surface-raised  --rl-ink  --rl-ink-muted
--rl-line  --rl-line-strong  --rl-accent  --rl-danger  --rl-danger-soft
--rl-scrim  --rl-edge-light  --rl-edge-deep  --rl-shadow  --rl-shadow-lift
--rl-shadow-popover  --rl-shadow-dialog  --rl-font-sans
--rl-radius-sm  --rl-radius-md  --rl-radius-lg  --rl-radius-xl
--rl-mastery-master  --rl-mastery-not-mastered  --rl-favorite
--rl-z-dock  --rl-z-popover  --rl-z-dialog  --rl-z-toast
```

**新增**

```
--rl-primary      墨块：主按钮的填充底（浅 #2c261e / 深 #f6f1e8）
--rl-primary-ink  主按钮上的文字（浅 #fffdf8 / 深 #262119）
--rl-surface-subtle  比 raised 再暗一档，用于统计清单的悬停行
--rl-focus-ring   焦点环的柔光（`0 0 0 3px` 的那一圈）
```

**删**

```
--rl-brand  --rl-brand-hover  --rl-brand-pressed   （见 2.2，全部重安置）
--rl-success  --rl-success-soft  （掌握一律用 --mastery-master）
--rl-warning  --rl-warning-soft  （项目里没有警告态）
--rl-accent-soft                         （用 color-mix 现场调）
--rl-focus                               （从来没有定义过，只是个 fallback）
--rl-ink-soft                            （改用 --rl-ink-muted）
```

其中 `--rl-success` 现在用在 `MasteryDial.css` 和 `ArcGallery.css` 里画掌握色 —— 全部改成 `--mastery-master`。这正是 11-25 规格第 2 节最后一句要求的：「掌握的绿和红今天写在文件视图、禅模式、统计、圆环和轮盘里。落地时收成上面两个令牌，不要再各写一遍。」

`--rl-ink-soft` 用在 10 处（卡片背面正文、统计页的次级文字）。它和 `--rl-ink-muted` 是同一个意思，只是浅色主题下深一档。统一成 `--rl-ink-muted`，删掉 `--rl-ink-soft`。

`--rl-surface-subtle` 保留（现在用在 9 处，是统计清单的悬停底）。它的值：浅色 `#efe9dd`，深色 `#3a322a`。

核对：`grep -rhoE '\-\-rl-[a-z0-9-]+' source/client/src --include='*.css' | sort -u` 的结果里，**没有表外的名字**。

---

## 4. 掌握状态：形状是主，颜色是辅

### 4.1 现状的问题

掌握有三种状态。现在的画法：

- 卡片和轮盘上的状态点：掌握 = 实心圆，未掌握 = 实心圆，未标记 = 空心圆。**两个实心圆只靠颜色区分。**
- 文件视图左下角的圆环：11-30 规格要求不显示 `Master` 和 `Not Mastered` 两个词，于是弧下面的两个数字**是光秃秃的数字**，哪个是掌握、哪个是没掌握，全靠颜色。

绿和红是色觉障碍最难分的一对（红绿色盲约占男性 8%，其中多数是红绿色盲）。绿红在灰度下几乎同色——本规格实测，浅色主题下两者的 OKLCH 亮度差是 **0.113**，深色下 **0.105**。参照实践里的经验值（有意义的两色之间应当有至少 0.15 的亮度差），**光靠颜色是分不开的**。

结论：**形状是主线索，颜色是加强。** 这一条同时满足 WCAG 2.2 SC 1.4.1（不得仅用颜色传达信息，Level A）。

### 4.2 三种形状

| 状态 | 形状 | 颜色 | 文案 |
|---|---|---|---|
| 掌握（mastered） | **实心圆 + 对勾** | 绿 | `Mastered` |
| 未掌握（unmastered） | **实心方块 + 叉** | 红 | `Not mastered` |
| 未标记（unmarked） | **空心圆** | 灰 | `Unmarked` |

形状在**每一个**出现掌握状态的地方都要一致：卡片背面的状态点、轮盘的状态点、圆环的两个数字、掌握按钮本身、统计页的两列标题。

对勾和叉用 `@hugeicons/react` 的 `Tick02Icon` 和 `MultiplicationSignIcon`，**不要**只靠颜色区分的实心圆/空心圆两态。

核对：把界面截图转成灰度，三种状态仍然能分出来。

### 4.3 颜色只是加强

颜色的作用是「快速扫一眼时更快」，不是「唯一线索」。所以：

- 圆环的绿弧和红弧**必须**有形状差异。建议：绿弧是**实心扫掠**，红弧（轨道剩余部分）是**短划线段**。这样在灰度下绿弧是连续带、红弧是断续带，一眼可分。
- 圆环下面的两个数字**必须**各自带一个对勾和叉的图形，不能只是数字。
- 统计页的两列标题「Mastered」和「Not mastered」旁边各带对应图形。

核对：圆环的轨道部分不是一条连续的实线。

### 4.4 赭石只以轮廓出现

赭石 `#b4532a`（L 0.557）和未掌握红 `#c04032`（L 0.552）的**亮度差只有 0.005**，色相差 12°——几乎分不出来。所以规定一条形态规则：

> **赭石只以「轮廓」的形态出现**（焦点环、当前视图标记的左边框、选中的文件夹边），**红色只以「填充」的形态出现**（实心按钮、实心圆弧、实心状态点）。

两者不在同一个控件里以相同形态相遇。

核对：底部栏里当前视图的赭石标记是左边框或描边，删除按钮是填充的红块。

---

## 5. 排版

### 5.1 字体

一个字体族：`--rl-font-sans`，取值 `system-ui, -apple-system, "Segoe UI", "PingFang SC", sans-serif`。

**不要**把显示体（`SF Pro Display` 之类）用在正文上。现在 `--rl-font-sans` 开头是 `"SF Pro Display"`，卡片背面正文 `.arc-gallery__body` 用的就是它——显示体的字宽和字距是为了标题调的，拿来读正文会显得松散且费眼。

不使用第二套字体族，不做中文字体混排的额外处理（`PingFang SC` 已经在栈里）。

### 5.2 字号表

| 角色 | 360px | 768px | 1440px | 怎么来 |
|---|---|---|---|---|
| 卡面题干 | 22px 起 | 26px 起 | 30px 起，自适应上限见 5.4 | 自适应 |
| 卡面正文 | 20px 起 | 20px 起 | 20px 起 | 自适应，上限见 5.4 |
| 层名 | 18px | 21px | 26px | `clamp(1.125rem, 0.9583rem + 0.74vw, 1.625rem)` |
| 面包屑、计数 | 12px | 12px | 13px | `clamp(0.75rem, 0.72rem + 0.1vw, 0.8125rem)` |
| 轮盘里的标题 | 13px | 13px | 13px | 固定 |
| 圆环里的两个数字 | 20px | 20px | 24px | 固定 |
| 圆环的百分比 | 22px | 22px | 28px | 固定 |
| 标签（`Favorite` / `Create` / `Edit` / `Delete`） | 12px | 12px | 12px | 固定，**不得低于 12px** |
| 按钮文字 | 14px | 14px | 14px | 固定 |
| 列表行的问题 | 15px | 15px | 15px | 固定 |
| 列表行的答案 | 13px | 13px | 13px | 固定 |
| 编辑板标题 | 21px | 23px | 26px | `clamp(1.3125rem, 1.2083rem + 0.463vw, 1.625rem)` |
| 编辑板正文 | **20px** | **20px** | **20px** | 固定，**硬底线** |

两条底线：

1. **正文不得低于 16px。** 现在统计页列表行的答案是 13px、轮盘标题是 12px、圆环的英文标签是 10px。10px 的 `letter-spacing: 0.06em` 大写标签最糟——它标明圆环的两半是什么。全部提到 12px 起步。
2. **编辑板正文不得低于 20px。** 现在是 `1.2rem` = 19.2px，差 0.8px 不达标。改成 `1.25rem` = 20px。标题 `1.65rem` = 26.4px 不变，标题和正文仍差一档。

核对：`grep -rn 'font-size' source/client/src --include='*.css' | grep -oE '[0-9.]+(px|rem)'` 的结果里，**没有一个小于 12px 的值**；编辑板的 `font-size` 不小于 `1.25rem`。

### 5.3 行高与行宽

- 正文行高 1.6（现在 `.arc-gallery__body` 是 1.65，接近）。
- 题干行高 1.15，标题。
- 编辑板正文行高 1.45。
- **行长**：正文一行不超过 68 个字符。卡面正文超过这个宽度时靠 `max-width` 收窄，不要靠缩小字号。

### 5.4 卡面正反面的自适应字号（改写 `FittedCopy`）

现在 `ArcGallery.jsx` 的 `FittedCopy` 用二分查找把字号塞进盒子：

- 题干 `min={22} max={60}`，正文 `min={20} max={52}`。
- **两是各自独立算的** → 一张短答案能到 52px，而同一张卡的长题干掉到 22px，**答案比题干大**。11-30 规格第 6 节要求「答案接近正面问题的字号」，现在不成立。
- 每次测量都要写 `font-size` 再读 `scrollHeight` / `scrollWidth`，一次 fit 最多 6 次强制同步布局；`ResizeObserver` 每次触发都重跑一遍。
- CSS 里的 `font-size: clamp(1.7rem, 2.4vw, 2.35vw)` 因为内联样式覆盖而**完全失效**。

规定改成：

1. **两面共用一个缩放系数。** 先算出题干的适配字号 `s`（二分，上限 60px、下限 22px），正文用 `min(s, 52px)` 起步，再各自二分但**不许超过 `s`**。结果：答案永远不大于题干。
2. **正文不得小于 20px。** 放不下就让牌面滚动（现在已经有 `.arc-gallery__fit--overflow` 这个类），不要缩到 20px 以下。
3. **测量要合并。** 一次二分里同时读宽和高，不要先写再读两次。用 `requestAnimationFrame` 包住，别在 `ResizeObserver` 回调里同步跑。
4. **加 2px 的余量。** 二分收敛判据用 `scrollHeight > clientHeight + 2`，避免边界抖动。
5. **保留 CSS 的 `clamp()` 作为无 JS 时的兜底**，并且题干的 CSS 值改成和第 5.2 节的区间一致。

核对：造一张「短答案 + 长题干」的卡（比如题干 60 字、答案 8 字），**答案的字号不得大于题干的字号**；造一张超长的答案，牌面出现滚动条而不是字缩到 20px 以下。

### 5.5 字重

只用四档：**400**（正文）、**500**（次要文字、标签）、**600**（小标题、层名）、**650**（卡面题干）。

现在有 600 / 650 互换的情况：卡面题干是 650，层名是 600。定死之后：层名和卡面题干都用 600，其余按上表。

字距：正文 `0`，标题 `-0.015em`。现在有四个不同的负字距（`-0.01em` / `-0.035em` / `-0.04em` / `-0.055em`），统一成两个值。

---

## 6. 间距、圆角、纸的厚度

### 6.1 间距

只用这九档：`4 8 12 16 20 24 32 40 48`（px）。组件内部不许出现别的数字。

现在全仓库有 51 个不同的间距长度、30 个不同的 `box-shadow`、10 个不同的过渡时长、6 种缓动曲线、11 个字距值。收敛到令牌。

### 6.2 圆角

| 令牌 | 值 | 用在哪 |
|---|---|---|
| `--rl-radius-sm` | 8px | 小按钮、输入框 |
| `--rl-radius-md` | 12px | 面板、对话框 |
| `--rl-radius-lg` | 18px | Dock、浮层 |
| `--rl-radius-xl` | 24px | **卡面** |
| `--rl-radius-pill` | 999px | 胶囊（主题开关、按钮） |

**FlipCard 的圆角要和牌面一致。** 现在 `ArcGallery.jsx` 传 `radius={16}`，牌面 `.arc-gallery__face` 是 24px，父容器按 16px 裁切，牌面的圆角被切掉，阴影的圆角也和牌面对不上。改成 24px，阴影用同一个值。

### 6.3 纸的厚度（沿用 11-25 规格第 3 节）

两张影子，加一条 1px 的上沿亮边。向右露出的下一张牌在露出那条上加 2px 深边。拖动时远处的影子变长变淡，松手回落。

拖动时卡面上**不**打光。`FlipCard` 的 `--fc-glare: 0.22` 违反 11-25 规格第 4 节「不在牌面上打一束固定的光」——深色主题下它会把正文后面的区域抬到 `#5a5f5c`，字被洗掉。改成 `0` 或者最多 `0.06`。

圆环不挤出厚度，轨道底下垫一笔同色暗线。

### 6.4 阴影

| 令牌 | 浅色 | 深色 |
|---|---|---|
| `--rl-shadow-card` | `0 1px 2px rgba(44,38,30,.14), 0 22px 44px -20px rgba(44,38,30,.34)` | `0 1px 2px rgba(0,0,0,.45), 0 22px 44px -18px rgba(0,0,0,.62)` |
| `--rl-shadow-lift` | `0 1px 2px rgba(44,38,30,.08), 0 36px 60px -16px rgba(44,38,30,.22)` | `0 1px 2px rgba(0,0,0,.35), 0 40px 64px -14px rgba(0,0,0,.5)` |
| `--rl-shadow-dialog` | `0 18px 48px rgba(44,38,30,.16), 0 4px 12px rgba(44,38,30,.08)` | `0 20px 52px rgba(0,0,0,.42), 0 4px 14px rgba(0,0,0,.22)` |
| `--rl-shadow-popover` | `0 8px 28px rgba(44,38,30,.12), 0 2px 6px rgba(44,38,30,.06)` | `0 10px 30px rgba(0,0,0,.3), 0 2px 8px rgba(0,0,0,.18)` |

**所有阴影的颜色必须来自同一支墨。** 现在 `SearchPalette.css` 用的是 `0 24px 48px -24px rgba(0,0,0,0.6)` —— 纯黑、不带暖调、和牌面的暖影不是一个体系。搜索层的面板改用 `--rl-shadow-dialog`。

---

## 7. 动效

### 7.1 时长

| 令牌 | 值 | 用在哪 |
|---|---|---|
| `--rl-dur-fast` | 120ms | 悬停、按下、颜色变化 |
| `--rl-dur-mid` | 180ms | 状态切换：翻面、掌握标记变化、焦点环 |
| `--rl-dur-slow` | 320ms | 进入和退出：编辑板、文件树面板、对话框 |

现在活着的文件里有 9 种时长（120/160/180/200/220/250/260/280/320ms）和 6 种缓动曲线，另有 19 处直接写 `ease`。全部换成令牌。

### 7.2 缓动

| 令牌 | 值 | 用在哪 |
|---|---|---|
| `--rl-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | 进入、展开 |
| `--rl-ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | 退出、收起 |
| `--rl-ease-emphasized` | `cubic-bezier(0.16, 1, 0.3, 1)` | 换卡、位置移动 |

现在有两条「沉降」曲线并存：`.arc-gallery__mover` 用 `(0.22,0.61,0.36,1)`，`.stats-view__ring` 用带过冲的 `(0.34,1.4,0.64,1)`，而行进入用标准的。统一成上面三条。

### 7.3 减少动态效果

`prefers-reduced-motion: reduce` 时：

- 不做位移和缩放，**但保留厚度的变化**（影子的长短、1px 的上沿亮边）。
- 文件树面板不滑动，直接出现和消失。
- 翻面不转 3D，改成正反两面的淡入淡出。
- 掌握状态点变化不弹跳，直接换。

现在 `views.css:298-304` 的全局块只设了 `scroll-behavior: auto !important`，**没有真的中和动画**。`EditBoard.css`、`SearchPalette.css`、`CometDial.css`、`WarmTooltip.css`、`SpecularButton.css` 五个文件里**一个 reduced-motion 块都没有**——SpecularButton 按下时的 `scale(0.97)`、WarmTooltip 的 125ms 引信在减少动态效果时照跑。

这五个文件都要加上标准块。

### 7.4 动画不要触发布局

`views/FileView.css` 现在对 `.file-view__stage` 过渡 `left` / `right` / `top` / `bottom` —— 这是**布局属性**，每帧都要重排。而且 `top` 由 `--file-stage-top` 驱动，它跟着左栏的 ResizeObserver 变，一次变化就是一次 360ms 的布局动画。

规定：位置的过渡一律用 `transform: translate3d()`，把 `left` / `right` / `top` / `bottom` 从过渡列表里去掉。

同理，`ArcGallery.css` 给每一张牌都加了 `will-change`。一个 40 张卡的层会造 40 个 520×360 的合成层（约 7MB 纹理），在任何交互之前就发生了。`will-change` 只给当前那张牌。

---

## 8. 层级（z-index）

现在全是字面量：`38 39 40 50 60 70 100 9999`，而 `--rl-z-dialog: 80` 定义了却从没用过。**后果**：删除确认框是 `60`，文件树面板是 `70`——**删除确认可能被文件树盖住**。

定死这一套，全部换成令牌：

| 令牌 | 值 | 谁 |
|---|---|---|
| `--rl-z-base` | 0 | 页面内容 |
| `--rl-z-raised` | 10 | 拖动中的牌、卡片的浮起层 |
| `--rl-z-dock` | 40 | 底部栏 |
| `--rl-z-scrim` | 50 | 遮罩 |
| `--rl-z-popover` | 60 | 菜单、小浮层 |
| `--rl-z-palette` | 70 | 搜索层 |
| `--rl-z-tree` | 75 | 文件树面板 |
| `--rl-z-dialog` | 80 | 删除确认、新建文件夹、未保存提示 |
| `--rl-z-toast` | 100 | 全局错误横幅 |

搜索层（70）和文件树（75）在对话框（80）之下，所以「删除确认开着时 Ctrl+K 不打开搜索」这条规则不需要额外代码去挡。

**两个必须处理的层级冲突：**

1. **拖动中的牌会消失在禅模式下面。** 拖动时那张牌被 portal 到 `.app-root`（`ArcGallery.jsx` 的浮起层），按上表它在 `--rl-z-raised: 10`；而禅模式是 `position: fixed; inset: 0` 的整屏层，层级更高。**结果：在禅模式里拖一张牌，牌会从画面上消失。** 规定：浮起层用 `--rl-z-toast`（100），或者给禅模式的整屏层一个低于 `--rl-z-raised` 的值。**前者更简单**，浮起层是临时的东西，压在所有东西上面才对。
2. **全局错误横幅会被禅模式盖住。** `.app-error` 现在是普通静态元素，禅模式是 `position: fixed; inset: 0`，所以禅模式里**一个错误都看不见** —— 而禅模式的错误恰好被规定为只走应用级横幅（见禅模式规格）。规定：`.app-error` 加 `position: fixed` + `z-index: var(--rl-z-toast)`，并且在禅模式里**贴着顶部**显示，不压在牌上。

核对：`grep -rn 'z-index' source/client/src --include='*.css' | grep -v 'var(--rl-z'` 返回 0 行。

---

## 9. 焦点与触控目标

### 9.1 焦点环

```css
outline: 2px solid var(--rl-accent);
outline-offset: 3px;
```

赭石 `#b4532a` 在 canvas 上是 4.32:1，在 surface 上是 4.91:1，都超过 SC 2.4.13 要求的 3:1。

现在 `views.css:269` 写的是 `outline: 2px solid var(--rl-focus, var(--rl-accent))` —— `--rl-focus` **从来没定义过**，靠 fallback 兜着。删掉这层多余的 fallback，直接用 `--rl-accent`。

焦点环是赭石的**轮廓**形态，和红色的**填充**形态分开——见 4.4。

### 9.2 焦点不能被遮住（WCAG 2.2 SC 2.4.11，AA）

这条现在**是不过的**：底部栏固定在屏幕底部，滚下去时它用 `transform` 移出屏幕，但只是 `opacity: 0` 加 `pointer-events: none`，**没有 `visibility: hidden`，也没有 `inert`**——四个按钮还在 Tab 顺序里，焦点框落在视口之外，完全被挡住。

规定：

- 底部栏隐藏时，容器加 `visibility: hidden`（或 `inert`）。
- 加一条 `.dock:focus-within { transform: none; opacity: 1; visibility: visible; }`——**聚焦到它时它自己回来**。这同时满足了 11-21 规格第 5.4 节「Dock 藏起来的时候，键盘用户可以用 Tab 聚焦到它」。
- 页面根加 `scroll-padding-bottom: <底部栏高度 + 8px>` 和 `scroll-padding-top: <顶栏高度>`，键盘滚动时聚焦的元素不会被顶栏或底部栏盖住。

### 9.3 触控目标尺寸

- **底线 24×24 CSS px**（WCAG 2.2 SC 2.5.8，Level AA）。
- **手机上主要控件 44×44**（SC 2.5.5 的 AAA 值，实践上的舒适值）。掌握按钮 52×52、收藏栏 44×48、Dock 50px 现在都合格。
- 现在不合格的：顶栏的侧栏 / 搜索 / 明暗开关 40px、文件夹按钮 42px、编辑板的关闭 36px、工具条 32px、文件树的删除 32px、搜索层的关闭 28px、禅模式的角落按钮 36px。

规定：在 ≤720px 的媒体查询里给这些控件统一加到 44px。定一个 `--rl-tap-min: 44px`。

核对：≤720px 时用 DevTools 量每一个可点的元素，最小边不小于 44px。

### 9.4 拖拽要有单指针的替代（WCAG 2.2 SC 2.5.7，AA）

「拖拽把当前项带走」在**纯触摸设备上**没有替代路径——触屏没有方向键，拖拽是唯一换卡的方式，而拖拽本身就是被这条标准针对的动作。

规定：卡片区域提供一个**轻点**换项的路径（点轮盘里的某一张就聚焦它，普通视图已有；禅模式需要补——见禅模式规格）。桌面端方向键已经是替代路径。

---

## 10. 图标

- 一律用 `@hugeicons/react`（免费包，MIT）。
- 尺寸只有四档：**14 / 16 / 18 / 24**。现在有 14、16、18、20、22、26 六种，26 那一档是掌握按钮的图标。
- 同一个区域里图标尺寸必须一致。现在顶栏里侧栏按钮是 18px、紧挨着的搜索按钮是 16px——相邻的两个控件视觉重量不一样。
- 线宽统一 `strokeWidth={1.5}`。现在只有 Dock 设了，其余图标用默认值。
- **不新增图标语义**。11-12 规格第 6 节把图标限定在：文件夹、卡片、掌握、未掌握、收藏、创建、编辑、删除、主题、搜索、关闭。收藏栏的禅模式入口现在用的是 `FullscreenIcon`（「全屏」不在这个清单里）。换成清单内的图标，或在报告里写明这一处例外。
- 尺寸 16px 的图标**必须**配 `aria-label` 或 `title`，因为 16px 下纯图标按钮认不出。

---

## 11. 主题切换

- 开关是 `role="switch"` + `aria-checked`，两个视图里形状完全一致。
- 现在普通视图用 `role="switch"`（`FileView.jsx`），统计页用 `aria-pressed`（`StatsView.jsx`），禅模式是纯图标按钮——**读屏用户听到三件不同的事**。统一成 `role="switch"` + `aria-checked`。
- 开关的旋钮现在偏 2px：58px 宽的开关配 1px 边框（内容盒 56px），24px 的旋钮在 `left: 7`，左边 7px、右边 5px。改成 `translateX(18px)`。
- 切换主题时**立刻**作用到全部五处：文件视图、Focus、统计、搜索层、删除确认。它们共用同一个 `.app-root` 上的 `data-theme`，这一点保持。

---

## 12. 量法

实现者和审核者都用同一套量法，不要凭眼睛。

### 12.1 对比度

WCAG 2.2 的相对亮度公式：

```
L = 0.2126 R + 0.7152 G + 0.0722 B      （R/G/B 为线性化后的 0–1）
ratio = (L_lighter + 0.05) / (L_darker + 0.05)
```

线性化：`c <= 0.04045 ? c/12.92 : ((c + 0.055)/1.055) ** 2.4`。

阈值：正文（< 18pt / < 14pt 粗）**4.5:1**；大标题 **3:1**；图标、控件边界、能传达状态的图形 **3:1**（SC 1.4.11）。

**本规格给出的值，量出来的对比度：**

浅色（surface `#fffdf8` / canvas `#f3eee6` / raised `#e7e0d4`）：

| 前景 | surface | canvas | raised |
|---|---|---|---|
| ink `#2c261e` | 14.72 | 12.96 | — |
| ink-muted `#675d51` | 6.33 | 5.58 | 4.91 |
| accent `#b4532a` | 4.91 | 4.32 | — |
| primary `#2c261e`（其上的文字 `--rl-primary-ink` = `#fffdf8`） | 14.72 | — | — |
| danger `#c04032` | 5.14 | 4.52 | — |
| mastery `#256038` | 7.35 | 6.47 | — |
| favourite `#b57a06` | 3.59 | 3.16 | — |
| line-strong `#9c9182` | 3.04 | — | 2.36 |

深色（surface `#262119` / canvas `#1a1612` / raised `#312a22`）：

| 前景 | surface | canvas | raised |
|---|---|---|---|
| ink `#f6f1e8` | 14.21 | 15.99 | — |
| ink-muted `#b6ab9e` | 7.08 | 8.64 | 6.27 |
| accent `#e4b07a` | 8.21 | 9.24 | — |
| primary `#f6f1e8`（其上的文字 `--rl-primary-ink` = `#262119`） | 14.21 | — | — |
| danger `#e08070` | 5.70 | 6.42 | — |
| mastery `#86d4a4` | 9.11 | 10.25 | — |
| favourite `#f0a500` | 7.68 | 8.64 | — |
| line-strong `#80776c` | 3.63 | — | 3.21 |

**两处例外是设计决定，不是疏漏**：

- `accent` 在 canvas 上是 4.32:1，低于正文的 4.5:1。赭石只用在焦点环（图形，3:1 够）和当前视图标记（非文字），不用于正文。
- `line-strong` 在 raised 上是 2.36:1（浅）/ 3.21:1（深）。浅色下控件的边框在 raised 底上达不到 3:1 —— 所以**浅色主题下，浮在 raised 底上的控件边框要用 `--rl-ink` 而不是 `--rl-line-strong`**，或者把浮层的底换成 surface。

### 12.2 亮度差

OKLCH 的 L 通道。本规格用到的值：

```
#2c261e oklch(0.273 0.017 74.9)      #6e6458 → #675d51 oklch(0.484 0.022 72.3)
#b4532a oklch(0.557 0.137 41.9)      #c04032 oklch(0.552 0.166 29.6)
#256038 oklch(0.439 0.090 151.5)     #b57a06 oklch(0.625 0.131 74.8)
#f3eee6 oklch(0.951 0.012 79.8)      #fffdf8 oklch(0.994 0.007 88.6)
#e7e0d4 oklch(0.909 0.018 81.3)      #1a1612 oklch(0.203 0.010 67.2)
#262119 oklch(0.251 0.016 79.5)      #312a22 oklch(0.290 0.017 70.8)
#f6f1e8 oklch(0.960 0.013 82.4)      #b6ab9e oklch(0.747 0.022 72.1)
#e4b07a oklch(0.793 0.093 66.9)      #e08070 oklch(0.701 0.122 30.4)
#86d4a4 oklch(0.806 0.103 156.2)     #f0a500 oklch(0.775 0.163 76.2)
#efe9dd oklch(0.935 0.013 80.5)      #3a322a oklch(0.323 0.017 70.8)
#9c9182 oklch(0.662 0.013 75.6)      #80776c oklch(0.574 0.013 70.4)
```

`--rl-surface-subtle` 与 `--rl-ink-muted` 的对比度：浅色 `#efe9dd` 上是 **5.33:1**，深色 `#3a322a` 上是 **5.57:1**。都过 4.5:1。

掌握绿与未掌握红的亮度差：浅色 **0.113**、深色 **0.105**。低于 0.15，所以**形状是主线索**——见第 4 节。这两个数字写在验收清单里，改色时要重算。

---

## 13. 与既有规格的冲突

| 本规格 | 既有规格 | 结论 |
|---|---|---|
| 第 2 节：删掉 Moss 覆盖块，只留暖纸令牌 | `2026-11-25-reviewlab-warm-paper-spec.md` 第 2 节的令牌表 | **维持暖纸**，但按 3.3 修正五个值 |
| 第 4 节：形状是主线索，颜色是辅 | 11-25 第 5 节「掌握是绿，未掌握是红，未标记仍是空心点，三种靠形状也能分开」 | **维持 11-25**，把它从口号变成可验收的规则（4.2 的形状表） |
| 第 5.2 节：编辑板正文 ≥20px | `2026-11-30-reviewlab-file-view-adjustments.md` 第 6 节「正文输入框的字号至少 20px」 | **一致**，19.2px 是不达标 |
| 第 3.3 节：收藏金在浅色下改 `#b57a06` | 11-25 第 2 节「收藏的星仍是现在的 `#f0a500`」 | **本规格优先**：`#f0a500` 在浅色牌面上只有 2.05:1，达不到 SC 1.4.11 的 3:1。深色主题不变 |
| 第 4.4 节：赭石只以轮廓出现 | 11-25 第 2 节「赭石只出现在三处：键盘焦点环、底部栏里正在用的视图、选中的文件夹边」 | **一致**，本规格补充形态规则 |
| 第 5.1 节：正文不用显示体 | 无既有条款 | **新增** |
| 第 7.3 节：reduced-motion 要真的中和动画 | 11-25 第 3 节「`prefers-reduced-motion: reduce` 时不做影子变长。静止的厚度留下。」 | **一致**，补上五个缺失的文件 |
| 第 9.2 节：底部栏隐藏时不可聚焦 | 11-21 第 5.4 节「Dock 藏起来的时候，四个动作不会失联……键盘用户可以用 Tab 聚焦到它」 | **本规格优先**：隐藏时 `visibility: hidden`，聚焦时自己回来。两条的合起来是「可聚焦且可见」 |
| 第 8 节：z-index 改成令牌 | `2026-11-21-reviewlab-implementation-contracts.md` 第 2 节 | **本规格优先** |

---

## 14. 验收清单

颜色：

- [ ] `grep -c '^\.app-root {' source/client/src/views.css` 返回 1
- [ ] **十一个文件里的 Moss 段落都清了**：`grep -rni 'moss' source/client/src --include='*.css'` 返回 0 行
- [ ] 全仓库没有 `#18181b`、`#6b7280`、`#3d8bff`、`#18352e`、`#f6f7f2`、`#b9874c`（`react-bits/` 除外）
- [ ] `grep -rn -- '--rl-brand' source/client/src --include='*.css'` 返回 0 行
- [ ] 令牌名表（3.7）之外没有别的 `--rl-*`：`grep -rhoE '\-\-rl-[a-z0-9-]+' source/client/src --include='*.css' | sort -u`
- [ ] `--rl-surface-raised` 和 `--rl-surface` 不是同一个值（浅色、深色各查一次）
- [ ] `--rl-primary` 存在，Save 按钮用的是它而不是赭石
- [ ] 第 5.2 节的字号表和 `clamp()` 公式一致：层名在 360 / 768 / 1440 分别是 18 / 21 / 26px，编辑板标题 21 / 23 / 26px
- [ ] 深色主题打开删除确认，遮罩比周围页面**更暗**
- [ ] 所有遮罩用 `var(--rl-scrim)`，没有 `color-mix(... var(--rl-ink) ...)`
- [ ] 收藏星在浅色牌面上可辨（量出来 ≥3:1）

掌握状态：

- [ ] 把三个视图的截图转成灰度，掌握、未掌握、未标记仍然分得出来
- [ ] 圆环的轨道不是一条连续实线
- [ ] 圆环下面两个数字各带对勾 / 叉的图形
- [ ] 掌握绿与未掌握红的 OKLCH 亮度差：浅色 0.113、深色 0.105（改色后重算）

排版：

- [ ] 没有任何 `font-size` 小于 12px
- [ ] 编辑板正文 ≥20px，标题 ≥21px
- [ ] 造一张「短答案 + 长题干」的卡，答案字号不大于题干
- [ ] 造一张超长答案，牌面出现滚动条，字号不低于 20px
- [ ] 正文行长不超过 68 字符

动效与层级：

- [ ] 活的 CSS 里只有 3 种时长、3 种缓动
- [ ] 五个文件有 reduced-motion 块：`EditBoard.css`、`SearchPalette.css`、`CometDial.css`、`WarmTooltip.css`、`SpecularButton.css`
- [ ] `grep -rn 'z-index' --include='*.css' | grep -v 'var(--rl-z'` 返回 0 行
- [ ] 打开文件树面板后打开删除确认，确认框盖在面板上面

焦点与触摸：

- [ ] 用 Tab 走一遍，**没有任何**焦点框落在视口外
- [ ] 底部栏收起后，Tab 到它时它自己回来
- [ ] ≤720px 时每个可点元素最小边 ≥44px
- [ ] 顶栏相邻图标尺寸一致

---

## 15. 不做的事

- 不换字体族，不引入第二个字体，不做中文排版的额外处理。
- 不用 OKLCH / `color-mix()` 重写整套颜色。**本规格给的是最终的 hex 值**，不是生成的公式。`color-mix()` 只在需要透明变体时用一次（遮罩）。
- 不做玻璃拟态、不做软泥浮雕、不做高光扫过牌面。
- 不增加第四种表面层级，不增加第二种阴影体系。
- 不做主题过渡动画（切换主题是瞬时的）。
- 不做深色主题下独立的「更暖一档」配色表之外的第三套值。
- 不引入任何 UI 组件库或设计系统包；这套令牌就是全部。

---

## 16. 参考

- WCAG 2.2（W3C Recommendation，2023-10-05，2024-12-12 编辑版）：SC 1.4.1 颜色的使用（A）、SC 1.4.11 非文本对比（AA）、SC 2.4.11 焦点不被遮挡（AA）、SC 2.4.13 焦点外观（AAA）、SC 2.5.7 拖拽动作（AA）、SC 2.5.8 目标尺寸最小值（AA）。
  <https://www.w3.org/TR/WCAG22/>
- Okabe, M. & Ito, K. (2008), Color Universal Design；Wong, B. (2011), *Points of view: Color blindness*, Nature Methods 8(6):441.（色觉障碍的分类和比例）
- 颜色可辨识的实践门槛：两色要有至少 0.15 的 OKLCH 亮度差，否则在灰度下无法分辨；本规格第 12.2 节据此计算。
- CSS Color Module Level 5 `color-mix()`：<https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix>
- `prefers-reduced-motion`：<https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion>
