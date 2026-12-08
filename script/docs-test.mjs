#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractSections, styleTemplateFile, balanceCheck, catalogMismatch } from './shared/master-doc.mjs';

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

// —— 1. 选型入口与母版库的 slug 集合对得上（判据走 shared/catalogMismatch 单源）——
for (const style of styleDirs) {
  const catalog = read(path.join(STYLES_DIR, style, 'catalog.md'));
  const { missing, ghost } = catalogMismatch(read(styleTemplateFile(style)), catalog);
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
// 只作用于 claude-clay（该风格 --space-* 是「px 设计值 ÷10.8 的 cqw 表达」，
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

// —— 5. claude-clay：四联动契约校验 ——
// ① data-label 命中登记词表（components.md §5 封闭集：先登记再使用）
// ② data-label="内容" 兜底清零
// ③ 占位符均有 data-layer 属主、键名按契约配对（固定槽同名 / repeat 槽 r- 前缀裸键）
// ④ 可填槽占位符覆盖率 100%（豁免三类，各有据：sys-* render 注入 / nNN-img* 图槽无占位符 /
//    说明头槽位行标注「写死」的静态槽，如 n31-no（固定 1，span 写死，plan 无此字段））
// 作用域只取 <section data-layout> 母版块——画廊 chrome、script、style 不参与契约。
{
  const dir = path.join(STYLES_DIR, 'claude-clay');
  const tplPath = path.join(dir, 'templates.html');
  if (fs.existsSync(tplPath) && fs.existsSync(path.join(dir, 'components.md'))) {
    const html = read(tplPath);

    // ① 词表封闭：真源 = components.md §5（到 §6 为止），反引号段按 / 拆词；
    //    纯 ASCII 段（`data-label` 这类术语引用）不是词表条目，过滤。
    const md = read(path.join(dir, 'components.md'));
    const s5 = md.indexOf('## 5 ');
    const s6 = md.indexOf('## 6 ', s5);
    const vocab = new Set();
    for (const span of md.slice(s5, s6 > 0 ? s6 : undefined).matchAll(/`([^`]*)`/g)) {
      for (const part of span[1].split('/')) {
        const w = part.trim();
        if (w && !/^[\x20-\x7e]+$/.test(w)) vocab.add(w);
      }
    }
    const badLabels = [...new Set(
      [...html.matchAll(/data-label="([^"]+)"/g)].map((m) => m[1]).filter((l) => !vocab.has(l))
    )];
    check('claude-clay：data-label 全部命中登记词表（components.md §5）', badLabels.length === 0,
      '未登记 ' + badLabels.join(', ') + '（先登记 §5 词表再使用）');

    // ② 「内容」兜底清零
    check('claude-clay：data-label="内容" 兜底清零', !html.includes('data-label="内容"'),
      '仍存在「内容」兜底标签，违反「先登记再使用」约定');

    // ③④ 配对：逐 section 栈式解析；占位符归最近的 data-layer 祖先
    const VOID = new Set(['img', 'br', 'hr', 'input', 'meta', 'link']);
    // 图槽判据统一走本函数：nXX-img* 为常规图槽，n38-flow 为拓扑图槽（N38 换成 SVG 产出图）
    const isImageSlot = (L) => /^n\d{1,2}-img(-[a-z0-9]+)?$/.test(L) || L === 'n38-flow';
    const secRe = /<section[^>]*data-layout="([^"]+)"[^>]*>/g;
    const unowned = [];     // 占位符无属主
    const mismatched = [];  // 键名与契约不符（含图槽带占位符）
    const unfilled = [];    // 可填槽无占位符
    const staticSlots = new Set();
    const sectionLayers = new Set();
    const consumed = new Map();
    let totalPh = 0;
    let sec;
    while ((sec = secRe.exec(html))) {
      const secStart = sec.index;
      const secEnd = html.indexOf('</section>', secStart);
      if (secEnd < 0) continue;
      const block = html.slice(secStart, secEnd);
      // 说明头（紧邻 section 前的注释）——「写死」豁免的判定来源
      const headStart = html.lastIndexOf('<!--', secStart);
      const head = headStart >= 0 && html.indexOf('-->', headStart) < secStart
        ? html.slice(headStart, secStart) : '';
      for (const s of head.matchAll(/(n\d{1,2}[a-z]?-[a-z0-9-]+)\s*（[^）]*写死[^）]*）/g)) {
        staticSlots.add(s[1]);
      }
      for (const lm of block.matchAll(/data-layer="([^"]+)"/g)) sectionLayers.add(lm[1]);

      const stack = [];
      const tokRe = /<[^>]+>|\{\{[^}]+\}\}/g;
      let tok;
      while ((tok = tokRe.exec(block))) {
        const t = tok[0];
        if (t.startsWith('{{')) {
          totalPh++;
          let i = stack.length - 1;
          while (i >= 0 && !stack[i]) i--;
          const L = stack[i];
          const key = t.slice(2, -2);
          if (!L) { unowned.push(`${sec[1]}: {{${key}}} 无 data-layer 属主`); continue; }
          consumed.set(L, (consumed.get(L) || 0) + 1);
          if (L.startsWith('sys-')) continue;                    // 系统槽：键名由 render 契约管
          if (isImageSlot(L)) { mismatched.push(`${sec[1]}: 图槽 ${L} 不应带占位符 {{${key}}}`); continue; }
          const rm = L.match(/^n\d{1,2}-r\d*-(.+)$/);
          const expect = rm ? rm[1] : L;                          // repeat 槽裸键；固定槽同名
          if (key !== expect) mismatched.push(`${sec[1]}: {{${key}}} 在 ${L}（期望 {{${expect}}}）`);
          continue;
        }
        if (t.startsWith('</')) { stack.pop(); continue; }
        const name = t.match(/^<([a-zA-Z][a-zA-Z0-9]*)/);
        if (!name) continue;
        if (t.endsWith('/>') || VOID.has(name[1].toLowerCase())) continue;
        const lm = t.match(/data-layer="([^"]+)"/);
        stack.push(lm ? lm[1] : null);
      }
    }
    for (const L of sectionLayers) {
      if (consumed.get(L)) continue;
      if (L.startsWith('sys-')) continue;
      if (isImageSlot(L)) continue;
      if (staticSlots.has(L)) continue;
      unfilled.push(L);
    }
    const cap = (arr, n = 10) => arr.slice(0, n).join('; ') + (arr.length > n ? ` …（共 ${arr.length}）` : '');
    check('claude-clay：占位符均有属主且键名按契约配对', unowned.length === 0 && mismatched.length === 0,
      cap([...unowned, ...mismatched]));
    check('claude-clay：可填槽占位符覆盖率 100%（豁免 sys/图槽/写死）',
      unfilled.length === 0, '可填槽无占位符：' + cap(unfilled));
    console.log(`INFO claude-clay 契约：词表 ${vocab.size} 种全命中；占位符 ${totalPh} 处配对 0 错位；` +
      `layer ${sectionLayers.size} 种（写死豁免 ${staticSlots.size ? [...staticSlots].join('/') : '无'}）`);
  }
}

// —— 6. claude-clay：模板配平 + 系统槽登记一致 + 三文件母版残留 ——
// §0 纪律实化：「母版增删改必须过 HTML 解析器配平检查 + 三文件残留 grep」。
// 配平判据走 shared/balanceCheck 单源（render --preflight 同源接入）；catalog slug 对账已由检查 1 覆盖。
{
  const dir = path.join(STYLES_DIR, 'claude-clay');
  const tplPath = path.join(dir, 'templates.html');
  if (fs.existsSync(tplPath)) {
    const html = read(tplPath);

    // 6a 全文件标签配平
    const problems = balanceCheck(html);
    check('claude-clay：templates.html 标签配平（剥 script/style/注释）', problems.length === 0, problems.join('; '));

    // 6b 系统槽：templates data-sys 集合 ↔ design-system §5「X → sys-Y」登记映射
    const dsPath = path.join(dir, 'design-system.md');
    if (fs.existsSync(dsPath)) {
      const ds = read(dsPath);
      const s5 = ds.indexOf('## 5 ');
      const s6 = ds.indexOf('## 6 ', s5);
      const registered = new Set([...ds.slice(s5, s6 > 0 ? s6 : undefined).matchAll(/`([a-z][a-z-]*)`\s*→\s*`sys-([a-z-]+)`/g)].map((m) => m[2]));
      const inTpl = new Set([...html.matchAll(/data-sys="([a-z-]+)"/g)].map((m) => m[1]));
      const missReg = [...inTpl].filter((x) => !registered.has(x));
      const ghostReg = [...registered].filter((x) => !inTpl.has(x));
      check('claude-clay：系统槽 data-sys 与 design-system §5 登记一致', missReg.length === 0 && ghostReg.length === 0,
        `模板有登记无：${missReg.join(', ') || '无'}；登记有模板无：${ghostReg.join(', ') || '无'}`);
    }

    // 6c 三文件母版号残留 grep：文档提到的母版号必须真实在库，除非同句含否定/历史语境词
    //    （白名单机制同检查 3：跳过项逐条打印，不静默吞掉）
    const masters = new Set([...extractSections(html).keys()].map((s) => s.match(/^N(\d{1,2})/)[1]));
    const NEG = /已删|删除|删减|已下线|下线|已移除|移除|无使用方|不再使用|已废弃|已存在/;
    for (const f of ['catalog.md', 'components.md', 'design-system.md']) {
      const p = path.join(dir, f);
      if (!fs.existsSync(p)) continue;
      const residual = [], skipped = [];
      for (const line of read(p).split('\n')) {
        for (const clause of line.split(/[。；;]/)) {
          for (const m of clause.matchAll(/\bN(\d{1,2})[a-z]?\b/g)) {
            if (masters.has(m[1])) continue;
            if (NEG.test(clause)) skipped.push(`N${m[1]}（${f}）`);
            else residual.push(`N${m[1]}（${f}）`);
          }
        }
      }
      check(`claude-clay：${f} 母版号引用零残留（否定语境豁免）`, residual.length === 0,
        '引用了不在库的母版号：' + residual.join(', '));
      if (skipped.length) console.log(`SKIP 否定语境（不计为残留）：${skipped.join('、')}`);
    }
  }
}

console.log(`${pass}/${pass + failures.length} 通过`);
for (const f of failures) console.log('FAIL ' + f);
if (failures.length) process.exit(1);
