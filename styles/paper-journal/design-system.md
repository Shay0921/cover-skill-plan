# paper-journal · design-system.md

> paper-journal 风格规范：气质 / 画布骨架 / 设计令牌 / 组件语义 / 图槽与手机框 / 系统槽 / 深底与特例 / 反例。

## 0. 一句话气质

安静的纸质杂志感：暖米纸底、极淡颗粒与纵向 washing、近黑无衬线大标题、陶土红只做唯一强调色；衬线只承担引语、数字、英文标签与印章。

## 1. 画布与骨架

- 画布契约：`1080×1440`，3:4；cqw 随画布宽缩放。
- 根节点：`.artwork-page.n<nn>`，必须带 `data-artwork data-size="1080x1440"`。
- 根节点使用 `container-type:size`，内部字号与几何统一用 cqw。
- 四行网格：`page-header / heading / body / footer`。
- 水平安全边距用 `--space-page`；根上下 padding 用 `--space-4-6` / `--space-4-2`，四行间距用 `--space-3-8`。
- 正文区 `min-height:0`，由 flex/grid 分配剩余高度；不做固定高度堆叠。
- 页脚只有署名与页码两个系统槽；第 1 页自动隐藏页码，N26 按源页特例也隐藏，但系统节点仍保留。

标准骨架：

```html
<section data-layout="Nnn-semantic-slug">
  <div class="artwork-page nnn" data-artwork data-size="1080x1440">
    <div class="grain decoration"></div>
    <div class="wash decoration"></div>
    <header class="page-header">…</header>
    <div class="region heading">…</div>
    <main class="body">…</main>
    <footer class="footer">…</footer>
  </div>
</section>
```

## 2. 设计令牌（数值真源 = `style.css :root`）

本文只登记语义与令牌名；颜色值、字号值、行高值、字距值、间距值与圆角值均以 `style.css :root` 为准，不在此复制。

### 2.1 颜色与字体

| 令牌 | 语义 |
|---|---|
| `--paper` | 主画布纸底 |
| `--paper-2` | 浅反差层、未选中块 |
| `--ink` | 主文字 |
| `--muted` | 次文字、图注、出处 |
| `--accent` | 唯一强调色 |
| `--card` | 卡片底 |
| `--on-accent` | 强调色上的文字 |
| `--ink-card` | 深色数据卡底 |
| `--on-ink-card` | 深色数据卡文字 |
| `--line` / `--line-strong` | 常规分割线 / 强调边界 |
| `--on-ink-line` | 深色数据卡分割线 |
| `--seal-ring` | 印章内环 |
| `--grain-*` / `--wash-*` / `--shadow-*` | 纸张颗粒、washing 与投影效果 |
| `--sans` | 标题、正文、标签 |
| `--serif` | 引语、数字、英文标签、印章 |

不加载网络字体；跨机器字宽变化由说明头限额、自动断行与出图前行盒体检共同约束。

### 2.2 字号关闭集

所有排版字号必须精确命中 `style.css :root` 的 `--fs-*` 关闭集；新增档位只改真源。角色到令牌的映射见 §3，未列用途先查已有档，不新增近似档。

### 2.3 行高关闭集

行高只使用 `--lh-*`，不写裸倍数。标题、引语、正文的配对见 §3；其余组件按 `style.css` 的既有规则执行。

### 2.4 字距关闭集

字距只使用 `--ls-*`。负档用于大标题收口，宽档用于标签、英文与页码；层级靠字距、颜色与字号共同建立，不靠额外颜色。

### 2.5 间距与圆角

- 间距只用已登记的 `--space-*`；`--space-page` 专做安全边距，`--bleed-edge` 专做底部出血。
- 列表缩进用随字号缩放的 `--space-list-indent`，与固定画布间距分开，不混用。
- 圆角真源与语义：

| 令牌 | 用途 |
|---|---|
| `--radius-seal` | 印章、勾选框 |
| `--radius-seal-lg` | 收束印章 |
| `--radius-bar` | 柱图顶部 |
| `--radius-window` | 窗口与截图 |
| `--radius-card` | 要点卡 |
| `--radius-shot` | 对比块、详情卡 |
| `--radius-panel` | 大面板 |
| `--radius-pill` | 胶囊、CTA、装饰短线 |

正圆与胶囊沿用既有语义形态，不新增圆角档。

## 3. 标题与文字角色

| 角色 | 选择器 | 令牌 | 说明 |
|---|---|---|---|
| 主标题 | `.h1` | `--fs-8` / `--lh-1-18` / `--ls-n2` | 全库统一；富文本只允许 `.hl`、`<br>`、`<strong>` |
| Hero 金句 | `.quote.hero .serif` | `--fs-9-2` / `--lh-1-48` | N11、N33 |
| 普通引语 | `.serif` | `--fs-3-2` / `--lh-1-65` | 页内收束句 |
| 副题 | `.sub` | `--fs-2-5` / `--lh-1-75` | 标题下一句解释 |
| 眉题 | `.kicker` | `--fs-2-1` / `--ls-20` | 左侧陶土短线 + 宽字距 |
| 正文 | `.text-block` | `--fs-2-6` / `--lh-1-8` | 叙述型主体说明 |
| 账本数字 | `.ledger .n` | `--fs-7` / `--lh-1` | 单位另用 `--fs-2-2` |
| 指标数字 | `.ldr .n` | `--fs-5-4` / `--lh-1-15` | Tabular nums |
| 时间线序号 | `.step .num` | `--fs-4-6` / `--lh-1` | 固定阅读顺序 |

标题与说明的精确预算只活在母版说明头；catalog 只写“短标、一句、两行”等选型语义。

## 4. 共享组件词表

| 组件 | 语义 | 用法 |
|---|---|---|
| `.brand` / `.seal` / `.nm` / `.tg` | 品牌栏 | logo、品牌名走系统槽；副标是固定风格文字 |
| `.issue` | 期号 | 纯文本两行，首行自动缩小；仅 `.has-issue` 根类显示 |
| `.fcard` | 要点卡 | 序号圆点 + 标题 + 一句说明；可 `.compact` / `.w50` |
| `.frow` | 编号或普通清单行 | 名称 + 说明，末项无分隔线 |
| `.ck.done` / `.ck` | 复选清单 | 已完成与未完成分开 repeat；勾选态由类决定 |
| `.shot` | 截图窗 | `contain` 默认；`.fill` 用 `cover`；`.sq` 是 1:1 窗口 |
| `.phone` / `.phone-shot` / `.frame-img` | 手机单元 | 壳图固定，内屏绝对定位并 cover |
| `.phone-cell` | 手机 + 标签 | 三机或双机重复单元 |
| `.mn` / `.mn.lead` | 旁注 / 引线旁注 | 左侧竖线或右侧引线 |
| `.step` | 时间线步骤 | 序号、标题、说明；N09 固定四步 |
| `.ldr` | 指标行 | 数字、标题、口径 |
| `.bars` | 样本柱图 | 只接受样式表登记的固定样本档，不是真实数据图 |
| `.darkcard` | 深色口径卡 | 浅底页中的反白信息块 |
| `.ba.before` / `.ba.after` | 对比块 | 删除线前置 / 陶土边后置 |
| `.cr` | 收束记录 | 中文标签 + 英文标签 + 说明 |
| `.ledger` | 账目行 | 标签、范围、数字、单位 |
| `.dcard` | 详情卡 | 引文、来源、注解 |
| `.qa` | 问答 | 问题 + 回答 |
| `.pill` / `.pills` | 标签组 | 可重复短标 |
| `.cta` | 静态行动提示 | 不是按钮，不含交互承诺 |
| `.ghost` / `.overlay` | 背景装饰 | 无编辑图层，不承载内容 |
| `.vrt` | 竖排装饰字 | 仅装饰 |
| `.footer` / `.pageno` | 页脚 | 署名与页码两个系统槽 |

共享修饰类只表达既有几何：`.tight / .gap1 / .gap16 / .gap22 / .gap34 / .gap4 / .gap5`、`.w08 / .w09 / .w11 / .w12`、`.g22 / .g2c / .g1c2r / .g3c`、`.ar43 / .sq`、`.h25 / .h50 / .h75 / .h100`、`.h68 / .h75 / .fill-width`、`.bleed-left / .bleed-right / .bleed-x / .bleed-bottom / .cover-bleed`。

## 5. 图槽、手机框与素材比例

- 手机整屏素材：`1280×2769`，声明 `data-ratio="1280:2769"`，`cover`。
- 局部横图素材：`1280×960`，声明 `data-ratio="4:3"`；普通窗口 `contain`，出血窗口 `cover`。
- N40 两只方形窗口声明 `data-ratio="1:1"`：左侧 `contain`，右侧 `cover`。
- N40 刻意复用同一张 4:3 原图，因此 `--preflight` 会对两槽报固定比例差；这是“等比容纳 vs 铺满裁切”的演示前提，不是契约错误。不要为消警把两槽都预裁成方图，否则左侧也会失去完整原图证据；普通内容页按现行比例阈值预裁或换槽。
- 填充型出血格不写虚构比例；盒高由 flex 分配，选图时预裁并目检。
- 手机框来自 `styles/assets/iphone-frame.png`；模板写 `../assets/iphone-frame.png`，render 自动内嵌。
- 手机框不是图槽、不是编辑图层；内屏开口、圆角与适配方式以 `style.css` 的 `.phone .phone-shot` 为准。
- 图槽必须使用 `<img data-slot="image">`；容器写 `data-fit`，固定比例写在图片 `data-ratio`。
- repeat 图片数组只放短字段；图片路径放页面 `fields` 顶层，键为 `shot-img`、`shot-img-2`…或 `phone-img`、`phone-img-2`…。

## 6. 机器契约与系统槽

- 每个母版必须包含 `brand-logo / brand-name / footer-id / issue / page-no` 五个系统节点。
- 系统节点只放纯文本；品牌默认值直接写字面量，`issue` 与 `page-no` 使用对应占位符。
- 图层 ID 只允许 ASCII 字母、数字、`_`、`-`；每个节点显式 `data-type="text|group|image"`。
- `data-editable="text"` 只落在文字叶节点；`data-slot="image"` 只落在 `<img>`。
- 群组节点不同时写 `data-editable`；混合中英文标签把直接中文文本与子 `.en` 分成两个文字槽。
- repeat 注释与 `data-repeat` 单元按文档顺序一一对应；条数不能为空，不能嵌套 repeat。
- 富文本白名单：`span.hl`、`span.hl-line`、`br`、`strong`；其他标签先回炉内容。
- 禁止旧属性：`data-from / data-recipe / data-region / data-component / data-numbering / data-decoration`。
- 装饰节点使用 `.decoration`，不保留编辑图层。

## 7. 深底、期号与特例

深底只用于 N34、N39，根类加 `.dark`。块级重映射下列令牌；实际值只在 `style.css` 的 `.artwork-page.dark` 维护。

| 令牌 | 深底语义 |
|---|---|
| `--paper` | 深色画布 |
| `--paper-2` | 深色反差层 |
| `--ink` | 深底主文字 |
| `--muted` | 深底次文字 |
| `--accent` | 深底强调色 |
| `--card` | 深色卡片底 |

- 深底不使用纯白裸值；颗粒、washing 与分割线在 `.dark` 下分别覆盖。
- 期号采用“日期 / 期号”两行纯文本，`white-space:pre` 保证第二行不断开。
- N01、N02、N03、N04、N22、N26 根类带 `has-issue`，其余页即使填写 `issue` 也不显示。
- N26 保留 `page-no` 系统节点，但专属段 `.n26 .pageno{display:none}`。
- 背景大字、VS 圆、装饰线、勾选图形都是固定装饰，不能被 plan 改字或改色。

## 8. 即兴与自由组合边界

固定母版页不写内联样式、不新增类、不加 `<style>`、不用 vh/vw、`position:fixed`、媒体查询或动画。需要新结构时：

1. 先在固定母版库中按主角与图比例选型；
2. 结构确实不存在，再按 `references/COMPOSED-MODE.md` 走自由组合；
3. 自由组合页只使用本风格已登记令牌，并重新跑令牌、契约、预检、行盒与盒形体检；
4. 同一 custom 结构累计复用达到转正条件时，再按母版创建规范转正。

## 9. 反例

- 加入第二个强调色，或用红/绿给数据方向赋义；方向用 `+/−` 与文字说明。
- 用无衬线粗体替代本主题的标题角色，或临时把长标题缩到散值字号。
- 把固定样本柱图说成真实比例图；plan 改数值却不改柱高就是假图表。
- 把手机框当作用户图片槽，或让 plan 覆盖框图。
- 在 repeat 数组项里塞图片路径；正确做法是顶层 `shot-img-2` 这类后缀键。
- 用 `data-group` 与 `data-editable` 同时标记同一节点。
- 为单页改品牌色、页脚结构或期号位置；品牌三值走 `meta.brand`，期号只用 `issue`。
- 在图槽里写 `div style="background:url(...)"`。
- 把精确字数与 repeat 区间复制进 catalog；唯一真源是母版说明头与 repeat 注释。
- 为对齐截图而裁掉语义主体；先预裁素材或换槽，不用 cover 掩盖比例错误。
