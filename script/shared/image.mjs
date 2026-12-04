// 图片校验的唯一实现：路径边界 → 存在性 → 扩展名白名单 → 魔数交叉校验。
// 母版槽位（render 的 imgValue）、custom 页内联（render 的 inlineCustomImages）、
// 静态单跑（composed.mjs 的 checkImgTags）都调这里。三个入口共用一份，
// 否则「单跑绿、出图红」会以图片这一项重新长回来。
import fs from 'node:fs';
import path from 'node:path';

// 支持格式只在这一处定义：MIME 表与提示文案都从它派生，render 预检与 readImage 共用。
const SUPPORTED_IMAGE_FORMATS = [
  { ext: '.png', mime: 'image/png', label: 'PNG' },
  { ext: '.jpg', mime: 'image/jpeg', label: 'JPEG' },
  { ext: '.jpeg', mime: 'image/jpeg', label: 'JPEG' },
  { ext: '.webp', mime: 'image/webp', label: 'WebP' },
];
export const IMAGE_MIME = Object.fromEntries(SUPPORTED_IMAGE_FORMATS.map((f) => [f.ext, f.mime]));
export const IMAGE_FORMATS = [...new Set(SUPPORTED_IMAGE_FORMATS.map((f) => f.label))].join('/');

// 魔数嗅探：读文件头判真实格式，与扩展名声明的 MIME 交叉校验。
// GIF 伪装成白名单后缀（如改名 .png）会在此被拦——浏览器虽按内容解码能显示，
// 但编辑器打包器（script/editor-pack.mjs）嗅探内容后整批拒绝。
// AVIF/HEIC 也识别：它们不在白名单里，识别出来只为把「无法识别」升级成确切格式名。
// 典型场景：素材扩展名是 .png、内容实际是 AVIF——不认出来时只能报「无法识别」，认出来才能直接说「转码」。
export function sniffMime(buf) {
  if (buf.length >= 8 && buf.toString('hex', 0, 8) === '89504e470d0a1a0a') return 'image/png';
  if (buf.length >= 3 && buf.toString('hex', 0, 3) === 'ffd8ff') return 'image/jpeg';
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.length >= 4 && buf.toString('latin1', 0, 4) === 'GIF8') return 'image/gif';
  // ISO-BMFF（ftyp）容器：AVIF / HEIC 共用同一段文件头，靠 major brand 区分
  if (buf.length >= 12 && buf.toString('latin1', 4, 8) === 'ftyp') {
    const brand = buf.toString('latin1', 8, 12);
    if (brand === 'avif' || brand === 'avis') return 'image/avif';
    if (['heic', 'heix', 'hevc', 'hevx'].includes(brand)) return 'image/heic';
    // mif1/msf1 是通用容器：AVIF 常把它当 major brand、再在 compatible brands 里声明 avif
    if (brand === 'mif1' || brand === 'msf1') {
      return buf.toString('latin1').includes('avif') ? 'image/avif' : 'image/heif';
    }
  }
  return null;
}

// 图片路径边界校验：src 必须解析在任务工作区内。
// 绝对路径与 ../ 逃逸会把本机任意文件复制进交付 assets/（数据外泄面），入口即拦；
// Windows 盘符差异由 path.relative 天然兼容。越界只认 `..` 本身或 `../` 开头——
// 用 startsWith('..') 会误拦 `..foo.png` / `...png` 这类合法文件名。
export function resolveInDir(src, baseDir, where = '', errors = null) {
  const file = path.resolve(baseDir, src);
  const relToBase = path.relative(baseDir, file);
  if (relToBase === '..' || relToBase.startsWith(`..${path.sep}`) || path.isAbsolute(relToBase)) {
    if (errors) errors.push(`${where}: 图片路径须在任务工作区内（写相对路径，如 shots/a.png）: ${src}`);
    return null;
  }
  return file;
}

// 读图并校验。dataUrl=false 时只验不编码（静态校验不需要 base64，省内存）。
// 返回 { file, buf, mime, dataUrl } 或 null（错误已写进 errors）。
export function readImage(src, baseDir, where = '', errors = [], { dataUrl = true } = {}) {
  const file = resolveInDir(src, baseDir, where, errors);
  if (!file) return null;
  if (!fs.existsSync(file)) { errors.push(`${where}: 图片不存在 ${src}`); return null; }
  const ext = path.extname(file).toLowerCase();
  if (!IMAGE_MIME[ext]) {
    errors.push(`${where}: 图片格式不符（仅 ${IMAGE_FORMATS}）${src}；请转为 ${IMAGE_FORMATS} 后重试`);
    return null;
  }
  const buf = fs.readFileSync(file);
  const actual = sniffMime(buf);
  if (actual !== IMAGE_MIME[ext]) {
    errors.push(`${where}: 图片扩展名与内容不符 ${src}（扩展名声明 ${IMAGE_MIME[ext]}，实际内容${actual ? ' ' + actual : '无法识别'}）；请转为 ${IMAGE_FORMATS} 后重试`);
    return null;
  }
  return {
    file,
    buf,
    mime: IMAGE_MIME[ext],
    dataUrl: dataUrl ? `data:${IMAGE_MIME[ext]};base64,${buf.toString('base64')}` : null,
  };
}

// 图片尺寸头解析：PNG 读 IHDR 固定偏移；JPEG 扫 SOF marker 段（跳过 DHT/JPG/DAC 非几何段）；
// WebP 按 VP8X / VP8(lossy) / VP8L(lossless) 三子格式各读一次偏移；GIF 读逻辑屏幕宽高
// （出图前 render 会把首帧转成 PNG，比例按整幅屏幕算）。读不出返回 null——调用方跳过软校验、
// 保持静默，不硬停（尺寸信息只喂 WARN，解析失败不升级为错误）。
// JPEG 额外读 APP1 EXIF 的 orientation：值 5–8 = 拍摄时相机竖持、浏览器按 EXIF 旋转显示，
// 存储宽高须交换——否则竖拍照片的比例 WARN 拿存储尺寸算反。
// 只需传文件头部（前 256KB 必够：PNG 的 IHDR 在 24 字节内、WebP 在 30 字节内，JPEG 的 SOF
// 最坏要越过 APP1(EXIF)/APP2(ICC) 多段）——整图 buffer 也能解析，调用方有现成 buf 就不必再读。
function exifOrientation(buf, start, end) {
  try {
    if (end - start < 8) return 0;
    const le = buf.toString('latin1', start, start + 2) === 'II';
    const u16 = (p) => (le ? buf.readUInt16LE(p) : buf.readUInt16BE(p));
    if (u16(start + 2) !== 0x2A) return 0;
    const ifd = start + (le ? buf.readUInt32LE(start + 4) : buf.readUInt32BE(start + 4));
    if (ifd + 2 > end) return 0;
    const n = u16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (e + 12 > end) return 0;
      if (u16(e) === 0x0112) return u16(e + 8);
    }
    return 0;
  } catch { return 0; }
}

export function imageDims(buf) {
  if (buf.length >= 24 && buf.toString('hex', 0, 8) === '89504e470d0a1a0a')
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf.length >= 3 && buf[0] === 0xFF && buf[1] === 0xD8) {
    let o = 2, orientation = 0;
    while (o + 9 < buf.length) {
      if (buf[o] !== 0xFF) { o++; continue; }
      const m = buf[o + 1];
      if (m === 0xFF || m === 0x00) { o++; continue; }                       // 填充字节
      if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7) || m === 0x01) { o += 2; continue; } // 独立 marker
      const segLen = buf.readUInt16BE(o + 2);
      if (m === 0xE1 && segLen >= 8 && buf.toString('latin1', o + 4, o + 10) === 'Exif\u0000\u0000') {
        const v = exifOrientation(buf, o + 10, o + 2 + segLen);
        if (v >= 1 && v <= 8) orientation = v;   // 0=本段无 orientation tag，不清掉先前合法值（防多 Exif APP1 覆盖）
      }
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { // SOF 几何段
        const w = buf.readUInt16BE(o + 7), h = buf.readUInt16BE(o + 5);
        return orientation >= 5 && orientation <= 8 ? { w: h, h: w } : { w, h };
      }
      o += 2 + segLen;                                                       // 跳过段体
    }
    return null;
  }
  if (buf.length >= 30 && buf.toString('latin1', 8, 12) === 'WEBP') {
    const cc = buf.toString('latin1', 12, 16);
    if (cc === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
    if (cc === 'VP8 ' && buf[23] === 0x9D && buf[24] === 0x01 && buf[25] === 0x2A)
      return { w: buf.readUIntLE(26, 2) & 0x3FFF, h: buf.readUIntLE(28, 2) & 0x3FFF };
    if (cc === 'VP8L' && buf[20] === 0x2F) {
      const bits = buf.readUIntLE(21, 4);
      return { w: (bits & 0x3FFF) + 1, h: ((bits >>> 14) & 0x3FFF) + 1 };
    }
  }
  if (buf.length >= 10 && buf.toString('latin1', 0, 4) === 'GIF8')
    return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
  return null;
}

// 只读文件头拿尺寸（单次 fd.read，不整图读入内存）：几十 MB 的工作区逐张 readFileSync 会卡。
// 超大 EXIF/ICC 之后 SOF 取不到时返回 null，调用方按「尺寸未知」兜底，不猜。
const HEAD_BYTES = 256 * 1024;
export function imageDimsFromFile(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(HEAD_BYTES);
    const n = fs.readSync(fd, buf, 0, HEAD_BYTES, 0);
    return imageDims(buf.subarray(0, n));
  } catch { return null; }
  finally { if (fd !== undefined) { try { fs.closeSync(fd); } catch {} } }
}

// 任务工作区内的图片文件清单（跳过隐藏目录；包含 figures/ 与预裁件）。
// 格式预检（render 的 collectFormatIssues）与素材盘点（shots.mjs）共用同一份扫描口径，
// 否则一边报得出、一边扫不到的素材会成为两个工具的暗分歧。
const IMAGE_SCAN_RE = /\.(png|jpe?g|webp|gif|avif|heic|heif|tiff?|bmp)$/i;
export function listWorkspaceImages(dir) {
  const out = [];
  const walk = (d) => {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (IMAGE_SCAN_RE.test(e.name)) out.push(p);
    }
  };
  walk(dir);
  return out;
}

// 静态校验 markup 里的 <img>：无 src / 空 src / 外链 / 文件不存在 / 格式不符。
// 传进来的 markup 必须已用 splitStyleBlocks 剥掉 <style>——注释里举例的 <img> 不是真图。
export function checkImgTags(markup, baseDir, label, errors, warns) {
  for (const m0 of markup.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m0[0];
    // 与 render 口径一致：交付只改写 src，srcset 的多倍图不会被处理，直接拦。
    if (/\bsrcset\s*=/i.test(tag)) {
      errors.push(`${label}<img> 不支持 srcset——交付只改写 src，srcset 的多倍图不会被处理；删掉 srcset 只留 src`);
    }
    const m = tag.match(/\bsrc\s*=\s*(["'])([^"']*)\1/i);
    if (!m) {
      errors.push(`${label}<img> 缺 src——图槽没有「可省」机制，写了就必须给图；不要图就删掉整个 img 节点`);
      continue;
    }
    const src = m[2].trim();
    if (!src) {
      errors.push(`${label}<img> 的 src 为空——填相对任务工作区的图片路径，或删掉整个 img 节点`);
      continue;
    }
    if (/^data:/i.test(src)) {
      warns.push(`${label}<img src="data:…"> 已内嵌——机器无法校验其格式，建议改相对路径让工具链统一转码、校验并复制进 assets/`);
      continue;
    }
    if (/^(?:https?:)?\/\//i.test(src)) {
      errors.push(`${label}<img> 不接受外链 ${src}——把图存到任务工作区再写相对路径`);
      continue;
    }
    readImage(src, baseDir, `${label}<img>`, errors, { dataUrl: false });
  }
}
