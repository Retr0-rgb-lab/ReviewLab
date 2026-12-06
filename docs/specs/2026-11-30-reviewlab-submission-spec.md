# ReviewLab 交付与申报规格

状态：2026-11-30 待实现。作者：学生 Huang Haoran（24101322D）。

这份文档只规定交付与申报：仓库根的 `README.md`、`report.pdf`、`ai-use.md` 的补全、`source/TEST-PLAN.md` 的重跑、`vercel.json`、提交压缩包的形状、`source/server/policies.sql` 的授权修正，以及给老师和 tutor 的范围变更说明。它不改产品行为。三个视图的形态、掌握状态的含义、地址的形状、卡片的增删改查规则，都仍然由 `docs/specs/2026-11-12-reviewlab-requirements.md` 和 `docs/specs/2026-11-21-reviewlab-file-overview-spec.md` 决定；本文只在需要指明「报告里写什么」的地方引用它们。实现者要改的是申报材料，不是界面。

课程的要求以 `docs/requirements/COMP3421_Final_Project_Details_2026-27.pdf` 为准。本文引用它时一律写明页码。

---

## 1. 这一轮要交付什么

### 1.1 交付清单

交上去的东西是一个压缩包，包里有六件（PDF 第 4 页「SUBMISSION PACKAGE」）：`report.pdf`、`contribution-declaration.pdf`、`ai-use.md`、`README.md`、`source/`、`demo_video.mp4`。

到 2026-11-30 为止，仓库根有 `ai-use.md`、`AGENTS.md`、`source/`、`docs/`。**缺**：`README.md`（第 2 节）、`report.pdf`（第 3 节）、`contribution-declaration.pdf` 与 `demo_video.mp4` 与 `vercel.json`（第 6 节）。

`source/client/dist/` 里还有一个 2026-11-22 的旧构建产物。它不进压缩包（第 6 节）。

核对：`ls -1 /mnt/e/College_Projects/RecallLab` 现在列出 `AGENTS.md  ai-use.md  docs  source` 和两个隐藏文件。

### 1.2 本文档的边界

本文规定「必须写什么」和「从哪里取素材」，不代写正文。报告的分析段落、README 的说明文字、贡献声明的签署部分，由学生自己写。

核对：本文任何一条都不要求改动 `source/client/src/` 下的界面代码。

---

## 2. README.md

### 2.1 放在哪里

在仓库根写 `README.md`，与 `ai-use.md` 和 `source/` 同级（`AGENTS.md` 的目录约定）。它是压缩包根目录里的一个文件。

核对：`test -f README.md && ls -1 README.md ai-use.md source`。

### 2.2 章节结构

PDF 第 4 页写明 README 必须覆盖八项：prerequisites（前置条件）、install（安装）、environment variables（环境变量）、database setup（数据库准备）、run（运行）、test accounts（测试账号）、deployment URL（部署地址）、known limitations（已知限制）。按这个顺序写成八个一级小节，标题用英文，章节顺序不调整：

1. `## Prerequisites` — Node 版本（22.x）、一个 Supabase 项目、Vercel 账号（只有部署需要）、浏览器版本。
2. `## Install` — `cd source && npm install`；说明 `source/package-lock.json` 在包里，`npm ci` 也能用。
3. `## Environment Variables` — 两个变量 `VITE_SUPABASE_URL` 和 `VITE_SUPABASE_PUBLISHABLE_KEY`，来自 `source/.env.example`。写明这个文件只有两个空的键值，真实值不写进仓库；写明浏览器只会拿到 publishable key，service role key 不进前端也不进仓库（PDF 第 7 页「Keep API keys out of the repository; ship .env.example, never .env」）。
4. `## Database Setup` — 见 2.3。
5. `## Run` — `cd source && npm run dev`（开发）与 `cd source && npm run build && npx vite preview`（生产构建）。
6. `## Test Accounts` — 见 2.4。
7. `## Deployment URL` — 见 2.5。
8. `## Known Limitations` — 见 2.6。

在这八节之后追加两节：`## Project Structure`（`source/` 下每个目录一行）和 `## Third-Party Components and Licences`（见 2.7）。

核对：README 里能 grep 到这十个标题：`grep -c "^## " README.md` 返回 10。

### 2.3 数据库准备的顺序

写成四步，编号列出，并写明顺序不能换：

1. `source/database/schema.sql` — 两张表、约束、触发器、索引。
2. `source/database/api.sql` — 14 个端点和 4 个辅助函数。
3. `source/server/policies.sql` — 访问规则。**必须排在 `api.sql` 之后**，因为它的 grant 语句按名字指向 `api.sql` 刚建出来的函数（`source/server/policies.sql:10-11` 自己写了这句理由）。
4. `source/database/seed.sql` — 只在树是空的时候跑。

附上检查语句和期望值：`select count(*) from pg_proc where proname like 'api\_%';` 结果是 18（14 个端点 + 3 个校验 helper + `api_fail`），与 `source/API.md:266-267` 写的一致。再补一句：种子只给一棵新树，已有数据时不要再种。

**这一节还必须点出一个已知的不一致**：`source/API.md` 第 6 节的「Fresh database」清单只列了 `schema.sql`、`api.sql`、`seed.sql`，漏了 `source/server/policies.sql`。README 以四步为准，同时 `source/API.md` 第 6 节要补上第三步，否则照着 API.md 做的人拿不到 grant。

核对：`grep -n "policies.sql" source/API.md` 现在没有输出；README 里能 grep 到 `policies.sql`。

### 2.4 测试账号

这一节必须直说「没有账号」，并给出替代办法。产品没有登录（`docs/specs/2026-11-12-reviewlab-requirements.md:138`），所以 PDF 第 4 页要求的 test accounts 没有对应物。要写清楚：

- 本部署没有登录，没有账号体系，任何拿到地址的人都能读写同一棵树。这是已知限制，不是待修的缺陷。
- 想看数据的人有两条路：跑 `source/database/seed.sql` 拿到种子树，或者打开部署地址看线上那棵树。
- 种子树里有什么：一个根文件夹 `Software Engineering`、一个子文件夹 `Integration`、三张卡（一张掌握、一张未掌握、一张未标记），其中未标记那张正文为空。数据是假数据，没有真实姓名或个人信息（PDF 第 7 页）。
- 跑测试脚本时要读的密钥是 publishable key，从本地 `source/.env` 读，不写进 README。

核对：README 里能 grep 到 `no login` 或 `没有登录`，并且能 grep 到 `publishable`。

### 2.5 部署地址

写部署地址这一节时必须给出可点击的线上地址，并写明它托管的是提交的这份构建（PDF 第 6 页「Reachable URL serving the submitted build」）。地址在实现时填；在这份规格里用占位符 `https://<project>.vercel.app`。

同节写清楚部署是怎么来的：Vercel，根目录是仓库根，`vercel.json` 决定构建命令、输出目录和路由回退（第 6 节）。环境变量在 Vercel 的项目设置里填这两个 `VITE_` 变量，不进仓库。

再写一句运维提醒：Supabase 免费方案在低活跃七天后会暂停项目，部署期间要去看一眼它是不是醒着。这条来自 `source/TEST-PLAN.md:236`。

核对：README 里能 grep 到 `vercel.app` 和 `VITE_SUPABASE_PUBLISHABLE_KEY`。

### 2.6 已知限制

这一节是 PDF 第 4 页点名要的一项。至少写这五条，每条一句话，说清后果，不夸大也不藏：

1. **没有登录，部署上是一棵共享的树，知道地址的人都能改它。** 这条是规格硬要求：`docs/specs/2026-11-12-reviewlab-requirements.md:138` 写「报告里要把这一点写成已知限制」。数据库的规则仍然对每个客户端成立，因为浏览器碰不到表，只能调 `source/database/api.sql` 里那些做校验的函数。
2. **没有间隔重复，没有历史。** 一张卡只有未标记、掌握、未掌握三种状态，不记轮次（`source/TEST-PLAN.md:410-411`）。
3. **正文是纯文本。** 没有富文本，卡片里没有图片（`source/TEST-PLAN.md:415-416`）。
4. **浏览器宽度 360px 起。** 三个视图、搜索、改内容都要在这个宽度以上可用。
5. **收藏过滤的语义。** 收藏过滤的最终形态由实现时的决定（D3）定稿；这一条在定稿后按实际写，不要抄旧文本。

另外，把「报告的已知限制」和「README 的已知限制」对齐成同一份内容，不要两处说法不同。

核对：README 里能 grep 到 `shared tree` 或 `共享`，并且能 grep 到 `360`。

### 2.7 第三方组件与许可证

这一节用一张表，列 `Component` / `Where` / `Author` / `Licence`，内容与 `ai-use.md` 的第三方表一致（第 4 节）。表至少要有：React Bits 的 Flip Card、Comet Dial、Folder、Spotlight Card、Branched Menu、Shape Grid、Option Wheel、Warm Tooltip、Specular Button（作者 David Haz，MIT + Commons Clause）、Hugeicons（MIT）、Astryx（MIT）、StyleX（MIT）、React 与 React DOM 与 React Router（MIT）、Supabase JavaScript 客户端（MIT）、Motion（MIT）、Vite 与 `@vitejs/plugin-react`（MIT）。

Commons Clause 的那一句照抄 `ai-use.md` 里的写法：组件可以在本应用里用，不能单独出售或再分发。

核对：`grep -c "MIT" README.md` 大于 0，并且 `grep -c "David Haz" README.md` 大于 0。

### 2.8 README 的验收方式

按 PDF 第 8 页的读法验收：「一个陌生人能不能照着 README 把应用装起来，并且不问你一个问题就完成主任务？」

具体做三件事：

1. 在一台干净机器上（或一个新目录里）只解压压缩包，照 README 从头走一遍：`npm install` → 建 `.env` → 四步 SQL → `npm run dev` → 浏览器打开根地址能看到树。
2. 把这条走通过程的日期和结果记进 README 末尾的 `## Reproduction Notes`（可选），或者记进报告的部署与运维章。
3. 三个视图各开一次，确认地址栏变了，刷新后还在同一层。

---

## 3. report.pdf

### 3.1 章节清单

PDF 第 4 页「REPORT MUST INCLUDE」给了十三项。按这个顺序写，章号连续：

| # | 章 | 英文标题（用这个） |
|---|---|---|
| 1 | 封面 | Cover |
| 2 | 摘要与引言 | Abstract and Introduction |
| 3 | 需求与功能列表 | Requirements and Feature List |
| 4 | 架构 | Architecture |
| 5 | 数据模型与 API | Data Model and API |
| 6 | 实现 | Implementation |
| 7 | 界面与体验 | UI/UX |
| 8 | 测试 | Testing |
| 9 | 部署与运维 | Deployment and Operations |
| 10 | 限制与未来工作 | Limitations and Future Work |
| 11 | 个人贡献 | Individual Contributions |
| 12 | 参考文献 | References |
| 13 | 附录 | Appendix |

篇幅：PDF 第 4 页写「7–10 页（单人），附录不算」。正文十三章落在 7 到 10 页里，附录另算。

报告里的文字用英文（图注、表格、章节标题都英文）。课程只要求界面文字是英文，报告语言没有强制，但和 README 保持一致更省事。

核对：`pdfinfo report.pdf` 能读出页数；正文页数在 7 到 10 之间（附录另数）。

### 3.2 每一章从仓库哪里取材

这一节是本文最重要的一张表。每一章给出来源文件，让实现者不用重新发明内容。

| 章 | 从哪里取材 |
|---|---|
| 1 封面 | 课程、题目、姓名 Huang Haoran、学号 24101322D、日期、部署地址 |
| 2 摘要与引言 | `docs/specs/2026-11-12-reviewlab-requirements.md:11-29`（产品与不做的事）。摘要写现在这个产品，不是大纲里那个 RecallLab；引言末尾交代大纲与现状的差异，指到第 8 节的邮件 |
| 3 需求与功能列表 | `docs/specs/2026-11-12-reviewlab-requirements.md:30-107`（三个视图）与 `:107-119`（掌握）；`docs/specs/2026-11-21-reviewlab-file-overview-spec.md:371-382`（地址表）；`:452-503`（验收清单压成功能列表） |
| 4 架构 | 栈：`source/package.json` 的 dependencies 与 devDependencies；路由：`source/client/src/App.jsx:617-623`；分层与理由：`source/database/api.sql:1-27` 的文件头注释（它写清了为什么浏览器不碰表、为什么函数是 `security definer`、为什么钉住 `search_path`）；访问规则：`source/server/policies.sql:1-12`；构建：`source/vite.config.js`。至少画一张图：浏览器 → PostgREST → `api_*` 函数 → 表，标上 `anon` 角色与 RLS 的位置 |
| 5 数据模型与 API | ERD 从 `source/database/schema.sql:68-149`（`folders` 与 `cards` 两张表、约束、`folders_one_root` 唯一索引 `:115-117`、`updated_at` 与「不能改父级」的触发器）；端点表直接用 `source/API.md:112-127`，那张表已经有 PDF 第 4 页要的 method、input、output、status 四列，14 行端点一字不改 |
| 6 实现 | 关键流程：新建/改名/删除卡片与文件夹、正文保存、掌握状态、收藏（`source/client/src/views/fileActions.js`、`source/client/src/views/levelActions.js`）；非平凡的决定至少写这四个：(a) 规则全部下沉到数据库，`source/database/api.sql:1-27`；(b) 一个 `ord` 序列给两张表共用，文件和卡片才能在同一份列表里按写入顺序排（`source/database/api.sql` 的迁移块与 `source/database/schema.sql:120-124` 的索引）；(c) `api_fail` 把 SQLSTATE 定成 PT400/PT403/PT404，PostgREST 把它映射成 HTTP 状态，错误永远是 `CODE: sentence`（`source/database/api.sql:106-125`）；(d) 删除前先算影响面（`api_delete_impact` 递归数下面的文件夹和卡片） |
| 7 界面与体验 | 两套主题的令牌表（`docs/specs/2026-11-25-reviewlab-warm-paper-spec.md` 第 2.1、2.2 节）；三个视图的截图，见 3.4；响应式证据：360px、768px、1440px 三档，判据是 `document.documentElement.scrollWidth` 不大于视口宽（`source/TEST-PLAN.md:206-212`） |
| 8 测试 | 计划、用例、结果、已知缺陷，全部来自重跑后的 `source/TEST-PLAN.md`（第 5 节）；自动检查的项数与结果取 `npm test` 的输出 |
| 9 部署与运维 | `vercel.json`（第 6 节）、部署地址、Supabase 项目、四步 SQL、`source/API.md:239-266`；写进「免费方案七天后暂停」这条 |
| 10 限制与未来工作 | 见 3.3 |
| 11 个人贡献 | PDF 第 7 页要求报告里有这一节。Solo：本人 100%，列出写的模块和文档，百分比与签署的贡献声明一致 |
| 12 参考文献 | PDF 第 7 页「Cite libraries, frameworks, templates, images, icons and fonts」。列 React Bits、React、React Router、Supabase、PostgREST、Vercel、Hugeicons、Astryx、StyleX、Motion、Vite 的官网或仓库地址，以及课程的评分指南 |
| 13 附录 | 三块：用户手册（装、配、种数据、走主流程）；AI 使用（把 `ai-use.md` 整份放进来或摘要）；第三方资产（第三方表 + 许可证文本） |

核对：每一章在报告里都能指回上表的一个来源文件；报告里不放任何仓库里没有的事实。

### 3.3 必须写进报告的已知限制

第 10 章的「已知限制」至少写这五条，措辞要和 README 的第 8 节一致：

1. **没有登录，知道地址的人都能改这棵树。** 写清范围：没有账号、没有角色、没有按用户分树；数据库的规则仍然成立，因为浏览器只调 `api_*` 函数，函数里校验名字长度、正文长度、掌握状态、不能删根目录（`source/database/schema.sql:75-102`、`source/database/api.sql`）。这一条是规格的硬要求（`docs/specs/2026-11-12-reviewlab-requirements.md:138`），不能省。
2. **没有间隔重复，没有历史。** 卡只有三态。
3. **正文纯文本，没有富文本，没有图片。**
4. **禅模式在窄屏上受限制。** 卡片交互是点按翻面、拖拽换卡、方向键切换（D1、D2）；全景弧形与双指缩放不作为可用功能，窄屏上靠拖拽和方向键换卡。
5. **浏览器宽度 360px 起。**

「未来工作」写三件在范围里但没做的事，写清为什么现在不做：账号与按用户分树；间隔重复与复习历史；收藏过滤跨层级的语义（`docs/specs/2026-11-21-reviewlab-file-overview-spec.md:413-422` 的 P1–P4）。

核对：报告里能 grep 到 `no login`，并且「已知限制」这一节至少有五个条目。

### 3.4 截图清单

两个主题 × 三个视图 × 三个宽度 = 18 张，文件名写成 `<view>-<width>-<theme>.png`：

- view ∈ `file`（普通视图）、`zen`（禅模式）、`stats`（统计）
- width ∈ `360`、`768`、`1440`
- theme ∈ `white`、`dark`

所以 18 个文件名是：`file-360-white.png`、`file-360-dark.png`、`file-768-white.png`、`file-768-dark.png`、`file-1440-white.png`、`file-1440-dark.png`，`zen-*` 同样六个，`stats-*` 同样六个。

再额外拍五张状态图，文件名 `state-<name>.png`，默认 1440px、white 主题：`state-search.png`（搜索层打开）、`state-delete-confirm.png`（删除确认，写着将去掉多少文件夹和卡片）、`state-card-back.png`（卡片背面，正文为空时写 `This card has no content yet.`）、`state-edit.png`（编辑板）、`state-tree-panel.png`（文件树面板打开）。

一共 23 张。截图放在 `docs/artifacts/` 下（这个目录不进版本库，`.gitignore` 的 `docs/*` 规则会挡住它），嵌进 `report.pdf`。原始 PNG 要留一份备份，PDF 第 8 页的交前清单里写着「Backup demo video and screenshots ready」。

每张截图要能看出它拍的是什么：宽图要能看出三个视图各自的布局，不要截到一半。

核对：`ls docs/artifacts/*.png | wc -l` 是 23。

### 3.5 报告的其它要求

- 图和表都要有编号和标题（图 1、表 2 这样），正文里引用得到。PDF 第 6 页的「clarity, professionalism」这一项看的就是这个。
- 报告里的端点表、ERD、架构图不要重画成另一种样子；能引用 `source/API.md:112-127` 的就照抄那张表，避免两边不一致。
- 报告开头声明编码路线：**vibe coding**。PDF 第 10 页的贡献声明里也要勾同一项，两边必须一致（PDF 第 6 页「contribution declaration consistent」）。
- 报告里写 AI 用的时候，不要写成「只做了指导，全部由本人手写」。实际发生过的事要照实写。

核对：报告里能 grep 到 `vibe coding`，并且第 11 章里的百分比和 `contribution-declaration.pdf` 上的一致。

---

## 4. ai-use.md 的补全

### 4.1 第三方组件表要补的行

`ai-use.md` 的第三方表在 `:239-251`。现有九行：React Bits 的 Folder、Spotlight Card、Branched Menu、Shape Grid，加上 Hugeicons、Astryx、StyleX、React 家族、Supabase 客户端。**漏了七行**，逐字照下面补进同一张表：

| Asset | Where | Author | Licence |
|---|---|---|---|
| React Bits: Flip Card | `source/client/src/components/react-bits/FlipCard.jsx`, `FlipCard.css` | David Haz | MIT + Commons Clause, same terms. |
| React Bits: Comet Dial | `source/client/src/components/react-bits/CometDial.jsx`, `CometDial.css` | David Haz | MIT + Commons Clause, same terms. |
| React Bits: Warm Tooltip | `source/client/src/components/react-bits/WarmTooltip.jsx`, `WarmTooltip.css` | David Haz | MIT + Commons Clause, same terms. |
| React Bits: Specular Button | `source/client/src/components/react-bits/SpecularButton.jsx`, `SpecularButton.css` | David Haz | MIT + Commons Clause, same terms. |
| React Bits: Option Wheel | `source/client/src/components/react-bits/OptionWheel.jsx`, `OptionWheel.css` | David Haz | MIT + Commons Clause, same terms. The file is in the repository, but the wheel in the interface is written from scratch in `source/client/src/components/CardWheel.jsx`. |
| Motion (`motion/react`) | `node_modules/motion` | Motion | MIT. The animation of the copied components. |
| Vite and `@vitejs/plugin-react` | `node_modules` | Vite, React Team | MIT. The build step. |

另外，`:245` 的 Branched Menu 那行只列了 `BranchedMenu.jsx`，要补上 `BranchedMenu.css`，写成 `` `source/client/src/components/react-bits/BranchedMenu.jsx`, `BranchedMenu.css` ``。

`source/package.json` 里还有 `react-router-dom`（MIT，Remix Software），现有 `:250` 那行已经把它和 React 家族写在一行，不用拆。

Motion 这行是规格点名要的：`docs/specs/2026-11-12-reviewlab-requirements.md:152` 写「`@hugeicons/react`、`motion`、React、Supabase 的客户端以依赖形式使用，同样在报告里申报许可证」。

核对：`grep -c "David Haz" ai-use.md` 从 4 涨到 9；`grep -n "Motion" ai-use.md` 有输出。

### 4.2 要补的文件行

`ai-use.md` 前面按工具分的两张表（Grok 表 `:14-138`，MiniMax Code 表 `:144-185`、`:191-205`）逐文件记了谁写的、干什么用。**十个文件没有行**：

| 文件 | 补在哪张表 | 用途（照写） |
|---|---|---|
| `source/client/src/components/react-bits/FlipCard.jsx` | Grok 表 | Copied from React Bits. The two faces of a card. |
| `source/client/src/components/react-bits/FlipCard.css` | Grok 表 | Styles copied with Flip Card. |
| `source/client/src/components/react-bits/OptionWheel.jsx` | Grok 表 | Copied from React Bits. It is in the repository but the wheel that the interface uses is written from scratch in `CardWheel.jsx`. |
| `source/client/src/components/react-bits/OptionWheel.css` | Grok 表 | Styles copied with Option Wheel. |
| `source/client/src/components/react-bits/BranchedMenu.css` | Grok 表 | Styles copied with Branched Menu. |
| `source/client/src/components/react-bits/ShapeGrid.css` | Grok 表 | Styles copied with Shape Grid. |
| `source/client/src/components/Dock.jsx` | Grok 表 | The bar at the bottom: favourite, create, edit, delete. |
| `source/client/src/components/FavoritesRail.jsx` | Grok 表 | The narrow rail on the right: the favourite count and the way into the zen mode. |
| `source/client/src/components/EditPanel.jsx` | Grok 表 | The edit panel scaffold. It is not imported by the current build; the edit board is `EditBoard.jsx`. |
| `source/client/src/components/EditPanel.css` | Grok 表 | Styles of the edit panel scaffold. It is not imported by the current build. |

前六行是抄件，许可证信息已经在 4.1 的第三方表里，这里再记一次抄件来源是为了对上「每个文件都记一行」。

后四行是被删掉的脚手架和现在还在用但漏记的组件。`EditPanel.jsx` 与 `EditPanel.css` 目前没有任何文件 import（`grep -rl "EditPanel" source/client/src` 只命中它自己），所以如实写「不在当前构建里」；不要为了凑行数说它在用。

**本轮为落实 D4（删掉 CSS 里的 Moss 覆盖层）而改动过的每一个 CSS 文件，也要补一行。** 改动清单见第 9 节的冲突表；实现者照着那一行补，并在用途里写清改了什么。

核对：`for f in $(cd source/client/src && find . -name "*.jsx" -o -name "*.js" -o -name "*.css"); do grep -q "$(basename $f)" ai-use.md || echo "MISSING $f"; done` 不输出任何一行。

### 4.3 要改的陈旧陈述

`ai-use.md` 里有五处和仓库现状对不上，逐处改：

1. `:146` 「the **thirteen** endpoints」→ fourteen。多的那个是 `api_set_favorite`。
2. `:173` 「**seventeen** Postgres functions, **thirteen** of them the endpoints」→ eighteen functions, fourteen of them the endpoints。`source/database/api.sql` 里现在有 18 个 `create or replace function`（14 个端点 + `api_fail` + 3 个校验 helper）。
3. `:177` 「The **36** checks of the pure functions」→ 现在的实际数。第 5 节说了怎么取这个数。
4. `:213` 「the **thirteen** endpoints of `source/API.md`」→ fourteen。
5. `:236-237` 「The picture was not looked at. The visual pass was left out on purpose, so the look of the interface has not been checked yet.」**这句现在是错的。** 视觉已经看过：`docs/specs/2026-11-21-reviewlab-file-overview-spec.md:534-618` 记着 2026-11-22 的 DevTools 复查（十九节，含 `:616-618` 的已修清单），2026-11-30 又在浏览器里核对过一轮。改成照实写：2026-11-22 用 Chrome DevTools 复查了普通视图，发现十一处问题并全部改掉；2026-11-30 又核对了一遍当前界面。**不要写「没看过」。**

另外，`:207-237` 的「How the code was verified」一节整体要按重跑后的实际情况更新：构建、检查项数、活库检查项数，都换成第 5 节跑出来的数。`docs/specs/2026-11-21-reviewlab-file-overview-spec.md` 第十九节的复查结论要在这里有一句对应，别只留在规格里。

核对：`grep -n "thirteen\|seventeen\|36 checks\|picture was not looked at" ai-use.md` 不输出任何一行。

### 4.4 抄件文件头的许可证

`docs/specs/2026-11-21-reviewlab-implementation-contracts.md:380` 写「`source/client/src/components/react-bits/` 目录下的抄件，**每个文件头都要有许可声明**」。

现在缺头的正好五个：`BranchedMenu.jsx`、`BranchedMenu.css`、`ShapeGrid.css`、`SpecularButton.css`、`WarmTooltip.css`。其余十三个抄件的头是齐的。

给这五个文件补上统一的头。`.jsx` 用四行：

```
// <组件名>
// Author: David Haz
// Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/<路径>/<文件名>.jsx
// License: MIT + Commons Clause. Do not sell or redistribute this component on its own.
```

`.css` 用同样四行，包在 `/* */` 里：

```
/* <组件名>
   Author: David Haz
   Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/<路径>/<文件名>.css
   License: MIT + Commons Clause. Do not sell or redistribute this component on its own. */
```

`<路径>` 按 React Bits 仓库的实际目录填（已核对上游仓库）：`BranchedMenu` 在 `src/content/Micro/BranchedMenu/`，`ShapeGrid` 在 `src/content/Backgrounds/ShapeGrid/`，`SpecularButton` 在 `src/content/Components/SpecularButton/`，`WarmTooltip` 在 `src/content/Micro/WarmTooltip/`。

已有头的十三个文件不用改。它们的头是同样内容的五到六行版本（含许可证文件地址那行），内容一致就不动，不要为了统一而制造无意义的差异。

核对：`for f in source/client/src/components/react-bits/*; do head -8 "$f" | grep -q "David Haz" || echo "NO HEADER $f"; done` 不输出任何一行。

### 4.5 保持 vibe coding

`ai-use.md:3-5` 现在的写法是「Coding route: **vibe coding**. AI tools generated parts of the code that is submitted.」这句**保留**，不要改成手写。课程明确允许 vibe coding（PDF 第 2、3 页），手写加分只在完全没有 AI 生成代码时才有（PDF 第 7 页）。

同时，PDF 第 7 页要求 vibe coding 的申报写清「the tool and version, what it was used for, which files or parts it produced, and how you verified it」。现在只写了工具名，没有版本。给 Grok 和 MiniMax Code 各自补上用的模型版本号；在表头或工具名后面写一句，例如 `| Grok (model version: <实际版本>) |`。版本号照实写实际用的那一版，不知道就写「版本未记录」，不要编一个。

核对：`grep -n "Coding route" ai-use.md` 的下一行里有 `vibe coding`；`grep -n "model version" ai-use.md` 有输出。

### 4.6 ai-use.md 的验收方式

- 第三方表覆盖了 `grep -rl "react-bits/" source/client/src` 找出的每一个抄件文件。
- 每个 `source/client/src` 下的 `.jsx`、`.js`、`.css` 在按工具分的表里都有一行。
- 五处陈旧陈述全部改掉，文件里搜不到 `thirteen`、`seventeen`、`36 checks`、`picture was not looked at`。
- 五个抄件文件头补齐。
- 编码路线仍然是 vibe coding，并写明了工具与版本。

---

## 5. source/TEST-PLAN.md 的重跑与刷新

### 5.1 状态行先改

`:3` 现在写「Status: 2026-11-22. Rewritten for the current design: the ordinary view with its three columns and its dock, the zen mode with the arc gallery, and the statistics view with the mastery dial.」

这句话已经过时：普通视图不再是三列（左边的子文件夹列在 2026-11-30 换成了文件树面板，见 `docs/specs/2026-11-30-reviewlab-file-view-adjustments.md:23-33`），禅模式也不再是弧形全景（第 9 节 D2）。改成写重跑的日期和当天的界面形态。

`:7-11` 有一段「The manual results of this plan are empty on purpose.」，重跑之后这段要改成写当天跑的结果，不是空的了。

### 5.2 要真跑的章节

这六类要真跑，每一行都要填上实际结果：

| 章节 | 行号 | 跑什么 |
|---|---|---|
| 3 主路径 | `:103-124`，20 行 | 从没打开过应用的人走一遍：进根层、进子层、进禅模式、翻面、左右键、改掌握、改标题和正文、收藏、新建、删除、刷新、看统计、从统计跳一张卡、搜索、退出禅模式、拖拽、切主题 |
| 4 规则 | `:126-204`，43 行 | 掌握三态的六种走法、圆环的七种状态、搜索的九条、名字和正文的八条、删除确认的四条、收藏的四条、三个视图的五条 |
| 5 响应式 | `:213-223`，9 行 | 360、768、1440 三档，各视图加搜索层 |
| 6 持久化与部署 | `:227-236`，8 行 | 刷新、换浏览器、线上地址、网络日志全走 `rpc`、仓库里没有密钥、压缩包里没有 `.env`、Supabase 没被暂停 |
| 7 访问规则 | `:244-273`，28 行 | 14 个端点的状态码与错误码、直接读写的拒绝、grant 的核对 |
| 10 视觉 | `:378-391`，12 行 | 两套主题下三个视图的正反面、圆环、搜索层、删除确认、整屏无报错 |

第 8 节（`:291-300`，8 行 API 契约检查）和第 9 节（自动检查）也要跑，见 5.5 和 5.6。

跑之前先 `cd source && npm run build`，用 `npx vite preview` 起生产构建来跑第 3、5、6、10 节。深链接要在生产构建下测（`source/TEST-PLAN.md:92-95` 自己写了这句）。

核对：`grep -c "NOT WALKED THROUGH" source/TEST-PLAN.md` 在重跑之后是 0。

### 5.3 每类留下什么证据

每一类跑完，证据落三处：

1. **表里的「Actual result」列**填观察到的东西，「Verdict」列填 `PASS` 或 `FAIL`。失败就写 FAIL，不要改成 PASS——报告第 8 章要写真实结果，PDF 第 6 页的「known bugs」是加分项，掩盖缺陷才是减分项。
2. **截图**。第 3、5、10 节每一条有视觉差异的行配一张图，文件名 `docs/artifacts/plan-<章节>-<行号>.png`，例如 `plan-3-18-drag.png`、`plan-5-1-file-360.png`、`plan-10-6-dial.png`。一张图可以覆盖好几行，但每一行都要能在图里指出来。截图里要能看出状态（掌握了没有、确认框写了什么）。
3. **一段证据说明**。在 `source/TEST-PLAN.md` 开头加一小节，写清楚：执行人（学生 Huang Haoran，24101322D）、日期（`YYYY-MM-DD`）、浏览器和版本、视口宽度、跑的是哪个构建（`git rev-parse --short HEAD`）、数据库是哪个（Supabase 项目 ref 可以写，密钥不写）。

第 7 节（访问规则）的那 28 行的证据不放截图，放命令和返回码。把跑它的脚本留在仓库外（`source/TEST-PLAN.md:281-282` 写「The script that runs these checks writes into the tree and cleans up after itself, so it is kept outside the repository」），把每次的返回码抄进表里。

核对：`source/TEST-PLAN.md` 里有一节写执行人、日期、浏览器、视口和 `git rev-parse --short HEAD` 的结果。

### 5.4 要改写的行

这些行的描述已经和 11-30 之后的界面对不上，逐行改写（行号是现在的行号，改动后行号会移，按行号前面的编号 `3.15`、`4.6.4` 找）：

| 行 | 现在的写法 | 改成 |
|---|---|---|
| 3.1 `:105` | 顶栏有搜索按钮、层标题、面包屑和计数 | 顶栏从左到右是侧栏按钮、层的名字、搜索、明暗开关（`docs/specs/2026-11-30-reviewlab-file-view-adjustments.md:23-27`）。面包屑和计数按当前实现写 |
| 3.2 `:106` | 「Click a folder in the **left column**」 | 左列不再列子文件夹。改成「点侧栏按钮打开文件树面板，在面板里点子文件夹」 |
| 3.3 `:107` | 「Click the **zen mode button in the right column**」 | 禅模式的入口在右边的收藏栏，地址是 `/zen/<folderId>`；从普通视图进禅模式时带着当前这张卡，地址里可以不带卡 id |
| 3.15 `:119` | 「The **zen mode** opens on that card, at `/zen/<folderId>/<itemId>`」 | 统计清单点一条进**普通视图**，地址 `/folder/<folderId>/<itemId>`，落在那一张上（D6；`docs/specs/2026-11-21-reviewlab-file-overview-spec.md:377` 和 `:490`） |
| 3.19 `:123` | 「Drag a card **to the side** and let go」 | 任意方向拖拽松手都到下一张（D1） |
| 4.6.4 `:194` | 「Nothing is filtered in this round. The button is a **read only placeholder**」 | 按 D3 定稿的收藏过滤行为写。这一行的期望结果在实现定稿前先留空，定稿后填 |
| 5.1 `:215` | 360px 下三视图与搜索层可用 | 加上文件树面板和编辑板在 360px 下够得着 |
| 10.1 `:380` | 「the **three columns** stand side by side」 | 当前普通视图的布局：顶栏、文件树面板、大卡、左侧轮盘、左下圆弧、底部栏 |
| 10.3 `:382` | 禅模式「the three small buttons sit in the top right corner」 | 按当前实现写：右上角的搜索、主题、离开三个按钮 |
| 10.4 `:383` | 「The zen mode **in the overview**」 | 全景弧形已删（D2）。改成禅模式的当前形态 |
| 11 `:401-404` | 没有登录 | 保留，并按第 3.3 节的五条写全 |

第 4.6.4 行要注意：`source/client/src/components/FavoritesRail.jsx:1-8` 的注释还写着「The favorite button is a read only placeholder in this round」，`source/client/src/views/FileView.jsx:1235-1236` 现在传的是 `filterActive={false}` 和 `onToggleFilter={() => {}}`。D3 要求收藏过滤真正实现，所以这两处要跟着改，改完第 4.6.4 行才有东西可写。这是产品实现，不是本文的范围，但它决定这一行怎么写。

### 5.5 要删的行

**3.18 `:122`** 整行删掉：「Pinch the track pad out, then in | The gallery zooms out to the overview and back to the focused card」。

理由：全景弧形与双指缩放被删为死代码（D2），这个功能不再存在，留着就是一条永远跑不过的测试。

顺带清掉同一功能的其他痕迹：

- 第 10 节的 10.4 行按 5.4 改写，不再提全景。
- `source/TEST-PLAN.md:412-414` 那段「The zen mode is a full screen of the same gallery as the ordinary view, so the arc cannot be walked on a phone without a track pad. The pinch and the drag are the way to move in it.」改写：窄屏上靠拖拽和方向键换卡，弧形全景不是可用功能。
- `source/tests/cases.mjs` 里断言缩放档的检查会跟着 D2 一起调整（G.3 `:400`、G.4 `:411`、G.5 `:424`、G.7 `:444` 这几条谈的是「two zoom states」）。这些自动检查由实现 D2 的人一起改；改完第 5.6 节的项数会跟着变。

核对：`grep -n "Pinch the track pad" source/TEST-PLAN.md` 没有输出。

### 5.6 测试项数

`source/TEST-PLAN.md:315` 现在写「**Result of the run on 22 November 2026: 48 checks, 48 passed, 0 failed.**」

这个数要换成重跑当天的实际数，并且和 `source/tests/cases.mjs` 里的检查条数一致。取法：

```
grep -c "check('" source/tests/cases.mjs
```

2026-11-30 这个数是 **49**（48 条旧的 + E.1 `:454` 那条「the card body shows bold, italic and a bullet, and a stray star stays text」）。D2 落地之后 G.3–G.7 里与缩放有关的几条可能被删或改写，项数会再变，所以**以跑出来的那天为准**，不要照抄 49。

同时要改：

- `:302` 的小节标题行和 `:304-305` 的说明，日期换成重跑那天。
- 第 9 节末尾那张表（`:317-366`）要把新的检查补进去，删掉的检查要去掉，表里列的编号要和 `source/tests/cases.mjs` 里的编号一一对应。
- `:368-370` 那句「The checks of the client are a floor and not a ceiling」保留，它解释了为什么第 3 节的走查仍然必要。

跑法：`cd source && npm test`。这个 runner 用 esbuild 打包，不需要浏览器也不需要网络。**注意**：esbuild 的原生二进制按平台分发。在 Windows 上装出来的 `node_modules` 拿到 WSL/Linux 里跑会报「You installed esbuild for another platform than the one you're currently using」。换平台时删掉 `source/node_modules` 重装一次。

核对：`grep -n "Result of the run" source/TEST-PLAN.md` 里的数字等于 `grep -c "check('" source/tests/cases.mjs` 的输出。

### 5.7 TEST-PLAN.md 的验收方式

- `:3` 的状态行是重跑当天的日期和当天的界面形态。
- 六类章节没有 `NOT WALKED THROUGH`。
- 5.4 那十一行改写完，5.5 那行删掉了。
- 「Actual result」列都有内容，「Verdict」列只有 `PASS` 和 `FAIL`。
- 开头有证据说明小节。
- 第 9 节的头号和 `source/tests/cases.mjs` 的检查条数一致。
- 第 11 节的已知限制和报告第 10 章一致。

---

## 6. 部署与压缩包

### 6.1 vercel.json

仓库根没有 `vercel.json`。没有它，Vercel 不会把 `/folder/<id>/<itemId>` 这类深链接回退到 `index.html`，刷新或把地址发给别人会 404——而三个视图各有地址是规格的硬要求（`docs/specs/2026-11-12-reviewlab-requirements.md:34`）。

在仓库根写 `vercel.json`，内容照抄（缩进用四格，和仓库里其它 JSON 一致）：

```json
{
    "$schema": "https://openapi.vercel.sh/vercel.json",
    "installCommand": "cd source && npm install",
    "buildCommand": "cd source && npm run build",
    "outputDirectory": "source/client/dist",
    "rewrites": [
        {
            "source": "/(.*)",
            "destination": "/index.html"
        }
    ]
}
```

每一条的理由：

- `installCommand` 和 `buildCommand` 要 `cd source`，因为 `package.json` 在 `source/` 下，不在仓库根。
- `outputDirectory` 是 `source/client/dist`：`source/vite.config.js` 把 Vite 的 root 设成 `client`，没有设 `build.outDir`，所以产物落在 `source/client/dist`。
- `rewrites` 把所有路径回退到 `index.html`，深链接才不会 404。Vercel 在套用 rewrite 之前先查静态文件，所以 `assets/` 里的 js 和 css 仍然照常返回。

`vercel.json` 放在仓库根，和 `README.md`、`ai-use.md`、`source/` 同级。它不在 PDF 第 4 页那张包里（那棵树列的是 `README.md`、`ai-use.md`、`report.pdf`、`contribution-declaration.pdf`、`source/`、`demo_video.mp4`），但那棵树是最低要求而不是白名单；把 `vercel.json` 一起放进压缩包，理由写进 README 的部署一节——没有它，别人照着 README 复现不出同一个部署。

核对：`test -f vercel.json && node -e "JSON.parse(require('fs').readFileSync('vercel.json'))"` 不报错。

### 6.2 压缩包的形状

包名和目录名按 PDF 第 4 页：目录名是 `COMP3421_Project_<GroupID>/`，GroupID 是「each member's name + student ID」。单人项目就是 `Huang_Haoran_24101322D`，和已交的大纲文件 `docs/submissions/Huang_Haoran_24101322D_outline.pdf` 同一个命名。

压缩包内的目录：

```
COMP3421_Project_Huang_Haoran_24101322D/
├──   report.pdf
├──   contribution-declaration.pdf
├──   ai-use.md
├──   README.md
├──   vercel.json
├──   source/
│   ├──   client/
│   ├──   server/
│   ├──   database/      (schema.sql, api.sql, seed.sql, migrations/)
│   ├──   tests/
│   ├──   API.md
│   ├──   TEST-PLAN.md
│   ├──   package.json
│   ├──   package-lock.json
│   ├──   vite.config.js
│   └──   .env.example
└──   demo_video.mp4
```

`source/` 里 PDF 第 4 页只点名了 `client/`、`server/`、`database/`（含 `schema.sql`、`seed.sql`）、`package.json`、`.env.example`。多出来的 `api.sql`、`migrations/`、`tests/`、`API.md`、`TEST-PLAN.md`、`package-lock.json`、`vite.config.js` 都要带上：没有 `api.sql` 和 `policies.sql` 别人装不起来，没有 `tests/` 和 `TEST-PLAN.md` 报告第 8 章没有出处，没有 `package-lock.json` 装出来的版本可能不一样。

`source/server/` 里放的是 `policies.sql`（访问规则），不是另一台服务器。这是 `AGENTS.md` 的目录约定，也是 PDF 第 4 页 `server/` 那一项在课程包里的位置。

核对：`unzip -l COMP3421_Project_Huang_Haoran_24101322D.zip` 的输出里有 `report.pdf`、`contribution-declaration.pdf`、`ai-use.md`、`README.md`、`source/database/schema.sql`、`source/database/seed.sql`、`source/database/api.sql`、`source/server/policies.sql`、`source/package.json`、`source/.env.example`、`demo_video.mp4`。

### 6.3 压缩包里不能有什么

PDF 第 4 页：「Do not include node_modules/, .env files or generated files.」

- **`node_modules/`** — 任何一层都不许有。
- **`.env`** — `source/.env` 现在在本地存在（未跟踪、已忽略）。它**绝不能**进压缩包。
- **生成物** — `source/client/dist/`（2026-11-22 的旧构建）、`.vercel/`、任何 `.tsbuildinfo`、`*.log`。
- **`.git/`** — 仓库根的 `.git` 不进包。
- **`.env.local`、`.env.*.local`** — 同上。
- **文档与草稿** — `AGENTS.md`、`docs/requirements/`（课程的 PDF）、`docs/specs/`、`docs/submissions/`、截图目录 `docs/artifacts/`。

`docs/specs/` 不进包的理由要写清楚：规格是设计过程，不在 PDF 第 4 页那张包里；报告第 3 章引用的实现细节，改由报告正文和附录承载。

打包用排除法，不要用「把要的东西复制过去」，否则漏掉的东西会静静躺在包里：

```
rsync -a --delete \
  --exclude 'node_modules/' \
  --exclude '.env' --exclude '.env.local' \
  --exclude 'dist/' --exclude '.vercel/' \
  --exclude '.git/' \
  --exclude 'AGENTS.md' --exclude 'docs/' \
  --exclude '*.log' \
  ./ COMP3421_Project_Huang_Haoran_24101322D/
```

打包完检查一遍：

```
unzip -l COMP3421_Project_Huang_Haoran_24101322D.zip | grep -E "node_modules|\.env$|dist/|\.git/"
```

这条命令必须没有输出。

### 6.4 提交前的检查清单

按 PDF 第 8 页「Before you submit」那一栏，加上本项目的具体项，逐条打勾：

- [ ] 包名和目录名是 `COMP3421_Project_Huang_Haoran_24101322D`。
- [ ] 压缩包能打开，里面有 `report.pdf`、`contribution-declaration.pdf`、`ai-use.md`、`README.md`、`source/`、`demo_video.mp4`。
- [ ] 包里没有 `node_modules/`、`.env`、`dist/`、`.git/`。
- [ ] `report.pdf` 正文 7 到 10 页，附录另算；十三章齐全。
- [ ] 报告第 10 章写了「没有登录，知道地址的人都能改这棵树」。
- [ ] `contribution-declaration.pdf` 填好并签了名，用的是 PDF 第 10 页的 **Solo Project Statement**；路线勾的是 vibe coding；AI 工具那栏写了工具和用途；「哪些部分是 AI 生成的」那栏填了。
- [ ] 报告第 11 章的百分比和贡献声明上的一致。
- [ ] `ai-use.md` 的第三方表覆盖每一个抄件；每个源文件一行；没有陈旧的数字；抄件文件头齐。
- [ ] `README.md` 覆盖 PDF 第 4 页的八项。
- [ ] `source/TEST-PLAN.md` 没有 `NOT WALKED THROUGH`；项数和 `npm test` 一致。
- [ ] 在一台干净机器上照 README 装起来跑通了（PDF 第 8 页：「Can a stranger install your app from the README and complete the main task without asking you a question?」）。
- [ ] 360px 和桌面各查一遍，界面没有控制台报错（PDF 第 8 页）。
- [ ] `demo_video.mp4` 存在，时长 10 分钟，在本地录的，另有一份备份。
- [ ] 截图有备份（PDF 第 8 页：「Backup demo video and screenshots ready」）。
- [ ] Supabase 项目没有被暂停，部署地址能打开且和提交的是同一份构建。

### 6.5 demo_video.mp4

PDF 第 4 页第 3.3 节和第 8 页对视频有具体要求，这一份也是必交（75% 里的一部分）：

- 10 分钟，录好的，不是现场演示。
- 录的是**交上去这份构建**，不是私有的 demo 版。
- 介绍项目，然后演示应用本身：主要页面、功能、行为。
- 准备种子数据；本项目没有账号，就用种子树和线上那棵树。
- **演示持久化**：刷新、重新打开，应用还在。
- 本地录，不要从云上录；同时留一份备份。
- 不做现场写代码。可以有简短的代码讲解。
- 单人项目由本人出镜和讲解。

### 6.6 贡献声明

PDF 第 4 页：「Every group submits contribution-declaration.pdf: pairs sign the joint statement; a solo student signs only the Solo Project Statement.」PDF 第 10 页给了模板和可下载的 Word 版。

单人项目用 **Solo Project Statement**：填姓名、学号、角色、日期、签名；路线勾 vibe coding；AI 工具那栏写工具和用途；「哪些部分是 AI 生成的」那栏写清楚。

签名那部分由学生自己签，本文不代写。

---

## 7. 访问规则的授权修正

### 7.1 问题

PostgreSQL 给新函数默认授 `PUBLIC` 的 EXECUTE 权限。`source/server/policies.sql` 只给 `anon` 授了执行权（第 `:72-92` 行），并且只 revoke 了 `api_fail` 的 PUBLIC 权限（`:99`）。那 17 个函数——14 个端点加 3 个校验 helper——的 PUBLIC 默认权限还在。

后果：`authenticated` 角色（以及任何别的角色）也能执行这些函数。函数全是 `security definer` 并钉住了 `search_path`（`source/database/api.sql:109-110` 等十八处），执行时以属主身份跑，绕开行级安全。所以这不是「多一个能调用的角色」，是「多一条绕过表的门」。

`source/TEST-PLAN.md:272` 那行写的「The `anon` role may call the fourteen endpoints and the three helpers, and nothing else」在授权层面现在不成立。

### 7.2 要加的语句

在 `source/server/policies.sql` 里，第 `:92` 行（helper 的 grant 之后）和第 `:94` 行那段 `api_fail` 注释之前，插入下面这 17 行：

```sql
-- The functions of the API are given to the anon role and to nobody else.
-- PostgreSQL gives every new function the EXECUTE privilege to PUBLIC, so
-- every role, the authenticated one among them, could call these functions.
-- They run as their owner and they ignore row level security, so the
-- default privilege is revoked here.
revoke execute on function api_get_root() from public;
revoke execute on function api_list_level(uuid) from public;
revoke execute on function api_get_card(uuid) from public;
revoke execute on function api_list_tree() from public;
revoke execute on function api_delete_impact(uuid) from public;
revoke execute on function api_create_folder(uuid, text) from public;
revoke execute on function api_rename_folder(uuid, text) from public;
revoke execute on function api_delete_folder(uuid) from public;
revoke execute on function api_create_card(uuid) from public;
revoke execute on function api_rename_card(uuid, text) from public;
revoke execute on function api_update_card_body(uuid, text) from public;
revoke execute on function api_set_mastery(uuid, text) from public;
revoke execute on function api_set_favorite(uuid, boolean) from public;
revoke execute on function api_delete_card(uuid) from public;
revoke execute on function api_check_text(text, text) from public;
revoke execute on function api_check_body(text) from public;
revoke execute on function api_check_mastery(text) from public;
```

参数类型必须和 `source/database/api.sql` 里的定义对得上，签名写错不报错，只是什么也没 revoke。上面这份是照 `source/database/api.sql` 的定义抄的。

`api_fail` 不在列表里，因为第 `:99` 行已经 revoke 了它的 PUBLIC 权限。

几点要留意：

- **不影响 `anon`。** `anon` 的执行权来自第 `:72-92` 行的显式 grant，和 PUBLIC 是两条独立的权限记录，revoke PUBLIC 不会带走它。
- **不影响属主。** 函数属主（Supabase 上的 `postgres`）始终能执行。
- **`service_role` 要单独看一眼。** 它在 Supabase 上可能靠 PUBLIC 或默认权限拿到执行权。 revoke 之后如果它没有执行权，而有任何管理工具要用 service role 调这些函数，就补一行 `grant execute on function <名字>(<参数>) to service_role;`。本项目的前端只用 publishable key，不用 service role，所以一般不需要这一行——但要在活库上验过再定。
- **文件要能重复跑。** revoke 是幂等的，`source/server/policies.sql` 现在的设计就是可以跑两次。
- **顺序不变。** 这 17 行仍然要求 `source/database/api.sql` 先跑过。文件头 `:10-11` 已经写了这个理由，不用改。

### 7.3 改完怎么验

改完 `source/server/policies.sql`，在 Supabase SQL 编辑器里按 `schema.sql` → `api.sql` → `policies.sql` 的顺序重跑（`policies.sql` 可以重复跑），然后查：

```sql
select p.proname,
       has_function_privilege('anon', p.oid, 'EXECUTE')         as anon_can,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can,
       has_function_privilege('service_role', p.oid, 'EXECUTE')  as service_can
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname like 'api\_%'
order by 1;
```

期望的结果：

- 17 个函数（14 个端点加 3 个校验 helper）：`anon_can` 是 `t`，`authenticated_can` 是 `f`。
- `api_fail`：三列都是 `f`（`:97-99` 已经 revoke 过）。
- `service_can`：本项目用不到，保持 `f` 就行；如果某个管理工具要用，补 grant 之后是 `t`。

再跑一遍第 7 节的 28 行访问规则检查（`source/TEST-PLAN.md:244-273`）：14 个端点用 publishable key 各调一次都要 200，直接读表和直接写表都要 403。第 7.27 行改成记录这次授权核对的结果。

如果 `authenticated_can` 还是 `t`，说明那个角色上另有显式 grant，把 grant 找出来再 revoke 一次。

### 7.4 验收方式

- `source/server/policies.sql` 里有 17 行 `revoke execute on function ... from public;`。
- 活库上 `has_function_privilege('authenticated', ..., 'EXECUTE')` 对所有 `api_*` 函数都是 `f`。
- 14 个端点用 publishable key 仍然全部 200。
- 直接读表、写表仍然 403。
- `source/TEST-PLAN.md` 的 7.27 行记录了核对结果。
- 报告第 10 章的已知限制第一条，重写时用词不要和这一节矛盾：授权收紧之后，仍然是「没有登录，谁知道地址都能改这棵树」——因为 `anon` 有执行权，而 `anon` 就是所有匿名访客。

---

## 8. 给老师和 tutor 的范围变更说明

### 8.1 这件事要做

已交的大纲（2026-10-24）和现在的实现差得不止一处。PDF 第 4 页第 3.1 节写「If the scope changes substantially, email the instructor and your TA.」PDF 第 8 页的 FAQ 也写「Can we change the topic after Week 8? Yes. Email the instructor and TA; a major change may need a short updated outline.」

`docs/specs/2026-11-12-reviewlab-requirements.md:156` 已经记了一句「已交大纲里写的是无构建步骤的原生 HTML。现在改为 React。若老师或 tutor 认为这是范围变化，发邮件说明。」这个待办到今天还没有做过。

范围变化确实大。已交的大纲（`docs/submissions/Huang_Haoran_24101322D_outline.html`）里写的是：

| 大纲写的 | 现在的实现 |
|---|---|
| 题目 RecallLab | 题目 ReviewLab |
| 前端：Vanilla HTML, CSS and ES modules，无构建步骤，无框架 | React 19 + Vite，有构建步骤 |
| 后端：Node.js 和 Express，REST over JSON | 没有独立服务器。业务逻辑和访问规则在 Supabase Postgres 的 SQL 函数里，浏览器经 PostgREST 调函数 |
| 数据：PostgreSQL via `pg` driver，一张邻接表 | Supabase Postgres，两张表（`folders`、`cards`），卡片多一个 `favorite` 布尔字段 |
| 部署：Vercel serverless function + Supabase Postgres | Vercel 静态构建 + Supabase Postgres，`vercel.json` 做深链接回退 |
| 摘要里的交互：长按 450 毫秒拉出浮动窗口、拖拽换卡带速度、卡片之间移动、拖拽重排同级、后退键向上退一层 | 卡片之间不移动；同级不重排；没有浮动窗口；禅模式有独立的地址和退出方式 |
| 名字 RecallLab — A Spatial Recall Reader | 名字和定位都改了 |

邮件要写给两个人：**Prof. Lei Yang**（`ray.yang@polyu.edu.hk`，PDF 第 1 页和第 8 页都有）和**本组的 tutorial TA**。TA 的邮箱在课程大纲或 Canvas 上，PDF 第 8 页只说「Your tutorial TA (see course outline / Canvas)」，不在 PDF 里。自己去 Canvas 查，不要抄 PDF 里没有的地址。

### 8.2 邮件怎么写

主题行：`COMP3421 final project — scope change since the outline (Huang Haoran, 24101322D)`

正文六段，每段一个要点，不要写成道歉，写成决定和理由：

1. **一句话说明来意。** 大纲是 2026-10-24 交的，实现改了不少，按课程要求说明一下。
2. **技术栈的变化。** 前端从原生 HTML/CSS/ES 模块改成 React + Vite；后端从 Node/Express 改成 Supabase Postgres 的 SQL 函数，浏览器经 PostgREST 调它们。理由：课程要求业务逻辑和访问规则有学生能解释的实现，SQL 函数让校验和授权集中在数据库里，任何客户端都绕不过去；React 让三个视图各自有地址、状态和路由这件事可做。**说明这是范围变化，不隐瞒。**
3. **数据模型的变化。** 一张邻接表变成两张表（`folders`、`cards`），卡片多一个 `favorite` 布尔字段。理由：卡片和文件夹的字段不同，分表之后约束和索引能各自收紧；树用 `parent_id` 自引用，深度不限。
4. **题目和定位。** 题目从 RecallLab 改成 ReviewLab，产品重心从「空间化阅读器」改成「按文件树复习卡片」。理由：实现下来，复习和掌握状态才是主轴，浏览是入口。
5. **砍掉的功能和为什么。** 卡片之间移动、同级重排、长按拉出浮动窗口——这三项砍掉，因为它们各自要一套拖拽与树的交互，和「每层只处理当前层」的规则冲突；先做扎实核心。
6. **现状和附件。** 三个视图（普通视图、禅模式、统计）各有地址并可深链接；两条完整的增删改查（文件夹一条、卡片一条）；数据在 Supabase，读写跨刷新保留；已部署到 `<地址>`；测试计划在 `source/TEST-PLAN.md`，已按当前界面重跑。附件放报告和 README 的链接。

结尾一句：请老师或 tutor 确认这是否算范围变化、是否需要补一份更新的大纲。

### 8.3 报告里记一笔

报告第 2 章（摘要与引言）末尾加一小段 **Scope Change**，写清：已交的大纲是 2026-10-24 交的；实现改了前端栈、后端形态、数据模型、题目和若干功能；已经按课程要求发邮件给任课老师和 tutorial TA；**发信日期写实际日期**，格式 `YYYY-MM-DD`。

这一段要能回答 PDF 第 6 页「choices justified」的追问：每个变化都有一句理由，读者不必去翻邮件。

不要写「技术上没有问题所以不算范围变化」这种话。规模变了就是变了，发邮件是程序，措辞不影响事实。

核对：报告里能 grep 到 `Scope Change` 和一个 `YYYY-MM-DD` 形式的日期。

---

## 9. 验收清单

逐条打勾。全部打勾才算这一轮做完。

**README**

- [ ] 仓库根有 `README.md`，与 `ai-use.md`、`source/` 同级。
- [ ] 十节齐全：`Prerequisites`、`Install`、`Environment Variables`、`Database Setup`、`Run`、`Test Accounts`、`Deployment URL`、`Known Limitations`、`Project Structure`、`Third-Party Components and Licences`。
- [ ] 数据库准备写了四步，`policies.sql` 排在 `api.sql` 后面，并说明为什么。
- [ ] 说了没有账号，给了替代办法，种子内容写清楚了。
- [ ] 部署地址是可点击的线上地址，写明部署方式和运维提醒。
- [ ] 已知限制至少五条，含「没有登录、共享的树」和「360px 起」。
- [ ] 第三方表覆盖每一个抄件和每一个依赖，Commons Clause 那句照抄。

**report.pdf**

- [ ] 仓库根有 `report.pdf`。
- [ ] 十三章齐全，顺序和第 3.1 节的表一致。
- [ ] 正文 7 到 10 页，附录另算。
- [ ] ERD 来自 `source/database/schema.sql`，端点表来自 `source/API.md:112-127`，两处和源码一致。
- [ ] 有架构图、组件职责表、界面截图、响应式证据。
- [ ] 已知限制至少五条，第一条是「没有登录，知道地址的人都能改这棵树」。
- [ ] 有个人贡献章，百分比和贡献声明一致。
- [ ] 有参考文献和附录（用户手册、AI 使用、第三方资产）。
- [ ] 声明 vibe coding，和 `ai-use.md` 一致。

**ai-use.md**

- [ ] 第三方表多出七行，Branched Menu 那行补了 `.css`。
- [ ] 每个 `source/client/src` 下的源文件在按工具分的表里都有一行。
- [ ] `thirteen`、`seventeen`、`36 checks`、`picture was not looked at` 搜不到。
- [ ] 五个抄件文件头补齐，`grep David Haz` 在每个文件头都命中。
- [ ] 写了工具与版本；编码路线仍是 vibe coding。

**TEST-PLAN.md**

- [ ] 状态行是重跑当天的日期。
- [ ] 六类章节没有 `NOT WALKED THROUGH`。
- [ ] 5.4 的十一行改写完，3.18 那行删掉了。
- [ ] 开头有执行人、日期、浏览器、视口、构建号、数据库的证据说明。
- [ ] 第 9 节的头号等于 `grep -c "check('" source/tests/cases.mjs`。
- [ ] 已知限制和报告第 10 章一致。

**部署与压缩包**

- [ ] 仓库根有 `vercel.json`，JSON 能解析，rewrite 指向 `/index.html`。
- [ ] 线上深链接刷新不 404。
- [ ] 压缩包目录名是 `COMP3421_Project_Huang_Haoran_24101322D`。
- [ ] 包里没有 `node_modules/`、`.env`、`dist/`、`.git/`、`.vercel/`。
- [ ] `demo_video.mp4` 在包里，10 分钟，有备份。
- [ ] `contribution-declaration.pdf` 在包里，签了名，用的是 Solo Project Statement。

**授权**

- [ ] `source/server/policies.sql` 有 17 行 `revoke ... from public`。
- [ ] 活库上 `authenticated` 对所有 `api_*` 函数都没有 EXECUTE。
- [ ] 14 个端点用 publishable key 仍然全部 200，直接读写表仍然 403。

**范围变更**

- [ ] 邮件发给了任课老师和本组 tutorial TA，主题行和六段内容齐。
- [ ] 报告第 2 章有 Scope Change 一段，写了实际发信日期。

---

## 与既有规格的冲突

这一节记下本文的规定和仓库现状、既有规格之间已经对不上的地方。实现者按本文改。

| # | 既有规格或现状的原文 | 冲突在哪 | 按哪个来 |
|---|---|---|---|
| 1 | `source/TEST-PLAN.md:119` 写统计清单点一条进禅模式 `/zen/<folderId>/<itemId>` | D6 和 `docs/specs/2026-11-21-reviewlab-file-overview-spec.md:377`、`:490` 写的是进普通视图 `/folder/<folderId>/<itemId>` | 改 TEST-PLAN 那行（5.4） |
| 2 | `source/TEST-PLAN.md:122` 测捏合缩放 | D2 删掉全景弧形与双指缩放，这行永远跑不过 | 删掉这行（5.5） |
| 3 | `source/TEST-PLAN.md:194` 写收藏按钮是只读占位 | D3 要求收藏过滤真正实现；`source/client/src/views/FileView.jsx:1235-1236` 现在也传的是 `filterActive={false}` 和空回调 | 实现 D3，然后按定稿改这行（5.4） |
| 4 | `source/TEST-PLAN.md:315` 写「48 checks」 | `source/tests/cases.mjs` 现在有 49 条检查（多了 E.1 `:454`） | 换成重跑当天的实际数（5.6） |
| 5 | `source/TEST-PLAN.md:272` 写「anon 可以调十四个端点和三个 helper，别的都不行」 | 授权层面不成立：PostgreSQL 默认给 PUBLIC 执行权，文件只 revoke 了 `api_fail` | 按第 7 节 revoke 之后，这行才成立，重跑时记下核对结果 |
| 6 | `source/TEST-PLAN.md:3` 说普通视图是三列 | 左列的子文件夹换成了文件树面板（`docs/specs/2026-11-30-reviewlab-file-view-adjustments.md:23-33`） | 改状态行（5.1） |
| 7 | `source/API.md` 第 6 节的「Fresh database」只列 `schema.sql`、`api.sql`、`seed.sql` | 漏了 `source/server/policies.sql`，照着做拿不到 grant | README 写四步（2.3），`source/API.md` 第 6 节补第三步 |
| 8 | `source/client/src/views.css:184-296` 是一段 `2026-11-27 Moss prototype` 令牌块 | D4 定视觉以 `docs/specs/2026-11-25-reviewlab-warm-paper-spec.md` 的暖纸令牌为准。它覆盖了暖纸块（`:15-58`）的同名令牌 | 删 Moss 块。但**不能整段删**：有 25 个令牌只在 Moss 块里定义（`--rl-brand`、`--rl-surface-subtle`、`--rl-success`、`--rl-warning`、`--rl-font-sans`、`--rl-radius-*`、`--rl-z-*`、`--rl-ink-soft`、`--rl-accent-soft`、`--rl-line-strong`、`--rl-danger-soft`、`--rl-success-soft`、`--rl-warning-soft`、`--rl-focus-ring`、`--rl-shadow-popover`、`--rl-shadow-dialog`），而它们被 1 到 8 个文件在用。做法：把暖纸块缺的令牌补齐（按暖纸的墨色与纸色配一套值），再删 Moss 块；被删掉的每个 CSS 文件按 4.2 补一行 `ai-use.md` |
| 9 | `docs/specs/2026-11-12-reviewlab-requirements.md:156` 只记了「原生 HTML 改 React」这一条范围变化 | 已交大纲还承诺了 Express 后端、单张邻接表、长按浮动窗口、卡片之间移动、同级重排，以及 RecallLab 这个题目 | 按第 8 节写邮件和报告里的 Scope Change，把六项差异都写上 |
| 10 | `docs/specs/2026-11-21-reviewlab-implementation-contracts.md:380` 要求每个抄件都有许可声明 | 五个文件没有头 | 按 4.4 补齐 |
| 11 | `ai-use.md:207-237` 的验证记录停在 2026-11-21/22 | 2026-11-30 又做了浏览器核对，视觉已复查 | 按 4.3 改写，不要写「没看过」 |
| 12 | `docs/specs/2026-11-21-reviewlab-file-overview-spec.md:413-422` 的 P4「收藏栏的过滤语义」标着待设计 | D3 要求收藏过滤真正实现，语义必须定稿并写进规格 | 实现者定稿后补一份规格修订；本文 4.4 与 5.4 的相关行跟着改 |

---

## 不做的事

- **不写报告正文。** 本文只规定报告必须包含什么、从仓库哪里取材。分析、结论、措辞由学生自己写。
- **不代写 README 正文。** 只规定章节结构和每节必须回答的问题。
- **不替学生写贡献声明的签署部分。** 第 6.6 节规定它必须有什么、勾哪一项；签名和日期由学生自己签。
- **不写 `demo_video.mp4` 的脚本或分镜。** 第 6.5 节只抄课程对视频的要求。
- **不引入 CI。** 仓库里不加流水线、不加自动发布。本次交付靠 `source/TEST-PLAN.md` 的手工走查加 `npm test`。
- **不改产品功能。** 第 5 节提到的 D1、D2、D3、D6 是已经定下的产品决定，由实现者落地；本文只规定落地之后测试文件和报告怎么跟着改。
- **不改界面代码和 SQL。** 本文是规格文档，实现者按第 7 节改 `source/server/policies.sql` 时才动 SQL，且只加 revoke 语句。
- **不写新的大纲。** PDF 第 8 页说大纲分数按已交的那份算。要不要补一份更新的大纲，等老师的回信；本文只规定先发邮件。
- **不建新目录。** 截图目录 `docs/artifacts/` 已经在 `.gitignore` 的 `docs/*` 规则覆盖范围内，不需要改 `.gitignore`。
