// 第二轮目检返工：N08 复原箭头 / N11 重构交错网格 / N09 字号微调 / N14 弹性 4-5 行
// N15 固定 3+6 删 cap-row / N29 图槽 3:2 + 收间距 / 母版说明头同步
import fs from 'node:fs';

const TPL = 'styles/claude-clay/templates.html';
const CSS = 'styles/claude-clay/style.css';
let tpl = fs.readFileSync(TPL, 'utf8');
let css = fs.readFileSync(CSS, 'utf8');
let applied = 0, failed = [];

function tplRep(name, oldStr, newStr) {
  if (!tpl.includes(oldStr)) { failed.push(name + ' [tpl]'); return; }
  tpl = tpl.replace(oldStr, newStr); applied++;
}
function cssRep(name, oldStr, newStr) {
  if (!css.includes(oldStr)) { failed.push(name + ' [css]'); return; }
  css = css.replace(oldStr, newStr); applied++;
}

/* ---------- N08：复原箭头（sunit 包裹，display:contents，末箭头隐藏） ---------- */
tplRep('N08 repeat 注释',
  `    <!-- repeat ×2-4: 单元 clone；条数 2-4，短名对应 cards[] -->
<div class="w-card step-card" data-repeat="cards">`,
  `    <!-- repeat ×2-4: 单元 clone；条数 2-4，短名对应 cards[]；每单元前置陶土箭头，末单元箭头由 CSS 隐藏 -->
<div class="sunit" data-repeat="cards">
  <span class="arrow">→</span>
  <div class="w-card step-card">`);
// 该单元的收尾 </div> 需要多一层：定位该 repeat 块的结束
{
  const i = tpl.indexOf('<div class="sunit" data-repeat="cards">');
  const j = tpl.indexOf('</div>\n    \n  </div>\n\n  <div class="shot shot-mid">', i);
  if (j < 0) { failed.push('N08 sunit 收尾'); }
  else {
    tpl = tpl.slice(0, j) + '</div>\n</div>\n    \n  </div>\n\n  <div class="shot shot-mid">' + tpl.slice(j + '</div>\n    \n  </div>\n\n  <div class="shot shot-mid">'.length);
    applied++;
  }
}
tplRep('N08 说明头 可以变',
  '     可以变：步骤 2-4 卡；指标 2-3 列；大图可省（正文上移）',
  '     可以变：步骤 2-4 卡（卡间陶土箭头自动跟随，末卡箭头隐藏）；指标 2-3 列；大图可省（正文上移）');
cssRep('N08 sunit CSS',
  `.n08 .steps-row .step-card{
  flex:1
}`,
  `.n08 .steps-row .step-card{
  flex:1
}

.n08 .sunit{
  display:contents
}

.n08 .sunit:last-child .arrow{
  display:none
}

.n08 .steps-row .arrow{
  align-self:center;
  flex:none;
  font-size:var(--fs-2-78);
  color:var(--clay);
  font-weight:400
}`);

/* ---------- N09：副题 / 出处行放大（金句 84px 不动，用现有档位） ---------- */
cssRep('N09 quote-sub 字号',
  `.n09 .quote-sub{
  margin-top:var(--space-4-07);
  font-size:var(--fs-2-41);`,
  `.n09 .quote-sub{
  margin-top:var(--space-4-07);
  font-size:var(--fs-2-78);`);
cssRep('N09 src 字号',
  `.n09 .src{
  margin-top:var(--space-5-56);
  font-family:var(--mono);
  font-size:var(--fs-1-76);`,
  `.n09 .src{
  margin-top:var(--space-5-56);
  font-family:var(--mono);
  font-size:var(--fs-2-04);`);

/* ---------- N11：重构为参考 A11 的三行同列交错网格（轴固定 5 节点） ---------- */
{
  const i = tpl.indexOf('<div class="mile">');
  const j = tpl.indexOf('</div>\n\n  <div class="stats">', i);
  if (i < 0 || j < 0) failed.push('N11 mile 区块定位');
  else {
    tpl = tpl.slice(0, i) + `<div class="mile">
    <div class="mrow up">
      <!-- repeat ×3-3: 固定 3 单元，短名对应 cells[]；每单元 = 卡 + 空位，末单元空位由 CSS 隐藏（占列 1/3/5） -->
<div class="mpair" data-repeat="cells">
<div class="mcell"><div class="w-card mcard up">
        <div class="m-when" data-layer="n11-txt-c" data-label="内容" data-editable="text">{{t}}</div>
        <div class="m-t" data-layer="n11-txt-d" data-label="内容" data-editable="text">{{d}}</div>
        <div class="m-d" data-layer="n11-txt-e" data-label="内容" data-editable="text">{{n}}</div>
      </div></div>
<div class="mcell"></div>
</div>
    </div>
    <div class="maxis">
      <!-- repeat ×4-4: 固定 4 实心节点，短名对应 items[]；末位空心 next 节点写死在后（共 5 节点） -->
<span class="ncell" data-repeat="items">
<span class="nd">
</span>
</span>
<span class="ncell">
<span class="nd next">
</span>
</span>
    </div>
    <div class="mrow down">
      <!-- repeat ×2-2: 固定 2 单元，短名对应 cells-2[]；每单元 = 空位 + 卡 + 空位，末单元尾部空位由 CSS 隐藏（占列 2/4） -->
<div class="mpair" data-repeat="cells-2">
<div class="mcell"></div>
<div class="mcell"><div class="w-card mcard down">
        <div class="m-when" data-layer="n11-txt-f" data-label="内容" data-editable="text">{{t}}</div>
        <div class="m-t" data-layer="n11-txt-g" data-label="内容" data-editable="text">{{d}}</div>
        <div class="m-d" data-layer="n11-txt-h" data-label="内容" data-editable="text">{{n}}</div>
      </div></div>
<div class="mcell"></div>
</div>
    </div>
  </div>` + tpl.slice(j);
    applied++;
  }
}
tplRep('N11 说明头',
  `     用途：横轴时间线：一条 2px 横轴线贯五节点，卡片上下交错悬挂
     适合：3-6 个阶段节点、按时间推进的全景概览
     可以变：节点 4-6 个；上下交错固定；末节点固定灰空心=未到`,
  `     用途：横轴时间线：一条 2px 横轴线贯五节点，卡片上下交错悬挂（上排列 1/3/5，下排列 2/4）
     适合：按时间推进的全景概览（固定 5 节点：4 实心 + 末位灰空心=未到）
     可以变：上排卡固定 3（cells），下排卡固定 2（cells-2）；末排卡标题自动转灰`);
cssRep('N11 网格改 flex 交错',
  `.n11 .mrow{
  display:grid;
  grid-template-columns:repeat(5,var(--space-17-04));
  justify-content:center
}`,
  `.n11 .mpair{
  display:contents
}

.n11 .mrow.up .mpair:last-child .mcell:last-child,
.n11 .mrow.down .mpair:last-child .mcell:last-child{
  display:none
}

.n11 .mrow.up .mpair:last-child .mcard .m-when,
.n11 .mrow.up .mpair:last-child .mcard .m-t{
  color:var(--muted)
}

.n11 .mrow{
  display:flex;
  justify-content:center
}`);
cssRep('N11 mcell 定宽',
  `.n11 .mcell{
  display:flex;
  justify-content:center
}`,
  `.n11 .mcell{
  flex:none;
  width:var(--space-17-04);
  display:flex;
  justify-content:center
}`);
cssRep('N11 轴改 flex',
  `.n11 .maxis{
  position:relative;
  display:grid;
  grid-template-columns:repeat(5,var(--space-17-04));
  justify-content:center;
  height:var(--space-1-48)
}`,
  `.n11 .maxis{
  position:relative;
  display:flex;
  justify-content:center;
  height:var(--space-1-48)
}

.n11 .ncell{
  flex:none;
  width:var(--space-17-04);
  display:grid;
  place-items:center;
  position:relative;
  z-index:1
}`);

/* ---------- N14：条目 4-5 行 + 弹性高度 ---------- */
tplRep('N14 说明头',
  '     可以变：条目 3-8 行（行距自适应）；链接可换「免费」徽章',
  '     可以变：条目 4-5 行（清单卡弹性占满，行高均分）；链接可换「免费」徽章');
tplRep('N14 repeat 注释',
  '<!-- repeat ×3-8: 单元 clone；条数 3-8，短名对应 items[] -->',
  '<!-- repeat ×4-5: 单元 clone；条数 4-5，短名对应 items[]；行高弹性均分 -->');
cssRep('N14 弹性',
  `.n14 .list-card{
  margin-top:var(--space-4-07);
  padding:var(--space-1-3) var(--space-3-52)
}

.n14 .trow{
  display:flex;
  align-items:baseline;
  gap:var(--space-1-85);
  padding:var(--space-2-41) var(--space-0-37);
  border-bottom:var(--space-0-09) solid var(--card-line)
}`,
  `.n14 .list-card{
  margin-top:var(--space-4-07);
  padding:var(--space-1-3) var(--space-3-52);
  flex:1;
  display:flex;
  flex-direction:column
}

.n14 .trow{
  display:flex;
  align-items:center;
  gap:var(--space-1-85);
  padding:var(--space-1-85) var(--space-0-37);
  border-bottom:var(--space-0-09) solid var(--card-line);
  flex:1
}`);

/* ---------- N15：items 固定 3 / shots 固定 6 / 删 cap-row ---------- */
tplRep('N15 说明头',
  `     用途：左文右图双栏：大数字条数 + 编号清单（条目名/说明一行）
     适合：3-6 条量级推荐 + 有竖版截图素材
     可以变：条目 3-6 条（行距自适应）；图格 6 格可减为 4 格
     槽位：n15-txt / n15-title / n15-v / n15-title-b / n15-txt-b / items[]（t,d,n） / shots[]（） / n15-txt-c / n15-txt-d / n15-txt-e / page-no
     限制：items.t≤2字；items.d≤4字；items.n≤21字；n15-txt≤13字；n15-title≤5字；n15-title-b≤2字；n15-v≤4字；n15-txt-b≤22字；n15-txt-c≤9字；n15-txt-d≤29字；n15-txt-e≤17字
     hl：无
     图槽：3:4 n15-img cover ×4-6（键 n15-img / n15-img-2…n15-img-6；随 shots 条数取前 N 键）`,
  `     用途：左文右图双栏：编号清单（条目名/说明一行）+ 右侧 2×3 图格
     适合：3 条量级推荐 + 有竖版截图素材（左右各 3 行，一一对位）
     可以变：条目固定 3 条（tg-row），图格固定 6 格 3 行
     槽位：n15-txt / n15-title / n15-v / n15-title-b / n15-txt-b / items[]（t,d,n） / shots[]（） / n15-txt-e / page-no
     限制：items.t≤2字；items.d≤4字；items.n≤21字；n15-txt≤13字；n15-title≤5字；n15-title-b≤2字；n15-v≤4字；n15-txt-b≤22字；n15-txt-e≤17字
     hl：无
     图槽：3:4 n15-img cover ×6（键 n15-img / n15-img-2…n15-img-6）`);
tplRep('N15 items repeat 注释',
  '      <!-- repeat ×3-6: 单元 clone；条数 3-6，短名对应 items[] -->',
  '      <!-- repeat ×3-3: 固定 3 条，短名对应 items[]；行距弹性均分 -->');
tplRep('N15 shots repeat 注释',
  '      <!-- repeat ×4-6: 单元 clone；条数 4-6，短名对应 shots[] -->',
  '      <!-- repeat ×6-6: 固定 6 格（2 列 × 3 行），短名对应 shots[] -->');
{
  const a = tpl.indexOf('  <div class="cap-row">\n<b data-layer="n15-txt-c"');
  const b = tpl.indexOf('</div>\n\n  <div class="pg-footer">', a);
  if (a < 0 || b < 0) failed.push('N15 cap-row 删除');
  else { tpl = tpl.slice(0, a) + tpl.slice(b + '</div>\n\n'.length); applied++; }
}

/* ---------- N29：图槽 3:2 + 收间距 ---------- */
tplRep('N29 说明头 图槽行',
  '     图槽：2:1 n29-img cover ×4（键 n29-img / n29-img-2…-n29-img-4） / 2:1 n29-img-b cover ×4（键 n29-img-b / n29-img-b-2…-n29-img-b-4） / 2:1 n29-img-c cover ×4（键 n29-img-c / n29-img-c-2…-n29-img-c-4） / 2:1 n29-img-d cover ×4（键 n29-img-d / n29-img-d-2…-n29-img-d-4）',
  '     图槽：3:2 cover ×4（键 n29-img / n29-img-b / n29-img-c / n29-img-d，固定 4 图各一键）');
cssRep('N29 比例 3:2',
  `.n29 .duo .shot{
  aspect-ratio:2/1
}`,
  `.n29 .duo .shot{
  aspect-ratio:3/2
}`);
cssRep('N29 seg-head 收间距',
  `.n29 .seg-head{
  display:flex;
  align-items:baseline;
  gap:var(--space-1-48);
  margin-top:var(--space-3-15);`,
  `.n29 .seg-head{
  display:flex;
  align-items:baseline;
  gap:var(--space-1-48);
  margin-top:var(--space-2-59);`);

fs.writeFileSync(TPL, tpl);
fs.writeFileSync(CSS, css);
console.log('applied:', applied, 'failed:', failed.length ? failed : 'none');
