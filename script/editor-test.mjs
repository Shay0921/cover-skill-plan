#!/usr/bin/env node
// 编辑器链路自检（零 npm 依赖）。跑法：
//   node script/editor-test.mjs            # 静态：图层契约负向用例 + 打包器拒绝项
//   node script/editor-test.mjs --browser  # 另加一条「改字 → 存档 → 恢复」往返（要本机 Chrome）
//
// 为什么要有它：图层判定与打包规则现在都在本仓（shared/editor-markers.mjs、editor-pack.mjs、
// shared/editor-template.html）。实现搬进来得靠用例钉住——只比对 68 张母版的图层数，
// 看不出「该拦的没拦」；负向用例打红才算拦截还在。
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkMarkerContracts, scanLayerMaps, buildManifest, pageIdentity, MANIFEST_FORMAT } from './shared/editor.mjs';
import { CANVAS, ROOT_SELECTOR } from './shared/canvas.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACK = path.join(REPO, 'script', 'editor-pack.mjs');
let pass = 0;
const failures = [];

function check(name, ok, detail = '') {
  if (ok) pass++;
  else failures.push(`${name}${detail ? ' — ' + detail : ''}`);
}

// —— 1. 图层契约：每一条都对应打包器构建期会抛的错，出图侧必须先拦 ——
const page = (inner) => `<div class="artwork-page" data-artwork data-size="1080x1440">${inner}</div>`;
const contractCases = [
  ['合法页不报', page('<h1 data-layer="t" data-label="标题" data-editable="text">甲</h1>'), 'clean'],
  ['data-type 非法', page('<div data-layer="a" data-label="A" data-type="box">甲</div>'), /data-type="box" 无效/],
  ['data-editable 非 text', page('<div data-layer="a" data-label="A" data-editable="true">甲</div>'), /data-editable 必须为 "text"/],
  ['data-group 带值', page('<div data-layer="a" data-label="A" data-group="x"><p>甲</p></div>'), /data-group 必须无值/],
  ['data-slot 非 image', page('<div data-layer="a" data-label="A" data-slot="text">甲</div>'), /data-slot 必须为 "image"/],
  ['类型标记冲突', page('<div data-layer="a" data-label="A" data-type="text" data-slot="image">甲</div>'), /类型标记冲突/],
  ['image 标在非 img 上', page('<div data-layer="a" data-label="A" data-type="image">甲</div>'), /image 图层必须标在 <img> 上/],
  ['text 标在 img 上', page('<img data-layer="a" data-label="A" data-type="text" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==">'), /text 图层不能标在 <img> 上/],
  ['data-layer 重复', page('<i data-layer="a" data-label="A">甲</i><i data-layer="a" data-label="A2">乙</i>'), /data-layer 重复："a"/],
  ['data-layer 为空', page('<i data-layer="" data-label="A">甲</i>'), /data-layer 为空/],
  ['data-layer 带首尾空白', page('<i data-layer=" a " data-label="A">甲</i>'), /不能带首尾空白/],
  ['data-layer 含非法字符', page('<i data-layer="a.b" data-label="A">甲</i>'), /data-layer 不合法/],
  ['根节点带 data-layer', `<div class="artwork-page" data-layer="root" data-label="根"><i data-layer="a" data-label="A">甲</i></div>`, /根节点不应带 data-layer/],
  ['缺画布根', '<div class="other"><i data-layer="a" data-label="A">甲</i></div>', /找不到根节点/],
  ['一次报完整页（非首错即停）', page('<i data-layer="a" data-label="A" data-type="box">甲</i><i data-layer="b" data-label="B" data-slot="text">乙</i>'), 'multi'],
  ['缺 data-label 只告警', page('<i data-layer="a">甲</i>'), 'warn'],
  ['死标记只告警', page('<i data-editable="text">甲</i>'), 'warn'],
  ['template 子树不算图层', page('<template><i data-layer="a" data-label="A" data-type="box">甲</i></template><i data-layer="b" data-label="B">乙</i>'), 'clean'],
  // 并列两个根 = 打包只收第一个，剩下的内容静默消失，所以算硬错；根套根是测试脚手架的形状，不算。
  ['并列画布根被拒', `<div class="artwork-page" data-artwork data-size="1080x1440"><i data-layer="a" data-label="A">甲</i></div><div class="artwork-page" data-artwork data-size="1080x1440"><i data-layer="b" data-label="B">乙</i></div>`, /并列 2 个画布根/],
  ['根套根只算一层', `<div class="artwork-page" data-artwork data-size="1080x1440"><div class="artwork-page"><i data-layer="a" data-label="A">甲</i></div></div>`, 'clean'],
];

for (const [name, markup, expect] of contractCases) {
  const { errors, warns, ids } = checkMarkerContracts(markup, 'T');
  if (expect === 'clean') check(`契约/${name}`, !errors.length && !warns.length, errors.concat(warns).join(' | '));
  else if (expect === 'warn') check(`契约/${name}`, !errors.length && warns.length === 1, `errors=${errors.length} warns=${warns.length}`);
  else if (expect === 'multi') check(`契约/${name}`, errors.length >= 2, `只报出 ${errors.length} 条：${errors.join(' | ')}`);
  else check(`契约/${name}`, errors.some((e) => expect.test(e)), `errors=${errors.join(' | ') || '（无）'}`);
  if (expect === 'clean' && !ids.size) check(`契约/${name} 图层非空`, false, 'ids 为空');
}

// —— 2. 占位符 / 系统槽 → data-layer ——
{
  const { slots, sys } = scanLayerMaps(page(
    '<header><div class="issue" data-layer="sys-issue" data-sys="issue">{{issue}}</div></header>'
    + '<h1 data-layer="title" data-label="标题">{{title}}</h1>'
    + '<p data-layer="note" data-label="备注">前 {{t}} 后</p>'
    + '<script>var a = "{{not-a-slot}}";</script>'
    + '<template><b data-layer="tpl">{{in-template}}</b></template>',
  ));
  const got = Object.fromEntries(slots);
  const okSys = Object.fromEntries(sys);
  check('映射/占位符落图层', got.title?.[0] === 'title' && got.t?.[0] === 'note' && got.issue?.[0] === 'sys-issue', JSON.stringify(got));
  check('映射/script 与 template 内不算槽', !('not-a-slot' in got) && !('in-template' in got), JSON.stringify(got));
  check('映射/data-sys → 图层', okSys.issue?.[0] === 'sys-issue', JSON.stringify(okSys));
}

// —— 3. 打包器：每一条都该拒绝，且报出原因 ——
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSRCJRU5ErkJggg==';
const goodPage = (body = '<h1 data-layer="t" data-label="标题" data-editable="text">甲</h1>') =>
  `<!DOCTYPE html><html><head><style>${ROOT_SELECTOR}{width:${CANVAS.width}px;height:${CANVAS.height}px}</style></head><body>${page(body)}</body></html>`;

function packRun({ html = goodPage(), manifestOf = (pages) => buildManifest(pages), files = {}, noManifest = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-editor-test-'));
  try {
    fs.writeFileSync(path.join(dir, 'P01-a.html'), html);
    for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), content);
    if (!noManifest) fs.writeFileSync(path.join(dir, 'editor.manifest.json'), JSON.stringify(manifestOf([{ file: 'P01-a.html', id: 'p01', name: 'P01 · 甲' }])));
    const out = spawnSync(process.execPath, [PACK, dir], { encoding: 'utf8', timeout: 30000 });
    return { code: out.status, output: (out.stdout || '') + (out.stderr || ''), dir };
  } finally {
    if (!process.env.KEEP_TMP) fs.rmSync(dir, { recursive: true, force: true });
  }
}

const packCases = [
  ['正常交付目录可打包', {}, 0, /Packed 1 page/],
  ['manifest format 非本仓契约', { manifestOf: (p) => ({ ...buildManifest(p), format: 'x' }) }, 1, new RegExp('format 应为 ' + MANIFEST_FORMAT)],
  ['manifest version 非 1', { manifestOf: (p) => ({ ...buildManifest(p), version: 2 }) }, 1, /version 应为 1/],
  ['画布尺寸与 canvas.mjs 不符', { manifestOf: (p) => ({ ...buildManifest(p), canvas: { width: 1, height: 1 } }) }, 1, /canvas 应为 1080×1440/],
  ['manifest 缺根选择器', { manifestOf: (p) => { const m = buildManifest(p); delete m.root; return m; } }, 1, /缺少 root/],
  ['layerMode 未知值', { manifestOf: (p) => ({ ...buildManifest(p), layerMode: 'magic' }) }, 1, /layerMode 未知/],
  ['pages 为空', { manifestOf: (p) => ({ ...buildManifest(p), pages: [] }) }, 1, /至少有一页/],
  ['页面文件跑到目录外', { manifestOf: (p) => ({ ...buildManifest(p), pages: [{ file: '../evil.html', id: 'p01', name: 'x' }] }) }, 1, /必须位于源目录内/],
  ['页内无 style', { html: `<!DOCTYPE html><html><body>${page()}</body></html>` }, 1, /找不到 <style>/],
  ['CSS 含 @import', { html: goodPage('<style>@import "x.css";</style>') }, 1, /含 @import/],
  ['img 带 srcset', { html: goodPage(`<img data-layer="i" data-label="图" data-slot="image" srcset="${PNG} 1x" src="${PNG}">`) }, 1, /含 srcset/],
  ['用了 picture', { html: goodPage(`<picture><img src="${PNG}"></picture>`) }, 1, /不支持 <picture>/],
  ['img 走外链', { html: goodPage('<img data-layer="i" data-label="图" data-slot="image" src="https://x.test/a.png">') }, 1, /不允许外链/],
  ['画布内 link 走外链', { html: goodPage('<link rel="icon" href="https://x.test/a.png">') }, 1, /不支持外链 <link/],
  ['外部 script', { html: goodPage('<script src="https://x.test/a.js"></script>') }, 1, /不支持外部 <script src>/],
  ['资源文件缺失', { html: goodPage('<img data-layer="i" data-label="图" data-slot="image" src="assets/missing.png">') }, 1, /找不到资源/],
  ['内嵌图类型不受支持', { html: goodPage(`<img data-layer="i" data-label="图" data-slot="image" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`) }, 1, /内嵌图片类型不受支持/],
  ['页面 id 重复', { manifestOf: (p) => ({ ...buildManifest(p), pages: [...p, { ...p[0], id: 'p01' }] }) }, 1, /页面 id 重复/],
  ['并列根的页打包被拒（内容会静默丢）', { html: `<!DOCTYPE html><html><head><style>${ROOT_SELECTOR}{width:${CANVAS.width}px;height:${CANVAS.height}px}</style></head><body>${page()}${page()}</body></html>` }, 1, /并列 2 个画布根/],
];

for (const [name, setup, code, expect] of packCases) {
  const r = packRun(setup);
  const ok = r.code === code && expect.test(r.output);
  check(`打包/${name}`, ok, `exit=${r.code} 期望=${code} 输出=${r.output.split('\n').find((l) => l.trim()) || '（空）'}`);
}

// 没有 manifest 的目录（交付早于本次会话、或第三方 HTML）：兜底能出件，页 id 与侧栏名沿用 pageIdentity。
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-editor-scan-'));
  try {
    const files = ['P01-甲页.html', 'P02-乙页.html'];
    for (const f of files) fs.writeFileSync(path.join(dir, f), goodPage('<h1 data-layer="t" data-label="标题" data-editable="text">甲</h1>'));
    const out = spawnSync(process.execPath, [PACK, dir], { encoding: 'utf8', timeout: 30000 });
    check('兜底/无 manifest 也能打包', out.status === 0, (out.stderr || '').split('\n').find((l) => l.trim()));
    const packed = fs.readFileSync(path.join(dir, 'covers-edit.html'), 'utf8');
    const got = [...packed.matchAll(/"id":"(p\d+)","name":"([^"]+)"/g)].map((m) => `${m[1]}|${m[2]}`);
    const want = files.map((f) => { const i = pageIdentity(f); return `${i.id}|${i.label}`; });
    check('兜底/页 id 与显示名走 pageIdentity', JSON.stringify(got) === JSON.stringify(want), `实际 ${got.join(' ')}，期望 ${want.join(' ')}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// —— 4. 依赖方向：编辑器链路只读本仓 ——
// 出处注释里的 pageApp 字样是来源说明，不是引用，这里不碰它。能把链路接出去的是这几件事：
// import 说明符指向本仓之外或写成裸包名、运行时模板被换成符号链接、文档给出外部路径让人去 cd。逐条钉住。
{
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  const strays = [];
  for (const file of walk(path.join(REPO, 'script'))) {
    if (!/\.(mjs|html)$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    // 只认真说明符：`import` / `export` 与 `from` 之间不许夹引号，免得把 `'… from ' + dir` 这类拼接读成引用
    for (const m of text.matchAll(/\b(?:import|export)\b[^'"]*\bfrom\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]/g)) {
      const spec = m[1] || m[2];
      if (spec.startsWith('node:')) continue;
      if (!spec.startsWith('.')) { strays.push(`${path.relative(REPO, file)} 用裸包名 "${spec}"（起 npm 依赖）`); continue; }
      if (!path.resolve(path.dirname(file), spec).startsWith(REPO + path.sep)) strays.push(`${path.relative(REPO, file)} 引到本仓外："${spec}"`);
    }
  }
  check('依赖/模块引用都在本仓内', !strays.length, strays.join(' | '));

  const template = path.join(REPO, 'script', 'shared', 'editor-template.html');
  const stat = fs.lstatSync(template);
  check('依赖/运行时模板是本仓普通文件', stat.isFile() && !stat.isSymbolicLink(), `isLink=${stat.isSymbolicLink()}`);
  check('依赖/仓库根没有 npm 残留', !fs.existsSync(path.join(REPO, 'node_modules')) && !fs.existsSync(path.join(REPO, 'package.json')));

  const docs = ['SKILL.md', ...fs.readdirSync(path.join(REPO, 'references')).filter((f) => f.endsWith('.md')).map((f) => path.join('references', f))];
  const leaks = [];
  for (const rel of docs) {
    const text = fs.readFileSync(path.join(REPO, rel), 'utf8');
    const hit = text.match(/pageApp[/-]|\bdemo\/|\/Users\/|~\/Code/i);
    if (hit) leaks.push(`${rel}: ${hit[0]}`);
  }
  check('依赖/文档不把人指向外仓或绝对路径', !leaks.length, leaks.join(' | '));
}

// —— 5. 浏览器往返：存档 JSON → 恢复 → 图层事实还原 ——
// 编辑器把状态收在闭包里（没有 window 钩子），写侧只能走原生保存对话框，无头环境拿不到。
// 所以这里验读侧：按编辑器存档格式（shared/editor-template.html 的 projectJson）造一份 JSON 灌进「恢复存档」的隐藏 input，
// 跑的是 validateProject + loadProjectFile + mount 整条链——键名、片段数、数值域写错都在这里红。
if (process.argv.includes('--browser')) {
  const { createOptions, launchBrowser, withPage, evaluate, closeBrowser } = await import('./shared/cdp.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-editor-rt-'));
  const state = (over = {}) => ({ x: 0, y: 0, s: 1, hidden: false, locked: false, segments: null, fontSize: null, lineHeight: null, letterSpacing: null, gap: null, src: null, fit: 'cover', position: 0, ...over });
  const archive = (pages) => JSON.stringify({ format: 'cover-studio-demo', version: 1, active: 0, pages });
  let inst;
  try {
    fs.writeFileSync(path.join(dir, 'P01-a.html'), goodPage('<h1 data-layer="t" data-label="标题" data-editable="text">原文案</h1>'));
    fs.writeFileSync(path.join(dir, 'editor.manifest.json'), JSON.stringify(buildManifest([{ file: 'P01-a.html', id: 'p01', name: 'P01 · 甲' }])));
    execFileSync(process.execPath, [PACK, dir], { stdio: 'pipe' });
    const opts = createOptions({ waitSelector: '#artwork-root' });
    inst = await launchBrowser(opts);
    const url = 'file:///' + path.join(dir, 'covers-edit.html').replace(/\\/g, '/');
    await withPage(inst, url, opts, async ({ cdp, sessionId }) => {
      check('往返/编辑器起来', await evaluate(cdp, sessionId, 'document.documentElement.dataset.ready') === 'true');
      const panel = await evaluate(cdp, sessionId, '[...document.querySelectorAll("#ed-layer-list .ed-layer")].map(li => li.dataset.key)');
      check('往返/图层面板建出来了', Array.isArray(panel) && panel.includes('t'), JSON.stringify(panel));

      const good = archive([{ id: 'p01', layers: { t: state({ segments: ['改过的文案'], x: 12, y: 34, fontSize: 96 }) } }]);
      await evaluate(cdp, sessionId, `(() => {
        const dt = new DataTransfer();
        dt.items.add(new File([${JSON.stringify(good)}], 'a.json', { type: 'application/json' }));
        const input = document.getElementById('ed-project-input');
        input.files = dt.files;
        input.dispatchEvent(new Event('change'));
      })()`);
      await evaluate(cdp, sessionId, `new Promise(r => {
        const t = setInterval(() => {
          if (!document.getElementById('ed-busy').hidden) return;
          clearInterval(t); requestAnimationFrame(() => requestAnimationFrame(r));
        }, 60);
        setTimeout(() => { clearInterval(t); r(); }, 8000);
      })`, { awaitPromise: true });
      const restored = await evaluate(cdp, sessionId, `(() => {
        const el = document.querySelector('#artwork-root [data-layer="t"]');
        return { text: el.textContent, transform: el.style.transform, fontSize: el.style.fontSize, badge: document.getElementById('ed-dirty').textContent };
      })()`);
      check('往返/存档文案还原', restored?.text === '改过的文案', JSON.stringify(restored));
      check('往返/存档偏移还原', /translate\(12px, 34px\)/.test(restored?.transform || ''), restored?.transform);
      check('往返/存档字号还原', restored?.fontSize === '96px', restored?.fontSize);

      await evaluate(cdp, sessionId, `(() => {
        const dt = new DataTransfer();
        dt.items.add(new File([${JSON.stringify(archive([{ id: 'other', layers: {} }]))}], 'b.json', { type: 'application/json' }));
        const input = document.getElementById('ed-project-input');
        input.files = dt.files;
        input.dispatchEvent(new Event('change'));
      })()`);
      await evaluate(cdp, sessionId, 'new Promise(r => setTimeout(r, 800))', { awaitPromise: true });
      const toast = await evaluate(cdp, sessionId, 'document.getElementById("ed-toast").textContent');
      check('往返/错存档被拒并说清原因', /本套封面|不匹配/.test(toast || ''), String(toast));
    });
  } catch (err) {
    check('往返/整链路无异常', false, err.message);
  } finally {
    if (inst) await closeBrowser(inst);
    if (!process.env.KEEP_TMP) fs.rmSync(dir, { recursive: true, force: true });
    else console.log('往返临时目录保留：' + dir);
  }
}

console.log(`${pass}/${pass + failures.length} 通过`);
for (const line of failures) console.log('  ❌ ' + line);
process.exit(failures.length ? 1 : 0);
