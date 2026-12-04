// 交付目录 → 单文件封面编辑器 covers-edit.html：读 editor.manifest.json，抽出根节点那一段、
// 把页内 <style> 的 url() 与 <img src> 转成 data: 内联，再把 samples JSON 注入编辑器模板。
// 产物自包含、离线可开、file:// 直接双击用——编辑器的图层运行时在 shared/editor-template.html，不在这里。
//
// 自 pageApp《封面编辑器》demo/pack.mjs 并入：根选择器与画布读 shared/canvas.mjs，
// 图片格式表读 shared/image.mjs；缺 manifest 时按 P*.html 建页，root 取 ROOT_SELECTOR。
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractRoot } from './shared/editor-html.mjs';
import { resolveLayers, rootCountIssue, LAYER_MODES } from './shared/editor-markers.mjs';
import { isPageFile, pageIdentity, MANIFEST_FORMAT, MANIFEST_VERSION } from './shared/editor.mjs';
import { CANVAS, ROOT_SELECTOR } from './shared/canvas.mjs';
import { IMAGE_MIME, IMAGE_FORMATS } from './shared/image.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const IMAGE_LIMIT = 18_000_000;
const IMAGE_MIMES = new Set(Object.values(IMAGE_MIME));
const FONT = new Set(['.woff2', '.woff', '.ttf', '.otf', '.eot']);
const FETCH_TIMEOUT = 15_000;

const argv = process.argv.slice(2);
let sourceArg = null;
let outArg = null;
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--out') {
    outArg = argv[++i];
    if (!outArg) throw new Error('--out 缺少文件路径');
  } else if (!sourceArg) sourceArg = argv[i];
}
if (!sourceArg) throw new Error('用法：node editor-pack.mjs <交付目录> [--out <输出文件>]');
const sourceDir = resolve(sourceArg);
const manifestPath = join(sourceDir, 'editor.manifest.json');
const warnings = [];
const remoteCache = new Map();

function loadConfig() {
  if (existsSync(manifestPath)) {
    let manifest;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      throw new Error('editor.manifest.json 不是合法 JSON：' + error.message);
    }
    if (!manifest || manifest.format !== MANIFEST_FORMAT) throw new Error('manifest format 应为 ' + MANIFEST_FORMAT);
    if (manifest.version !== MANIFEST_VERSION) throw new Error('manifest version 应为 ' + MANIFEST_VERSION + '，当前为 ' + manifest.version);
    const canvas = manifest.canvas;
    const canvasText = '{ "width": ' + CANVAS.width + ', "height": ' + CANVAS.height + ' }';
    if (!canvas || typeof canvas !== 'object') throw new Error('manifest 缺少 canvas，应为 ' + canvasText);
    if (canvas.width !== CANVAS.width || canvas.height !== CANVAS.height) {
      throw new Error('manifest.canvas 应为 ' + CANVAS.width + '×' + CANVAS.height + '，当前为 ' + canvas.width + '×' + canvas.height);
    }
    if (!manifest.root) throw new Error('manifest 缺少 root');
    if (manifest.assetDirs !== undefined && (!Array.isArray(manifest.assetDirs) || manifest.assetDirs.some(item => typeof item !== 'string'))) {
      throw new Error('manifest.assetDirs 必须是字符串数组');
    }
    if (!Array.isArray(manifest.pages) || !manifest.pages.length) throw new Error('manifest.pages 必须至少有一页');
    if (manifest.layerMode !== undefined && !LAYER_MODES.has(manifest.layerMode)) throw new Error('manifest.layerMode 未知：' + manifest.layerMode);
    return { manifest: true, ...manifest };
  }
  const files = readdirSync(sourceDir).filter(isPageFile).sort();
  if (!files.length) throw new Error('目录下没有 editor.manifest.json，也没有 P*.html：' + sourceDir);
  return {
    manifest: false,
    // 兜底按本仓交付现场建：根节点取 canvas.mjs，图层从 data-layer 标记读。
    root: ROOT_SELECTOR,
    layerMode: 'markers',
    assetDirs: ['./assets'],
    pages: files.map(file => ({ file }))
  };
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function extOf(ref) {
  return extname(ref.split(/[?#]/)[0]).toLowerCase();
}

const isExternal = ref => /^(https?:)?\/\//i.test(ref);

function checkDataUrl(ref, pageFile) {
  const match = /^data:([^;,]+)/i.exec(ref);
  if (!match) return;
  const mime = match[1].trim().toLowerCase();
  if (mime.startsWith('image/') && !IMAGE_MIMES.has(mime)) {
    throw new Error('[' + pageFile + '] 内嵌图片类型不受支持：' + mime + '，只允许 ' + IMAGE_FORMATS);
  }
}

function safeDecode(ref, pageFile) {
  try {
    return decodeURIComponent(ref.split(/[?#]/)[0]);
  } catch {
    throw new Error('[' + pageFile + '] 资源路径编码不合法：' + ref);
  }
}

function assetPath(ref, pageFile) {
  const clean = safeDecode(ref, pageFile);
  if (/^[a-zA-Z]:[\\/]/.test(clean) || clean.startsWith('/')) {
    if (existsSync(clean)) return clean;
    throw new Error('[' + pageFile + '] 找不到资源：' + ref);
  }
  const candidates = [resolve(dirname(join(sourceDir, pageFile)), clean)];
  for (const assetDir of config.assetDirs || []) {
    const base = resolve(sourceDir, assetDir);
    candidates.push(resolve(base, clean), resolve(base, basename(clean)));
  }
  const found = candidates.find(file => existsSync(file));
  if (found) return found;
  throw new Error('[' + pageFile + '] 找不到资源：' + ref + '（已查找 ' + candidates.join(' , ') + '）');
}

function localDataUrl(ref, pageFile) {
  const file = assetPath(ref, pageFile);
  const mime = IMAGE_MIME[extname(file).toLowerCase()];
  if (!mime) throw new Error('[' + pageFile + '] 不支持的资源类型：' + ref + '，只允许 ' + IMAGE_FORMATS);
  const dataUrl = 'data:' + mime + ';base64,' + readFileSync(file).toString('base64');
  if (dataUrl.length > IMAGE_LIMIT) throw new Error('[' + pageFile + '] 资源过大（' + dataUrl.length + ' 字符）：' + ref + '，请压缩或降采样后重试');
  return dataUrl;
}

async function remoteDataUrl(ref, pageFile) {
  const target = ref.startsWith('//') ? 'https:' + ref : ref;
  if (remoteCache.has(target)) return remoteCache.get(target);
  const pending = (async () => {
    let response;
    try {
      response = await fetch(target, { redirect: 'follow', signal: AbortSignal.timeout(FETCH_TIMEOUT) });
    } catch (error) {
      throw new Error('[' + pageFile + '] 下载外链图片失败：' + target + '（' + error.message + '）');
    }
    if (!response.ok) throw new Error('[' + pageFile + '] 下载外链图片失败：' + target + '（HTTP ' + response.status + '）');
    const buffer = Buffer.from(await response.arrayBuffer());
    const header = String(response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    let urlExt = '';
    try {
      urlExt = extOf(new URL(target).pathname);
    } catch {
      throw new Error('[' + pageFile + '] 外链地址不合法：' + ref);
    }
    if (header.startsWith('image/') && !IMAGE_MIMES.has(header)) {
      throw new Error('[' + pageFile + '] 外链图片类型不受支持：' + target + '（' + header + '），只允许 ' + IMAGE_FORMATS);
    }
    const mime = IMAGE_MIMES.has(header) ? header : IMAGE_MIME[urlExt];
    if (!mime) {
      throw new Error('[' + pageFile + '] 无法判断外链图片类型：' + target + '（Content-Type: ' + (header || '无') + '）');
    }
    const dataUrl = 'data:' + mime + ';base64,' + buffer.toString('base64');
    if (dataUrl.length > IMAGE_LIMIT) throw new Error('[' + pageFile + '] 外链资源过大（' + dataUrl.length + ' 字符）：' + target + '，请压缩后重试');
    return dataUrl;
  })();
  remoteCache.set(target, pending);
  return pending;
}

async function cssUrl(match, pageFile) {
  const quote = match[1];
  const ref = match[2].trim();
  if (/^blob:/i.test(ref)) throw new Error('[' + pageFile + '] 不支持 blob: 资源（构建后失效）：' + ref);
  if (/^data:/i.test(ref)) {
    checkDataUrl(ref, pageFile);
    return match[0];
  }
  if (ref.startsWith('#')) return match[0];
  if (FONT.has(extOf(ref))) {
    warnings.push('[' + pageFile + '] 字体未内嵌，保留引用 ' + ref + '（断网回退系统字体）');
    return match[0];
  }
  if (isExternal(ref)) return 'url(' + quote + await remoteDataUrl(ref, pageFile) + quote + ')';
  return 'url(' + quote + localDataUrl(ref, pageFile) + quote + ')';
}

async function inlineCssUrls(css, pageFile) {
  if (/@import\b/i.test(stripComments(css))) throw new Error('[' + pageFile + '] CSS 含 @import，请改为内联 <style>');
  const pattern = /\/\*[\s\S]*?\*\/|url\(\s*(["']?)([^)"']+?)\1\s*\)/gi;
  let output = '';
  let last = 0;
  for (const match of css.matchAll(pattern)) {
    output += css.slice(last, match.index);
    output += match[0].startsWith('/*') ? match[0] : await cssUrl(match, pageFile);
    last = match.index + match[0].length;
  }
  return output + css.slice(last);
}

async function imgTag(tag, pageFile) {
  if (/\bsrcset\s*=/i.test(tag)) throw new Error('[' + pageFile + '] <img> 含 srcset，请只保留 src 以便内嵌');
  const pattern = /(\s)(src\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;
  const match = pattern.exec(tag);
  if (!match) return tag;
  const ref = (match[3] ?? match[4] ?? match[5]).trim();
  if (/^data:/i.test(ref)) {
    checkDataUrl(ref, pageFile);
    return tag;
  }
  if (isExternal(ref)) throw new Error('[' + pageFile + '] <img> 不允许外链，请下载到 assets 或改用 CSS 背景：' + ref);
  const dataUrl = localDataUrl(ref, pageFile);
  const prefix = tag.slice(0, match.index) + match[1] + match[2];
  return prefix + '"' + dataUrl + '"' + tag.slice(match.index + match[0].length);
}

async function replaceAsync(text, pattern, replacer) {
  let output = '';
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    output += text.slice(last, match.index) + await replacer(match);
    last = match.index + match[0].length;
  }
  return output + text.slice(last);
}

async function inlineImages(html, pageFile) {
  let result = await replaceAsync(html, /<img\b[^>]*>/gi, match => imgTag(match[0], pageFile));
  result = await replaceAsync(result, /(\sstyle\s*=\s*)(["'])([\s\S]*?)\2/gi, async match => match[1] + match[2] + await inlineCssUrls(match[3], pageFile) + match[2]);
  if (/<source\b[^>]*\bsrcset\s*=/i.test(result)) throw new Error('[' + pageFile + '] <source> 含 srcset，请改为单个 <img src>');
  if (/<picture\b/i.test(result)) throw new Error('[' + pageFile + '] 不支持 <picture>，请改为单个 <img src>');
  if (/<script\b[^>]*\bsrc\s*=/i.test(result)) throw new Error('[' + pageFile + '] 不支持外部 <script src>，请内联脚本或删除');
  if (/<link\b[^>]*\bhref\s*=\s*["']?(?:https?:)?\/\//i.test(result)) throw new Error('[' + pageFile + '] 不支持外链 <link href>，离线产物必须自包含');
  return result;
}

async function readPage(page) {
  if (!page || typeof page !== 'object' || Array.isArray(page)) throw new Error('manifest.pages[] 必须是对象');
  const pageFile = page.file;
  if (typeof pageFile !== 'string' || !pageFile) throw new Error('manifest.pages[] 缺少 file');
  if (isAbsolute(pageFile) || relative(sourceDir, resolve(sourceDir, pageFile)).startsWith('..')) {
    throw new Error('[' + pageFile + '] 页面文件必须位于源目录内');
  }
  const sourcePath = join(sourceDir, pageFile);
  if (!existsSync(sourcePath)) throw new Error('找不到页面：' + pageFile);
  if (page.layerMode !== undefined && !LAYER_MODES.has(page.layerMode)) throw new Error('[' + pageFile + '] 未知 layerMode：' + page.layerMode);
  if (page.id !== undefined && (typeof page.id !== 'string' || !page.id.trim())) throw new Error('[' + pageFile + '] page.id 必须是非空字符串');
  if (page.name !== undefined && (typeof page.name !== 'string' || !page.name.trim())) throw new Error('[' + pageFile + '] page.name 必须是非空字符串');

  const source = readFileSync(sourcePath, 'utf8');
  // 抽根之前先数根：并列多根时 extractRoot 返回第一个，其余内容进不了产物。
  const multiRoot = rootCountIssue(source, config.root);
  if (multiRoot) throw new Error('[' + pageFile + '] ' + multiRoot);
  if (/<link\b[^>]*rel\s*=\s*["']?stylesheet/i.test(source)) throw new Error('[' + pageFile + '] 含外部 <link rel="stylesheet">，请改为内联 <style>');
  const styles = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(match => match[1]);
  if (!styles.length) throw new Error('[' + pageFile + '] 找不到 <style>');
  const css = await inlineCssUrls(styles.join('\n'), pageFile);
  let rootHtml;
  try {
    rootHtml = extractRoot(source, config.root);
  } catch (error) {
    throw new Error('[' + pageFile + '] ' + error.message);
  }
  const html = await inlineImages(rootHtml, pageFile);
  const layers = page.layers !== undefined ? page.layers : config.layers;
  const layerMode = page.layerMode ?? config.layerMode ?? null;
  const resolved = resolveLayers({ html, rootSelector: config.root, layers, layerMode, label: pageFile, warn: message => warnings.push(message) });
  // 页 id / 侧栏名走 shared/editor.mjs 的 pageIdentity，与 render 写 manifest、editor-prep 补件同一套公式。
  const identity = pageIdentity(pageFile);
  const sample = { id: page.id || identity.id, name: page.name || identity.label, source: pageFile, css, html, root: config.root };
  if (resolved) sample.layers = resolved;
  return sample;
}

const config = loadConfig();
const samples = [];
for (const page of config.pages) samples.push(await readPage(page));
const ids = new Set();
for (const sample of samples) {
  if (ids.has(sample.id)) throw new Error('页面 id 重复：' + sample.id);
  ids.add(sample.id);
}
const template = readFileSync(join(dir, 'shared', 'editor-template.html'), 'utf8');
const payload = JSON.stringify(samples).replace(/</g, '\\u003c');
const output = template.replace('__SAMPLES_JSON__', () => payload);
const outFile = outArg ? resolve(outArg) : join(sourceDir, 'covers-edit.html');
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, output);

for (const message of new Set(warnings)) console.warn('WARN ' + message);
console.log('Packed ' + samples.length + ' page(s) from ' + sourceDir + ' into ' + outFile + ' (' + Math.round(Buffer.byteLength(output) / 1024) + ' KB, ' + (config.manifest ? 'manifest' : 'scan') + ', ' + new Set(warnings).size + ' warning(s)).');
