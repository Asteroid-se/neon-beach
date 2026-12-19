// Korna kaydı: MediaRecorder, en fazla 2,5 sn. iOS mp4/aac, Android/Chrome webm/opus kaydeder.
import { HORN } from '../config/audio.js';

export const recorderSupported = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

/** Bu tarayıcının kaydedebildiği ilk biçim ('' → tarayıcı seçsin) */
export function pickMime() {
  if (!window.MediaRecorder?.isTypeSupported) return '';
  return HORN.mimeOrder.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

/**
 * Kaydı başlat. Dönen: { stop(), done: Promise<{ blob, ms }> }
 * onTick(ms): kayıt süresi göstergesi için. Süre dolunca kendiliğinden durur.
 * Hata kodları: 'mikrofon_yok' (izin yok/donanım yok), 'kayit_yok' (desteklenmiyor)
 */
export async function startRecording({ onTick = () => {} } = {}) {
  if (!recorderSupported()) throw new Error('kayit_yok');
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 },
    });
  } catch {
    throw new Error('mikrofon_yok');
  }
  const mime = pickMime();
  let rec;
  try {
    rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 });
  } catch {
    rec = new MediaRecorder(stream);
  }
  const chunks = [];
  const t0 = performance.now();
  let tStop = 0;
  rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
  const done = new Promise((resolve, reject) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(tick);
      clearTimeout(limit);
      const type = rec.mimeType || mime || chunks[0]?.type || '';
      resolve({ blob: new Blob(chunks, { type }), ms: Math.min(HORN.maxRecordMs, (tStop || performance.now()) - t0) });
    };
    rec.onerror = (e) => { stream.getTracks().forEach((t) => t.stop()); reject(e.error || e); };
  });
  const stop = () => { if (rec.state !== 'inactive') { tStop = performance.now(); rec.stop(); } };
  const tick = setInterval(() => onTick(performance.now() - t0), 100);
  const limit = setTimeout(stop, HORN.maxRecordMs);
  rec.start();
  return { stop, done };
}
