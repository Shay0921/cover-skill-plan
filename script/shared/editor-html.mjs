// 编辑器侧的 HTML 解析与选择器匹配（构建期用，零依赖手写，不用 DOM 库）。
// 自 pageApp《封面编辑器》demo/lib/html.mjs 并入，行为以本文件为准；改这里等于改打包契约，须同步 `script/editor-pack.mjs`。
// 选择器只支持 `tag` / `#id` / `.class` / `[attr]` / 空格 / `>` / 逗号：伪类、属性运算（^= $= *= ~=）会抛 UNSUPPORTED_SELECTOR，
// 让调用方决定是跳过校验还是硬停——静默放行等于把打不了包的页面交付出去。
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW_TEXT_TAGS = new Set(['script', 'style']);
export const BLOCK_TAGS = new Set(['div', 'section', 'p', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'article', 'figure', 'header', 'footer', 'nav', 'aside', 'main', 'form', 'table', 'blockquote']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

export function decodeEntities(text) {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code) => {
    if (code[0] === '#') {
      const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : match;
    }
    return ENTITIES[code] ?? match;
  });
}

function findTagEnd(html, start) {
  let quote = null;
  for (let i = start + 1; i < html.length; i++) {
    const char = html[i];
    if (quote) { if (char === quote) quote = null; }
    else if (char === '"' || char === "'") quote = char;
    else if (char === '>') return i;
  }
  return -1;
}

function parseOpenTag(raw) {
  const inner = raw.slice(1, raw.endsWith('>') ? -1 : undefined);
  const selfClosing = /\/\s*$/.test(inner);
  const body = selfClosing ? inner.replace(/\/\s*$/, '') : inner;
  const name = /^\s*([a-zA-Z][\w:-]*)/.exec(body);
  if (!name) return null;
  const attrs = {};
  const pattern = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  pattern.lastIndex = name[0].length;
  let match;
  while ((match = pattern.exec(body))) attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  return { tag: name[1].toLowerCase(), attrs, selfClosing };
}

export function parseHtml(html) {
  const document = { tag: '#document', attrs: {}, children: [], parent: null, textNodes: [], start: 0, innerStart: 0, innerEnd: html.length, end: html.length };
  const stack = [document];
  const addText = text => { if (text) stack[stack.length - 1].textNodes.push(text); };
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) { addText(html.slice(i)); break; }
    if (lt > i) addText(html.slice(i, lt));
    if (html.startsWith('<!--', lt)) { const end = html.indexOf('-->', lt + 4); i = end < 0 ? html.length : end + 3; continue; }
    if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) { const end = findTagEnd(html, lt); i = end < 0 ? html.length : end + 1; continue; }
    if (html[lt + 1] === '/') {
      const end = findTagEnd(html, lt);
      if (end < 0) break;
      const tag = html.slice(lt + 2, end).trim().split(/\s+/)[0].toLowerCase();
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].tag === tag) { stack[k].innerEnd = lt; stack[k].end = end + 1; stack.length = k; break; }
      }
      i = end + 1;
      continue;
    }
    const end = findTagEnd(html, lt);
    if (end < 0) { addText(html.slice(lt)); break; }
    const open = parseOpenTag(html.slice(lt, end + 1));
    if (!open) { i = end + 1; continue; }
    const parent = stack[stack.length - 1];
    const node = { tag: open.tag, attrs: open.attrs, children: [], parent, textNodes: [], start: lt, innerStart: end + 1, innerEnd: end + 1, end: end + 1 };
    parent.children.push(node);
    if (VOID_TAGS.has(open.tag) || open.selfClosing) { i = end + 1; continue; }
    if (RAW_TEXT_TAGS.has(open.tag)) {
      const closing = new RegExp('</' + open.tag + '\\s*>', 'i').exec(html.slice(end + 1));
      const text = html.slice(end + 1, closing ? end + 1 + closing.index : html.length);
      if (text) node.textNodes.push(text);
      node.innerEnd = closing ? end + 1 + closing.index : html.length;
      node.end = closing ? node.innerEnd + closing[0].length : html.length;
      i = node.end;
      continue;
    }
    stack.push(node);
    i = end + 1;
  }
  return document;
}

const COMPOUND = /^(\*|[a-zA-Z][\w-]*)?((?:#[A-Za-z0-9_-]+|\.[A-Za-z0-9_-]+|\[[^\]]+\])*)$/;
const ATTR = /^([a-zA-Z_][\w:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=]+)))?$/;
const UNSUPPORTED_SYNTAX = /[\^$*~|]=/;

function unsupported(selector) {
  const error = new Error('构建期不支持这种选择器语法：' + selector);
  error.code = 'UNSUPPORTED_SELECTOR';
  return error;
}

function splitGroups(selector) {
  const groups = [];
  let start = 0, quote = null, brackets = 0;
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i];
    if (quote) { if (char === quote) quote = null; continue; }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '[') brackets++;
    else if (char === ']') { if (!brackets) throw new Error('选择器不合法：' + selector); brackets--; }
    else if (brackets) continue;
    else if (char === '(' || char === ')' || char === ':' || char === '+' || char === '~') throw unsupported(selector);
    else if (char === ',') { groups.push(selector.slice(start, i)); start = i + 1; }
  }
  if (quote || brackets) throw new Error('选择器不合法：' + selector);
  groups.push(selector.slice(start));
  return groups.map(group => group.trim());
}

function skipAttribute(text, index, selector) {
  let quote = null;
  for (let i = index + 1; i < text.length; i++) {
    const char = text[i];
    if (quote) { if (char === quote) quote = null; continue; }
    if (char === '"' || char === "'") quote = char;
    else if (char === ']') return i + 1;
  }
  throw new Error('选择器不合法：' + selector);
}

function parseCompound(text, selector) {
  const shape = COMPOUND.exec(text);
  if (!shape) {
    if (UNSUPPORTED_SYNTAX.test(text)) throw unsupported(selector);
    throw new Error('选择器不合法：' + selector);
  }
  const parsed = { tag: shape[1] && shape[1] !== '*' ? shape[1].toLowerCase() : null, id: null, classes: [], attrs: [] };
  const token = /#([A-Za-z0-9_-]+)|\.([A-Za-z0-9_-]+)|\[([^\]]+)\]/g;
  let match;
  while ((match = token.exec(shape[2]))) {
    if (match[1]) parsed.id = match[1];
    else if (match[2]) parsed.classes.push(match[2]);
    else {
      if (UNSUPPORTED_SYNTAX.test(match[3])) throw unsupported(selector);
      const attr = ATTR.exec(match[3].trim());
      if (!attr) throw new Error('选择器不合法：' + selector);
      parsed.attrs.push([attr[1].toLowerCase(), attr[2] ?? attr[3] ?? attr[4] ?? null]);
    }
  }
  return parsed;
}

function parseComplex(text, selector) {
  if (!text) throw new Error('选择器不合法：' + selector);
  if (text.startsWith('>')) throw new Error('选择器不能以 > 开头：' + selector);
  const parts = [];
  let pending = null;
  let i = 0;
  while (i < text.length) {
    let spaced = false;
    while (i < text.length && /\s/.test(text[i])) { i++; spaced = true; }
    if (i >= text.length) break;
    if (text[i] === '>') {
      if (!parts.length) throw new Error('选择器不能以 > 开头：' + selector);
      if (pending === '>') throw new Error('选择器不合法：' + selector);
      pending = '>';
      i++;
      continue;
    }
    if (pending === null && parts.length) pending = spaced ? ' ' : null;
    if (parts.length && pending === null) throw new Error('选择器不合法：' + selector);
    const start = i;
    while (i < text.length && !/[\s>]/.test(text[i])) {
      i = text[i] === '[' ? skipAttribute(text, i, selector) : i + 1;
    }
    parts.push({ combinator: pending, compound: parseCompound(text.slice(start, i), selector) });
    pending = null;
  }
  if (pending) throw new Error('选择器不合法：' + selector);
  return parts;
}

const selectorCache = new Map();

function parseSelector(selector) {
  const text = String(selector == null ? '' : selector).trim();
  if (!text) throw new Error('选择器不能为空');
  if (selectorCache.has(text)) return selectorCache.get(text);
  const groups = splitGroups(text).map(group => parseComplex(group, text));
  selectorCache.set(text, groups);
  return groups;
}

function matchesCompound(node, compound) {
  if (compound.tag && node.tag !== compound.tag) return false;
  if (compound.id && node.attrs.id !== compound.id) return false;
  if (compound.classes.length) {
    const classes = (node.attrs.class || '').split(/\s+/);
    if (!compound.classes.every(name => classes.includes(name))) return false;
  }
  for (const [name, value] of compound.attrs) {
    if (!Object.prototype.hasOwnProperty.call(node.attrs, name)) return false;
    if (value !== null && node.attrs[name] !== value) return false;
  }
  return true;
}

function matchesComplex(node, parts, index) {
  if (!matchesCompound(node, parts[index].compound)) return false;
  if (index === 0) return true;
  if (parts[index].combinator === '>') {
    const parent = node.parent;
    return !!parent && parent.tag !== '#document' && matchesComplex(parent, parts, index - 1);
  }
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    if (ancestor.tag !== '#document' && matchesComplex(ancestor, parts, index - 1)) return true;
  }
  return false;
}

export function findElements(scope, selector) {
  const groups = parseSelector(selector);
  const found = [];
  const walk = node => {
    for (const child of node.children) {
      if (groups.some(parts => matchesComplex(child, parts, parts.length - 1))) found.push(child);
      walk(child);
    }
  };
  walk(scope);
  return found;
}

export function findElement(scope, selector) {
  const [first] = findElements(scope, selector);
  return first || null;
}

export function extractRoot(html, rootSelector) {
  const element = findElement(parseHtml(html), rootSelector);
  if (!element) throw new Error('找不到根节点：' + rootSelector);
  return html.slice(element.start, element.end);
}

export function hasAnyText(node) {
  return node.textNodes.some(text => decodeEntities(text).trim() !== '') || node.children.some(hasAnyText);
}

export function hasBlockDescendant(node) {
  return node.children.some(child => BLOCK_TAGS.has(child.tag) || hasBlockDescendant(child));
}
