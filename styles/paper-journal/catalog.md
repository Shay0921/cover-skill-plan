# paper-journal · catalog.md（选型牌桌）

> **职责**：固定母版按统一九组语义编排。每栏只写选型语义、条数量级、图槽形态与可选槽；精确字数、单槽上限与 repeat 硬区间只读 `templates.html` 的母版说明头。`可以变` 中的条数是选型量级，不是第二份机器契约。
>
> **机器真源**：标题后反引号内是 `layout` slug，与 `templates.html` 的 `data-layout` 一一对应；改名必须两侧同步，冲突时以 templates 为准。
>
> **主题身份**：暖纸底、墨色正文、陶土红唯一强调色；本机无衬线承担标题与正文，本机衬线承担引语、数字与印章。N34、N39 为深底变体。
>
> **系统槽**：品牌三值走 `plan.meta.brand.*`；`issue` 每页可填，但仅 N01、N02、N03、N04、N22、N26 显示；页码自动生成，N26 按源页特例隐藏但保留系统节点。

## 先按主角找牌

| 这页的主角 | 候选母版 |
|---|---|
| 一句主张 / 阅读入口 | `N01-cover-standard` · `N03-text-reading-cover` · `N04-dual-phone-cover` · `N26-cover-bleed-phone` |
| 清单 / 边界 / 复选 | `N05-numbered-list-phone` · `N07-checklist-boundary` · `N14-checklist-phone` · `N16-full-list` · `N17-list-tail-card` · `N18-full-checklist` · `N19-checklist-tail-card` · `N29-long-checklist` |
| 对比 / 前后差异 | `N12-side-by-side-compare` · `N37-four-block-compare` · `N38-vertical-vs` · `N39-vertical-vs-dark` · `N40-shot-window-compare` |
| 步骤 / 时间线 | `N09-timeline-phone` |
| 截图 / 手机界面 | `N02-checklist-duo-shots` · `N06-quad-shot-wall` · `N08-annotated-detail` · `N23-single-phone-hero` · `N24-duo-shots-row` · `N25-duo-shots-col` · `N27-quad-fill-bleed` · `N28-lead-notes-phone` · `N32-phone-trio` · `N34-dark-annotated-detail` · `N42-hero-image-bleed` · `N43-labeled-phone-duo` · `N44-phone-detail-cards` · `N45-centered-phone-cards` · `N46-metric-image-panel` |
| 数据 / 指标 / 账目 | `N10-metric-bars` · `N30-four-sample-bars` · `N35-three-metrics` · `N41-four-week-ledger` · `N46-metric-image-panel` |
| 问答 / 结构说明 | `N13-faq` · `N20-stagger-cards-phone` · `N21-aligned-cards-phone` |
| 收束 / 行动 | `N11-annotated-quote` · `N15-closing-records` · `N31-tagged-closing` · `N33-chapter-quote` · `N36-minimal-closing` · `N47-closing-quote` |

选版先按语义定，再按素材比例筛候选（`node script/shots.mjs <任务工作区>/` 给“母版 × 比例”前 3）；语义判断不交给机器。

## 封面

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N01 要点与手机封面 `N01-cover-standard`
适合：要点清单与手机首屏。
不适合：纯文字阅读入口。
可以变：items ×3-4（mark/t/d）
图槽：手机竖图 1280:2769 cover ×1

#### N02 清单与双局部图 `N02-checklist-duo-shots`
适合：双清单与双局部证据。
不适合：没有明确主题或需要长篇论证的内容。
可以变：done-checks ×1-4（t/d）；open-checks ×1-3（t/d）
图槽：局部横图 4:3 contain ×2

#### N03 纯文字阅读封面 `N03-text-reading-cover`
适合：不用图片说明阅读入口。
不适合：需要连续论证或图像证据的内容。
可以变：items ×3-4（t/d）
图槽：无

#### N04 双手机封面 `N04-dual-phone-cover`
适合：两张独立手机画面并列。
不适合：需要表达先后流程的内容。
可以变：固定文案组件
图槽：手机竖图 1280:2769 cover ×2

#### N22 长标题自然折行 `N22-long-title-shot`
适合：保留长标题并配一张局部图。
不适合：短标题或无图内容。
可以变：固定文案组件
图槽：局部横图 4:3 contain ×1

#### N26 出血手机封面 `N26-cover-bleed-phone`
适合：左侧要点、右侧出血手机。
不适合：没有手机素材的内容。
可以变：items ×3-4（mark/t/d）
图槽：手机竖图 1280:2769 cover ×1

## 步骤

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N09 四步时间线 `N09-timeline-phone`
适合：四个有先后顺序的步骤。
不适合：步骤数不是四项或没有顺序关系。
可以变：steps ×4-4（num/t/d）
图槽：手机竖图 1280:2769 cover ×1

## 清单

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N05 编号清单配整屏 `N05-numbered-list-phone`
适合：编号清单与整屏手机并列。
不适合：需要长篇论证或图像本身是主角的内容。
可以变：items ×3-4（num/t/d）
图槽：手机竖图 1280:2769 cover ×1

#### N07 复选清单与边界卡 `N07-checklist-boundary`
适合：已完成与未完成清单加边界卡。
不适合：需要长篇论证的内容。
可以变：done-checks ×1-4（t/d）；open-checks ×1-3（t/d）
图槽：无

#### N14 清单配整屏手机 `N14-checklist-phone`
适合：复选清单与整屏手机并列。
不适合：需要长篇论证的内容。
可以变：done-checks ×1-4（t/d）；open-checks ×1-3（t/d）
图槽：手机竖图 1280:2769 cover ×1

#### N16 满栏列表 `N16-full-list`
适合：连续阅读的满栏清单。
不适合：需要卡片分组或强对比的内容。
可以变：items ×3-6（t/d）
图槽：无

#### N17 列表加末项卡 `N17-list-tail-card`
适合：清单主体加一条补充卡。
不适合：所有条目权重相同或没有补充项。
可以变：items ×3-5（t/d）
图槽：无

#### N18 满栏复选清单 `N18-full-checklist`
适合：完整复选清单连续呈现。
不适合：每条需要长说明的内容。
可以变：done-checks ×1-5（t/d）；open-checks ×1-3（t/d）
图槽：无

#### N19 复选加末项卡 `N19-checklist-tail-card`
适合：复选清单加一条补充提醒。
不适合：没有补充项或需要长篇论证的内容。
可以变：done-checks ×1-5（t/d）；open-checks ×1-3（t/d）
图槽：无

#### N29 六条复选清单 `N29-long-checklist`
适合：条目较多的复选清单。
不适合：条目很少或需要长篇论证的内容。
可以变：done-checks ×1-6（t/d）；open-checks ×1-4（t/d）
图槽：无

## 对比

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N12 横排双对比 `N12-side-by-side-compare`
适合：左右两块并排对照。
不适合：只是并列陈列、没有对照关系。
可以变：固定文案组件
图槽：无

#### N37 四宫格前后对比 `N37-four-block-compare`
适合：两组前后选择放进四宫格。
不适合：只有一组对照或需要连续论证。
可以变：固定文案组件
图槽：无

#### N38 竖排骑缝对比 `N38-vertical-vs`
适合：上下排列的前后对照。
不适合：只是并列陈列、没有对照关系。
可以变：固定文案组件
图槽：无

#### N39 深色竖排对比 `N39-vertical-vs-dark`
适合：需要深底强调的竖排前后对照。
不适合：必须保持浅底的内容。
可以变：固定文案组件
图槽：无

#### N40 同图双窗口对照 `N40-shot-window-compare`
适合：同一张图的等比容纳与铺满裁切对照。
不适合：两张无关图片或需要完整保留全部画面。
可以变：固定文案组件
图槽：方形窗口 1:1 contain ×1；方形窗口 1:1 cover ×1

## 演示

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N08 旁注与详情证据 `N08-annotated-detail`
适合：局部细节图加旁注。
不适合：没有可用画面或需要推断截图外行为。
可以变：notes ×2-4（t/d）
图槽：局部横图 4:3 contain ×1

#### N23 单屏手机主角 `N23-single-phone-hero`
适合：一张整屏手机画面作为主角。
不适合：横向素材或需要多屏对照。
可以变：固定文案组件
图槽：手机竖图 1280:2769 cover ×1

#### N24 双图横排 `N24-duo-shots-row`
适合：两张局部图横向并列。
不适合：需要表达纵向顺序或流程。
可以变：shots ×2-2（cap）
图槽：局部横图 4:3 contain ×2

#### N25 双图纵排 `N25-duo-shots-col`
适合：两张局部图纵向排列。
不适合：需要横向并排对照。
可以变：shots ×2-2（cap）
图槽：局部横图 4:3 contain ×2

#### N27 出血四格截图墙 `N27-quad-fill-bleed`
适合：四张局部图铺满出血格。
不适合：必须完整保留每张图全部画面。
可以变：shots ×4-4（cap）
图槽：局部横图（素材建议 4:3；盒高自适应）cover ×4

#### N28 引线旁注配手机 `N28-lead-notes-phone`
适合：整屏手机加引线旁注。
不适合：没有手机素材或需要纯文字说明。
可以变：notes ×4-4（t/d）
图槽：手机竖图 1280:2769 cover ×1

#### N32 三机标签墙 `N32-phone-trio`
适合：三张整屏画面并排标注。
不适合：手机数量不是三张。
可以变：phones ×3-3（label）
图槽：手机竖图 1280:2769 cover ×3

#### N34 深色旁注证据 `N34-dark-annotated-detail`
适合：深底局部细节图加旁注。
不适合：必须保持浅底的内容。
可以变：notes ×2-4（t/d）
图槽：局部横图 4:3 contain ×1

#### N42 单图出血主角 `N42-hero-image-bleed`
适合：一张大图左右出血作为主角。
不适合：文字密集或需要多张证据。
可以变：固定文案组件
图槽：局部横图（素材建议 4:3；盒高自适应）cover ×1

#### N43 双手机标签对照 `N43-labeled-phone-duo`
适合：两张等大手机画面并排标注。
不适合：手机数量不是两张。
可以变：phones ×2-2（label）
图槽：手机竖图 1280:2769 cover ×2

#### N44 手机与双详情卡 `N44-phone-detail-cards`
适合：手机画面加两张详情卡。
不适合：没有手机素材或需要更多详情卡。
可以变：cards ×2-2（q/src/note）
图槽：手机竖图 1280:2769 cover ×1

#### N45 居中手机两侧标注 `N45-centered-phone-cards`
适合：居中手机加两侧标注。
不适合：没有手机素材或标注超过两侧容量。
可以变：left-items ×2-2（t/d）；right-items ×2-2（t/d）
图槽：手机竖图 1280:2769 cover ×1

## 数据

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N10 数字与柱图口径 `N10-metric-bars`
适合：两组指标、样本柱图与口径说明。
不适合：需要绑定真实比例的数据图。
可以变：metrics ×2-2（n/t/d）；method ×3-3（k/v）
图槽：无

#### N30 四组样本柱图 `N30-four-sample-bars`
适合：四组固定样本柱图与口径说明。
不适合：需要绑定真实比例的数据图。
可以变：method ×3-3（k/v）
图槽：无

#### N35 三数字口径 `N35-three-metrics`
适合：三组指标并列说明口径。
不适合：需要柱图或更多指标。
可以变：metrics ×3-3（n/t/d）
图槽：无

#### N41 四周账本 `N41-four-week-ledger`
适合：四行账目式数据对照。
不适合：非账目结构或行数不是四项。
可以变：records ×4-4（k/d/n/u）
图槽：无

#### N46 数字画面证据面板 `N46-metric-image-panel`
适合：巨号数字与局部证据图并置。
不适合：没有图片或只需要纯数字。
可以变：tags ×1-6（t）
图槽：局部横图 4:3 contain ×1

## 转化

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N15 来源收尾 `N15-closing-records`
适合：来源、边界与静态行动提示收束。
不适合：需要交互按钮或效果承诺。
可以变：tags ×1-6（t）；records ×2-4（k/en/d）
图槽：无

#### N31 标签收束页 `N31-tagged-closing`
适合：标签数量较多的收束页。
不适合：需要极简收尾或交互承诺。
可以变：tags ×3-6（t）；records ×2-3（k/en/d）
图槽：无

## 结尾

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N11 注解金句 `N11-annotated-quote`
适合：一句观点加简短注解。
不适合：还需要继续展开论证。
可以变：固定文案组件
图槽：无

#### N33 章节金句 `N33-chapter-quote`
适合：章节之间只留一句观点。
不适合：还需要继续展开论证。
可以变：固定文案组件
图槽：无

#### N36 极简收尾 `N36-minimal-closing`
适合：三条收束记录加行动入口。
不适合：还需要保留更多正文。
可以变：records ×3-3（k/en/d）
图槽：无

#### N47 金句收束尾页 `N47-closing-quote`
适合：收束记录之后用金句结尾。
不适合：放在中间页或还需要继续论证。
可以变：records ×3-3（k/en/d）
图槽：无

## 内容

> 组名是选型入口，不是配额；同一母版可在不同语义中复用。

#### N06 四宫格素材墙 `N06-quad-shot-wall`
适合：四张局部图并列对照。
不适合：需要推断画面外行为或产品效果。
可以变：shots ×4-4（cap）
图槽：局部横图 4:3 contain ×4

#### N13 三组问答 `N13-faq`
适合：三到四组简短问答。
不适合：没有明确问题或需要长篇回答。
可以变：faqs ×3-4（q/a）
图槽：无

#### N20 错落卡片配手机 `N20-stagger-cards-phone`
适合：错落卡片与手机画面并列。
不适合：需要严格对齐的卡片行。
可以变：items ×3-4（mark/t/d）
图槽：手机竖图 1280:2769 cover ×1

#### N21 齐列卡片配手机 `N21-aligned-cards-phone`
适合：整齐卡片行与手机画面并列。
不适合：需要错落节奏或强对比。
可以变：items ×3-4（mark/t/d）
图槽：手机竖图 1280:2769 cover ×1

## 使用边界

- 所有母版均为 1080×1440 固定画布；根节点必须保留 `.artwork-page`、`data-artwork`、`data-size="1080x1440"`。
- 只有 N34、N39 使用 `.dark`；不要为单页临时改色，换母版或按主题规范新增样式。
- 柱状图只表示固定样本档位，不是可绑定数据的真实图表；数值与柱高不能伪称比例。
- 手机框来自 `styles/assets/iphone-frame.png`，由 render 自动内嵌；它不是图槽，也不是编辑图层。
- repeat 图片字段放在页面 `fields` 顶层，键为基准键加 `-2/-3…`；数组项只放短字段，不放图片路径。
- 内容与版式冲突时先回炉文案，不通过缩字号、硬截断或塞入第二个强调色解决。
