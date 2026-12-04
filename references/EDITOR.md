# 编辑器微调（可选路径）

> 只在需要 GUI 改字时走。编辑器已全部内置于本技能（打包器 `script/editor-pack.mjs`、运行时 `script/shared/editor-template.html`、图层解析 `script/shared/editor-markers.mjs`），零 npm 依赖、不需要任何外部仓库——但**仍不是通用能力，别当成交付必做步骤**。
> 打包器只在内联 CSS 外链 `url()` 时联网；本技能手写页整段禁 `url(`（`CUSTOM_FORBIDDEN_RE`），母版页只在 SVG 里用 `url(#id)` 片段引用，两者都不会出网。产物 `covers-edit.html` 自包含，`file://` 双击即用。
> 默认交付不含编辑器件（`fields.json` / `editor.manifest.json`）；用户说「打开编辑器 / 在面板里改字 / 我要改封面」才进这条路。
> 术语锁定（本文件「编辑器」= 本技能的封面编辑器、非任何 IDE）的权威表述在 `SKILL.md` 文件头「术语」节，此处不重复。

## 四个按钮的准确语义（交付时要跟用户讲清）

编辑器右上角四类操作，名字容易混，按实际行为解释：

| 按钮 | 实际做什么 | 落点 / 边界 |
|---|---|---|
| 恢复存档（`ed-import`） | 载入存档 JSON，**一次恢复各页**编辑状态 | `showOpenFilePicker({id})` 记住上次目录，失败回退 `<input file>`；**只认同一套封面的存档**（存档只存图层状态，母版在编辑器里，换一套会报"模板不匹配"）；不读 skill 的 `fields.json` |
| 存档 JSON（全部页）（`ed-download-project`，一级按钮） | 把**各页**编辑状态导出为一个 JSON | `showSaveFilePicker({id, suggestedName:'<项目名>-存档-<时间>.json'})` 让用户选位置并记住；失败回退 `<a download>`（落到浏览器下载目录）。**首选用对话框指定位置，不直接落到下载目录** |
| 下载当前页 ▾ → 当前页 HTML / PNG | 只下载**当前停留的这一页**（HTML 图片内嵌可离线看；PNG 固定 1080×1440） | 浏览器下载目录；多页要逐页导，或用「导出全部文件」 |
| 导出全部文件（`ed-save`） | 逐页 mount 导出**每一页**的 HTML + PNG，再加一份存档 JSON 和 `使用说明.txt`，写进 `<项目名>-编辑导出-<可读时间>/` 子目录 | File System Access API，**首次需用户选目录授权**，之后靠 `id` 记住；每次新建子目录不覆盖旧件。交付时说明会逐页渲染、耗时随页数增加 |

**目录与命名的三条硬边界**（交付时如实说，别夸大）：
1. `file://` 下脚本**不能把自身路径变成可写目录句柄**——浏览器安全模型禁止指定绝对路径，只能由用户在授权弹窗里选一次。优化已做到"记住上次目录"（三个 Picker 都带 `id`，且**不传 `startIn`**——传了会把起点钉死在固定目录、反而盖掉记忆），首次仍要选。不要说"会自动存到编辑器旁边"。
2. 项目名从 `location.pathname` 的父目录提取（如 `2026-11-26-AI热点日报9图`），只用于给文件夹/存档文件**命名**；浏览器不允许据此自动定位目录。时间戳用 `YYYY-MM-DD-HHmm` 可读格式，非 ISO 原始串。
3. 系统授权窗口的提示文案（含开头的本地来源标识）由浏览器生成，**网页无法改写**。编辑器只在本次会话首次调用原生选择器前弹一次页内说明解释它的含义；别承诺能消掉那行字。真要换掉它只能改用本地服务方式打开编辑器，那等于多一套启动步骤，默认不做。

## 流程

两种入口，按 **plan 还在不在** 选，别混：

| 现场 | 走哪条 |
|---|---|
| 同一会话，`plan.json` 与素材还在任务工作区 | `node script/render.mjs <任务工作区>/ --with-editor --force [--delivery=<目录>]` —— 重跑一遍，顺带补 `fields.json` |
| 交付早于本次会话，任务工作区已清 | `node script/editor-prep.mjs <交付目录>` —— 只读 P 页补 `editor.manifest.json`，页面与 PNG 一个字不动 |

两条都接同一步：`node script/editor-pack.mjs "<交付目录>"` → 产出 `covers-edit.html` → 浏览器打开改字、导出。产物写进交付目录，`--out <文件>` 可另指位置。

- `editor.manifest.json` 决定页的 id 与侧栏显示名（`p01` / `P01 · <母版>`）。缺它时打包器按 `P*.html` 收页，id 与显示名走 `shared/editor.mjs` 的 `pageIdentity`，与出图时写进 manifest 的取值一致，**仍能打包成功**；少的是 `editor-prep` 那道 `assets/` 素材检查，页序也变成按文件名排序。所以补件仍然要做。
- `editor-prep` **不产 `fields.json`**：编辑器至今不读它（见下节），事后从 HTML 反解文本还会破 `span.hl`，为一个没有消费者的文件多造一条转写路径不划算。真要 `fields` 就走上面那条重跑。
- 补件前会先验一遍页面（标记取值域 / `data-layer` 是否重复 / 每页 `<style>` / `assets/` 素材是否还在），有硬错**不写** manifest；`--dry-run` 只看不改。
- 补件按文件名反解页序（`P<nn>-<名>.html`），文件名不合规范会直接拒绝——页序无从确定时宁可不做。

**界面上的出处字样**：编辑器顶栏与侧栏带原作者标识（`非晚封面工坊`、`COVER STUDIO / FEIWAN`、`刘非晚学AI`、`现在开始，永远不晚。`）。这些字样**原样保留、不改写**，交付时如实说明它是编辑器自带的署名，与封面内容无关。

**重跑 render 后 `covers-edit.html` 就过期了**——它装的是打包那一刻的页面副本，不会跟着更新，必须重跑打包那一步。`covers-edit.html` 由打包器写进交付目录，不属交付白名单，`--force` 重跑会把它列成「非本次产物」提示人工确认。

## 契约谁在管

- 图层标记判定：`script/shared/editor-markers.mjs`（HTML 解析在 `shared/editor-html.mjs`）。出图前体检（`render` / `composed`）与打包器（`editor-pack`）都调这份。出图侧用收集式的 `markerIssues()`，一次报完一页再停；打包器首错即抛，报错时交付已经做完，靠它兜底等于事后返工。
- 页文件名 → 页 id / 显示名、manifest 字段常量：`script/shared/editor.mjs`（`pageIdentity`、`MANIFEST_*`）。写入方 `render` 与 `editor-prep`、无 manifest 时的 `editor-pack` 都调它。
- 目录级体检（manifest 登记、`<style>`、`fields.json` 键、`covers-edit.html` 是否过期）：`script/shared/editor-audit.mjs`。`editor-contract` 与 `editor-prep` 补件前跑这份；补件自己不复检就会出现「补完即绿、打包仍红」。

属性表、写法约束、manifest 字段、症状对照、体检项清单见 `references/EDITOR-CONTRACT.md`。交付目录被人动过（手改页、编辑器导出件放回、重跑 render 之后），先跑那边的只读体检命令，再决定要不要重打包。

## fields.json 的键（当前没有消费者）

**编辑器不读生成期 `fields.json`**——`script/shared/editor-template.html` 全文没有这个文件名，它只读自己的存档 JSON（内部 `format` 固定 `cover-studio-demo`）。所以打开 `covers-edit.html` 看到的文案，来自**页面 HTML 本身**——那已经是 render 填好槽位的终稿，不是从 fields 带出来的初稿。

键仍然要写对，因为契约把「键 = `data-layer` id」定死了，编辑器一旦落地「读初稿」这份文件立刻生效；而写错时不报错，只会静默带不出值：

- 键 = 页面的 `data-layer` id，不是 plan 里的 `{{占位符}}` 名——两者常不同名（`{{issue}}` ↔ `sys-issue`、`{{foot-tag}}` ↔ `n39-foot-1`）。
- 出图侧按「占位符所在图层」转写，落盘前自检每个键都能落到真图层上；图槽没有占位符，键本来就是图层 id。
- **想改文案就改 plan 重新出图，或直接改页面 HTML**；改 `fields.json` 今天不会影响任何东西。

组合页不记 fields：它的文案在 markup 里，没有槽位填充通道。能不能改字取决于 markup 有没有标 `data-layer`（`data-sys` 与主标题由机器强制，其余建议都标上），标了就能在编辑器里改字导出，与母版同路。

## 已知差异（交接时须说明）

编辑器把「图片适配方式」存成自己的图层状态（默认 `cover`），打开页面即给每个 `<img>` 写内联 `object-fit`，覆盖母版的 `data-fit`。

- 有没有损失取决于图与槽是否同比例：二维码类 1:1 的 `contain` 槽放 1:1 图时两者渲染一致；塞非等比图才会被裁。
- 规则：`contain` 槽只放同比例图。
- 已被裁的页，重跑 render 即恢复。
- **`covers-edit.html` 体积 ≈ 图片总量**：打包器把每页图片 base64 内联，7 页手机截图实测 10.4MB。图多的任务打开会慢，属预期。
- 富文本：编辑器按文本片段改字、保留 `<br>` 与 `.hl` 高亮。所以槽值里带 `span.hl` 的，改字不会破结构。

## 自检

改过 `script/shared/editor*.mjs` 或 `shared/editor-template.html` 之后跑：

```sh
node script/editor-test.mjs            # 取值域 / 图层映射 / 打包拒绝用例（静态，不起浏览器）
node script/editor-test.mjs --browser  # 追加：打包真产物 → 浏览器灌存档 JSON → 核对图层状态还原
```

两套都必须全绿。前者的用例逐条对应一个打包期拒绝理由，加规则要加用例。
