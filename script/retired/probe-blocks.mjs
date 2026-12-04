// 临时探针：量交付页各顶层模块几何，为 Round4 空间分配提供依据
// 用法：node script/probe-blocks.mjs <deliveryDir> P18 P20 ...
import { launchBrowser, closeBrowser, withPage, evaluate, createOptions } from '../shared/cdp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
const filters = process.argv.slice(3);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && /^P\d+/.test(f))
  .filter(f => filters.length === 0 || filters.some(x => f.includes(x)))
  .sort();

const PROBE = `(() => {
  const page = document.querySelector('.artwork-page');
  const pr = page.getBoundingClientRect();
  const inner = page.querySelector('.cc-inner');
  const kids = [...inner.children].filter(el => {
    const s = getComputedStyle(el);
    return s.position !== 'absolute' && s.position !== 'fixed';
  });
  const rows = kids.map(el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const label = (el.className + '').slice(0, 34) || el.tagName;
    return { label, top: Math.round(r.top - pr.top), h: Math.round(r.height), mt: Math.round(parseFloat(s.marginTop) || 0) };
  });
  return { pageH: Math.round(pr.height), rows };
})()`;

const opts = createOptions({ dsf: 1, waitSelector: '.artwork-page' });
const inst = await launchBrowser(opts);
try {
  for (const f of files) {
    const url = 'file:///' + path.join(dir, f).replace(/\\\\/g, '/');
    const r = await withPage(inst, url, opts, async ({ cdp, sessionId }) => evaluate(cdp, sessionId, PROBE));
    console.log('==', f, `pageH=${r.pageH}`);
    for (const row of r.rows) console.log(`  ${String(row.top).padStart(5)}  h=${String(row.h).padStart(4)}  mt=${String(row.mt).padStart(3)}  ${row.label}`);
    const last = r.rows[r.rows.length - 1];
    console.log(`  contentBottom ≈ ${last.top + last.h} / pageH ${r.pageH}`);
  }
} finally {
  await closeBrowser();
}
