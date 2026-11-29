#!/usr/bin/env node
// 素材比例盘点：只算比例，不做语义判断。表替掉「逐张看图 + 心算比例」，看图判断语义仍是必做项
// （「语义优先、比例只筛」的判据在 references/IMAGE-WORKFLOW.md）。
//
// 用法：
//   node script/shots.mjs <任务工作区>/ --style=<风格>
//   node script/shots.mjs <任务工作区>/            # 风格取 plan.json
//
// 「比例可进」按「母版 × 比例」聚合：偏差 = |图比 − 槽比| / 槽比（式子与 render.mjs 槽比例采样
// 一致，但各写一份——改判据时两处都要改），
// 排序三级固定：偏差升序 → 槽数降序 → slug 字典序（同一批素材跑两次输出逐字相同），取前 3。
// 填充型槽（无 data-ratio）单列「无固定比」，不参与偏差排序。
//
// 本表不报图片格式——格式判定已有唯一出口：--preflight 在没有 plan.json 时只扫素材格式；
// 尺寸读不出时只报「未知」并指去它核对格式，不自己断言原因、不猜比例。
// 阈值裁决也不在本表：15% 阈值活在 render.mjs 一处。
//
// 扫描口径：listWorkspaceImages（与 --preflight 格式预检同一份），跳过隐藏目录，含 figures/ 与预裁件。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractSections, imageSlots, resolveStyle, styleTemplateFile } from './shared/master-doc.mjs';
import { imageDimsFromFile, listWorkspaceImages } from './shared/image.mjs';

const argv = process.argv.slice(2);
let styleArg = null;
let taskDir = null;
for (const a of argv) {
  if (a.startsWith('--style=')) { styleArg = a.slice(8); continue; }
  if (a === '--help' || a === '-h') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 14).join('\n')); process.exit(0); }
  // 位置参数只取第一个（多给的忽略，避免最后一个静默覆盖）；循环继续是为了识别后面的 --help
  if (!taskDir) taskDir = a;
}
const fail = (msg) => { console.error('❌ ' + msg); process.exit(1); };
if (!taskDir) fail('用法：node script/shots.mjs <任务工作区>/ [--style=<风格>]');
taskDir = path.resolve(taskDir);
if (!fs.existsSync(taskDir) || !fs.statSync(taskDir).isDirectory()) fail(`任务工作区不是目录：${taskDir}`);

const warn = (msg) => console.error(msg);
const style = resolveStyle({ styleArg, taskDir, warn, fail, exit: process.exit });

const tplFile = styleTemplateFile(style);
if (!fs.existsSync(tplFile)) fail(`风格 ${style} 无 templates.html：${tplFile} 不存在——本工具只读新结构，不回退旧 masters/`);

// 槽位候选索引：固定比槽按「母版 × 比例」聚合出槽数；填充型槽按母版聚合
const fixed = [];   // { slug, ratio, count }
const filling = []; // { slug, count }
{
  const sections = extractSections(fs.readFileSync(tplFile, 'utf8'));
  const agg = new Map();
  const fillAgg = new Map();
  for (const [slug, body] of sections) {
    for (const s of imageSlots(body)) {
      if (s.ratio == null) fillAgg.set(slug, (fillAgg.get(slug) || 0) + 1);
      else {
        const k = slug + '|' + s.ratio;
        agg.set(k, (agg.get(k) || 0) + 1);
      }
    }
  }
  for (const [k, count] of agg) {
    const [slug, ratio] = k.split('|');
    const [rw, rh] = ratio.split(':').map(Number);
    fixed.push({ slug, ratio, count, want: rw / rh });
  }
  for (const [slug, count] of fillAgg) filling.push({ slug, count });
}

const files = listWorkspaceImages(taskDir);
console.log(`${files.length} 个图片文件（本表不含语义匹配，看图仍必做）`);
if (!files.length) process.exit(0);
console.log('');
console.log('文件  尺寸  比例  比例可进（母版·比例·偏差·槽数；偏差升序前 3，其后为无固定比槽）');

for (const file of files) {
  const rel = path.relative(taskDir, file).replace(/\\/g, '/');
  const dims = imageDimsFromFile(file);
  if (!dims || !dims.w || !dims.h) {
    console.log(`${rel}  —  —  尺寸未知：文件头 256KB 内读不出宽高，本表不猜——格式核对跑 --preflight（无 plan.json 亦可），转成 PNG 后重跑本表`);
    continue;
  }
  const got = dims.w / dims.h;
  // 三级排序：偏差升序 → 槽数降序 → slug 字典序；同为固定比候选间稳定可比
  const cands = fixed
    .map((c) => ({ ...c, dev: Math.abs(got - c.want) / c.want }))
    .sort((a, b) => a.dev - b.dev || b.count - a.count || (a.slug < b.slug ? -1 : 1))
    .slice(0, 3)
    .map((c) => `${c.slug}·${c.ratio}·${Math.round(c.dev * 100)}%·×${c.count}`);
  const fillTxt = filling
    .slice()
    .sort((a, b) => (a.slug < b.slug ? -1 : 1))
    .map((c) => `${c.slug}·无固定比·×${c.count}`)
    .join('  ');
  const candTxt = [...cands, ...(fillTxt ? [fillTxt] : [])].join('  ') || '—';
  console.log(`${rel}  ${dims.w}×${dims.h}  ${got.toFixed(2)}  ${candTxt}`);
}
