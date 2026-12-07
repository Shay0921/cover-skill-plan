# design-system.md · claude-clay 视觉规范

## 1 角色 → 令牌（只写令牌名，值在 style.css `:root`）

| 角色 | 令牌 | 说明 |
|---|---|---|
| 引号巨字 | `--fs-18-52` | 200px，N09 引号 `.qmark` / `.qmark2` |
| 封面主标 | `--fs-10` | 108px，N01/N04/N05 的 `.title`（母版分区覆盖共享默认）；N06 手机叠放走 `--fs-9-3`（竖向预算受限，2026-12-02 拍板） |
| 内页标题 | `--fs-9-3` | 100.4px，共享 `.title` 的默认档 |
| 金句 | `--fs-9-3` | N09 `.quote` / N54 `.endquote` / N56 `.thanks` 三处统一到此档（Q3 定版，2026-12-04） |
| 数据巨号 | `--fs-7-78` / `--fs-6-67` | 84 / 72px，N44 数据大数字 `.big`、`.bignum` |
| 密集内容页标题 | `--fs-5-93` | 64px，22 张密集页的 `.title`（原 `nNN-x10/x11` helper 已收编为母版分区规则） |
| 中号数据 | `--fs-5-19` / `--fs-4-81` | 56.1 / 51.9px，`.total` / `.pp` / `.rrange` / 卡片 `.big` |
| 次标题 | `--fs-3-89` | 42px，`.n-t` / `.rmain` / `.p-title` |
| 卡片标题 | `--fs-3-52` / `--fs-3-15` | 38 / 34px，`.t` / `.cw` / `.name` / `.bmain` |
| 副题 / 引导句 | `--fs-2-78` | 30px，`.sub` / `.quote-sub`；**body 红线**：`.body-p` 必须恰为此档 |
| 条目标题 | `--fs-2-41` | 26px，`.t` |
| 条目说明 | `--fs-2-04` | 22px，全库用量第一档（108 处） |
| 标签 / 小字 / 图注 | `--fs-1-67` / `--fs-1-3` | 18 / 14px，`.no` / `small` / `.ph-img__label` |
| 角标 / 胶囊 | `--fs-0-93` | 10px，`.pill` / `.cnt` / `.s` |

档位全集见 style.css `:root`（值即名，**关闭集 17 档**，逐档带 px 与归属注释）。**关闭判据：相邻档差 ≥0.3cqw**，同语义角色合并为一档，代表档取该角色消费最多的原档；改档只改 `:root` 一行，不在母版写裸 cqw。`--fs-6-3` 已随 N72 删除下线（2026-12-02，无使用方）。2026-12-04 L1-C：44 档收敛为 17 档，被并档位移 ≤0.19cqw（≤2px）。

## 2 颜色

暖米纸底 `--bg`、卡白 `--card`、卡边 `--card-line`、近黑墨 `--ink`、正文 `--body`；
陶土 `--clay` 是**唯一强调色**，深一档 `--clay-deep`、淡底 `--clay-soft` 只作同一强调的层级；
绿 `--green` / 蓝 `--gold` 仅用于语义徽章（达成 / 留意），不得当第二强调色。
全部色值只在 `style.css :root` 的 `--c-*` 令牌；语义变量引用令牌，不写字面量。

## 3 间距 / 圆角 / 行高 / 字距

- 数值 `--space-*`（**通用数值档，不限于间距**：含线宽、几何尺寸、间距，绝大多数跨类使用）、圆角 `--radius-*`：值即名，1cqw = 10.8px。
- 行高 `--lh-*` 为倍数；字距 `--ls-N` = N/100 em，`--ls-nN` = 负字距。
- 画布根 `padding:0; gap:0`，边距下沉到 `.cc-inner` 的 px padding；容器自身禁用 cqw。

## 4 字体

本机字体栈、零 CDN、零随包字体：serif 宋体 / SimSun；sans 苹方 / 微软雅黑；mono SF Mono / Consolas 排在 CJK 前。
加粗一律 `700`，不写 600/900；`font-weight:400` 仅用于覆盖 `<b>` 等默认粗体。

## 5 系统槽（每页四处，恰好各一次）

`brand-logo` → `sys-brand-logo`（眼眉左 logo 方块，L1-F 补齐，实测 58/58）；
`brand-name` → `sys-brand-name`（眼眉右——tech-blue 的期号位在 clay 由品牌名替代，这是 clay 的眼眉布局差异）；
`footer-id` → `sys-footer-id`（页脚左署名，render 注入）；
`page-no` → `sys-page-no`（页脚右，render 机械生成，封面 nn=01 隐藏）。
节点内只准纯文本，不嵌子元素。

**已删（2026-12-02）**：只有 `issue`（tech-blue 眼眉右的期号系统槽）——拍板删除后未替代，白名单虽仍含 `issue` 但 clay 母版零使用、plan 不填、`meta.brand.footer` 不再使用。**`footer-id` 从未删除**（58/58 在位、render 注入链路完好，本文件旧稿"footer-id 已删"是笔误，2026-12-07 L2 更正）；眼眉 `.no`（序号）/ `.t`（节名）是 clay 身份件（槽 `nNN-eyeno` / `nNN-section`），不是被删的 issue 槽——旧稿"眼眉只留品牌区 + rule + .right"同样失实，现眼眉 = logo 方块 + 序号 + 节名 + rule + 品牌名（右侧）。

**进度节奏条（progress）的 render 同步机制**：每页 `.progress i` 上的静态 `--p:NN%` 只是画廊期的演示占位；render 出图时由 `injectProgressBar` 按页序重算 `round(nn/total×100)`，与页码同口径、单一真源（母版无 `.progress` 时自然 no-op）。模板内不写 render 能算的机械量，此段登记机制防止后人再误判为"假进度线"——改版方案 §2 已撤回该 v1 判断。注意区分：`data-sys="progress"` 是另一机制（清单勾选进度 `done/total`，clay 母版不使用）。

## 6 图槽与手机

容器 `.ph-img` + `data-fit` + 唯一 `img[data-slot="image"]`；占位 1×1 PNG；
比例写在 img 的 `data-ratio`;填图后 render 补 `data-filled`，CSS 隐藏 `.ph-img__label`。填充型（满幅出血）不写比例。
源 `.ph-img[data-img]` / `--img` 背景通道已删除——图片只有替换 src 一条通道。
手机页 `N06` 用 `frame-img` 装饰槽（不标 layer），内屏容器 `.pm-screen` 圆角裁切，框图由 render 从 `styles/assets/iphone-frame.png` 单源内嵌。

## 7 富文本 / SVG / 编辑器

plan 字段值只允许 `span.hl`、`span.hl-line`、`br`、`strong`；源页里的 `.v`/`.lite` 等强调已拆成独立文字图层，不塞进字段值。
SVG `<text>` 用 px 档（图形画布无 container，cqw 不可用），改字号后复核文字与容器边界；SVG 文字不进全量字号扫描，人审负责。
全部可改文字叶子标 `data-layer` + `data-label` + `data-editable="text"`；组合容器标 `data-group`；装饰不标 layer（页码除外）。

## 8 字号豁免清单

占位标签 `.ph-img__label`、进度条变量 `--p`、画廊 chrome 的 px 字号不属于母版字号档；
图形页 SVG 的 px 档按图形密度另定，见 §7。

## 9 本风格与源库的差异（诚实登记）

- 保留陶土色板、构图、图槽比例与手机壳尺寸；去掉 Google Fonts，改本机字体栈。
- 标题档已对齐 house 档：封面 10cqw（`--fs-10`）、内页共享 `.title` 9.3cqw（`--fs-9-3`）、金句三处统一 9.3cqw（`--fs-9-3`，Q3 定版）、密集内容页 64px（`--fs-5-93`，母版分区规则覆盖）。
- 源库未定义令牌已全部归一：`--shot-radius`(20px)→`--radius-1-85`、`--radius-sm`(8px)→`--radius-0-74`、`--radius-lg`(18px)→`--radius-1-67`、`--blue`→`--gold`（陶土库的留意蓝别名）、`.note-block` 的 `--violet-soft`→`--clay-soft`。
- **第二轮目检修改（2026-12-02，全母版交付返工）**：
  - N03 对话气泡封面整卡删除（母版总数 70 → 69，封面组 5 → 4 张）。
  - N04 通知卡 3 张写死 → `notifs[]` repeat ×3-4（条目 a/n/t/h/b/d，b 可省）；末条自动为钩子卡（陶土描边，CSS nth-child 分层）。
  - N05 对话窗 chrome 改 mac 红绿灯（红/黄/绿三圆点），删除假地址栏文字 `avaraui.com / chat`（N34 install 同步删）。
  - N07 目录重构：删 toc-note 收尾注；删两条写死 hot 行；行改 `items[]` repeat ×6-9（条目 t/d/n/v + hot 标记，`" hot"` 即高亮）；行高弹性均分（flex:1），末行无下划线。
  - N08 定义页：删两枚陶土箭头槽（n08-txt-e/f）；图槽 2:1 → 3:2（限宽 76% 居中）；导语/步骤/图/指标的上下间距整体放宽。
  - **标题空隙修复（风格级）**：title/sub 块内 `</span>` 与 `<span>` 之间的换行会被 HTML 塌缩成可见空格（高亮词前空格的根因），58 处边界已并接，脚本沉淀 `script/join-title-spans.mjs`。
- **第三轮目检修改（2026-12-02 深夜，v3 交付）**：
  - N08：箭头复原（sunit 包裹 repeat 单元，display:contents + 末单元箭头隐藏，卡间陶土箭头自动跟随 2-4 卡）。
  - N09：副题 26→30px（fs-2-78）、出处行 19→22px（fs-2-04）；主标题**当时** 84px 为 `--fs-7-78`（金句档）不动——7.78cqw 即 84px house 档，非独立新档（1cqw=10.8px，令牌名即值）。**⚠️ 2026-12-04 L1-C 已按 Q3 将该句统一为 `--fs-9-3`（100.4px）**，`--fs-7-78` 与金句解绑，现仅 N44 数据大数字 `.big` 使用；此处保留 v3 原始记录，勿据其判断现状。
  - N11：重构为参考 A11 的三行同列交错网格——mrow/maxis 改 flex 定宽格（184px），mpair display:contents 包裹（上排 pair=[卡,空位]×3 隐末空位，下排 pair=[空位,卡]×2 + 静态第 5 格）；轴 5 节点（items×4 + 写死空心 next）；上排末卡文字自动转灰（=未到）。曾因替换多带一个 </div> 导致 cc-inner 提前闭合、页脚落错容器——区块级模板替换后必须核对 div 配平。
  - N14：清单 3-8 行 → 4-5 行，list-card flex:1 + trow flex:1 弹性均分，align 由 baseline 改 center。
  - N15：items 固定 3 条、shots 固定 6 格（2 列×3 行），左右各 3 行一一对位；cap-row 整块删除（n15-txt-c/d 槽位同步移除）。
  - N29：图槽 2:1 → 3:2（data-ratio + CSS + 预裁件三处同步），seg-head 间距收紧（3-15→2-59）；说明头图槽行去歧义（4 图各一键，非 ×4 每键）。
  - 新工具：`script/measure.mjs`（headless 几何体检：画布溢出/页脚重叠/横向滚动/行数间距，零图片配额，可全量回归）。
  - **遗留（既有缺陷，v1/v2 已存在）**：9 页内容超高把页脚顶出画布——N34（-266px 最重）、N28（-150px）、N32（-91px）、N43（-56px）、N39（-33px）、N55（-20px）、N38（-19px）、N17（-12px）、N50（-10px），待单独返工。（N21 -1px 已随 2026-12-03 母版删减一并移除）

## 10 跨文档（不在本文件复述）

本文件只写视觉规范；下列三条是母版之外的页级路径，写法与判据在共享契约里，此处只留指针：

- **自由组合页**（多块拼一页、`layout` 写 `custom/composed-*`、密度申报与三禁目检）→ `references/COMPOSED-MODE.md`。
- **即兴补空**（母版能套、版式没问题，但某处留白或空框难看：抄整页骨架、空处插现成组件、以 custom 页出图）→ `references/IMPROVISATION.md`。
- **自绘图形**（写图形 HTML → `script/figure.mjs` 出 PNG → 当普通图填槽）→ `references/FIGURE-GUIDE.md`；本文件 §7 的字号与 px 档规则对自绘图形仍然有效。
