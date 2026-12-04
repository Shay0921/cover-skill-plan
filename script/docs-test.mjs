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

// —— 4. claude-clay：档位令牌的注释 px 必须与 cqw 定义自洽 ——
// 只作用于 claude-clay（D2 裁决 2026-12-04：该风格 --space-* 是「px 设计值 ÷10.8 的 cqw 表达」，
// 不做网格化，改为逐档登记 + 冻结新增）。
// 注释只写 px：静态量，可由 cqw×10.8 唯一复现。不写处数（随任何改动腐烂）与语义类
// （判定口径不唯一——混合档占 1/3，多数票/首个声明/优先级三种口径三种结果，违背单一真源；
// 用途分布作为分析结论留在方案 §10.4，不进逐行注释）。
{
  const cssPath = path.join(STYLES_DIR, 'claude-clay', 'style.css');
  if (fs.existsSync(cssPath)) {
    const css = read(cssPath);
    const bare = [], lying = [];
    for (const m of css.matchAll(/^(\s+)(--(space|fs)-[0-9-]+)\s*:\s*([0-9.]+)cqw;/gm)) {
      const tok = m[2], val = m[4];
      const line = css.slice(m.index, css.indexOf('\n', m.index + m[0].length));
      const px = line.match(/\/\*\s*([0-9.]+)px\b/);
      if (!px) { bare.push(tok); continue; }
      // 恒等式：px = cqw × 10.8（画布宽 1080），容差 0.15px —— 数学判据，永真或必抓错
      const real = +(val * 10.8).toFixed(1);
      if (Math.abs(+px[1] - +val * 10.8) > 0.15) lying.push(`${tok} 注 ${px[1]}px ≠ ${real}px`);
    }
    check('claude-clay：档位注释的 px 值与 cqw 值自洽', lying.length === 0, lying.join('; '));
    check('claude-clay：档位令牌均带 px 注释（fs + space）', bare.length === 0,
      bare.join(', ') + '（新增档须补 px 注释，见方案 §10.4）');
  }
}

console.log(`${pass}/${pass + failures.length} 通过`);
for (const f of failures) console.log('FAIL ' + f);
if (failures.length) process.exit(1);
