// N07 restructure: rows -> repeat with per-row hot; remove toc-note
import fs from 'node:fs';
const file = 'styles/claude-clay/templates.html';
let src = fs.readFileSync(file, 'utf8');

// 1) header comment
const oldHead = `     用途：阅读地图：导语箭头句 + 8 行组级目录（mono 序号 / 黑体名 / 灰描述 / mono 页码段，hot 行陶土强调）+ 收尾注。
     适合：8 页以上的长内容开篇导航
     可以变：行 6-12；hot 行 2-3；页码段可换单页码；描述可省
     槽位：n07-txt / n07-title / n07-title-b / n07-v / n07-txt-b / n07-txt-d / n07-txt-c / items[]（t,d,n,v） / n07-no-c / n07-name-c / n07-d-c / n07-txt-g / n07-no-g / n07-name-g / n07-d-g / n07-txt-k / n07-txt-m / n07-txt-n / page-no
     限制：items.t≤2字；items.d≤9字；items.n≤29字；items.v≤6字；n07-txt≤21字；n07-title≤5字；n07-title-b≤2字；n07-v≤4字；n07-txt-b≤12字；n07-txt-c≤17字；n07-txt-d≤40字；n07-no-c≤2字；n07-name-c≤12字；n07-d-c≤13字；n07-txt-g≤6字；n07-no-g≤2字；n07-name-g≤11字；n07-d-g≤23字；n07-txt-k≤6字；n07-txt-m≤40字；n07-txt-n≤17字`;
const newHead = `     用途：阅读地图：导语箭头句 + 6-9 行组级目录（mono 序号 / 黑体名 / 灰描述 / mono 页码段，hot 行陶土强调）。
     适合：8 页以上的长内容开篇导航
     可以变：行 6-9（items[]，行高弹性均分）；hot 行 0-2（条目给 hot:" hot" 高亮，其余填 ""）；页码段可换单页码；描述可省
     槽位：n07-txt / n07-title / n07-title-b / n07-v / n07-txt-b / n07-txt-d / n07-txt-c / items[]（t,d,n,v,hot）/ n07-txt-n / page-no
     限制：items.t≤2字；items.d≤9字；items.n≤29字；items.v≤6字；n07-txt≤21字；n07-title≤5字；n07-title-b≤2字；n07-v≤4字；n07-txt-b≤12字；n07-txt-c≤17字；n07-txt-d≤40字；n07-txt-n≤17字`;
if (!src.includes(oldHead)) { console.error('N07 header not found'); process.exit(1); }
src = src.replace(oldHead, newHead);

// 2) repeat unit with hot class injection + comment count 6-12 -> 6-9
const oldUnit = `    <!-- repeat ×6-12: 单元 clone；条数 6-12，短名对应 items[] -->
<div class="row" data-repeat="items">`;
const newUnit = `    <!-- repeat ×6-9: 单元 clone；条数 6-9，短名对应 items[]；hot:" hot" 为高亮行 -->
<div class="row{{hot}}" data-repeat="items" data-optional>`;
if (!src.includes(oldUnit)) { console.error('N07 unit comment not found'); process.exit(1); }
src = src.replace(oldUnit, newUnit);

// 3) cut: from first fixed hot row to just before pg-footer; insert .toc close + drop toc-note
const a = src.indexOf('<div class="row hot">');
const b = src.indexOf('<div class="pg-footer">', a);
if (a < 0 || b < 0) { console.error('N07 cut boundaries not found', a, b); process.exit(1); }
src = src.slice(0, a) + '    \n  </div>\n\n  ' + src.slice(b);
fs.writeFileSync(file, src);
console.log('N07 restructured');
