#!/usr/bin/env node
// 母版约束速览：只说结构约束，不碰语义。选哪张牌看 catalog.md；这张表只看「选了它之后
// 必须填几条、几张图、图槽是什么比例」。
//
// 用法：
//   node script/layout.mjs --style=<风格>                # 全量总表，一行一个母版
//   node script/layout.mjs <slug>... --style=<风格>      # 单查：说明头原文 + 机器补充
//   node script/layout.mjs <任务工作区>/                  # 全量总表，风格取 plan.json
//
// 输出边界：说明头原文照印（一字不改），机器补充只放 markup 的客观事实。本表不含语义判断，
// 不给槽位清单与字数限制（那两样只活在说明头自然语言里，机器解析等于造第二套口径）。
//
// 数据来源：styles/<风格>/templates.html 现读，不生成索引、不缓存——索引必然与说明头漂移。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractSections, extractHeaderBlocks, collectRepeatRanges, imageSlots, resolveStyle, styleTemplateFile } from './shared/master-doc.mjs';

const argv = process.argv.slice(2);
let styleArg = null;
const slugs = [];
let taskDir = null;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--style=')) { styleArg = a.slice(8); continue; }
  if (a === '--help' || a === '-h') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 12).join('\n')); process.exit(0); }
  // 工作区参数：以 / 结尾或真实存在的目录（单查的 slug 永远不会是存在的目录）
  if (/(\/|\\)$/.test(a) || (fs.existsSync(a) && fs.statSync(a).isDirectory())) { taskDir = path.resolve(a); continue; }
  slugs.push(a);
}
const fail = (msg) => { console.error('❌ ' + msg); process.exit(1); };
if (!slugs.length && !taskDir && !styleArg) fail('用法：node script/layout.mjs [--style=<风格>] [<slug>...|<任务工作区>/]');
if (slugs.length && taskDir) fail('单查模式不接收任务工作区参数：slug 与目录混用会让风格裁决来源不明，去掉目录参数或改用全量总表');

const warn = (msg) => console.error(msg);
const style = resolveStyle({ styleArg, taskDir: taskDir && !slugs.length ? taskDir : null, warn, fail, exit: process.exit });

const tplFile = styleTemplateFile(style);
if (!fs.existsSync(tplFile)) fail(`风格 ${style} 无 templates.html：${tplFile} 不存在——本工具只读新结构，不回退旧 masters/`);

const tplText = fs.readFileSync(tplFile, 'utf8');
const sections = extractSections(tplText);
const headerBlocks = extractHeaderBlocks(tplText);

// repeat 区间带单元名：注释写在单元之前（master-doc 的配对不变量），
// 注释位置之后最近的 data-repeat="名" 即它的单元
function repeatRanges(body) {
  const units = [...body.matchAll(/data-repeat="([A-Za-z0-9-]+)"/g)];
  return collectRepeatRanges(body).map(({ at, min, max }) => {
    const u = units.find((u) => u.index > at);
    return { unit: u ? u[1] : '?', min, max };
  });
}

// 图槽列文本：去重后全部列出用 + 并列（多比例母版必须全部列，去重不丢信息、重复次数由槽数承载）；
// 有槽无比写「无固定比」，混合时并列。无槽写「无」。
function slotSummary(slots) {
  if (!slots.length) return '图:无';
  const seen = [];
  let anyNull = false;
  for (const s of slots) {
    if (s.ratio == null) { anyNull = true; continue; }
    if (!seen.includes(s.ratio)) seen.push(s.ratio);
  }
  let txt = `图:${slots.length}` + (seen.length ? ' ' + seen.join('+') : ' 无固定比');
  if (seen.length && anyNull) txt += '+无固定比';
  return txt;
}

// ---- 单查模式 ----
if (slugs.length) {
  for (const q of slugs) {
    const slug = sections.has(q) ? q : [...sections.keys()].find((s) => s.split('-')[0] === q);
    if (!slug) { fail(`母版不存在：${q}——总表见 node script/layout.mjs --style=${style}；若这里传的是任务工作区，须让目录存在或以 / 结尾（否则会被当成 slug）`); }
    const body = sections.get(slug);
    const block = headerBlocks.get(slug.split('-')[0]);
    console.log(block || `（${slug} 无说明头——违反母版创建规范的裸编号要求，先修 templates.html）`);
    console.log('--- 机器补充 ---');
    const rr = repeatRanges(body);
    console.log('repeat: ' + (rr.length ? rr.map((r) => `${r.unit} ×${r.min}-${r.max}`).join(' · ') + ' · 注释位于单元之前' : '无'));
    const slots = imageSlots(body);
    console.log('图槽: ' + (slots.length ? slots.map((s) => `${s.key} ${s.ratio ?? '无固定比'}`).join(' · ') : '无'));
    const sys = [...body.matchAll(/data-sys="([^"]+)"/g)].map((m) => m[1]).sort();
    const layerCount = (body.match(/data-layer="/g) || []).length;
    console.log(`图层: ${layerCount} 个（data-layer 总数）` + (sys.length ? ` · data-sys: ${sys.join(', ')}` : ''));
    console.log('条数/字数: 见上方说明头「条数硬约束」「限制」两行');
    console.log('');
  }
  process.exit(0);
}

// ---- 全量总表 ----
console.log(`${sections.size} 个母版（本表不含语义判断，选型见 catalog）`);
console.log('');
for (const [slug, body] of sections) {
  const num = slug.split('-')[0];
  const block = headerBlocks.get(num) || '';
  const name = (block.split('\n')[0].match(/=\s*N\d+\s*·\s*(.+?)\s*=+$/) || [])[1] || '（无说明头）';
  const rr = repeatRanges(body);
  const repeatTxt = rr.length ? rr.map((r) => `×${r.min}-${r.max}`).join(' / ') : '—';
  console.log(`${slug}  ${name}  ${repeatTxt}  ${slotSummary(imageSlots(body))}`);
}
