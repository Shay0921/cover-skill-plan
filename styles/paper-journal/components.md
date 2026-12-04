# paper-journal · 组件语义词表

> 供自由组合页（`custom/composed-*` + `layoutBase`）选用。真源是 `style.css` 共享段、`design-system.md` 与 `templates.html` 实际骨架；本文只负责按语义找部件，不复制字号、间距、颜色与 repeat 数值。
> 只登记不挂母版类也生效的共享类。母版专属类不进词表；自由组合页可复制其结构，但必须改成自造类名并在页内 `<style>` 用令牌重写。

## 0. 怎么用

1. 先按 `catalog.md` 选语义匹配的 `layoutBase`，再按本篇挑共享组件。组件三个来源：共享类直接用；复制母版结构并改自造类名；完全自造并在页内 `<style>` 定义。
2. 文案写死，只保留 `{{page-no}}` / `{{progress}}`，且必须挂在对应 `data-sys` 节点内。品牌三槽与机械槽建议带 `data-sys`，render 惰性注入。
3. **每个自由组合页**（`custom/composed-*`）有且只有一个标题角色并带 `data-role`：封面用 `cover-title`，中间页用 `page-title`，末页可用 `closing-quote`；标题节点同时写 `data-layer` 与 `data-editable="text"`。**固定母版页不写 `data-role`**——字号由 `.h1` 与根类级联决定；下表强制列只对组合页生效。
4. 先跑 `node script/composed.mjs <任务工作区>/plan.json`，再按 `references/COMPOSED-MODE.md` 做出图前与出图后体检。

### 0.1 `data-role` 约定

| 值 | 强制 | 绑定令牌 | 用途 |
|---|---|---|---|
| `cover-title` | 组合页第 1 页要有，1 个 | `--fs-10` 或 `--fs-9-3` | 封面主标题（分档读 `style.css` 的 `.h1` 覆写行） |
| `page-title` | 组合页中间页要有，1 个；末页可与 `closing-quote` 二选一 | `--fs-9-3` 或 `--fs-10` | 页面主标题（`.h1` 按根类分档） |
| `closing-quote` | 组合页末页可选（与 `page-title` 二选一） | `--fs-9-3` | 收尾金句（Hero 金句档） |
| `body` | 可留空 | 留空即按继承 | 叙述正文 |
| `label` | 可留空 | 留空即按继承 | 标签、眉标、小字 |
| `num` | 可留空 | 留空即按继承 | 数字 |

本风格不开放 `page-title-compact`：`cover-title` / `page-title` 都走共享类 `.h1`，字号由根类级联决定——分档类清单读 `style.css` 的 `.h1` 覆写行，`--fs-*` 值读该文件 `:root`，本文不抄类名与 cqw 值。`closing-quote` 走 `--fs-9-3`。两档都由 `.h1` 级联出来，别用自造类跳档；密度不足时改结构或提炼文案，不缩标题。

## 1. 画布与骨架

```html
<div class="artwork-page <layoutBase>" data-artwork data-size="1080x1440">
  <div class="grain decoration"></div>
  <div class="wash decoration"></div>
  <header class="page-header">…</header>
  <div class="region heading">…</div>
  <main class="body">…</main>
  <footer class="footer">…</footer>
</div>
```

- 六个结构类按上表顺序出现，各自只出现一次；`decoration` 只标装饰层，不承载编辑内容。
- 根上只挂一个母版类，并与 `layoutBase` 一致。允许集由机器从母版根类派生；有根级副作用的类会被排除，报错会列出可用值。
- `.body` 是内容根，也是填充判定与几何密度的测量范围；不要把正文塞进 `.heading` 或 `.footer`。
- 页脚只放署名与页码。署名可带 `data-sys="footer-id"`；页码节点带 `data-sys="page-no"` 并写 `{{page-no}}`。

## 2. 共享组件索引

| 语义 | 类 | 用法 |
|---|---|---|
| 品牌栏 | `.brand` / `.seal` / `.nm` / `.tg` | logo、品牌名走系统槽；副标是固定风格文字 |
| 期号 | `.issue` / `.has-issue` | 纯文本两行；根加 `.has-issue` 才显示 |
| 主副标题 | `.heading` / `.h1` / `.sub` / `.kicker` | 主标题无衬线；副题与眉题按语义使用 |
| 要点卡 | `.fcard` / `.ic` / `.t` / `.s` | 序号圆点、标题、一句说明；最大宽 50cqw；可 `.compact` |
| 清单行 | `.frow` / `.ck` / `.cno` / `.box` | 普通行或复选行；`.done` 表示已完成 |
| 截图窗 | `.shot` / `.cap` | 默认等比容纳；`.fill` 铺满裁切；`.sq` 方形窗口（定宽 33cqw，比例定在 img 上）；`.zoom` 在方窗内放大 1.5 倍取裁切 |
| 手机单元 | `.phone` / `.phone-shot` / `.frame-img` / `.phone-cell` | 壳图固定，内屏绝对定位；不要在组合页自造第二套框 |
| 旁注 | `.mn` / `.mn.lead` | 左侧竖线或右侧引线 |
| 时间线 | `.timeline` / `.step` / `.num` | 有序步骤；序号与说明分开 |
| 指标行 | `.ldr` / `.n` / `.t` / `.d` | 数字、标题、口径 |
| 样本柱图 | `.bars` / `.bl` / `.row` / `.b` / `.labs` | 只表示固定样本档，不绑定真实比例 |
| 对比块 | `.ba.before` / `.ba.after` / `.vs` | 前置删除线与后置强调；`.vs` 是骑缝标记 |
| 收束记录 | `.cr` / `.k` / `.en` / `.d` | 中文标签、英文标签、说明分开 |
| 账目行 | `.ledger` / `.k` / `.d` / `.n` / `.u` | 标签、范围、数字、单位 |
| 详情卡 | `.dcard` / `.q` / `.src` / `.note` | 引文、来源、注解 |
| 问答 | `.qa` / `.question` / `.answer` | 短问题与一段回答 |
| 标签与行动 | `.pills` / `.pill` / `.cta` | 短标组与静态行动提示；`.cta` 不是交互按钮 |
| 金句 | `.quote` / `.serif` / `.source` / `.credit` | 衬线引语；Hero 用 `.quote.hero` |
| 背景装饰 | `.ghost` / `.overlay` / `.vrt` | 无编辑图层，不承载内容 |
| 页脚 | `.footer` / `.pageno` | 署名与页码两个系统槽 |

组件内部字级、颜色、间距与结构细节以 `style.css` 为准；需要复制结构时，只复制 DOM 关系，不复制母版专属类名。

## 3. 布局与填充

| 语义 | 类 | 用法 |
|---|---|---|
| 内容根 | `.body` | 唯一的 flex 纵列内容区 |
| 区域 | `.region` | 区域容器，可组合间隙与宽度修饰 |
| 横排 / 纵排 / 网格 | `.flow-row` / `.flow-col` / `.flow-grid` | 按内容关系选择；`.three` 为三列 |
| 填充 | `.grow` | 让装内容的直系子容器吸收剩余高度；不要新增空节点 |
| 居中 / 两端 | `.justify-center` / `.justify-between` | 与 `.grow` 组合控制内容在填充区中的分布 |
| 对齐 | `.align-center` | 交叉轴居中 |
| 间隙 | `.tight` / `.gap1` / `.gap16` / `.gap22` / `.gap34` / `.gap4` / `.gap5` | 只选已有档位 |
| 宽度 | `.w08` / `.w09` / `.w11` / `.w12` | 区域相对权重 |
| 网格节奏 | `.g22` / `.g2c` / `.g1c2r` / `.g3c` | 既有网格变体 |
| 出血 | `.bleed-left` / `.bleed-right` / `.bleed-x` / `.bleed-bottom` | 仅按母版已验证方向使用 |

`.body` 是顶对齐纵列，组合页必须让内容容器吸收剩余空间：优先给直系子容器加 `.grow`；也可在页内 CSS 写 `margin-top:auto`，或给该容器写 `flex:1`。空 `.grow` 不算有效填充。

## 4. 图片槽

```html
<div class="shot" data-fit="contain">
  <img src="shots/a.png" data-slot="image" data-layer="shot-1" data-label="证据图" alt="">
  <span class="cap">图注</span>
</div>
```

- 图片路径相对任务工作区；render 复制进交付 `assets/` 并改写路径。
- 写了 `<img>` 就必须给图；无 src、空 src、越界路径、文件不存在、格式伪装与外链都会硬停。
- 固定比例槽在 `<img>` 上写 `data-ratio`；填充型出血格不写虚构比例。
- 手机内屏图使用既有 `.phone` 结构，不要把机框当作用户图槽。

## 5. 明确不可用

- 原样搬用母版专属类；复制结构可以，类名必须改成自造名并在页内定义。
- 用第二个强调色、网络字体、裸视觉值或自造 CSS 变量。
- 在 repeat 数组项里放图片路径；图片键放在页面 `fields` 顶层。
- 用 `data-group` 与 `data-editable` 同时标记同一节点。
- 把装饰层标记成编辑图层，或让 `.cta` 承诺交互与效果。
