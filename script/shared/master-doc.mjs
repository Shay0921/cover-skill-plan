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

// 图槽比例采样的唯一实现：img 自身 data-ratio 优先，缺了回退到它前面最近的 .ph-img 开标签。
// 图槽盘点（本文件 imageSlots）与出图采样（render.mjs fillSection）都走这里——两处各写一份时，
// 改规则漏一处就是「表说 4:3、出图按别的比例」的静默分裂。
// 回退不加「容器是否已被前一个图槽认领」之类的额外排除：未来出现共享容器的母版时，两边仍取同一个值。
// beforeMarkup = img 标签之前的原文；返回容器标签供 data-fit 读取（容器本身可能带 data-fit）。
export function slotRatioOf(imgTag, beforeMarkup) {
  const conts = [...beforeMarkup.matchAll(/<([a-z0-9]+)\b[^>]*\bclass="[^"]*\bph-img\b[^"]*"[^>]*>/g)];
  const last = conts[conts.length - 1];
  const own = (imgTag.match(/data-ratio="([0-9:]+)"/) || [])[1];
  return {
    ratio: own || (last ? (last[0].match(/data-ratio="([0-9:]+)"/) || [])[1] || null : null),
    container: last ? last[0] : null,
    containerIndex: last ? last.index : -1,
  };
}

// repeat 单元盘点的唯一实现：单元边界、注释配对、区间、单元内占位符。
// render 填槽、layout 速览、图槽计数、说明头体检都读这一份——边界算法分叉时，
// 表会报出 render 会拒的区间，或两处各认一套单元。
// 注释按文档顺序配单元：第 i 条 ×N-M 配第 i 个 data-repeat；at 是注释位置，供 render 查「注释须在单元前」。
export function repeatUnits(body) {
  const ranges = collectRepeatRanges(body);
  const units = [];
  const re = /<([a-z0-9]+)\b[^>]*\bdata-repeat="([^"]+)"[^>]*>/g;
  let m;
  while ((m = re.exec(body))) {
    const start = m.index;
    if (units.some((u) => start >= u.start && start < u.end)) continue;
    const tag = m[1].toLowerCase();
    const scan = new RegExp(`<${tag}\\b|</${tag}>`, 'gi');
    scan.lastIndex = start + 1;
    let depth = 1, mm = null;
    while ((mm = scan.exec(body))) {
      depth += mm[0].startsWith('</') ? -1 : 1;
      if (!depth) break;
    }
    if (depth) throw new Error(`repeat 单元 <${tag}> 未闭合（data-repeat="${m[2]}"）`);
    const end = mm.index + mm[0].length;
    const html = body.slice(start, end);
    const range = ranges[units.length];
    units.push({
      idx: units.length, name: m[2], tag, start, end, html,
      at: range ? range.at : null, min: range ? range.min : null, max: range ? range.max : null,
      placeholders: [...new Set([...html.matchAll(/\{\{([^}]+)\}\}/g)].map((x) => x[1].trim()))],
    });
  }
  return units;
}

// 图槽盘点：data-slot="image" 的 <img>。返回 { key, ratio, repeatMax, repeatUnit } 有序数组，
// key = 图槽的 data-layer（plan 填图用的键）。repeatMax = 所在 repeat 单元的上界（无则 1）——
// render 克隆时会给 data-layer 加 -2/-3… 后缀，所以「图:1×4」意味着 plan 要有 4 个图键。
// shots.mjs 只数基准槽，多出的字段不影响它。
export function imageSlots(body) {
  const units = repeatUnits(body);
  const slots = [];
  for (const m of body.matchAll(/<img\b[^>]*>/g)) {
    if (!/data-slot="image"/.test(m[0])) continue;
    const { ratio } = slotRatioOf(m[0], body.slice(0, m.index));
    const unit = units.find((u) => m.index >= u.start && m.index < u.end);
    slots.push({
      key: (m[0].match(/data-layer="([^"]*)"/) || [])[1] || '', ratio,
      repeatMax: unit && unit.max ? unit.max : 1, repeatUnit: unit ? unit.name : null,
    });
  }
  return slots;
}

// 限制键的区间展开：`c1..c3` → c1/c2/c3；其余原样。render 字数校验与说明头一致性校验共用。
export function expandLimitKey(key) {
  const m = key.match(/^([A-Za-z]+)(\d+)\.\.([A-Za-z]+)(\d+)$/);
  if (!m) return [key];
  const out = [];
  for (let i = +m[2]; i <= +m[4]; i++) out.push(`${m[1]}${i}`);
  return out;
}

// 说明头「槽位」行解析：词间与括号内子字段都用 / 分隔，所以不能先按 / 切整行——
// 那会把 `faqs（q/a）` 切散成 `faqs（q` 与 `a）`，括号永远配不上，repeat 子字段校验静默失效（实测踩过）。
// 一次正则同时吃掉「词 + 可能的括号」，括号内的 / 或 , 才是子字段分隔符。
// 只解析这一行，不生成第二份「合法槽位」真源——真源仍是 markup 的占位符与 data-repeat。
export function parseSlotLine(headerText) {
  const line = String(headerText || '').split('\n').map((s) => s.trim()).find((l) => l.startsWith('槽位：'));
  if (!line) return [];
  const out = [];
  const re = /([^/（）()]+)(?:[（(]([^）)]*)[）)])?/g;
  let m;
  while ((m = re.exec(line.slice(3)))) {
    const name = m[1].trim();
    if (!name) continue;
    out.push({ name, children: m[2] == null ? null : m[2].split(/[,/]/).map((s) => s.trim()).filter(Boolean) });
  }
  return out;
}

// 说明头 ↔ markup 一致性软校验（只 WARN，不硬停）：
// ①「槽位」行声明的 repeat 子字段，必须与该 data-repeat 单元内的占位符一一对应；
// ②「限制」行带点的键（`单元.字段`），前缀必须是 markup 里真实存在的 repeat 单元名，
//   字段必须落在那个单元的占位符里——半边写错 matchesLimit 都匹配不到 filledValues，
//   该条字数校验静默失效（N13 原 faq-note.t 是前缀错，faqs.xxx 是字段错）。
// 保守取舍：只查「已存在的 repeat 单元」与「带点限制键」。槽位行的其它写法（图×N、坐标槽、
// 中文说明、items[] 记号）各风格并不统一，猜着校验只会造出一片假告警；普通 group 的
// data-layer 也列在槽位行给人看，那不是填值键，同样不查。
export function checkSlotDoc(headerText, body, layout, warns) {
  if (!headerText) return;
  const units = repeatUnits(body);
  const byName = new Map(units.map((u) => [u.name, u]));
  for (const t of parseSlotLine(headerText)) {
    // 子字段是纯 ASCII 短名才当 repeat 声明；中文/坐标/说明文字括号一律跳过
    if (!t.children || !t.children.every((c) => /^[A-Za-z][A-Za-z0-9-]*$/.test(c))) continue;
    const u = byName.get(t.name.replace(/\[\]$/, ''));
    if (!u) continue;
    const missing = t.children.filter((c) => !u.placeholders.includes(c));
    const extra = u.placeholders.filter((p) => !t.children.includes(p));
    if (missing.length || extra.length)
      warns.push(`${layout}: 槽位行 "${t.name}" 的子字段与 data-repeat 单元占位符不一致${missing.length ? `——说明头多写 ${missing.join('/')}` : ''}${extra.length ? `——markup 多出 ${extra.join('/')}` : ''}`);
  }
  const line = headerText.split('\n').map((s) => s.trim()).find((l) => l.startsWith('限制：'));
  if (!line) return;
  for (const m of line.matchAll(/([A-Za-z0-9*.-]+)≤\d+(?:字符|字)/g)) {
    for (const key of expandLimitKey(m[1])) {
      const dot = key.lastIndexOf('.');
      if (dot < 0) continue;
      const prefix = key.slice(0, dot), field = key.slice(dot + 1);
      const u = byName.get(prefix);
      if (!u)
        warns.push(`${layout}: 限制键 "${key}" 的前缀 "${prefix}" 不是 markup 中的 repeat 单元——matchesLimit 匹配不到，该条字数校验会静默失效`);
      else if (!u.placeholders.includes(field))
        warns.push(`${layout}: 限制键 "${key}" 的字段 "${field}" 不在 data-repeat="${prefix}" 的占位符里——matchesLimit 匹配不到，该条字数校验会静默失效`);
    }
  }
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

// —— L4-③/④（2026-12-07）：模板完整性与 catalog 对账，docs-test 与 render --preflight 共用单源 ——

const BALANCE_VOID = new Set(['img', 'br', 'hr', 'input', 'meta', 'link']);

// HTML 标签配平：剥 script/style/注释后栈式扫描，返回问题清单（空数组 = 配平）。
// 判据与 docs-test 检查 6a 同源：错位即报（报首个错即止——首个错之后的栈状态不可信）。
export function balanceCheck(tplText) {
  const clean = tplText
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const problems = [];
  const stack = [];
  const tokRe = /<[^>]+>/g;
  let t;
  while ((t = tokRe.exec(clean))) {
    const s = t[0];
    if (s.startsWith('</')) {
      const nm = s.match(/^<\/([a-zA-Z][a-zA-Z0-9]*)/);
      if (!nm) continue;
      const low = nm[1].toLowerCase();
      if (!stack.length) { problems.push(`多余的 </${low}>（栈已空）`); break; }
      if (stack[stack.length - 1] === low) stack.pop();
      else { problems.push(`</${low}> 错位（栈顶 <${stack[stack.length - 1]}>）`); break; }
      continue;
    }
    const nm = s.match(/^<([a-zA-Z][a-zA-Z0-9]*)/);
    if (!nm) continue;
    const low = nm[1].toLowerCase();
    if (s.endsWith('/>') || BALANCE_VOID.has(low)) continue;
    stack.push(low);
  }
  if (!problems.length && stack.length) problems.push('未闭合标签：' + stack.slice(-5).join(', '));
  return problems;
}

// catalog ↔ templates 母版集合双向对账。missing = 在库但 catalog 缺条目；ghost = catalog 有但模板无。
export function catalogMismatch(tplText, catalogText) {
  const inCatalog = new Set([...catalogText.matchAll(/`(N\d{1,2}[a-z]?-[a-z0-9-]+)`/g)].map((m) => m[1]));
  const inTemplates = new Set(extractSections(tplText).keys());
  const missing = [...inTemplates].filter((s) => !inCatalog.has(s));
  const ghost = [...inCatalog].filter((s) => !inTemplates.has(s));
  return { missing, ghost };
}
