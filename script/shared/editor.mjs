// 编辑器契约在本仓的入口。图层标记的判定不在这里重写——直接调并入的构建期解析器：
// 规则在 shared/editor-markers.mjs，HTML 树与选择器在 shared/editor-html.mjs，本模块只包一层。
// 这里放解析器不管的交付侧东西：出图侧的批量报错、占位符 → 图层映射、manifest 组装、页文件名公式。
//
// checkMarkerContracts 返回 { errors, warns, ids }：errors 是打包器构建期同样会抛的硬错，warns 只提示不拦。
// 一次调用报完整页的问题，不退化成首错即停——SKILL.md 工作法要求「一次读完清单再批量改」。
import { ROOT_SELECTOR, CANVAS } from './canvas.mjs';
import { parseHtml, findElement } from './editor-html.mjs';
import { layerChildren, markerIssues, markerNodes } from './editor-markers.mjs';

// editor.manifest.json 的格式契约：写（render）与查（交付体检）读这里，别各写一份字面量。
export const MANIFEST_FORMAT = 'cover-editor-manifest';
export const MANIFEST_VERSION = 1;
export const MANIFEST_DEFAULTS = { root: ROOT_SELECTOR, canvas: CANVAS, layerMode: 'markers', assetDirs: ['./assets'] };

// 交付页文件名 → 编辑器页 id / 显示名的公式：render 写 manifest、editor-prep 补件、editor-pack 兜底建页都调这里。
// 编辑器按页 id 索引图层与恢复存档，打包侧直接调这里，不要再写一份同样的公式。
export const PAGE_FILE_RE = /^P(\d+)-(.+)\.html$/i;
export const isPageFile = (file) => /^P\d+.*\.html$/i.test(file);
export function pageIdentity(file) {
  const m = file.match(PAGE_FILE_RE);
  const nn = m ? m[1] : '';
  const title = m ? m[2] : file.replace(/\.html?$/i, '');
  return { nn, title, id: nn ? `p${nn}` : title, label: nn ? `P${nn} · ${title}` : title };
}

// 组装 manifest 正文。两个写入点共用：render（出图时 --with-editor）与 editor-prep（事后对已有交付补件）——
// 后者没有 plan、没有 built 数组，只能从文件名反解页序与显示名，公式必须与 render 的逐字一致，
// 否则「重跑出图补的 manifest」与「事后补的 manifest」会差一个字段，体检发现不了、打包器却可能读错。
export function buildManifest(pages) {
  return {
    format: MANIFEST_FORMAT,
    version: MANIFEST_VERSION,
    ...MANIFEST_DEFAULTS,
    pages: pages.map((p) => ({ file: p.file, id: p.id, name: p.name })),
  };
}

const RAW_TEXT = new Set(['script', 'style']);
// data-layer 之外会被打包器读走的标记属性（真源同 editor-markers.mjs 的 resolveType）
const MARKER_ATTRS = ['data-label', 'data-type', 'data-editable', 'data-group', 'data-slot'];

// 解析器把裸属性与空串都记成 ''，缺失记成 undefined；还原成 `data-group` / `data-group="x"` 只为报错可读。
const attrText = (attrs, name) => (attrs[name] === '' ? name : `${name}="${attrs[name]}"`);

export function checkMarkerContracts(html, label = 'page') {
  const tag = String(label).trim();
  const { errors, layers } = markerIssues(html, ROOT_SELECTOR);
  const ids = new Set(layers.map((l) => l.id));
  const warns = [];
  const rootEl = findElement(parseHtml(html), ROOT_SELECTOR);
  if (rootEl) {
    const noLabel = [];
    const inert = [];
    for (const node of markerNodes(rootEl)) {
      const id = node.attrs['data-layer'];
      const marked = MARKER_ATTRS.filter((a) => node.attrs[a] !== undefined).map((a) => attrText(node.attrs, a));
      // 挂在没有 data-layer 的元素上：打包器只收带 data-layer 的元素，写了也不会生效
      if (id === undefined) { if (marked.length) inert.push(`<${node.tag}> ${marked.join(' ')}`); continue; }
      if (ids.has(id) && !String(node.attrs['data-label'] || '').trim()) noLabel.push(id);
    }
    if (noLabel.length) {
      const names = [...new Set(noLabel)];
      warns.push(`${tag}: ${names.length} 个图层缺 data-label（${names.slice(0, 4).join(' / ')}${names.length > 4 ? ' …' : ''}）——面板会显示 id 本身，人读着费劲`);
    }
    if (inert.length) {
      warns.push(`${tag}: ${inert.length} 处标记挂在没有 data-layer 的元素上，打包器不会读、等于没写（${inert.slice(0, 3).join(' / ')}）`);
    }
  }
  return { errors: errors.map((e) => `${tag}: ${e}`), warns, ids };
}

// 画布根之下的全部元素（文档序，跳过 <template> 子树）。给 composed 的标注强制用：
// 属性值里出现裸 > 时（data-label="Before > After"），按正则收标签会把后面的属性当正文丢掉。
export function canvasNodes(html) {
  const rootEl = findElement(parseHtml(html), ROOT_SELECTOR);
  return rootEl ? markerNodes(rootEl) : [];
}

// 一次遍历同时给出两张映射（两者服务的都是 fields.json，拆成两个函数就是同一份 markup 扫两遍）：
//   slots: {{占位符}} → 它所在图层的 data-layer id（同一占位符出现在两处不同图层时两个都记）。
//   sys:   data-sys 值 → 承载它的图层 id。品牌三槽与页码/进度的键从节点上读，不按 `sys-<值>` 拼——
//          拼出来的键在没这么命名图层的母版上会指向不存在的图层，编辑器按 data-layer 找节点，键对不上就等于没填。
// <template> 子树与 <script>/<style> 文本一律跳过：前者不是图层，后者的 {{ }} 是 CSS 注释或示例，不是槽位。
export function scanLayerMaps(html) {
  const slots = new Map();
  const sys = new Map();

  const record = (text, stack) => {
    if (!text || text.indexOf('{{') < 0) return;
    for (const m of text.matchAll(/\{\{([^}]+)\}\}/g)) {
      const name = m[1].trim();
      const layer = stack.length ? stack[stack.length - 1] : null;
      const list = slots.get(name) || [];
      if (layer && !list.includes(layer)) list.push(layer);
      slots.set(name, list);
    }
  };

  const walk = (node, stack) => {
    const layer = node.attrs['data-layer'] || null;
    const next = layer ? [...stack, layer] : stack;
    const sysName = node.attrs['data-sys'];
    if (sysName && layer) {
      const list = sys.get(sysName) || [];
      if (!list.includes(layer)) list.push(layer);
      sys.set(sysName, list);
    }
    if (!RAW_TEXT.has(node.tag)) for (const text of node.textNodes) record(text, next);
    for (const child of layerChildren(node)) walk(child, next);
  };

  walk(parseHtml(html), []);
  return { slots, sys };
}
