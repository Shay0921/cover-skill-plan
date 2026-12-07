// 布局体检：headless 加载交付 HTML，量几何——溢出/重叠/行数/比例，纯数据不截图。
// 用法：node script/measure.mjs <deliveryDir> [Pxx|Nxx ...]
import { launchBrowser, closeBrowser, withPage, evaluate, createOptions } from './shared/cdp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
const filter = process.argv.slice(3);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && /^P\d+/.test(f))
  .filter(f => filter.length === 0 || filter.some(x => f.includes(x)))
  .sort();

const PROBE = `(() => {
  const page = document.querySelector('.artwork-page');
  const pr = page.getBoundingClientRect();
  const out = { page: { w: pr.width, h: pr.height }, issues: [], blocks: {} };
  // 1) 全量扫描：任何元素超出画布边界（右/下，容差 1px）
  const els = page.querySelectorAll('*');
  let overflowCount = 0;
  const worst = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const over = Math.max(0, r.right - pr.right - 1, r.bottom - pr.bottom - 1);
    if (over > 0.5) {
      overflowCount++;
      if (worst.length < 6) worst.push({ tag: el.tagName, cls: (el.className + '').slice(0, 40), over: Math.round(over), bottom: Math.round(r.bottom), right: Math.round(r.right) });
    }
  }
  if (overflowCount) out.issues.push({ type: 'overflow-canvas', count: overflowCount, worst });
  // 2) 内容与页脚重叠
  const footer = page.querySelector('.pg-footer');
  if (footer) {
    const fr = footer.getBoundingClientRect();
    out.blocks.footerTop = Math.round(fr.top);
    let overlap = null;
    for (const el of els) {
      if (footer.contains(el) || el.contains(footer)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' || cs.position === 'fixed') continue;
      if (r.bottom > fr.top + 2 && r.top < fr.top) { overlap = { cls: (el.className + '').slice(0, 40), bottom: Math.round(r.bottom), footerTop: Math.round(fr.top) }; break; }
    }
    if (overlap) out.issues.push({ type: 'footer-overlap', ...overlap });
  }
  // 3) 横向溢出
  if (page.scrollWidth > page.clientWidth + 1) out.issues.push({ type: 'h-scroll', sw: page.scrollWidth, cw: page.clientWidth });
  // 4) 关键块几何
  const grab = (sel, key) => {
    const el = page.querySelector(sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    out.blocks[key] = { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width) };
  };
  const h1 = page.querySelector('h1');
  if (h1) { const cs = getComputedStyle(h1); out.blocks.h1 = { fontSize: cs.fontSize, bottom: Math.round(h1.getBoundingClientRect().bottom) }; }
  const inner = page.querySelector('.cc-inner') || page;
  const kids = [...inner.children].filter(k => { const cs = getComputedStyle(k); return cs.position !== 'absolute' && cs.position !== 'fixed'; });
  out.blocks.flow = kids.map(k => ({ cls: (k.className + '').split(' ').slice(0, 2).join(' '), top: Math.round(k.getBoundingClientRect().top), bottom: Math.round(k.getBoundingClientRect().bottom) }));
  // master 专项
  const master = [...page.classList].find(c => /^n\\d+$/.test(c));
  out.master = master;
  const M = (sel) => [...page.querySelectorAll(sel)].map(el => { const r = el.getBoundingClientRect(); return { cls: (el.className + '').slice(0, 30), x: Math.round(r.left), cx: Math.round(r.left + r.width / 2), top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), txt: (el.textContent || '').trim().slice(0, 14) }; });
  if (master === 'n08') {
    out.steps = M('.steps-row > *:not([data-repeat-x]), .steps-row > *') ;
    out.steps = M('.steps-row .w-card, .steps-row .arrow, .steps-row .sunit > *');
    grab('.shot-mid', 'shot');
  }
  if (master === 'n09') {
    for (const [k, sel] of [['quote', '.quote'], ['sub', '.quote-sub'], ['src', '.src']]) {
      const el = page.querySelector(sel);
      if (el) out.blocks[k] = getComputedStyle(el).fontSize;
    }
  }
  if (master === 'n11') {
    out.cards = M('.mcard');
    out.nodes = M('.nd');
  }
  if (master === 'n12') out.pcards = M('.pcard');
  if (master === 'n13') out.gcards = M('.gcard');
  if (master === 'n14') out.trows = M('.trow');
  if (master === 'n15') { out.tgrows = M('.tg-row'); out.shots = M('.tg-grid .shot'); out.cap = !!page.querySelector('.cap-row'); }
  if (master === 'n29') { out.duoShots = M('.duo .shot'); out.segs = M('.seg-head'); grab('.note-block', 'note'); }
  // 5) 图槽层（L4-②，2026-12-07）：此前 measure 对图槽全盲（N-11 复核结论「不是跳过而是没有这一层」）。
  //    判据与 render 盒形诊断 slotCollapsed 同源：data-ratio 存在且盒高 <1 = 塌陷；
  //    另查加载失败（naturalWidth=0）与渲染后盒比偏差 ≥15%（对齐 SLOT_RATIO_WARN，只提示不计 issue——
  //    静态头比已由 render 预检 ② 管，此处管渲染实况）。
  const slotImgs = [...page.querySelectorAll('img[data-ratio]')];
  const slotStats = { total: slotImgs.length, collapsed: 0, broken: 0, ratioOff: 0, detail: [] };
  for (const img of slotImgs) {
    const r = img.getBoundingClientRect();
    const layer = img.getAttribute('data-layer') || img.getAttribute('data-slot') || 'img';
    const want = (img.getAttribute('data-ratio') || '').split(':').map(Number);
    if (r.height < 1 || img.offsetHeight < 1) { slotStats.collapsed++; slotStats.detail.push({ layer, why: 'collapsed' }); continue; }
    if (img.complete && img.naturalWidth === 0) { slotStats.broken++; slotStats.detail.push({ layer, why: 'broken', src: (img.getAttribute('src') || '').slice(-34) }); continue; }
    if (want.length === 2 && want[0] > 0 && want[1] > 0 && r.width > 8 && r.height > 8) {
      const got = r.width / r.height, w = want[0] / want[1];
      if (Math.abs(got - w) / w >= 0.15) { slotStats.ratioOff++; slotStats.detail.push({ layer, why: 'ratio', want: img.getAttribute('data-ratio'), got: +got.toFixed(2) }); }
    }
  }
  if (slotStats.total) {
    out.slots = slotStats;
    if (slotStats.collapsed || slotStats.broken) out.issues.push({ type: 'slot-fatal', collapsed: slotStats.collapsed, broken: slotStats.broken, detail: slotStats.detail.filter(d => d.why !== 'ratio').slice(0, 6) });
  }
  return out;
})()`;

const opts = createOptions({ dsf: 1, waitSelector: '.artwork-page' });
const inst = await launchBrowser(opts);
try {
  for (const f of files) {
    const url = 'file:///' + path.join(dir, f).replace(/\\\\/g, '/');
    try {
      const r = await withPage(inst, url, opts, async ({ cdp, sessionId }) =>
        evaluate(cdp, sessionId, PROBE));
      const flag = r.issues.length ? '⚠' : '✓';
      console.log(`${flag} ${f} [${r.master}]`);
      for (const i of r.issues) console.log('   ', JSON.stringify(i));
      const detailKeys = Object.keys(r.blocks).filter(k => k !== 'flow');
      for (const k of detailKeys) console.log('    ', k, JSON.stringify(r.blocks[k]));
      if (r.steps) console.log('     steps:', JSON.stringify(r.steps));
      if (r.cards) console.log('     cards:', JSON.stringify(r.cards));
      if (r.nodes) console.log('     nodes:', JSON.stringify(r.nodes));
      if (r.pcards) console.log('     pcards:', JSON.stringify(r.pcards));
      if (r.gcards) console.log('     gcards:', JSON.stringify(r.gcards.map(g => [g.top, g.bottom, g.h])));
      if (r.trows) console.log('     trows:', JSON.stringify(r.trows.map(t => [t.top, t.bottom, t.h, t.txt])));
      if (r.tgrows) console.log('     tgrows:', JSON.stringify(r.tgrows.map(t => [t.top, t.bottom, t.txt])));
      if (r.shots) console.log('     shots:', JSON.stringify(r.shots.map(s => [s.cx, s.top, s.w, s.h])));
      if (r.duoShots) console.log('     duoShots:', JSON.stringify(r.duoShots.map(s => [s.top, s.bottom, s.w, s.h])));
      if (r.segs) console.log('     segs:', JSON.stringify(r.segs.map(s => [s.top, s.txt])));
      if (r.cap !== undefined) console.log('     cap-row present:', r.cap);
      if (r.slots) console.log(`     slots: ${r.slots.total} 槽（塌 ${r.slots.collapsed} / 断 ${r.slots.broken} / 比偏 ${r.slots.ratioOff}）${r.slots.ratioOff ? ' ' + JSON.stringify(r.slots.detail.filter(d => d.why === 'ratio')) : ''}`);
    } catch (e) {
      console.log('✗', f, String(e).slice(0, 120));
    }
  }
} finally {
  await closeBrowser(inst);
}
