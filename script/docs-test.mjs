#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractSections, styleTemplateFile } from './shared/master-doc.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const STYLES_DIR = path.join(REPO, 'styles');
let pass = 0;
const failures = [];

function check(name, ok, detail = '') {
  if (ok) pass++;
  else failures.push(`${name}${detail ? ' — ' + detail : ''}`);
}

const read = (p) => fs.readFileSync(p, 'utf8');
const styleDirs = fs.readdirSync(STYLES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(styleTemplateFile(d.name)))
  .map((d) => d.name);

// —— 1. 选型入口与母版库的 slug 集合对得上 ——
for (const style of styleDirs) {
  const catalog = read(path.join(STYLES_DIR, style, 'catalog.md'));
  const inCatalog = new Set([...catalog.matchAll(/`(N\d{1,2}[a-z]?-[a-z0-9-]+)`/g)].map((m) => m[1]));
  const inTemplates = new Set(extractSections(read(styleTemplateFile(style))).keys());
  const missing = [...inTemplates].filter((s) => !inCatalog.has(s));
  const ghost = [...inCatalog].filter((s) => !inTemplates.has(s));
  check(`${style}：catalog 覆盖在库母版`, missing.length === 0, 'catalog 缺条目 ' + missing.join(', '));
  check(`${style}：catalog 条目能在 templates.html 找到`, ghost.length === 0, '无此 data-layout ' + ghost.join(', '));
}

// —— 2. 风格清单与 styles/ 目录对得上 ——
const picker = read(path.join(STYLES_DIR, 'style-picker.md'));
for (const style of styleDirs) {
  check(`style-picker 登记了 ${style}`, picker.includes(`styles/${style}/`), '缺该风格的介绍段');
}
for (const m of picker.matchAll(/styles\/([a-z0-9-]+)\/`/g)) {
  if (m[1] === 'assets') continue;
  check(`style-picker 指向的目录存在：${m[1]}`, styleDirs.includes(m[1]), 'styles/ 下无此风格目录');
}

// —— 3. 文档引用的 --fs-* 令牌在该风格 :root 有定义 ——
// 否定语境白名单：文档叙述"某档已删除/已下线"时必然提到令牌名，那不是"引用"。
// 按分句（。；;）判定，同句含否定词则跳过——避免一句历史说明把整条回归长期钉在假红上，
// 进而让真正的"引用了不存在的档"失去区分度。跳过项逐条打印，不静默吞掉。
const NEGATED = /已删|删除|已下线|下线|已移除|无使用方|不再使用|已废弃/;
for (const style of styleDirs) {
  const dir = path.join(STYLES_DIR, style);
  const css = read(path.join(dir, 'style.css'));
  const roots = [...css.matchAll(/:root\s*\{([\s\S]*?)\}/g)].map((m) => m[1]).join('\n');
  const defined = new Set([...roots.matchAll(/(--fs-[0-9-]+)\s*:/g)].map((m) => m[1]));
  const used = new Set();
  const skipped = [];
  for (const f of ['components.md', 'design-system.md']) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) continue;
    for (const line of read(p).split('\n')) {
      for (const clause of line.split(/[。；;]/)) {
        // 一个反引号段内可能并列多个令牌（`--fs-10 / --fs-9-3`），逐个取出
        for (const span of clause.matchAll(/`[^`]*--fs-[0-9-]+[^`]*`/g)) {
          for (const m of span[0].matchAll(/(--fs-[0-9-]+)/g)) {
            if (NEGATED.test(clause)) skipped.push(`${style} ${m[1]}（${f}）`);
            else used.add(m[1]);
          }
        }
      }
    }
  }
  const undef = [...used].filter((t) => !defined.has(t));
  check(`${style}：文档引用的 --fs-* 令牌在 :root 有定义`, undef.length === 0, '未定义 ' + undef.join(', '));
  if (skipped.length) console.log('SKIP 否定语境（不计为引用）：' + skipped.join('、'));
}

// —— 4. claude-clay：--space-* 每档必须有登记注释（px · 类 · 处数）——
// 只作用于 claude-clay：D2 裁决（2026-12-04）确定该风格 --space-* 是「px 设计值 ÷10.8 的 cqw 表达」，
// 不做网格化，改为「逐档登记 + 冻结新增」——新增档若不带登记注释即视为破坏关闭集。
{
  const cssPath = path.join(STYLES_DIR, 'claude-clay', 'style.css');
  if (fs.existsSync(cssPath)) {
    const css = read(cssPath);
    const bare = [];
    for (const m of css.matchAll(/^(\s+)(--space-[0-9-]+)\s*:\s*([0-9.]+)cqw;/gm)) {
      const line = css.slice(m.index, css.indexOf('\n', m.index + m[0].length));
      // 登记格式：/* 12.3px · 间距 · 4 处 margin-bottom×3 */
      if (!/\/\*\s*[0-9.]+px\s*·\s*\S+\s*·\s*\d+\s*处/.test(line)) bare.push(m[2]);
    }
    check('claude-clay：--space-* 每档带登记注释（px · 类 · 处数）', bare.length === 0,
      '未登记档 ' + bare.join(', ') + '（新增档须补注释，见方案 §10.4）');
  }
}

console.log(`${pass}/${pass + failures.length} 通过`);
for (const f of failures) console.log('FAIL ' + f);
if (failures.length) process.exit(1);
