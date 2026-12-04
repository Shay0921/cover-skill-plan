// N08 edits: remove arrows, 2:1 -> 3:2 image (width-capped, centered), spacing rhythm
import fs from 'node:fs';
const file = 'styles/claude-clay/templates.html';
let src = fs.readFileSync(file, 'utf8');

const oldHead = `     用途：定义页：导语 + 三步流程卡（陶土箭头连接）+ 2:1 大图（ph-img）+ 指标三联卡（衬线大数）。
     适合：一句话定义 + 三步上手 + 三个关键数字的概念页
     可以变：步骤 2-4 卡；指标 2-3 列；大图可省（正文上移）
     槽位：n08-no / n08-txt / n08-title / n08-title-b / n08-v / n08-txt-b / n08-txt-d / n08-txt-c / cards[]（t,d,n） / n08-txt-e / n08-txt-f / 图:n08-img / n08-txt-g / n08-txt-h / cards-2[]（t,d） / n08-txt-i / page-no
     限制：cards.t≤6字；cards.d≤3字；cards.n≤11字；cards-2.t≤3字；cards-2.d≤15字；n08-no≤2字；n08-txt≤8字；n08-title≤18字；n08-title-b≤4字；n08-v≤5字；n08-txt-b≤9字；n08-txt-c≤39字；n08-txt-d≤5字；n08-txt-e≤2字；n08-txt-f≤2字；n08-txt-g≤14字；n08-txt-h≤20字；n08-txt-i≤17字
     hl：无
     图槽：2:1 n08-img cover ×1（键 n08-img）`;
const newHead = `     用途：定义页：导语 + 三步流程卡 + 3:2 大图（ph-img，居中限宽）+ 指标三联卡（衬线大数）。
     适合：一句话定义 + 三步上手 + 三个关键数字的概念页
     可以变：步骤 2-4 卡；指标 2-3 列；大图可省（正文上移）
     槽位：n08-no / n08-txt / n08-title / n08-title-b / n08-v / n08-txt-b / n08-txt-d / n08-txt-c / cards[]（t,d,n） / 图:n08-img / n08-txt-g / n08-txt-h / cards-2[]（t,d） / n08-txt-i / page-no
     限制：cards.t≤6字；cards.d≤3字；cards.n≤11字；cards-2.t≤3字；cards-2.d≤15字；n08-no≤2字；n08-txt≤8字；n08-title≤18字；n08-title-b≤4字；n08-v≤5字；n08-txt-b≤9字；n08-txt-c≤39字；n08-txt-d≤5字；n08-txt-g≤14字；n08-txt-h≤20字；n08-txt-i≤17字
     hl：无
     图槽：3:2 n08-img cover ×1（键 n08-img）`;
if (!src.includes(oldHead)) { console.error('N08 header not found'); process.exit(1); }
src = src.replace(oldHead, newHead);

// remove the two arrow spans (both inside .steps-row, after the repeat unit)
const oldArrows = `    <span class="arrow" data-layer="n08-txt-e" data-label="内容" data-editable="text">{{n08-txt-e}}</span>
    
    <span class="arrow" data-layer="n08-txt-f" data-label="内容" data-editable="text">{{n08-txt-f}}</span>
    `;
if (!src.includes(oldArrows)) { console.error('N08 arrows not found'); process.exit(1); }
src = src.replace(oldArrows, '    ');

// image ratio in template
const oldImg = `<img class="ph-img__img" data-slot="image" data-layer="n08-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="2:1">
<span class="ph-img__label">SCREENSHOT · 组件目录页 · 2:1</span>`;
const newImg = `<img class="ph-img__img" data-slot="image" data-layer="n08-img" data-label="图槽" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==" alt="" data-ratio="3:2">
<span class="ph-img__label">SCREENSHOT · 组件目录页 · 3:2</span>`;
if (!src.includes(oldImg)) { console.error('N08 img tag not found'); process.exit(1); }
src = src.replace(oldImg, newImg);
fs.writeFileSync(file, src);
console.log('N08 template edited');
