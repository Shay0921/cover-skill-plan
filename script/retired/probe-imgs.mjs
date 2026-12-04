// 临时探针：查交付页 img 加载状态
// 用法：node script/probe-imgs.mjs <deliveryDir> P06 ...
import { launchBrowser, closeBrowser, withPage, evaluate, createOptions } from '../shared/cdp.mjs';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
const filters = process.argv.slice(3);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && /^P\d+/.test(f))
  .filter(f => filters.length === 0 || filters.some(x => f.includes(x)))
  .sort();

const PROBE = `(() => {
  return [...document.querySelectorAll('img')].map(i => ({
    src: i.getAttribute('src'), complete: i.complete, nw: i.naturalWidth,
    w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height),
    disp: getComputedStyle(i).display
  }));
})()`;

const opts = createOptions({ dsf: 1, waitSelector: '.artwork-page' });
const inst = await launchBrowser(opts);
try {
  for (const f of files) {
    const url = 'file:///' + path.join(dir, f).replace(/\\\\/g, '/');
    const r = await withPage(inst, url, opts, async ({ cdp, sessionId }) => evaluate(cdp, sessionId, PROBE));
    console.log('==', f);
    for (const i of r) console.log('  ', JSON.stringify(i));
  }
} finally {
  await closeBrowser();
}
