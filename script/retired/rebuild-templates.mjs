// 模板逆向重建 v3：从 v3 交付成品 HTML + plan.json 重建 templates.html
// 同时落位新骨架（眼眉 no+t+rule+right(品牌) / 页脚 left(dot+footer-id)+pgno）
// 用法：node script/rebuild-templates.mjs [--sample=slug,slug]
import fs from 'node:fs';
import path from 'node:path';

const WS = 'workspaces/2026-12-02-clay-coffee-full';
const DELIV = 'D:/AI/html2png/mine/appImage/咖啡小程序/outputs/2026-12-02-clay-咖啡备忘录-全母版目检-v3';
const OUT = 'styles/claude-clay/templates.html.rebuilt';
const PH_IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AwAI/AL+eMSysAAAAABJRU5ErkJggg==';
const VOID = new Set(['img', 'br', 'hr', 'input']);

const plan = JSON.parse(fs.readFileSync(WS + '/plan.json', 'utf8'));
const damaged = fs.readFileSync('styles/claude-clay/templates.html', 'utf8');
const recHeaders = JSON.parse(fs.readFileSync(WS + '/recovered-headers.json', 'utf8'));
const dmgHeaders = JSON.parse(fs.readFileSync(WS + '/damaged-headers.json', 'utf8'));

const argSample = process.argv.find(a => a.startsWith('--sample='));
const sampleSet = argSample ? argSample.split('=')[1].split(',') : null;

// ── catalog 解析
const catLines = fs.readFileSync('styles/claude-clay/catalog.md', 'utf8').split('\n');
const groups = []; let cur = null;
for (const line of catLines) {
  const g = line.match(/^## (.+?)（\d+ 张）/);
  if (g) { cur = { name: g[1], members: [] }; groups.push(cur); continue; }
  if (!cur) continue;
  const m = line.match(/\| (N\d+) · ([^|]+?) \| `([^`]+)` \|/);
  if (m) cur.members.push({ num: m[1], name: m[2].trim(), slug: m[3] });
}
const GROUP_ID = { '封面': 'g-cover', '步骤': 'g-steps', '清单': 'g-lists', '对比': 'g-compare', '演示': 'g-demo', '数据': 'g-data', '转化': 'g-convert', '结尾': 'g-ending', '内容': 'g-content' };
const GROUP_HINT = { '封面': '开篇首选池 · 主张 + 主视觉', '步骤': '上手路径 · 教学 + 流程演示', '清单': '入口 / 资源 / 证据清单', '对比': '横评 / 取舍 / 并列观察', '演示': '图墙 / 手机 / 界面展示', '数据': '指标 / 图表 / 口径', '转化': '边界 / 信任 / 行动', '结尾': '收束 / 金句 / 落款', '内容': '版式补空池 · 编排变体' };

const SIGN_KEYS = 'n01-txt-i,n04-txt-u,n05-txt-e,n06-txt-f,n29-txt-s,n30-txt-o,n31-txt-l,n32-txt-x,n33-txt-m,n34-txt-ah,n35-txt-u,n36-txt-k,n37-txt-i,n38-txt-aa,n39-txt-r,n07-txt-n,n08-txt-i,n09-txt-j,n10-txt-m,n11-txt-w,n12-txt-x,n13-txt-ad,n14-txt-k,n15-txt-e,n16-txt-ad,n40-txt-an,n41-txt-af,n42-txt-ad,n43-txt-q,n17-txt-k,n18-txt-n,n19-txt-d,n20-txt-d,n21-txt-g,n22-txt-j,n23-txt-p,n24-txt-g,n25-txt-r,n26-txt-j,n27-txt-b,n28-txt-i,n44-txt-e,n45-txt-t,n46-txt-ah,n47-txt-as,n48-txt-l,n49-txt-u,n50-txt-n,n51-txt-u,n52-txt-m,n53-txt-j,n54-txt-l,n55-txt-m,n56-txt-h,n57-txt-u,n58-txt-s,n59-txt-ab,n60-txt-r,n61-txt-u,n62-txt-r,n63-txt-m,n64-txt-k,n65-txt-ac,n66-txt-p,n67-txt-v,n68-txt-w,n69-txt-z,n70-txt-x,n71-txt-ai'.split(',');
const EYENO = ['n07', 'n14', 'n15', 'n22', 'n50', 'n54'];

const HEADER_LINE_PATCH = {
  'N04-notification-cover': [
    '     可以变：通知卡 3-4 条（notifs[]，末条为钩子卡陶土描边）；n-app 只填数字或字母序号（1 字符）；标题重点词 b 可省',
    '     槽位：n04-eyeno / n04-txt / n04-title / n04-v / n04-title-b / n04-txt-b / notifs[]（a,n,t,h,b,d）/ n04-txt-s / n04-txt-t / page-no',
    '     限制：n04-eyeno≤2字符；n04-txt≤18字；n04-title≤5字；n04-title-b≤3字；n04-v≤2字；n04-txt-b≤24字；notifs.a≤1字符(数字或字母序号)；notifs.n≤20字；notifs.t≤8字；notifs.h≤13字；notifs.b≤5字；notifs.d≤34字；n04-txt-s≤28字；n04-txt-t≤4字；条数 3-4，短名对应 notifs[]；末条自动为钩子卡（陶土描边）',
  ],
  'N07-contents': [
    '     可以变：row 6-9 条（items[]，弹性高度）；末行无下划线；hot 行给 hot:" hot"，普通行填 "-"；节名重点词 b 可省',
    '     槽位：n07-eyeno / n07-txt / n07-title / n07-title-b / n07-v / n07-txt-b / items[]（t,d,n,v,hot）/ n07-txt-g / page-no',
    '     限制：n07-eyeno≤2字符；n07-txt≤23字；n07-title≤4字；n07-title-b≤6字；n07-v≤4字；n07-txt-b≤18字；items.t≤2字；items.d≤6字；items.n≤1字符(数字或字母序号)；items.v≤2字；items.hot=" hot" 高亮行，其余填 "-"；n07-txt-g≤20字',
  ],
  'N08-what': [
    '     可以变：步骤 2-4 卡（cards[]，陶土箭头自动跟随，末卡箭头隐藏）；指标 2-3 列（cards-2[]）；大图 3:2 可省（正文上移）',
    '     槽位：n08-eyeno / n08-txt / n08-title / n08-v / n08-sub / n08-txt-b / cards[]（t,d,n）/ 图:n08-img / n08-txt-c / cards-2[]（t,d）/ page-no',
    '     限制：n08-eyeno≤2字符；n08-txt≤6字；n08-title≤5字；n08-v≤4字；n08-sub≤10字；n08-txt-b≤20字；cards.t≤2字；cards.d≤8字；cards.n≤2字；图槽 3:2 cover；n08-txt-c≤14字；cards-2.t≤6字；cards-2.d≤14字；条数 cards 2-4，短名对应 cards[]',
  ],
  'N11-timeline-milestones': [
    '     槽位：n11-eyeno / n11-txt / n11-title / n11-v / n11-sub / items[]（轴 4 节点+静态空心 next）/ cells[]（t,d,n）上排 3 卡 / cells-2[]（t,d,n）下排 2 卡 / cards[]（t,d,n）/ page-no',
    '     限制：n11-eyeno≤2字符；n11-txt≤10字；n11-title≤5字；n11-v≤4字；n11-sub≤12字；items 为空对象（纯节点占位）；cells.t≤3字；cells.d≤10字；cells.n≤1字符(数字或字母序号)；cells-2 同 cells；cards.t≤2字；cards.d≤4字；cards.n≤2字；上排卡占列 1/3/5、下排占 2/4（交错）；上排末卡文字自动转灰',
  ],
  'N14-tool-list': [
    '     可以变：清单 4-5 行（items[]，弹性高度均分）',
    '     槽位：n14-eyeno / n14-txt / n14-title / n14-v / n14-sub / items[]（t,d,n,v,k）/ page-no',
    '     限制：n14-eyeno≤2字符；n14-txt≤10字；n14-title≤5字；n14-v≤4字；n14-sub≤14字；items.t≤6字；items.d≤16字；items.n≤1字符(数字或字母序号)；items.v≤10字；items.k≤14字；条数 4-5，短名对应 items[]',
  ],
  'N15-tool-grid-list': [
    '     可以变：左清单固定 3 条（items[]）、右图格固定 6 格（shots[]，2 列×3 行），左右一一对位',
    '     槽位：n15-eyeno / n15-txt / n15-title / n15-v / n15-txt-b / items[]（t,d,n）/ shots[] 六格 / page-no',
    '     限制：n15-eyeno≤2字符；n15-txt≤10字；n15-title≤5字；n15-v≤4字；n15-txt-b≤16字；items.t≤2字；items.d≤8字；items.n≤1字符(数字或字母序号)；条数 items 固定 3、shots 固定 6',
  ],
  'N29-motion': [
    '     可以变：seg-head 两组说明可调；四图各一键（图:a/b/c/d），3:2 cover',
    '     槽位：n29-eyeno / n29-txt / n29-title / n29-v / n29-sub / n29-txt-b / n29-txt-c / n29-txt-d / 图:n29-img-a / n29-txt-e / n29-txt-f / n29-txt-g / 图:n29-img-b / n29-txt-h / n29-txt-i / 图:n29-img-c / n29-txt-j / 图:n29-img-d / page-no',
    '     限制：n29-eyeno≤2字符；n29-txt≤10字；n29-title≤5字；n29-v≤4字；n29-sub≤14字；n29-txt-b≤18字；n29-txt-c≤6字；n29-txt-d≤14字；n29-txt-e≤10字；n29-txt-f≤6字；n29-txt-g≤14字；n29-txt-h≤10字；n29-txt-i≤10字；n29-txt-j≤10字；图槽 3:2 cover ×4',
  ],
};

const noKeyOf = num => 'n' + num.slice(1) + '-eyeno';
const browKeyOf = num => 'n' + num.slice(1) + '-txt';

function buildHeader(mem) {
  // v3 现行说明头（损坏文件幸存者）优先：限制行是 preflight 实际放行过的口径
  const dmg = dmgHeaders[mem.num];
  if (dmg) {
    const pre = 'n' + mem.num.slice(1) + '-';
    let body = dmg.body.split(pre + 'no').join(pre + 'eyeno');
    body = body.split(new RegExp(pre + 'no\\b')).join(pre + 'eyeno');
    return `<!-- ============ ${mem.num} · ${mem.name} ============\n${body}-->`;
  }
  const rec = recHeaders[mem.num];
  if (!rec) throw new Error('no recovered header for ' + mem.num);
  let body = rec.body;
  const patch = HEADER_LINE_PATCH[mem.slug];
  if (patch) {
    const out = []; let pi = 0;
    for (const l of body.split('\n')) {
      if (/^\s{5}可以变：/.test(l) && pi < patch.length && patch[pi].includes('可以变')) { out.push(patch[pi++]); continue; }
      if (/^\s{5}槽位：/.test(l) && pi < patch.length && patch[pi].includes('槽位')) { out.push(patch[pi++]); continue; }
      if (/^\s{5}限制：/.test(l) && pi < patch.length && patch[pi].includes('限制')) { out.push(patch[pi++]); continue; }
      out.push(l);
    }
    body = out.join('\n');
  } else {
    const noKey = noKeyOf(mem.num);
    const sk = SIGN_KEYS.filter(k => k.startsWith('n' + mem.num.slice(1) + '-'));
    const out = [];
    for (let l of body.split('\n')) {
      if (/^\s{5}槽位：/.test(l)) {
        l = l.replace('槽位：', '槽位：' + noKey + ' / ');
        for (const k of sk) l = l.split(' / ' + k).join('').split(k + ' / ').join('').split(' ' + k + ' ').join(' ').split(k).join('');
        out.push(l); continue;
      }
      if (/^\s{5}限制：/.test(l)) {
        for (const k of sk) l = l.replace(new RegExp(`；?${k}≤[^；]*`, 'g'), '');
        l = l.replace(/(限制：)/, `$1${noKey}≤2字符；`);
        out.push(l); continue;
      }
      out.push(l);
    }
    body = out.join('\n');
  }
  return `<!-- ============ ${mem.num} · ${mem.name} ============\n${body}-->`;
}

// ── tokenizer / tree helpers
function tokenize(html) {
  const toks = [];
  const re = /<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi;
  let m, last = 0;
  while ((m = re.exec(html))) {
    if (m.index > last) toks.push({ type: 'text', start: last, end: m.index, raw: html.slice(last, m.index) });
    const raw = m[0];
    if (raw.startsWith('<!--')) toks.push({ type: 'comment', start: m.index, end: re.lastIndex, raw });
    else if (raw.startsWith('</')) toks.push({ type: 'close', start: m.index, end: re.lastIndex, raw, tag: raw.slice(2, -1).trim().toLowerCase() });
    else {
      const tag = raw.slice(1).match(/^[a-z][a-z0-9]*/i)[0].toLowerCase();
      toks.push({ type: 'open', start: m.index, end: re.lastIndex, raw, tag, selfclose: /\/>$/.test(raw) || VOID.has(tag) });
    }
    last = re.lastIndex;
  }
  if (last < html.length) toks.push({ type: 'text', start: last, end: html.length, raw: html.slice(last) });
  return toks;
}
function matchClose(toks, openIdx) {
  const tag = toks[openIdx].tag;
  let depth = 0;
  for (let i = openIdx; i < toks.length; i++) {
    const t = toks[i];
    if (t.type === 'open' && t.tag === tag && !t.selfclose) depth++;
    else if (t.type === 'close' && t.tag === tag) { depth--; if (depth === 0) return i; }
  }
  throw new Error('unbalanced ' + tag + ' @' + openIdx);
}
const clsOf = tok => (tok.raw.match(/class="([^"]*)"/) || [])[1] || '';
const layerOf = tok => (tok.raw.match(/data-layer="([^"]+)"/) || [])[1] || null;
function ancestorsOf(toks, idx) {
  const st = [];
  for (let k = 0; k < idx; k++) { const t = toks[k]; if (t.type === 'open' && !t.selfclose) st.push(k); else if (t.type === 'close') st.pop(); }
  return st;
}
const norm = s => String(s).replace(/\s+/g, ' ').trim();
function elemText(body, toks, idx) {
  if (toks[idx].selfclose) return '';
  const e = matchClose(toks, idx);
  return norm(body.slice(toks[idx].end, toks[e].start).replace(/<[^>]+>/g, ' '));
}
function layersInToks(toks, from, to) {
  const out = [];
  for (let i = from; i < to; i++) { if (toks[i].type === 'open') { const k = layerOf(toks[i]); if (k) out.push(k); } }
  return out;
}

function renderedBody(slug) {
  const f = path.join(DELIV, fs.readdirSync(DELIV).find(x => x.endsWith(slug + '.html')));
  const s = fs.readFileSync(f, 'utf8');
  const a = s.indexOf('<div class="artwork-page');
  const openEnd = s.indexOf('>', a) + 1;
  const close = s.lastIndexOf('</div>');
  return s.slice(openEnd, close);
}

function newEye(mem, browKey) {
  const noKey = noKeyOf(mem.num);
  return `<div class="eye">
<span class="no" data-layer="${noKey}" data-label="序号" data-editable="text">{{${noKey}}}</span>
<span class="t" data-layer="${browKey}" data-label="节名" data-editable="text">{{${browKey}}}</span>
    <span class="rule">
</span>
    <span class="right" data-sys="brand-name" data-layer="sys-brand-name" data-label="品牌名" data-editable="text">咖啡备忘录</span>
  </div>`;
}
function newFooter() {
  return `  <div class="pg-footer">
    <span class="left">
<span class="dot">
</span> <span data-sys="footer-id" data-layer="sys-footer-id" data-label="页脚署名" data-editable="text">咖啡备忘录 · 记录管理参考</span>
</span>
  <span class="pgno" data-sys="page-no" data-layer="sys-page-no" data-label="页码" data-editable="text">{{page-no}}</span>
</div>`;
}

// ── repeat 簇识别
function findClusters(body) {
  const toks = tokenize(body);
  const occs = [];
  toks.forEach((t, i) => { if (t.type === 'open') { const k = layerOf(t); if (k) occs.push({ key: k, i }); } });
  const clusters = new Map();
  for (const o of occs) {
    const m = o.key.match(/^(.+)-(\d+)$/);
    if (m && Number(m[2]) >= 2) {
      if (!clusters.has(m[1])) clusters.set(m[1], { base: null, suffixed: [] });
      clusters.get(m[1]).suffixed.push({ i: o.i, n: Number(m[2]) });
    }
  }
  for (const o of occs) if (clusters.has(o.key) && clusters.get(o.key).base === null) clusters.get(o.key).base = o.i;
  return { toks, occs, clusters };
}

function unitTopOf(toks, leafA, leafB) {
  const ca = ancestorsOf(toks, leafA), cb = ancestorsOf(toks, leafB);
  let d = 0; while (d < ca.length && d < cb.length && ca[d] === cb[d]) d++;
  if (d >= ca.length || d >= cb.length) {
    // leaf 自身就是单元顶层（兄弟单元，如内联 span 逐条 clone）
    if (toks[leafA].tag === toks[leafB].tag) return leafA;
    return -1;
  }
  const ua = ca[d], ub = cb[d];
  // 类名可能随条目占位符变化（如 hot），只比 tag
  if (toks[ua].tag !== toks[ub].tag) return -1;
  return ua;
}

function collectClones(toks, unitTok, count) {
  // clone 判定：同 tag 兄弟 + 层 id 后缀对应（clone k 的层 = clone1 的层 + '-k'）；无层时整元素相等（掩 src）
  const unitClose = matchClose(toks, unitTok);
  const unitLayers = layersInToks(toks, unitTok, unitClose + 1).filter(k => !/-\d+$/.test(k)).sort();
  const mask = raw => raw.replace(/src="[^"]*"/g, 'src=""').replace(/\s+/g, ' ');
  const r1 = mask(toks.slice(unitTok, unitClose + 1).map(x => x.raw).join(''));
  const spans = [];
  let pos = unitClose + 1;
  while (spans.length < count) {
    while (pos < toks.length && ((toks[pos].type === 'text' && toks[pos].raw.trim() === '') || toks[pos].type === 'comment')) pos++;
    const t = toks[pos];
    if (!t || t.type !== 'open' || t.tag !== toks[unitTok].tag) break;
    const e = matchClose(toks, pos);
    const k = spans.length + 2;
    if (unitLayers.length) {
      const ls = layersInToks(toks, pos, e + 1).sort();
      const expect = unitLayers.map(x => x + '-' + k).sort().join(',');
      if (ls.join(',') !== expect) break;
    } else {
      const r2 = mask(toks.slice(pos, e + 1).map(x => x.raw).join(''));
      if (r1 !== r2) break;
    }
    spans.push([pos, e]);
    pos = e + 1;
  }
  return spans;
}

function findIdenticalRun(toks, n) {
  // 连续 n 个「整元素原文相等（掩 src）」的兄弟（纯装饰 repeat）
  const mask = raw => raw.replace(/src="[^"]*"/g, 'src=""').replace(/\s+/g, ' ');
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.type !== 'open' || t.selfclose) continue;
    if (!clsOf(t)) continue;
    const sibs = [];
    let pos = i;
    while (sibs.length < n + 1) {
      const e = matchClose(toks, pos);
      sibs.push([pos, e]);
      let nx = e + 1;
      while (nx < toks.length && toks[nx].type === 'text' && toks[nx].raw.trim() === '') nx++;
      if (nx >= toks.length) break;
      const t2 = toks[nx];
      if (t2.type !== 'open' || t2.selfclose || !clsOf(t2)) break;
      pos = nx;
    }
    if (sibs.length >= n) {
      const rawOf = ([a, b]) => mask(toks.slice(a, b + 1).map(x => x.raw).join(''));
      const r0 = rawOf(sibs[0]);
      if (!r0.includes('data-layer') && sibs.slice(0, n).every(s => rawOf(s) === r0)
        && (sibs.length === n || rawOf(sibs[n]) !== r0)) {
        return { unit: sibs[0][0], clones: sibs.slice(1, n) };
      }
    }
  }
  return null;
}

// ── repeat 折叠（单数组）
function collapseRepeat(body, name, items) {
  const n = items.length;
  const { toks, clusters } = findClusters(body);
  const itemKeys = Object.keys(items[0] || {});
  const hasSlots = itemKeys.length > 0;

  let unitTok = -1, cloneSpans = [];
  if (hasSlots) {
    const vals = itemKeys.map(k => [k, norm(String(items[0][k]))]).filter(([k, v]) => v && v !== '-');
    for (const [base, c] of clusters) {
      if (!c.suffixed.length || c.base === null) continue;
      const maxS = Math.max(...c.suffixed.map(s => s.n));
      if (maxS !== n) continue;
      const s0 = c.suffixed.find(s => s.n === 2);
      const ut = unitTopOf(toks, c.base, s0.i);
      if (ut < 0) continue;
      const ue = matchClose(toks, ut);
      const inner = body.slice(toks[ut].end, toks[ue].start);
      const ok = vals.every(([k, v]) => inner.includes(v) || inner.includes(v.replace(/&/g, '&amp;')));
      if (!ok) continue;
      const cs = collectClones(toks, ut, n - 1);
      if (cs.length === n - 1) { unitTok = ut; cloneSpans = cs; break; }
    }
    if (unitTok < 0) return null;
  } else {
    // 空条目 repeat：可能是纯装饰（无层），也可能单元内是独立图槽层（imgs）
    for (const [base, c] of clusters) {
      if (!c.suffixed.length || c.base === null) continue;
      const maxS = Math.max(...c.suffixed.map(s => s.n));
      if (maxS !== n) continue;
      const s0 = c.suffixed.find(s => s.n === 2);
      const ut = unitTopOf(toks, c.base, s0.i);
      if (ut < 0) continue;
      const cs = collectClones(toks, ut, n - 1);
      if (cs.length === n - 1) { unitTok = ut; cloneSpans = cs; break; }
    }
    if (unitTok < 0) {
      const run = findIdenticalRun(toks, n);
      if (!run) return null;
      unitTok = run.unit; cloneSpans = run.clones;
    }
  }

  // unit 内槽位 → {{shortkey}}（含类内占位符，如 hot）
  let assigned = null;
  if (hasSlots) {
    const uEnd0 = matchClose(toks, unitTok);
    const uOccs = [];
    const selfLayer = layerOf(toks[unitTok]);
    if (selfLayer && !/-\d+$/.test(selfLayer)) uOccs.push({ key: selfLayer, void: toks[unitTok].selfclose });
    for (let i = unitTok + 1; i < uEnd0; i++) { const t = toks[i]; if (t.type === 'open') { const k = layerOf(t); if (k && !/-\d+$/.test(k)) uOccs.push({ key: k, void: t.selfclose }); } }
    assigned = new Map();
    const usedKeys = new Set();
    for (const o of uOccs) {
      if (o.void) continue;
      const text = elemText(body, toks, toks.findIndex(t => t.type === 'open' && layerOf(t) === o.key));
      const hit = itemKeys.find(k => !usedKeys.has(k) && text !== '' && norm(String(items[0][k] ?? '')) === text);
      if (hit) { assigned.set(o.key, hit); usedKeys.add(hit); }
    }
    const restLayers = uOccs.filter(o => !o.void && !assigned.has(o.key)).map(o => o.key);
    const restKeys = itemKeys.filter(k => !usedKeys.has(k));
    restLayers.forEach((lk, i) => { if (i < restKeys.length) { assigned.set(lk, restKeys[i]); usedKeys.add(restKeys[i]); } });
    // 类内占位符（如 hot）：剩余键 → unit1/clone1 开标签 class 公共前缀推导
    let leftover = itemKeys.filter(k => !usedKeys.has(k));
    if (leftover.length && cloneSpans.length) {
      const c1 = (toks[unitTok].raw.match(/class="([^"]*)"/) || [])[1];
      const c2 = (toks[cloneSpans[0][0]].raw.match(/class="([^"]*)"/) || [])[1];
      if (c1 !== undefined && c2 !== undefined && c1 !== c2) {
        let p = 0; while (p < c1.length && p < c2.length && c1[p] === c2[p]) p++;
        const pre = c1.slice(0, p);
        const K = leftover[0];
        if (pre + String(items[0][K]) === c1 && pre + String(items[1][K]) === c2) {
          const uRaw = toks[unitTok].raw;
          const newRaw = uRaw.replace(`class="${c1}"`, `class="${pre}{{${K}}}"`);
          const delta = newRaw.length - uRaw.length;
          body = body.slice(0, toks[unitTok].start) + newRaw + body.slice(toks[unitTok].end);
          for (let i = unitTok + 1; i < toks.length; i++) { toks[i].start += delta; toks[i].end += delta; }
          toks[unitTok].raw = newRaw; toks[unitTok].end += delta;
          for (const sp of cloneSpans) { sp[0] += delta; sp[1] += delta; }
          usedKeys.add(K); leftover = itemKeys.filter(k => !usedKeys.has(k));
        }
      }
    }
    if (leftover.length) throw new Error(`unmatched item keys ${leftover.join(',')}`);
  }

  // 删除克隆区
  const lastClone = cloneSpans[cloneSpans.length - 1];
  const unitClose = matchClose(toks, unitTok);
  body = body.slice(0, toks[unitClose].end) + body.slice(toks[lastClone[1]].end);
  // unit 顶层加 data-repeat
  const uOpenRaw = toks[unitTok].raw;
  const toks2 = tokenize(body);
  const idx2 = toks2.findIndex(t => t.type === 'open' && t.raw === uOpenRaw);
  if (idx2 < 0) throw new Error('unit lost after clone deletion for ' + name);
  const t2 = toks2[idx2];
  let addedRaw = t2.raw;
  if (!/data-repeat=/.test(t2.raw)) {
    addedRaw = t2.raw.replace(/>$/, ` data-repeat="${name}">`);
    body = body.slice(0, t2.start) + addedRaw + body.slice(t2.end);
  }
  // 回填 unit 内部
  if (assigned) {
    const toks3 = tokenize(body);
    const uIdx = toks3.findIndex(t => t.type === 'open' && t.raw === addedRaw);
    if (uIdx < 0) throw new Error('unit re-locate failed for ' + name);
    const uEnd = matchClose(toks3, uIdx);
    const segStart = toks3[uIdx].end, segEnd = toks3[uEnd].start;
    // 叶子单元（unit 自身就是槽元素）：整段 inner 直接替换
    const selfLayer = layerOf(toks3[uIdx]);
    if (selfLayer && assigned.has(selfLayer) && !/-\d+$/.test(selfLayer)) {
      body = body.slice(0, segStart) + `{{${assigned.get(selfLayer)}}}` + body.slice(segEnd);
      return body;
    }
    let newSeg = body.slice(segStart, segEnd);
    for (const [lk, sk] of assigned) {
      const re = new RegExp(`(<[a-z0-9]+[^>]*data-layer="${lk}"[^>]*>)([\\s\\S]*?)(</[a-z0-9]+>)`);
      if (!re.test(newSeg)) throw new Error(`${name}: unit layer ${lk} regex fail`);
      newSeg = newSeg.replace(re, (f, o1, inner, c1) => o1 + `{{${sk}}}` + c1);
    }
    body = body.slice(0, segStart) + newSeg + body.slice(segEnd);
  }
  return body;
}

// ── 主变换
function transform(mem, body) {
  const pg = plan.pages.find(p => p.layout === mem.slug);
  const fields = pg.fields;
  const browKey = browKeyOf(mem.num);
  // 1) 眼眉
  const eyeA = body.indexOf('<div class="eye">');
  const eyeB = body.indexOf('</div>', eyeA) + 6;
  body = body.slice(0, eyeA) + newEye(mem, browKey) + body.slice(eyeB);
  // 2) 页脚
  const fA = body.indexOf('<div class="pg-footer">');
  const fB = body.indexOf('</div>', fA) + 6;
  body = body.slice(0, fA) + newFooter() + body.slice(fB);
  // 3) repeat 折叠
  for (const [name, items] of Object.entries(fields)) {
    if (!Array.isArray(items) || items.length < 2) continue;
    const nb = collapseRepeat(body, name, items);
    if (nb === null) throw new Error(`repeat ${name} collapse failed`);
    body = nb;
  }
  // 4) 顶层槽回填（token 化，img 特判 src）
  {
    const toks = tokenize(body);
    const edits = []; // [start, end, replacement]
    for (const [k, v] of Object.entries(fields)) {
      if (Array.isArray(v)) continue;
      if (k === browKey || k === noKeyOf(mem.num)) continue;
      const idx = toks.findIndex(t => t.type === 'open' && layerOf(t) === k);
      if (idx < 0) {
        // clone 内被后缀化的层（如 n22-img-2）：母版单元只留 base，键由 render 在 clone 展开后消费
        const m = k.match(/^(.+)-(\d+)$/);
        if (m && toks.some(t => t.type === 'open' && layerOf(t) === m[1])) continue;
        if (v === '') continue;
        throw new Error(`layer ${k} not found`);
      }
      const t = toks[idx];
      if (t.selfclose) {
        // img：src → 占位
        const m = t.raw.match(/src="[^"]*"/);
        if (!m) throw new Error(`img layer ${k} has no src`);
        const newRaw = t.raw.replace(m[0], `src="${PH_IMG}"`);
        edits.push([t.start, t.end, newRaw]);
      } else {
        const e = matchClose(toks, idx);
        edits.push([t.end, toks[e].start, `{{${k}}}`]);
      }
    }
    edits.sort((a, b) => b[0] - a[0]);
    for (const [s, e, rep] of edits) body = body.slice(0, s) + rep + body.slice(e);
  }
  // 5) 渲染页空层回填（可选槽，plan 未提供）
  body = body.replace(/(<[a-z0-9]+[^>]*data-layer="([a-z0-9-]+)"[^>]*data-optional[^>]*>)(<\/[a-z0-9]+>)/g, (f, o1, key, c1) => o1 + `{{${key}}}` + c1);
  // 6) 其余图槽 src → 占位（无层标记的 ph-img）
  body = body.replace(/(<img[^>]*data-slot="image"[^>]*src=")[^"]*(")/g, (f, a1, a2) => a1 + PH_IMG + a2);
  return body;
}

// ── 跑
const galItems = [];
const errors = [];
for (const g of groups) {
  for (const mem of g.members) {
    if (mem.slug === 'N03-dialog-cover') continue;
    if (sampleSet && !sampleSet.includes(mem.slug)) continue;
    try {
      const raw = renderedBody(mem.slug);
      const body = transform(mem, raw);
      const header = buildHeader(mem);
      galItems.push({ group: g.name, mem, text: `<div class="gal-item" id="${mem.num.toLowerCase()}">\n${header}\n<section data-layout="${mem.slug}">\n  <div class="artwork-page cc-page ${mem.num.toLowerCase()}" data-artwork data-size="1080x1440">\n\n${body}\n\n</div>\n</section>\n  </div>` });
    } catch (e) { errors.push(mem.slug + ': ' + e.message); }
  }
}
if (sampleSet) {
  for (const it of galItems) fs.writeFileSync(WS + `/sample-${it.mem.slug}.html`, it.text);
  console.log('OK:', galItems.map(i => i.mem.slug).join(', '));
  if (errors.length) console.log('FAIL:\n' + errors.join('\n'));
} else {
  if (errors.length) { console.log('FAIL:\n' + errors.join('\n')); process.exit(1); }
  const chrome = damaged.slice(0, damaged.indexOf('<main>') + 6);
  const tail = damaged.slice(damaged.indexOf('</main>'));
  const parts = [chrome];
  for (const g of groups) {
    const gid = GROUP_ID[g.name]; if (!gid) continue;
    const items = galItems.filter(i => i.group === g.name);
    if (!items.length) continue;
    parts.push(`\n<div class="gal-group" id="${gid}">\n  <div class="gal-group-head"><span class="num">${gid.replace('g-', '').toUpperCase()}</span><h2>${g.name}</h2><span class="hint">${GROUP_HINT[g.name]}</span><span class="count"></span></div>\n`);
    for (const it of items) parts.push(it.text + '\n');
    parts.push('</div>\n');
  }
  parts.push(tail);
  fs.writeFileSync(OUT, parts.join(''));
  console.log('rebuilt:', OUT, 'masters:', galItems.length);
}
