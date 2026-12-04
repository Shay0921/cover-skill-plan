// N04 restructure: fixed notif cards -> repeat ×3-4
import fs from 'node:fs';
const file = 'styles/claude-clay/templates.html';
let src = fs.readFileSync(file, 'utf8');

const oldHead = `     用途：通知开场主视觉：64px 混排标题 / 3-4 张系统通知卡自下而上
     适合：更新 / 提醒 / 新功能语境的开场
     可以变：通知卡 3-4 条；n-app 只填数字或字母序号（1 字符）；钩子卡固定在最前（陶土描边）；时间签可省
     槽位：n04-txt / n04-title / n04-v / n04-title-b / n04-txt-b / n04-txt-d / n04-txt-c / n04-txt-e / n04-txt-f / n04-txt-g / n04-txt-i / n04-txt-h / n04-txt-j / n04-txt-k / n04-txt-l / n04-txt-n / n04-txt-m / n04-txt-o / n04-txt-p / n04-txt-q / n04-txt-r / n04-txt-t / n04-txt-s / n04-txt-u / page-no
     限制：n04-txt≤18字；n04-title≤5字；n04-title-b≤3字；n04-v≤2字；n04-txt-b≤24字；n04-txt-c≤20字；n04-txt-d≤1字符(数字或字母序号)；n04-txt-e≤8字；n04-txt-f≤20字；n04-txt-g≤40字；n04-txt-h≤20字；n04-txt-i≤1字符(数字或字母序号)；n04-txt-j≤8字；n04-txt-k≤12字；n04-txt-l≤34字；n04-txt-m≤20字；n04-txt-n≤1字符(数字或字母序号)；n04-txt-o≤2字；n04-txt-p≤13字；n04-txt-q≤5字；n04-txt-r≤35字；n04-txt-s≤28字；n04-txt-t≤4字；n04-txt-u≤17字`;
const newHead = `     用途：通知开场主视觉：64px 混排标题 / 3-4 张系统通知卡自下而上
     适合：更新 / 提醒 / 新功能语境的开场
     可以变：通知卡 3-4 条（notifs[]，末条为钩子卡陶土描边）；n-app 只填数字或字母序号（1 字符）；标题重点词 b 可省
     槽位：n04-txt / n04-title / n04-v / n04-title-b / n04-txt-b / notifs[]（a,n,t,h,b,d）/ n04-txt-s / n04-txt-t / n04-txt-u / page-no
     限制：n04-txt≤18字；n04-title≤5字；n04-title-b≤3字；n04-v≤2字；n04-txt-b≤24字；notifs.a≤1字符(数字或字母序号)；notifs.n≤20字；notifs.t≤8字；notifs.h≤13字；notifs.b≤5字；notifs.d≤34字；n04-txt-s≤28字；n04-txt-t≤4字；n04-txt-u≤17字`;
if (!src.includes(oldHead)) { console.error('N04 header not found'); process.exit(1); }
src = src.replace(oldHead, newHead);

// replace the three fixed notif blocks with one repeat unit
const startMark = `  <div class="stack n04-x14">
    <div class="notif n1">`;
const endMark = `  </div>

  <div class="stack-note">`;
const a = src.indexOf(startMark);
const b = src.indexOf(endMark);
if (a < 0 || b < 0 || b <= a) { console.error('N04 stack block not found', a, b); process.exit(1); }
const unit = `  <div class="stack n04-x14">
    <!-- repeat ×3-4: 单元 clone；条数 3-4，短名对应 notifs[]；末条自动为钩子卡（陶土描边） -->
<div class="notif" data-repeat="notifs">
      <div class="n-head">
<span class="n-app" data-layer="n04-r-a" data-label="序号" data-editable="text">{{a}}</span>
<span class="cc-txt" data-layer="n04-r-n" data-label="应用名" data-editable="text">{{n}}</span>
<span class="n-time" data-layer="n04-r-t" data-label="时间签" data-editable="text">{{t}}</span>
</div>
      <div class="n-t">
<span class="cc-txt" data-layer="n04-r-h" data-label="标题" data-editable="text">{{h}}</span>
<b data-layer="n04-r-b" data-label="重点词" data-optional data-editable="text">{{b}}</b>
</div>
      <div class="n-d" data-layer="n04-r-d" data-label="描述" data-editable="text">{{d}}</div>
    </div>
`;
src = src.slice(0, a) + unit + src.slice(b);
fs.writeFileSync(file, src);
console.log('N04 repeat unit installed');
