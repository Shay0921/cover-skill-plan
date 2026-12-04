# 编辑器交接契约（打包进编辑器时页面必须满足什么）

> 只有要走 `references/EDITOR.md` 那条路时才读。页面标记、manifest 字段、打包前置条件、体检项都在这里说；判定代码在 `script/shared/editor-markers.mjs`（图层标记）与 `script/editor-pack.mjs`（打包），此处不复述阈值。

## 三条硬线

1. **固定画布**：整页是一个 1080×1440 的静态画面，全部内容都在这个矩形内，且**一页一个根节点**。根套根只算一层；并列两个根时打包只收第一个，其余内容进不了产物——`editor-markers.mjs` 判成硬错，出图与打包两侧都会停。画布尺寸写在根节点，不写 `body`——编辑器丢弃 `html` / `body` 的尺寸、padding、margin，只留字体类属性。
2. **静态 DOM**：无 JS 布局、无轮播、无滚动、无入场动画。编辑器只截当前 DOM 状态。
3. **图片与字体**：CSS 内联进页内 `<style>`；图片由打包器转 data URL，格式表在 `script/shared/image.mjs`，只收 PNG / JPEG / WebP。字体不内嵌——见「字体与 PNG」。

## 图层标记属性表

| 属性 | 值 | 放在哪 | 作用 |
|---|---|---|---|
| `data-layer` | 全页唯一，只允许字母 / 数字 / `-` / `_` | 任意元素 | 成为图层，并作为 id |
| `data-label` | 中文短名 | 同 `data-layer` | 图层面板显示名；缺省回落成 id 本身 |
| `data-type` | `text` / `group` / `image` | 同 `data-layer` | 显式类型；缺省时按标签与内容推断 |
| `data-editable` | `text`（仅此值） | 叶子文本元素 | 允许改字 |
| `data-group` | **无值** | 组合容器 | 只做移动 / 缩放 |
| `data-slot` | `image` | `<img>` | 图片槽位，可换图 |

写法约束（每条都有拦截点，命中即出图停）：

- `data-layer` **不能带首尾空白**（构建期不 trim）；不用中文、内部空格、`#`、`.`。
- 根节点 `.artwork-page` **不得带 `data-layer`**——根不是图层，标了会让整页在编辑器里整体位移。
- `image` 只能落 `<img>`；`text` 不能落 `<img>`。同一元素上指向不同类型的标记（如 `data-type="text"` 配 `data-slot="image"`）算冲突。
- 标记不要放进 `<template>`：模板子树整体跳过，里面的 `data-layer` 不成层。
- `data-label` 按 HTML 规则解码实体：要显示 `&` `"` `<` 就写 `&amp;` `&quot;` `&lt;`。
- 裸写与写空串等价（`data-group` 与 `data-group=""` 都合法；`data-editable` 两种写法都非法）。

母版页与手写页的标记由机器保证，不需要手写；只有第三方 HTML 或临时手改页面时才对照本表。

## 标到叶子，不要只标容器

只标卡片容器 → 内部标题和说明都改不了（容器推断成 `group`）。容器负责移动，文字叶子负责改字：

```html
<div class="fcard" data-layer="card-1" data-label="功能卡 1" data-type="group">
  <div class="t" data-layer="card-1-title" data-label="卡片标题" data-editable="text">随手摘录</div>
  <div class="s" data-layer="card-1-desc" data-label="卡片说明" data-editable="text">拍照、输入、粘贴</div>
</div>
```

容器与其子元素可以同时是图层，但位移会叠加。文字必须是 DOM 文本节点：`::before` / `::after` 的 `content` 改不到。文字图层会被强制 `white-space:pre-wrap`。一个字段尽量放「只包文字」的最小元素；内部有 `span.hl` 高亮时标父元素，编辑器按文本片段分别编辑，`<br>` 与高亮结构保留。

## manifest 字段

`editor.manifest.json` 由出图侧生成（`render --with-editor` 或 `editor-prep.mjs`），不在页面里手写。

| 字段 | 必填 | 说明 |
|---|---|---|
| `format` | 是 | 固定 `cover-editor-manifest`（取值在 `script/shared/editor.mjs` 的 `MANIFEST_FORMAT`） |
| `version` | 是 | 固定 `1` |
| `root` | 是 | `.artwork-page`，取值读 `script/shared/canvas.mjs` |
| `canvas` | 是 | 固定 `{ "width": 1080, "height": 1440 }`，其他值构建失败 |
| `layerMode` | 否 | 本仓一律 `markers` |
| `assetDirs` | 否 | 图片查找目录，默认 `["./assets"]` |
| `pages[].file` | 是 | 页文件名，必须位于 manifest 所在目录内 |
| `pages[].id` / `name` | 否 | 缺省由文件名生成 |

打包器只按 `manifest.pages` 打包：目录里未登记的页会被静默丢掉，不报错。`editor-contract.mjs` 查这一条。

## fields.json 的语义

`fields.json` 是生成期内容清单，**当前没有消费者**：编辑器运行时全文不出现这个文件名，它只读自己的存档 JSON（内部 `format` 固定 `cover-studio-demo`）。打开 `covers-edit.html` 看到的文案来自页面 HTML 本身。

键仍要写对，因为契约把「键 = `data-layer` id」定死了；写错不报错，只会静默带不出值。`editor-contract.mjs` 与出图落盘前各查一次。

## 字体与 PNG

编辑器导出的 PNG 只认 base64 内嵌字体与本机已装字体；CDN `@font-face` 与同目录字体文件在屏显和 `edited.html` 上正常，在导出的 PNG 里必然回退，联网也救不回来。本仓母版走本机字体栈，不引外链字体，因此不受影响。手改页面引入外链字体时，交付说明里点明这一项。

`render.mjs` 自己出的 PNG 走 CDP，外链字体天然生效，与上面无关。

## 自检

交付目录还能不能打包，跑只读体检：

```sh
node script/editor-contract.mjs <交付目录>
```

它查：标记取值域、`data-layer` 是否重复、每页是否只有一个根节点、manifest 是否登记了目录里每一页、manifest 指向的页是否存在、每页是否仍带 `<style>`（打包硬前提）、`fields.json` 的键是否落在真图层上、`covers-edit.html` 是否早于页面。缺 manifest 只告警不代写——写入是 `editor-prep.mjs` 的事，体检保持只读。`assets/` 素材是否还在由 `editor-prep.mjs` 查（它要据此决定能不能补件），体检不重复这一条。

## 常见症状

| 症状 | 原因 | 修法 |
|---|---|---|
| 卡片里的文字改不了 | 卡片识别成 `group`，内部文字不是图层 | 给文字叶子补 `data-layer` + `data-editable="text"` |
| 图层数量很少 | 页面没标记，运行期退回「只扫根的直接子元素」 | 按上面的属性表标全 |
| 构建报「找不到 <style>」 | 页面没有页内 `<style>` 块 | 补回内联样式，别改回外链 |
| 构建报「canvas 必须为 1080×1440」 | manifest 的 `canvas` 缺失或写错 | 重新出图带 `--with-editor`，别手改 |
| 构建报「data-layer 不能带首尾空白」 | id 里混入空格 | 删空白，必要时改 id |
| 构建拒绝资源 | GIF / SVG / AVIF，或扩展名与内容不符 | 转成 PNG / JPEG / WebP 再交付 |
| 打包产物少一页 | 该页未登记进 `manifest.pages` | 重跑 `editor-prep.mjs` 或 `render --with-editor` |
| 编辑器里页面是旧的 | `covers-edit.html` 装的是打包那一刻的页面副本 | 重跑打包那一步 |
| 恢复存档提示不匹配 | 存档不是这套封面导出的，或图层 id / 片段数对不上 | 打开导出该存档时用的同一套编辑器；换封面恢复会失败且不覆盖当前内容 |
| 改字后布局被顶开 | 流式布局、`nowrap`、固定高度不足 | 关键区域绝对定位，文字容器预留空间 |
| 画面偏移或被裁 | 依赖了根节点之外的包裹层或 `body` padding | 尺寸与背景写进根节点，内容收进画布 |
