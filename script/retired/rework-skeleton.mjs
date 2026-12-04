// 骨架重构：页眉页脚对齐参考母版（A 系/T18）结构与布局方法
// 眼眉：no(组内序号) + t(节名=原眉标槽) + rule + right(品牌名=brand-name 系统槽)
// 页脚：left(dot + footer-id 系统槽) + pgno(page-no 机械槽)
// 同步：plan 加 nXX-no / 删署名槽字段 / meta.brand.footer；说明头槽位行增删
import fs from 'node:fs';

const tplPath = 'styles/claude-clay/templates.html';
const planPath = 'workspaces/2026-12-02-clay-coffee-full/plan.json';

let tpl = fs.readFileSync(tplPath, 'utf8');
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));

// ── catalog 分组 → slug → 组内序号
const cat = fs.readFileSync('styles/claude-clay/catalog.md', 'utf8');
const groups = [];
let cur = null;
for (const line of cat.split('\n')) {
  const g = line.match(/^## (.+?)（/);
  if (g) { cur = { name: g[1], map: {} }; groups.push(cur); continue; }
  if (cur) {
    const m = line.match(/\| (N[0-9]+) · [^|]+\| `([^`]+)`/);
    if (m) cur.map[m[2]] = String(cur.map ? Object.keys(cur.map).length + 1 : 1).padStart(2, '0');
  }
}
const ordinalOf = {};
for (const g of groups) {
  let i = 0;
  for (const slug of Object.keys(g.map)) ordinalOf[slug] = String(++i).padStart(2, '0');
}
// 上面 map 是边遍历边赋的，重算一遍保证序号正确
for (const g of groups) {
  let i = 0;
  for (const slug of Object.keys(g.map)) g.map[slug] = String(++i).padStart(2, '0');
}

const signRemoved = [];   // 被删除的署名槽字段
const noAdded = [];       // 新增的序号槽
let eyeCount = 0, footCount = 0;

// ── 1) 眼眉重构
tpl = tpl.replace(/<div class="eye">([\s\S]*?)<\/div>/g, (blk, inner) => {
  const em = inner.match(/<span class="right" data-layer="([a-z0-9-]+)"/);
  if (!em) throw new Error('eye block without right slot: ' + blk.slice(0, 120));
  const browKey = em[1];
  const prefix = browKey.replace(/-txt$/, '');
  const nm = inner.match(/<span class="no" data-layer="([a-z0-9-]+)"/);
  const noKey = nm ? nm[1] : `${prefix}-no`;
  eyeCount++;
  return `<div class="eye">
<span class="no" data-layer="${noKey}" data-label="序号" data-editable="text">{{${noKey}}}</span>
<span class="t" data-layer="${browKey}" data-label="节名" data-editable="text">{{${browKey}}}</span>
    <span class="rule">
</span>
    <span class="right" data-sys="brand-name" data-layer="sys-brand-name" data-label="品牌名" data-editable="text">咖啡备忘录</span>
  </div>`;
});

// ── 2) 页脚重构
tpl = tpl.replace(/<div class="pg-footer">([\s\S]*?)<\/div>/g, (blk, inner) => {
  const sm = inner.match(/<span data-layer="([a-z0-9-]+)" data-label="页脚署名"[^>]*>\{\{[a-z0-9-]+\}\}<\/span>/);
  if (!sm) throw new Error('footer without signature slot: ' + blk.slice(0, 160));
  signRemoved.push(sm[1]);
  footCount++;
  return `<div class="pg-footer">
    <span class="left">
<span class="dot">
</span> <span data-sys="footer-id" data-layer="sys-footer-id" data-label="页脚署名" data-editable="text">咖啡备忘录 · 记录管理参考</span>
</span>
  <span class="pgno" data-sys="page-no" data-layer="sys-page-no" data-label="页码" data-editable="text">{{page-no}}</span>
</div>`;
});

// ── 3) 说明头槽位行同步：删署名槽、加序号槽
const noKeyByPrefix = {};
for (const slug of Object.keys(ordinalOf)) {
  const num = slug.match(/^N(\d+)/)[1];
  const prefix = 'n' + num;
  // 找到该母版眉标键确认前缀（在模板里搜）
  const i = tpl.indexOf(`data-layout="${slug}"`);
  const seg = tpl.slice(i, i + 9000);
  const bm = seg.match(new RegExp(`data-layer="(n${num}-txt)"`));
  const browKey = bm ? bm[1] : `n${num}-txt`;
  noKeyByPrefix[prefix] = `${prefix === 'n29' ? 'n29-no' : browKey.replace(/-txt$/, '')}-no`.replace('-no-no', '-no');
}
// 直接按模板里重构后的 no 键收集（避免推断错误）
const noKeys = [...tpl.matchAll(/<span class="no" data-layer="([a-z0-9-]+)"/g)].map(m => m[1]);
const signKeys = [...new Set(signRemoved)];

// 说明头：限制行删署名、槽位行删署名加序号
for (const slug of Object.keys(ordinalOf)) {
  const a = tpl.indexOf(`data-layout="${slug}"`);
  const hStart = tpl.lastIndexOf('     用途：', a);
  const hEnd = tpl.indexOf('*/', a);
  let head = tpl.slice(hStart, hEnd);
  const num = slug.match(/^N(\d+)/)[1];
  const prefix = 'n' + num;
  const noKey = noKeys.find(k => k.startsWith(prefix + '-') && /-no$/.test(k)) || `${prefix}-no`;
  // 找署名键（该母版的）
  const sm = head.match(new RegExp(`${prefix}-txt-[a-z](?=[ /；]|$)`, 'g'));
  // 精确：从槽位行找带"署名"语义的键——署名键已在 signKeys 全局清单，按前缀过滤
  const signKey = signKeys.find(k => k.startsWith(prefix + '-'));
  if (signKey) {
    head = head.split(' / ' + signKey).join('').split(signKey + ' / ').join('').split(' ' + signKey).join('');
    // 限制行删对应条目
    head = head.replace(new RegExp(`；?${signKey}≤[^；]*`, 'g'), '');
  }
  // 槽位行加序号槽（插在眉标键前）
  const browKey = `${prefix}-txt`;
  if (head.includes(browKey + ' /')) head = head.replace('槽位：', `槽位：${noKey} / `);
  // 限制行加序号条目
  head = head.replace(/(限制：)/, `$1${noKey}≤2字符；`);
  tpl = tpl.slice(0, hStart) + head + tpl.slice(hEnd);
}

fs.writeFileSync(tplPath, tpl);
console.log('eye refactored:', eyeCount, '| footer refactored:', footCount);
console.log('signature slots removed:', signKeys.join(','));
console.log('no slots:', [...new Set(noKeys)].length);

// ── 4) plan 同步
for (const pg of plan.pages) {
  const f = pg.fields;
  const num = pg.layout.match(/^N(\d+)/)[1];
  const prefix = 'n' + num;
  const noKey = noKeys.find(k => k.startsWith(prefix + '-') && /-no$/.test(k)) || `${prefix}-no`;
  f[noKey] = ordinalOf[pg.layout] || '01';
  noAdded.push(`${pg.layout}:${noKey}=${f[noKey]}`);
  const signKey = signKeys.find(k => k.startsWith(prefix + '-'));
  if (signKey && signKey in f) delete f[signKey];
}
plan.meta.brand.footer = '咖啡备忘录 · 记录管理参考';
fs.writeFileSync(planPath, JSON.stringify(plan, null, 1));
console.log('plan synced; sample:', noAdded.slice(0, 6).join(' | '));
