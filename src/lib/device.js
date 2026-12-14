// Cihaz algılama ve küçük yardımcılar
const ua = navigator.userAgent || '';

export const isIOS =
  /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isAndroid = /Android/i.test(ua);
export const isMobile = isIOS || isAndroid || matchMedia('(pointer: coarse)').matches;
// iPhone'da Safari dışı tarayıcılar ve uygulama içi tarayıcılar (Instagram vb.)
export const isIOSSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|Line|Snapchat|WhatsApp/i.test(ua);
export const isInAppBrowser = /Instagram|FBAN|FBAV|Line\/|Snapchat|TikTok|; wv\)/i.test(ua);

export function isStandalone() {
  return (
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: fullscreen)').matches ||
    navigator.standalone === true
  );
}

/** Titreşim (desteklenmiyorsa sessizce atlar) */
export function vibrate(pattern = 15) {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch { /* desteklenmiyor */ }
}
