// Tarayıcıda görsel küçültme ve WebP'ye çevirme (yüklemeden önce).
// iPhone Safari WebP kodlamayı desteklemeyebilir; o zaman JPEG'e düşeriz.

function userError(message) {
  const e = new Error(message);
  e.userMessage = message;
  return e;
}

async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch { /* aşağıdaki yönteme düş */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * @param {File} file
 * @param {{ maxSize?: number, quality?: number, square?: boolean }} opts
 * @returns {Promise<{ blob: Blob, ext: string, width: number, height: number }>}
 */
export async function resizeImage(file, { maxSize = 1600, quality = 0.82, square = false } = {}) {
  if (!file || !file.type.startsWith('image/')) throw userError('Bu bir görsel değil.');
  if (file.size > 25 * 1024 * 1024) throw userError('Görsel çok büyük (en fazla 25 MB).');

  const src = await loadBitmap(file);
  const sw = src.width, sh = src.height;
  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (square) {
    const s = Math.min(sw, sh);
    sx = (sw - s) / 2; sy = (sh - s) / 2; cw = ch = s;
  }
  const scale = Math.min(1, maxSize / Math.max(cw, ch));
  const w = Math.round(cw * scale), h = Math.round(ch * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, sx, sy, cw, ch, 0, 0, w, h);
  if (src.close) src.close();

  let blob = await toBlob(canvas, 'image/webp', quality);
  let ext = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await toBlob(canvas, 'image/jpeg', quality);
    ext = 'jpg';
  }
  if (!blob) throw userError('Görsel işlenemedi.');
  return { blob, ext, width: w, height: h };
}
