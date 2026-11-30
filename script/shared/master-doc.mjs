// templates.html 文档结构的唯一解析实现：section 切分、说明头抽取、repeat 区间、风格单源。
// render 出图与 layout.mjs 约束速览共用一份——两个入口各写一套正则，迟早一个认一个不认，
// 表与裁决不同源时，表会报出 render 会拒的区间。
//
// 不变量（违反任意一条，字数校验或 repeat 配对会静默失效，表现为「校验被跳过」而非报错）：
// 1. 说明头必须「裸编号」打头（如 `==== N41 · 术语卡 ====`）：headerComments 以首个空白前的
//    token 为键，render 按 layout.split('-')[0] 取键——编号写在名称后面会取错键、字数校验静默跳过。
// 2. repeat 注释必须写在对应单元之前：第 i 条 `repeat ×N-M` 注释（文档顺序）配第 i 个
//    data-repeat 单元，一一配对、不向前搜索——向前取最近注释会让漏写注释的单元串用上一条的
//    区间（误拦或放过都有可能）；数量不齐 / 注释落在对应单元之后由 fillSection 硬报错。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 仓库根按脚本位置定位，不随 cwd 变：在任务工作区里用绝对路径调用也读同一套库。
// 必须用 fileURLToPath 而不是截掉 'file://'——Windows 的 file:///C:/… 截完是 /C:/…，fs 直接 ENOENT。
const REPO_ROOT = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));

// 风格的母版库文件：layout / shots 共用一处，避免各写一条路径拼接。
export function styleTemplateFile(style) {
  return path.join(REPO_ROOT, 'styles', style, 'templates.html');
}

// 切出各母版 section：键 = data-layout 原值（plan 抄它，最不易错），值 = section 内 markup
export function extractSections(tplText) {
  const map = new Map();
  const re = /<section data-layout="([^"]+)">([\s\S]*?)<\/section>/g;
  let m;
  while ((m = re.exec(tplText))) {
    if (map.has(m[1])) throw new Error(`templates.html 重复 data-layout="${m[1]}"：同一风格内 layout 必须唯一`);
    map.set(m[1], m[2]);
  }
  return map;
}

// 说明头扫描的单一实现：返回 { num, title, body, full } 列表。num = 裸编号（键），
// title = 「N41 · 术语卡」整行，body = 注释体原文，full = 从 <!-- 到 --> 的整段原文。
function scanHeaderComments(tplText) {
  const out = [];
  const re = /<!--\s*=+\s*(N\d+[^=]*?)\s*=+\s*([\s\S]*?)-->/g;
  let m;
  while ((m = re.exec(tplText))) {
    const title = m[1].trim();
    out.push({ num: title.split(/\s+/)[0], title, body: m[2], full: m[0] });
  }
  return out;
}

// 说明头抽取（render 字数校验用）：键取标题裸编号，值 = 注释体原文
export function extractHeaderComments(tplText) {
  const map = {};
  for (const { num, body } of scanHeaderComments(tplText)) map[num] = body;
  return map;
}

// 说明头整段原文（layout.mjs 单查照印用）：一字不改、不转述，权威文本不复制
export function extractHeaderBlocks(tplText) {
  const map = new Map();
  for (const { num, full } of scanHeaderComments(tplText)) map.set(num, full);
  return map;
}

// repeat 区间解析：只记录事实（位置 + 区间），不判对错；配对裁决在 fillSection
export function collectRepeatRanges(body) {
  return [...body.matchAll(/repeat\s*×(\d+)-(\d+)/g)].map((m) => ({ at: m.index, min: +m[1], max: +m[2] }));
}

// 图槽盘点：data-slot="image" 的 <img>。比例优先读 img 自身 data-ratio，缺了回退读它前面
// 最近的 .ph-img 容器——与 render.mjs 槽比例采样（buildPage 的 lastOpen 回退）逻辑等价，
// 但两处各写一份（render 不引用本函数）：改采样规则时两边都要改，漏一处表与出图就静默分裂。
// 回退不加「容器是否已被前一个图槽认领」之类的额外排除：未来出现共享容器的母版时，两边仍取同一个值。
// 返回 { key, ratio } 有序数组，key = 图槽的 data-layer（plan 填图用的键）。
export function imageSlots(body) {
  const conts = [...body.matchAll(/<([a-z0-9]+)\b[^>]*\bclass="[^"]*\bph-img\b[^"]*"[^>]*>/g)];
  const slots = [];
  for (const m of body.matchAll(/<img\b[^>]*>/g)) {
    if (!/data-slot="image"/.test(m[0])) continue;
    const last = [...conts].reverse().find((c) => c.index < m.index);
    const ratio = (m[0].match(/data-ratio="([0-9:]+)"/) || [])[1]
      || (last ? (last[0].match(/data-ratio="([0-9:]+)"/) || [])[1] : null)
      || null;
    slots.push({ key: (m[0].match(/data-layer="([^"]*)"/) || [])[1] || '', ratio });
  }
  return slots;
}

// 风格单源裁决（§3.4）：显式 --style > 任务工作区 plan.json > 报错。
// taskDir 传 null（如 layout 单查模式无工作区参数）时来源 2 不可达，必须显式 --style。
// 换了取值渠道两边可能看两套库——表按 X 出、图按 Y 出，比报错难发现，所以不一致要当场 WARN。
export function resolveStyle({ styleArg, taskDir, warn = console.warn, fail = console.error, exit = process.exit }) {
  const planFile = taskDir ? path.join(taskDir, 'plan.json') : '';
  let planStyle = null;
  if (planFile && fs.existsSync(planFile)) {
    try { planStyle = JSON.parse(fs.readFileSync(planFile, 'utf8')).style || null; } catch { planStyle = null; }
  }
  if (styleArg) {
    if (planStyle && planStyle !== styleArg)
      warn(`⚠ 风格 --style=${styleArg} 与 plan.json 的 ${planStyle} 不一致：本表按 ${styleArg} 出，出图按 plan 的 ${planStyle}`);
    console.log(`风格: ${styleArg}（--style）`);
    return styleArg;
  }
  if (planStyle) {
    console.log(`风格: ${planStyle}（plan.json）`);
    return planStyle;
  }
  fail('缺风格：给 --style=<风格>，或先在任务工作区放 plan.json');
  exit(1);
}
