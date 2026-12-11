# design-system.md · claude-clay 视觉规范

## 1 角色 → 令牌（只写令牌名，值在 style.css `:root`）

| 角色 | 令牌 | 说明 |
|---|---|---|
| 引号巨字 | `--fs-18-52` | 200px，N09 引号 `.qmark` / `.qmark2` |
| 封面主标 | `--fs-10` | 108px，N01/N04/N05 的 `.title`（母版分区覆盖共享默认）；N06 手机叠放走 `--fs-9-3`（竖向预算受限） |
| 内页标题 | `--fs-9-3` | 100.4px，共享 `.title` 的默认档 |
| 金句 | `--fs-9-3` | N09 `.quote` / N54 `.endquote` / N56 `.thanks` 三处统一到此档 |
| 数据巨号 | `--fs-7-78` / `--fs-6-67` | 84 / 72px，N44 数据大数字 `.big`、`.bignum`（各仅 1 处使用）。N30 主标 2026-12-07 已收至密集页档 `--fs-5-93`（64px），不用 84px 档 |
| 密集内容页标题 | `--fs-5-93` | 64px，22 张密集页的 `.title`（原 `nNN-x10/x11` helper 已收编为母版分区规则） |
| 中号数据 | `--fs-5-19` / `--fs-4-81` | 56.1 / 51.9px，`.total` / `.pp` / `.rrange` / 卡片 `.big` |
| 卡片标题 / 次标题 / 名称 | `--fs-3-52` | 38px，`.t` / `.cw` / `.g-cn` / `.r-name` / `.name` / `.bmain` / `.n-t` / `.rmain` / `.p-title`；2026-12-08 两档旧次标题/名称档已下线并入本档 |
| 副题 / 引导句 | `--fs-2-78` | 30px，`.sub` / `.quote-sub`；**body 红线**：`.body-p` 必须恰为此档 |
| 条目标题 | `--fs-2-41` | 26px，`.t` |
| 条目说明 / 角标 / 胶囊 | `--fs-2-04` | 22px，全库用量第一档（112 处）；2026-12-08 N38 角标/胶囊/计数原 10px 档已下线并入本档 |
| 标签 / 小字 / 图注 | `--fs-1-85` / `--fs-1-48` | 20 / 16px，`.no` / `small` / `.ph-img__label` |

档位全集见 style.css `:root`（值即名，**关闭集 14 档**，逐档带 px 与归属注释）。**关闭判据：相邻档差 ≥0.3cqw**，同语义角色合并为一档，代表档取该角色消费最多的原档；改档只改 `:root` 一行，不在母版写裸 cqw。已下线令牌 `--fs-6-3`（无使用方）、`--fs-0-93` / `--fs-3-15` / `--fs-3-89`（2026-12-08 并入 `--fs-2-04` / `--fs-3-52`），不得复用。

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

`brand-logo` → `sys-brand-logo`（眼眉左 logo 方块，实测 55/55）；
`brand-name` → `sys-brand-name`（眼眉右——tech-blue 的期号位在 clay 由品牌名替代，这是 clay 的眼眉布局差异）；
`footer-id` → `sys-footer-id`（页脚左署名，render 注入）；
`page-no` → `sys-page-no`（页脚右，render 机械生成，封面 nn=01 隐藏）。
节点内只准纯文本，不嵌子元素。

**`issue` 槽本风格未启用**：白名单含 `issue` 仅为共享契约兼容——clay 母版零使用、plan 不填。`footer-id` 在位（55/55、render 注入链路完好）；眼眉 `.t`（节名）是 clay 身份件（槽 `nNN-section`），不是 issue 槽——眼眉 = logo 方块 + 品牌名（槽 `sys-brand-name`）+ rule + 节名（右侧；原眼眉序号 `nNN-eyeno` 槽 2026-12-11 清退）。

**进度节奏条（progress）的 render 同步机制**：每页 `.progress i` 上的静态 `--p:NN%` 只是画廊期的演示占位；render 出图时由 `injectProgressBar` 按页序重算 `round(nn/total×100)`，与页码同口径、单一真源（母版无 `.progress` 时自然 no-op）。模板内不写 render 能算的机械量，此段登记机制防止再误判为"假进度线"。注意区分：`data-sys="progress"` 是另一机制（清单勾选进度 `done/total`，clay 母版不使用）。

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
- 标题档已对齐 house 档：封面 10cqw（`--fs-10`）、内页共享 `.title` 9.3cqw（`--fs-9-3`）、金句三处统一 9.3cqw（`--fs-9-3`）、密集内容页 64px（`--fs-5-93`，母版分区规则覆盖）。
- 源库未定义令牌已全部归一：`--shot-radius`(20px)→`--radius-1-85`、`--radius-sm`(8px)→`--radius-0-74`、`--radius-lg`(18px)→`--radius-1-67`、`--blue`→`--gold`（陶土库的留意蓝别名）、`.note-block` 的 `--violet-soft`→`--clay-soft`。

## 10 跨文档（不在本文件复述）

本文件只写视觉规范；下列三条是母版之外的页级路径，写法与判据在共享契约里，此处只留指针：

- **自由组合页**（多块拼一页、`layout` 写 `custom/composed-*`、密度申报与三禁目检）→ `references/COMPOSED-MODE.md`。
- **即兴补空**（母版能套、版式没问题，但某处留白或空框难看：抄整页骨架、空处插现成组件、以 custom 页出图）→ `references/IMPROVISATION.md`。
- **自绘图形**（写图形 HTML → `script/figure.mjs` 出 PNG → 当普通图填槽）→ `references/FIGURE-GUIDE.md`；本文件 §7 的字号与 px 档规则对自绘图形仍然有效。
