// Round4 返工：N30-N37 布局/图槽/结构修正
// - N30 图 3:2 + 间距收紧 + ck 3-4
// - N31 删 .next（n31-txt-k）
// - N32 term 重构（编号步骤行）+ 删 params 卡 + 图 3:2
// - N33 图 3:2 + 聊天卡补空
// - N34 参照 A34 重构编辑器（行号 repeat + 代码行 repeat ×6-10）
// - N35/N36 间距微调
// - N37 删 .check.off 静态块 + check 4-6
// 安全：锚点必须全局唯一命中 1 次；每个 section 修改前后 div 配平不变。
import fs from 'node:fs';

const ROOT = 'D:/AI/html2png/mine/cover-skill-plan';
const TPL = `${ROOT}/styles/claude-clay/templates.html`;
const CSS = `${ROOT}/styles/claude-clay/style.css`;
const PLAN = `${ROOT}/workspaces/2026-12-02-clay-coffee-full/plan.json`;

let tpl = fs.readFileSync(TPL, 'utf8');
let css = fs.readFileSync(CSS, 'utf8');
const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));

const bal = (s) => (s.match(/<div\b/g) || []).length - (s.match(/<\/div>/g) || []).length;

function sectionRange(html, slug) {
  const open = `<section data-layout="${slug}">`;
  const a = html.indexOf(open);
  if (a < 0) throw new Error(`section ${slug} 不存在`);
  const close = '</section>';
  const b = html.indexOf(close, a);
  if (b < 0) throw new Error(`section ${slug} 未闭合`);
  return [a, b + close.length];
}

// section 内替换
function patchSection(slug, pairs) {
  const [a, b] = sectionRange(tpl, slug);
  let sec = tpl.slice(a, b);
  const before = bal(sec);
  for (const [from, to] of pairs) {
    const n = sec.split(from).length - 1;
    if (n !== 1) throw new Error(`${slug}: 锚点命中 ${n} 次（须 1）：${from.slice(0, 90).replace(/\n/g, '\\n')}…`);
    sec = sec.replace(from, to);
  }
  if (bal(sec) !== before) throw new Error(`${slug}: div 配平变化 ${before}→${bal(sec)}`);
  tpl = tpl.slice(0, a) + sec + tpl.slice(b);
  console.log(`  ✓ section ${slug}`);
}

// 全文唯一替换（用于 section 外的说明头注释）
function patchTpl(from, to) {
  const n = tpl.split(from).length - 1;
  if (n !== 1) throw new Error(`tpl: 锚点命中 ${n} 次（须 1）：${from.slice(0, 90).replace(/\n/g, '\\n')}…`);
  tpl = tpl.replace(from, to);
}

// 说明头整体重写（按 master 标题行定位到块尾 -->）
function patchHeader(titleLine, newBody) {
  const head = `<!-- ============ ${titleLine}`;
  const a = tpl.indexOf(head);
  if (a < 0) throw new Error(`说明头不存在：${titleLine}`);
  const b = tpl.indexOf('-->', a);
  if (b < 0) throw new Error(`说明头未闭合：${titleLine}`);
  tpl = tpl.slice(0, a) + newBody + tpl.slice(b + 3);
  console.log(`  ✓ header ${titleLine.split(' ')[0]}`);
}

function patchCss(from, to) {
  const n = css.split(from).length - 1;
  if (n !== 1) throw new Error(`css: 锚点命中 ${n} 次（须 1）：${from.slice(0, 90).replace(/\n/g, '\\n')}…`);
  css = css.replace(from, to);
}

/* ---------------- 模板 ---------------- */

// ---- N30：图 3:2 + 标签 + ck 3-4
patchSection('N30-step-detail', [
  [`data-layer="n30-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="2:1">
<span class="ph-img__label">SCREENSHOT · 第 3 步「接数据源」界面 · 2:1</span>`,
   `data-layer="n30-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="3:2">
<span class="ph-img__label">SCREENSHOT · 方案卡冲煮步骤界面 · 3:2</span>`],
  [`<!-- repeat ×2-4: 单元 clone；条数 2-4，短名对应 items[] -->`,
   `<!-- repeat ×3-4: 单元 clone；条数 3-4，短名对应 items[] -->`],
]);
patchTpl('用途：一步一页的深挖：全宽 2:1 大图（ph-img）压顶，下接左右',
  '用途：一步一页的深挖：全宽 3:2 大图（ph-img）压顶，下接左右');
patchTpl('可以变：进度段 3-6 段；检查点 2-4 条；点评块可省',
  '可以变：进度段 3-6 段；检查点 3-4 条；点评块可省');
patchTpl('n30-txt-i≤13字；条数 2-4，短名对应 items[]',
  'n30-txt-i≤13字；条数 3-4，短名对应 items[]');

// ---- N31：删 .next
patchSection('N31-steps-pair', [
  [`<span data-layer="n31-txt-j" data-label="内容" data-editable="text">{{n31-txt-j}}</span>
<span class="next" data-layer="n31-txt-k" data-label="内容" data-editable="text">{{n31-txt-k}}</span>`,
   `<span data-layer="n31-txt-j" data-label="内容" data-editable="text">{{n31-txt-j}}</span>`],
]);
patchTpl('points[]（t） / n31-txt-j / n31-txt-k / page-no',
  'points[]（t） / n31-txt-j / page-no');
patchTpl('n31-txt-j≤15字；n31-txt-k≤4字；条数 2-3',
  'n31-txt-j≤15字；条数 2-3');

// ---- N32：term 重构 + 删 params 卡 + 图 3:2
patchSection('N32-prompt-tutorial', [
  [`  <div class="term">
    <div>
<span class="dollar" data-layer="n32-txt-b" data-label="内容" data-editable="text">{{n32-txt-b}}</span>
<span class="cm" data-layer="n32-txt-c" data-label="内容" data-editable="text">{{n32-txt-c}}</span>
</div>
    <div>
<span class="cc-txt" data-layer="n32-txt-d" data-label="内容" data-editable="text">{{n32-txt-d}}</span>
<span class="var" data-layer="n32-txt-f" data-label="内容" data-editable="text">{{n32-txt-f}}</span>
<span class="cc-txt" data-layer="n32-txt-e" data-label="内容" data-editable="text">{{n32-txt-e}}</span>
</div>
    <div>
<!-- repeat ×3-5: 单元 clone；条数 3-5，短名对应 items[] -->
<span class="cc-txt" data-layer="n32-txt-g" data-label="内容" data-editable="text" data-repeat="items">{{t}}</span>
<span class="var" data-layer="n32-txt-j" data-label="内容" data-editable="text">{{n32-txt-j}}</span>
<span class="var" data-layer="n32-txt-k" data-label="内容" data-editable="text">{{n32-txt-k}}</span>
</div>
    <div data-layer="n32-txt-l" data-label="内容" data-editable="text">{{n32-txt-l}}</div>
  </div>

  <div class="w-card params">
    <!-- repeat ×2-4: 单元 clone；条数 2-4，短名对应 items-2[] -->
<div class="pr" data-repeat="items-2">
<span class="pk" data-layer="n32-txt-m" data-label="内容" data-editable="text">{{t}}</span>
<span class="pd">
<b data-layer="n32-txt-o" data-label="重点词" data-editable="text">{{d}}</b>
<span class="cc-txt" data-layer="n32-txt-n" data-label="内容" data-editable="text">{{n}}</span>
</span>
</div>
    
    
  </div>`,
   `  <div class="term">
    <div>
<span class="dollar" data-layer="n32-txt-b" data-label="内容" data-editable="text">{{n32-txt-b}}</span>
<span class="cm" data-layer="n32-txt-c" data-label="内容" data-editable="text">{{n32-txt-c}}</span>
</div>
    <!-- repeat ×3-5: 单元 clone；条数 3-5，短名对应 items[] -->
    <div class="ln" data-repeat="items">
<span class="num" data-layer="n32-txt-g" data-label="步骤号" data-editable="text">{{t}}</span>
<span class="cc-txt" data-layer="n32-txt-h" data-label="步骤" data-editable="text">{{d}}</span>
</div>
    <div class="tm">
<span class="var" data-layer="n32-txt-j" data-label="要点" data-editable="text">{{n32-txt-j}}</span>
<span class="var" data-layer="n32-txt-k" data-label="要点" data-editable="text">{{n32-txt-k}}</span>
<span class="cm" data-layer="n32-txt-l" data-label="内容" data-editable="text">{{n32-txt-l}}</span>
</div>
  </div>`],
  [`data-layer="n32-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="2:1">
<span class="ph-img__label">SCREENSHOT · Agent 执行结果 · 2:1</span>`,
   `data-layer="n32-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="3:2">
<span class="ph-img__label">SCREENSHOT · 方案卡实拍 · 3:2</span>`],
]);
patchHeader('N32 · 提示词教程', `<!-- ============ N32 · 提示词教程 ============
     用途：提示词 / 步骤模板教程页：黑终端承载编号步骤（3-5 行），下接全宽 3:2 实拍
     适合：可照抄即用的冲煮步骤模板 + 全程时长要点
     可以变：模板 3-5 行；效果图可省
     槽位：n32-eyeno / n32-txt / n32-title / n32-title-b / n32-v / n32-txt-b / n32-txt-c / items[]（t,d） / n32-txt-j / n32-txt-k / n32-txt-l / 图:n32-img / n32-txt-v / n32-txt-w / page-no
     限制：n32-eyeno≤2字符；items.t≤2字；items.d≤24字；n32-txt≤15字；n32-title≤6字；n32-title-b≤8字；n32-v≤3字；n32-txt-b≤2字；n32-txt-c≤22字；n32-txt-j≤8字；n32-txt-k≤8字；n32-txt-l≤12字；n32-txt-v≤9字；n32-txt-w≤27字；条数 3-5，短名对应 items[]-->`);

// ---- N33：图 3:2
patchSection('N33-prompt-effect', [
  [`data-layer="n33-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="2:1">
<span class="ph-img__label">IMG · 生成效果图 · 2:1</span>`,
   `data-layer="n33-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="3:2">
<span class="ph-img__label">IMG · 生成效果图 · 3:2</span>`],
]);
patchTpl('用途：效果展示页：2:1 生成效果图（ph-img）在上 + 聊天窗卡在下',
  '用途：效果展示页：3:2 生成效果图（ph-img）在上 + 聊天窗卡在下');
patchTpl('槽位：n34-no / n33-eyeno', '槽位：n33-eyeno');
patchTpl('限制：n34-no≤2字符；n33-eyeno≤2字符', '限制：n33-eyeno≤2字符');

// ---- N34：编辑器重构（A34 参照：行号列 + 代码列，各 6-10 行）
patchSection('N34-code-editor', [
  [`    <div class="tbody">
      <div class="lines">
<!-- repeat ×6-10: 单元 clone；条数 6-10，短名对应 items[] -->
<span class="cc-txt" data-layer="n34-txt-g" data-label="内容" data-editable="text" data-repeat="items">{{t}}</span>
<br>
<br>
<br>
<br>
<br>
<br>
<br>
<br>
<br>
</div>
      <pre class="code">
<span class="c" data-layer="n34-txt-u" data-label="内容" data-editable="text">{{n34-txt-u}}</span>
<!-- repeat ×4-4: 单元 clone；条数固定 4，短名对应 items-2[] -->
<span class="k" data-layer="n34-k" data-label="条目名" data-editable="text" data-repeat="items-2">{{t}}</span>
<!-- repeat ×4-4: 单元 clone；条数固定 4，短名对应 items-3[] -->
<span class="cc-txt" data-layer="n34-txt-q" data-label="内容" data-editable="text" data-repeat="items-3">{{t}}</span>
<!-- repeat ×3-3: 单元 clone；条数固定 3，短名对应 items-4[] -->
<span class="s" data-layer="n34-txt-v" data-label="内容" data-editable="text" data-repeat="items-4">{{t}}</span>



<span class="f" data-layer="n34-txt-x" data-label="内容" data-editable="text">{{n34-txt-x}}</span>

<span class="c" data-layer="n34-txt-y" data-label="内容" data-editable="text">{{n34-txt-y}}</span>
</pre>
    </div>`,
   `    <div class="tbody">
      <div class="lines">
<!-- repeat ×6-10: 单元 clone；条数 6-10，短名对应 items[] -->
<span class="cc-txt" data-layer="n34-txt-g" data-label="行号" data-editable="text" data-repeat="items">{{t}}</span>
</div>
      <pre class="code">
<!-- repeat ×6-10: 单元 clone；条数 6-10，短名对应 items-2[] -->
<span class="cl" data-layer="n34-cl" data-label="代码行" data-editable="text" data-repeat="items-2">{{d}}</span>
</pre>
    </div>`],
]);
patchHeader('N34 · 代码编辑器', `<!-- ============ N34 · 代码编辑器 ============
     用途：单段代码展示：编辑器窗（标签页 3 枚 / 行号 + 高亮代码 / 状态栏）+ 释义卡 + 说明行
     适合：单段 SQL / 命令的展示与讲解（6-10 行）；行内关键词用 <strong> 高亮
     可以变：标签页文案；状态栏左右；代码 6-10 行
     槽位：n34-eyeno / n34-txt / n34-title / n34-v / n34-txt-b / n34-txt-c / n34-txt-d / n34-txt-e / n34-txt-f / items[]（t） / items-2[]（d） / n34-txt-aa / n34-txt-ab / items-5[]（t,d,n,v） / n34-txt-af / n34-txt-ag / page-no
     限制：n34-eyeno≤2字符；items.t≤2字；items-2.d≤28字；n34-txt≤22字；n34-title≤5字；n34-v≤4字；n34-txt-b≤26字；n34-txt-c≤3字；n34-txt-d≤10字；n34-txt-e≤10字；n34-txt-f≤9字；n34-txt-aa≤19字；n34-txt-ab≤23字；items-5.t≤4字；items-5.d≤8字；items-5.n≤4字；items-5.v≤8字；n34-txt-af≤4字；n34-txt-ag≤20字
     hl：无
     图槽：无
-->`);

// ---- N35/N36 说明头清理（n37-no / n36-no 残留垃圾槽）
patchTpl('槽位：n37-no / n36-no / n35-eyeno', '槽位：n35-eyeno');
patchTpl('限制：n37-no≤2字符；n36-no≤2字符；n35-eyeno≤2字符；n35-eyeno≤2字；',
  '限制：n35-eyeno≤2字符；');
patchTpl('槽位：n36-eyeno / n36-no / n36-txt', '槽位：n36-eyeno / n36-txt');
patchTpl('限制：n36-eyeno≤2字符；n36-no≤2字；n36-txt≤24字', '限制：n36-eyeno≤2字符；n36-txt≤24字');

// ---- N37：删 .check.off 静态块 + check 4-6
patchSection('N37-checklist', [
  [`<!-- repeat ×3-6: 单元 clone；条数 3-6，短名对应 checks[] -->`,
   `<!-- repeat ×4-6: 单元 clone；条数 4-6，短名对应 checks[] -->`],
  [`
    <div class="check off">
      <span class="box">
</span>
      <div class="t">
<span class="cc-txt" data-layer="n37-t-e" data-label="内容" data-editable="text">{{n37-t-e}}</span>
<small data-layer="n37-txt-f" data-label="内容" data-editable="text">{{n37-txt-f}}</small>
</div>
    </div>
`, '\n'],
]);
patchTpl('用途：勾选清单：五行勾选卡（34px 方角框，陶土底白勾 / 灰划掉两态，主文 + small 次行）+ 行动卡（陶土描边 + 衬线大字 + 陶土按钮）。',
  '用途：勾选清单：勾选卡（34px 方角框，陶土底白勾，主文 + small 次行）+ 行动卡（陶土描边 + 衬线大字 + 陶土按钮）。');
patchTpl('可以变：行 3-6；划掉行 0-2；按钮文案', '可以变：行 4-6；按钮文案');
patchTpl('checks[]（t,d） / n37-t-e / n37-txt-f / n37-t-f', 'checks[]（t,d） / n37-t-f');
patchTpl('n37-v≤3字；n37-t-e≤14字；n37-txt-f≤19字；n37-t-f≤11字', 'n37-v≤3字；n37-t-f≤11字');

/* ---------------- CSS ---------------- */

// N30
patchCss(`.n30 .shot-big{
  aspect-ratio:2/1;
  margin-top:var(--space-3-15)
}`, `.n30 .shot-big{
  aspect-ratio:3/2;
  margin-top:var(--space-2-59)
}

.n30 .title{
  margin-top:var(--space-3-33)
}

.n30 .cap-row{
  margin-top:var(--space-1-11)
}`);
patchCss(`.n30 .sd{
  display:grid;
  grid-template-columns:1fr 1.12fr;
  gap:var(--space-2-41);
  margin-top:var(--space-2-41);
  align-items:start
}`, `.n30 .sd{
  display:grid;
  grid-template-columns:1fr 1.12fr;
  gap:var(--space-2-41);
  margin-top:var(--space-1-85);
  align-items:start
}`);
patchCss(`.n30 .r-name{
  font-size:var(--fs-3-33);
  font-weight:700;
  color:var(--ink);
  margin-top:var(--space-2-04);
  line-height:var(--lh-1-3)
}`, `.n30 .r-name{
  font-size:var(--fs-3-33);
  font-weight:700;
  color:var(--ink);
  margin-top:var(--space-1-85);
  line-height:var(--lh-1-3)
}`);

// N31 删 .next
patchCss(`.n31 .stepfoot .next{
  margin-left:auto;
  color:var(--clay);
  font-weight:700
}

`, '');

// N32
patchCss(`.n32 .term{
  margin-top:var(--space-2-59);
  font-size:var(--fs-1-94);
  line-height:var(--lh-2-05);
  padding:var(--space-2-78) var(--space-3-52)
}`, `.n32 .term{
  margin-top:var(--space-1-85);
  font-size:var(--fs-1-94);
  line-height:var(--lh-1-9);
  padding:var(--space-2-41) var(--space-3-52)
}

.n32 .title{
  margin-top:var(--space-2-59)
}

.n32 .term .ln{
  display:flex;
  align-items:baseline;
  gap:var(--space-1-48)
}

.n32 .term .num{
  flex:none;
  color:var(--c-8a8a96)
}

.n32 .term .tm{
  display:flex;
  align-items:baseline;
  gap:var(--space-1-11)
}`);
patchCss(`.n32 .params{
  margin-top:var(--space-1-85);
  padding:var(--space-0-93) var(--space-3-33)
}

.n32 .pr{
  display:flex;
  align-items:baseline;
  gap:var(--space-1-85);
  padding:var(--space-1-67) var(--space-0-37);
  border-bottom:var(--space-0-09) solid var(--card-line)
}

.n32 .pr:last-child{
  border-bottom:none
}

.n32 .pr .pk{
  flex:none;
  font-family:var(--mono);
  font-size:var(--fs-1-76);
  font-weight:700;
  color:var(--clay);
  width:var(--space-18-52)
}

.n32 .pr .pd{
  font-size:var(--fs-1-94);
  color:var(--body);
  line-height:var(--lh-1-55)
}

.n32 .pr .pd b{
  color:var(--ink)
}

`, '');
patchCss(`.n32 .shot-big{
  aspect-ratio:2/1;
  margin-top:var(--space-1-85)
}`, `.n32 .shot-big{
  aspect-ratio:3/2;
  margin-top:var(--space-1-48)
}

.n32 .cap-row{
  margin-top:var(--space-1-11)
}`);

// N33
patchCss(`.n33 .fx-shot{
  aspect-ratio:2/1;
  margin-top:var(--space-3-33)
}`, `.n33 .fx-shot{
  aspect-ratio:3/2;
  margin-top:var(--space-3-33)
}`);
patchCss(`  padding:var(--space-1-48) var(--space-2-41);
  border-bottom:var(--space-0-09) solid var(--card-line)
}

.n33 .chatbar .ava{`, `  padding:var(--space-1-67) var(--space-2-41);
  border-bottom:var(--space-0-09) solid var(--card-line)
}

.n33 .chatbar .ava{`);
patchCss(`.n33 .chatbody{
  padding:var(--space-2-96) var(--space-3-15);`, `.n33 .chatbody{
  padding:var(--space-3-33) var(--space-3-15);`);
patchCss(`  gap:var(--space-1-3);
  padding:var(--space-1-3) var(--space-2-41);
  border-top:var(--space-0-09) dashed var(--card-line);`, `  gap:var(--space-1-3);
  padding:var(--space-1-67) var(--space-2-41);
  border-top:var(--space-0-09) dashed var(--card-line);`);

// N34
patchCss(`.n34 .code .s{
  color:var(--code-green)
}`, `.n34 .code .s{
  color:var(--code-green)
}

.n34 .lines span{
  display:block
}

.n34 .code .cl{
  display:block
}

.n34 .code strong{
  color:var(--c-eda283);
  font-weight:700
}`);
patchCss(`.n34-x62 { margin-top:var(--space-1-85) }`, `.n34-x62 { margin-top:var(--space-2-41) }`);
patchCss(`.n34 .breaks{
  margin-top:var(--space-2-41);
  padding:var(--space-0-93) var(--space-3-15)
}`, `.n34 .breaks{
  margin-top:var(--space-3-15);
  padding:var(--space-0-93) var(--space-3-15)
}`);
patchCss(`  gap:var(--space-1-85);
  padding:var(--space-1-57) var(--space-0-37);
  border-bottom:var(--space-0-09) solid var(--card-line)
}

.n34 .brk:last-child{`, `  gap:var(--space-1-85);
  padding:var(--space-2-04) var(--space-0-37);
  border-bottom:var(--space-0-09) solid var(--card-line)
}

.n34 .brk:last-child{`);

// N35 微调
patchCss(`.n35 .duo{
  display:grid;
  grid-template-columns:1fr 1.05fr;
  gap:var(--space-2-59);
  margin-top:var(--space-2-41);
  align-items:start
}`, `.n35 .duo{
  display:grid;
  grid-template-columns:1fr 1.05fr;
  gap:var(--space-2-59);
  margin-top:var(--space-3-15);
  align-items:start
}`);
patchCss(`.n35 .term{
  margin-top:var(--space-1-67);
  font-size:var(--fs-1-94)
}`, `.n35 .term{
  margin-top:var(--space-2-22);
  font-size:var(--fs-1-94)
}`);

// N36 微调
patchCss(`.n36 .shot-big{
  aspect-ratio:2/1;
  margin-top:var(--space-1-67)
}`, `.n36 .shot-big{
  aspect-ratio:2/1;
  margin-top:var(--space-2-04)
}`);
patchCss(`.n36 .duo{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:var(--space-2-41);
  margin-top:var(--space-1-3)
}`, `.n36 .duo{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:var(--space-2-41);
  margin-top:var(--space-1-85)
}`);
patchCss(`.n36 .note-block{
  padding:var(--space-1-85) var(--space-3-15)
}`, `.n36 .note-block{
  padding:var(--space-2-41) var(--space-3-15)
}`);

// N37
patchCss(`.n37 .check.off .box{
  border-color:var(--card-line)
}

.n37 .check.off .t{
  color:var(--muted);
  position:relative
}

.n37 .check.off .t::before{
  content:"";
  position:absolute;
  left:-4px;
  right:-4px;
  top:calc(50% - var(--space-0-09));
  height:var(--space-0-19);
  background:var(--muted)
}

.n37 .check.off .t small{
  position:relative
}

`, '');
patchCss(`  gap:var(--space-2-04);
  padding:var(--space-2-41) var(--space-3-33);
  border-bottom:var(--space-0-14) solid var(--card-line)`, `  gap:var(--space-2-04);
  padding:var(--space-2-78) var(--space-3-52);
  border-bottom:var(--space-0-14) solid var(--card-line)`);
patchCss(`  border-radius:var(--radius-1-85);
  margin-top:var(--space-2-78);
  padding:var(--space-2-59) var(--space-3-33);
  box-shadow:0 var(--space-0-74) var(--space-2-22) rgba(217,119,87,.14)`, `  border-radius:var(--radius-1-85);
  margin-top:var(--space-3-15);
  padding:var(--space-2-59) var(--space-3-33);
  box-shadow:0 var(--space-0-74) var(--space-2-22) rgba(217,119,87,.14)`);

/* ---------------- plan.json ---------------- */

function fields(nn) {
  const p = plan.pages.find(x => x.nn === String(nn));
  if (!p) throw new Error(`page nn=${nn} 不存在`);
  return p.fields;
}

// N30
Object.assign(fields(16), { 'n30-img': 'crops/7881-mid-3x2.png' });

// N31 删 n31-txt-k
delete fields(17)['n31-txt-k'];

// N32：items → 4 步骤行；j/k/l/w 更新；删 d/e/f/m/n/o 与 items-2
{
  const f = fields(18);
  f.items = [
    { t: '1', d: '00:00 闷蒸，注水 45ml 等 30 秒' },
    { t: '2', d: '00:45 绕圈注水至 120ml' },
    { t: '3', d: '01:30 中心定点注水至 200ml' },
    { t: '4', d: '02:10 补足 240ml，移开滤杯' },
  ];
  f['n32-txt-j'] = '全程 02:30';
  f['n32-txt-k'] = '水粉比 1:16';
  f['n32-txt-l'] = '跟着计时页走';
  f['n32-txt-w'] = '研磨中细 · 水温 92℃ · 咖啡因 208.7mg';
  f['n32-img'] = 'crops/7881-top-3x2.png';
  for (const k of ['n32-txt-d', 'n32-txt-e', 'n32-txt-f', 'n32-txt-m', 'n32-txt-n', 'n32-txt-o', 'items-2']) delete f[k];
}

// N33
Object.assign(fields(19), { 'n33-img': 'crops/7883-top-3x2.png' });

// N34：items 1-10 行号 + items-2 10 行代码（strong 关键词）；删 u/x/y 与 items-3/4
{
  const f = fields(20);
  f.items = Array.from({ length: 10 }, (_, i) => ({ t: String(i + 1) }));
  f['items-2'] = [
    { d: '-- 方案与记录分表，删改互不误伤' },
    { d: '<strong>create table</strong> plans (' },
    { d: '  id text primary key,' },
    { d: '  params jsonb, -- 参数快照' },
    { d: '  updated_at timestamptz' },
    { d: ');' },
    { d: '<strong>create table</strong> records (' },
    { d: '  id text primary key,' },
    { d: '  plan_id text references plans(id),' },
    { d: '  snapshot jsonb -- 记录自带参数' },
  ];
  for (const k of ['n34-txt-u', 'n34-txt-x', 'n34-txt-y', 'items-3', 'items-4']) delete f[k];
}

// N37：删 off 块两槽
delete fields(23)['n37-t-e'];
delete fields(23)['n37-txt-f'];

/* ---------------- 写盘 ---------------- */

fs.writeFileSync(TPL, tpl);
fs.writeFileSync(CSS, css);
fs.writeFileSync(PLAN, JSON.stringify(plan, null, 2) + '\n');
console.log('Round4 返工完成：templates.html / style.css / plan.json 已写盘');
