// 图层标记 → layers 表的解析（layerMode：explicit / markers / auto）。
// 自 pageApp《封面编辑器》demo/lib/markers.mjs 并入；出图前体检与打包器都调这里的判定。
// markerIssues() 逐条收集问题，scanMarkers() 首错即抛；LAYER_MODES 与 layerChildren 供打包侧复用。
import { decodeEntities, findElement, findElements, hasAnyText, hasBlockDescendant, parseHtml } from './editor-html.mjs';

const ID_PATTERN = /^[A-Za-z0-9_-]+$/;
export const LAYER_MODES = new Set(['explicit', 'markers', 'auto']);
const LAYER_TYPES = new Set(['text', 'group', 'image']);
const hasAttr = (node, name) => Object.prototype.hasOwnProperty.call(node.attrs, name);

function resolveType(node, id, issues) {
  const declared = [];
  if (hasAttr(node, 'data-type')) {
    const type = node.attrs['data-type'];
    if (!LAYER_TYPES.has(type)) issues.push('data-type="' + type + '" 无效（' + id + '），只允许 text / group / image');
    else declared.push(['data-type', type]);
  }
  if (hasAttr(node, 'data-editable')) {
    const value = node.attrs['data-editable'];
    if (value !== 'text') issues.push('data-editable 必须为 "text"（' + id + '），当前为 "' + value + '"');
    else declared.push(['data-editable', 'text']);
  }
  if (hasAttr(node, 'data-group')) {
    const value = node.attrs['data-group'];
    if (value !== '') issues.push('data-group 必须无值（' + id + '），当前为 "' + value + '"');
    else declared.push(['data-group', 'group']);
  }
  if (hasAttr(node, 'data-slot')) {
    const value = node.attrs['data-slot'];
    if (value !== 'image') issues.push('data-slot 必须为 "image"（' + id + '），当前为 "' + value + '"');
    else declared.push(['data-slot', 'image']);
  }
  const kinds = new Set(declared.map(item => item[1]));
  if (kinds.size > 1) issues.push('类型标记冲突（' + id + '）：' + declared.map(item => item[0]).join(' / '));

  let type;
  if (declared.length) type = declared[0][1];
  else if (node.tag === 'img') type = 'image';
  else if (hasBlockDescendant(node)) type = 'group';
  else type = hasAnyText(node) ? 'text' : 'group';

  if (type === 'image' && node.tag !== 'img') issues.push('image 图层必须标在 <img> 上（' + id + '），当前为 <' + node.tag + '>');
  if (type === 'text' && node.tag === 'img') issues.push('text 图层不能标在 <img> 上（' + id + '）');
  return type;
}

// rootEl 之下参与图层判定的元素，文档序。<template> 子树不渲染成图层，跳过；
// 占位符扫描（shared/editor.mjs）用 layerChildren 走剪枝后的子节点。
export const layerChildren = node => node.children.filter(child => child.tag !== 'template');

export function markerNodes(rootEl) {
  const out = [];
  const walk = node => {
    for (const child of layerChildren(node)) {
      out.push(child);
      walk(child);
    }
  };
  walk(rootEl);
  return out;
}

// 并列的根节点（被另一个根包住的层内元素不算）。打包只抽第一个根，多出来的根等于丢内容。
function topLevelRoots(document, selector) {
  const matched = new Set(findElements(document, selector));
  return [...matched].filter(el => {
    for (let up = el.parent; up; up = up.parent) if (matched.has(up)) return false;
    return true;
  });
}

const rootMessage = (count, selector) => `并列 ${count} 个画布根（${selector}）：一页一个根，打包只取第一个，其余内容会被丢掉`;

// 「一页一个根」的判据与报错文案，出图前体检与打包器都调这里。
export function rootCountIssue(html, selector) {
  const count = topLevelRoots(parseHtml(html), selector).length;
  return count > 1 ? rootMessage(count, selector) : null;
}

function markedElements(rootEl) {
  return markerNodes(rootEl).filter(node => hasAttr(node, 'data-layer'));
}

export function hasMarkers(rootHtml, rootSelector) {
  const rootEl = findElement(parseHtml(rootHtml), rootSelector);
  return !!rootEl && markedElements(rootEl).length > 0;
}

// 收集整页标记问题，不抛错。errors 非空时 layers 是残缺的，调用方不得据此建层。
// 逐节点只报第一条（与上游首错即抛的可见结果一致），跨节点则一次报全——出图前体检要能一次读完清单。
export function markerIssues(rootHtml, rootSelector) {
  if (!rootSelector) throw new Error('markerIssues 需要根节点选择器');
  const roots = topLevelRoots(parseHtml(rootHtml), rootSelector);
  if (!roots.length) return { errors: ['找不到根节点：' + rootSelector], layers: [] };
  const rootEl = roots[0];

  const errors = [];
  if (roots.length > 1) errors.push(rootMessage(roots.length, rootSelector));
  if (hasAttr(rootEl, 'data-layer')) errors.push('根节点不应带 data-layer：' + rootSelector);

  const seen = new Map();
  const layers = [];
  for (const node of markedElements(rootEl)) {
    const rawId = node.attrs['data-layer'];
    const id = String(rawId == null ? '' : rawId);
    if (!id) { errors.push('data-layer 为空（' + rootSelector + ' 内）'); continue; }
    if (id !== id.trim()) { errors.push('data-layer 不能带首尾空白："' + id + '"，构建期不会自动裁剪'); continue; }
    if (!ID_PATTERN.test(id)) { errors.push('data-layer 不合法："' + id + '"，只允许字母、数字、- 和 _'); continue; }

    const issues = [];
    const type = resolveType(node, id, issues);
    if (issues.length) { errors.push(...issues); continue; }

    seen.set(id, (seen.get(id) || 0) + 1);
    const label = decodeEntities(String(node.attrs['data-label'] == null ? '' : node.attrs['data-label'])).trim();
    layers.push({ id, name: label || id, selector: '[data-layer="' + id + '"]', type });
  }
  for (const [id, count] of seen) if (count > 1) errors.push('data-layer 重复："' + id + '" 出现 ' + count + ' 次');
  return { errors, layers };
}

export function scanMarkers(rootHtml, rootSelector) {
  const { errors, layers } = markerIssues(rootHtml, rootSelector);
  if (errors.length) throw new Error(errors[0]);
  return layers;
}

function validateExplicitLayers(html, rootSelector, layers, label, warn) {
  const rootEl = findElement(parseHtml(html), rootSelector);
  if (!rootEl) throw new Error('[' + label + '] 找不到根节点：' + rootSelector);
  const seen = new Set();
  layers.forEach((layer, index) => {
    const at = '第 ' + (index + 1) + ' 层';
    if (!layer || typeof layer !== 'object' || Array.isArray(layer)) throw new Error('[' + label + '] ' + at + '必须是对象');
    const { id, name, selector, type } = layer;
    if (typeof id !== 'string' || !id) throw new Error('[' + label + '] ' + at + '缺少 id');
    if (id !== id.trim()) throw new Error('[' + label + '] ' + at + '的 id 不能带首尾空白："' + id + '"');
    if (!ID_PATTERN.test(id)) throw new Error('[' + label + '] ' + at + '的 id 不合法："' + id + '"，只允许字母、数字、- 和 _');
    if (seen.has(id)) throw new Error('[' + label + '] 显式表 id 重复："' + id + '"');
    seen.add(id);
    if (typeof name !== 'string' || !name.trim()) throw new Error('[' + label + '] ' + id + ' 缺少 name');
    if (typeof selector !== 'string' || !selector.trim()) throw new Error('[' + label + '] ' + id + ' 缺少 selector');
    if (selector.trim().startsWith('>')) throw new Error('[' + label + '] ' + id + ' 的 selector 不能以 > 开头：' + selector);
    if (!LAYER_TYPES.has(type)) throw new Error('[' + label + '] ' + id + ' 的 type="' + type + '" 无效，只允许 text / group / image');

    let matches;
    try {
      matches = findElements(rootEl, selector);
    } catch (error) {
      if (error.code === 'UNSUPPORTED_SELECTOR') {
        warn('[' + label + '] ' + id + ' 的 selector 含构建期不支持的语法，已跳过命中校验：' + selector);
        return;
      }
      throw new Error('[' + label + '] ' + id + ' 的 selector 不合法：' + selector + '（' + error.message + '）');
    }
    if (!matches.length) throw new Error('[' + label + '] ' + id + ' 的 selector 没有命中元素：' + selector);
    if (matches.length > 1) warn('[' + label + '] ' + id + ' 的 selector 命中 ' + matches.length + ' 个元素，运行时只取第一个：' + selector);
    const element = matches[0];
    if (type === 'text' && element.tag === 'img') throw new Error('[' + label + '] ' + id + ' 是 text 图层，但 selector 命中了 <img>：' + selector);
    if (type === 'image' && element.tag !== 'img') throw new Error('[' + label + '] ' + id + ' 是 image 图层，但 selector 命中的不是 <img>（<' + element.tag + '>）：' + selector);
  });
}

export function resolveLayers({ html, rootSelector, layers, layerMode = null, label = 'page', warn = message => console.warn(message) }) {
  const hasExplicit = layers !== undefined && layers !== null;
  if (hasExplicit && (!Array.isArray(layers) || layers.length === 0)) throw new Error('[' + label + '] 显式 layers 表必须是至少一个图层的数组');
  const markers = hasMarkers(html, rootSelector);
  const mode = layerMode || (hasExplicit ? 'explicit' : markers ? 'markers' : 'auto');
  if (!LAYER_MODES.has(mode)) throw new Error('[' + label + '] 未知 layerMode："' + mode + '"');

  if (mode === 'explicit') {
    if (!hasExplicit) throw new Error('[' + label + '] layerMode="explicit" 但缺少显式 layers 表');
    if (markers) warn('[' + label + '] 同时存在 data-layer 标记，已按显式表处理（要以标记为准请设 layerMode="markers"）');
    validateExplicitLayers(html, rootSelector, layers, label, warn);
    return layers;
  }
  if (mode === 'markers') {
    if (hasExplicit) warn('[' + label + '] 同时存在显式 layers 表，已按标记处理，显式表被忽略');
    if (!markers) { warn('[' + label + '] 未找到 data-layer 标记，省略 layers 表，运行期退回 auto'); return undefined; }
    try {
      return scanMarkers(html, rootSelector);
    } catch (error) {
      throw new Error('[' + label + '] ' + error.message);
    }
  }
  return undefined;
}
