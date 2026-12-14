// İkonları koddan üretir: node scripts/make-icons.mjs
// (Playwright ile SVG'yi PNG'ye çevirir; çıktı public/icons/ içine yazılır)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OUT = new URL('../public/icons/', import.meta.url);
mkdirSync(OUT, { recursive: true });

// scale: 1 = normal, <1 = maskable için güvenli alana küçült
function iconSvg({ scale = 1, round = false } = {}) {
  const s = scale;
  const c = 256;
  const t = (v) => c + (v - c) * s; // merkeze göre ölçekle
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#170a2c"/><stop offset=".55" stop-color="#4a1070"/><stop offset="1" stop-color="#c2185b"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff176"/><stop offset=".45" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff3cac"/>
    </linearGradient>
    <clipPath id="sunclip">
      <rect x="0" y="0" width="512" height="${t(268)}"/>
      <rect x="0" y="${t(280)}" width="512" height="${14 * s}"/>
      <rect x="0" y="${t(304)}" width="512" height="${11 * s}"/>
      <rect x="0" y="${t(325)}" width="512" height="${8 * s}"/>
    </clipPath>
    <filter id="glow"><feGaussianBlur stdDeviation="${10 * s}"/></filter>
  </defs>
  <rect width="512" height="512" rx="${round ? 112 : 0}" fill="url(#sky)"/>
  <circle cx="${c}" cy="${t(236)}" r="${118 * s}" fill="#ff3cac" opacity=".55" filter="url(#glow)"/>
  <circle cx="${c}" cy="${t(236)}" r="${112 * s}" fill="url(#sun)" clip-path="url(#sunclip)"/>
  <rect x="0" y="${t(340)}" width="512" height="${512 - t(340)}" fill="#12061f"/>
  <g stroke="#2de2e6" stroke-width="${3 * s}" opacity=".9">
    <line x1="0" y1="${t(340)}" x2="512" y2="${t(340)}" stroke="#ff3cac" stroke-width="${4 * s}"/>
    <line x1="0" y1="${t(368)}" x2="512" y2="${t(368)}"/>
    <line x1="0" y1="${t(404)}" x2="512" y2="${t(404)}"/>
    <line x1="0" y1="${t(452)}" x2="512" y2="${t(452)}"/>
    <line x1="${c}" y1="${t(340)}" x2="${c}" y2="512"/>
    <line x1="${t(196)}" y1="${t(340)}" x2="${t(60)}" y2="512"/>
    <line x1="${t(316)}" y1="${t(340)}" x2="${t(452)}" y2="512"/>
    <line x1="${t(136)}" y1="${t(340)}" x2="${t(-120)}" y2="512"/>
    <line x1="${t(376)}" y1="${t(340)}" x2="${t(632)}" y2="512"/>
  </g>
  <g fill="#12061f" transform="translate(${t(330)} ${t(110)}) scale(${0.95 * s})">
    <path d="M96 240c4-48 2-96 10-136l8 2c-6 42-4 88-6 134z"/>
    <path d="M110 104c-30-20-70-18-100 6 30-8 62-6 90 10zM110 104c-10-34-40-58-80-62 30 12 54 34 70 66zM110 104c8-36 34-62 72-70-28 16-48 40-62 72zM110 104c30-16 66-14 90 8-28-6-58-2-84 10zM110 104c-18 8-34 30-40 60 12-24 26-42 46-52zM110 104c22 8 38 28 44 56-12-22-28-38-48-46z"/>
  </g>
</svg>`;
}

// Bildirim rozeti (Android): tek renk, şeffaf arka plan
const badgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
  <clipPath id="c"><rect x="0" y="0" width="96" height="50"/><rect x="0" y="55" width="96" height="5"/><rect x="0" y="64" width="96" height="4"/></clipPath>
  <circle cx="48" cy="46" r="30" fill="#fff" clip-path="url(#c)"/>
  <rect x="8" y="74" width="80" height="5" rx="2" fill="#fff"/>
</svg>`;

const jobs = [
  { name: 'icon-192.png', svg: iconSvg({ round: false }), size: 192 },
  { name: 'icon-512.png', svg: iconSvg({ round: false }), size: 512 },
  { name: 'maskable-512.png', svg: iconSvg({ scale: 0.78 }), size: 512 },
  { name: 'apple-touch-icon.png', svg: iconSvg({ scale: 0.92 }), size: 180 },
  { name: 'badge-96.png', svg: badgeSvg, size: 96, transparent: true },
];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const job of jobs) {
  await page.setViewportSize({ width: job.size, height: job.size });
  await page.setContent(`<html><body style="margin:0;background:${job.transparent ? 'transparent' : '#1a0b2e'}">
    <img src="data:image/svg+xml;base64,${Buffer.from(job.svg).toString('base64')}" width="${job.size}" height="${job.size}" style="display:block"></body></html>`);
  await page.waitForTimeout(50);
  const buf = await page.screenshot({ omitBackground: !!job.transparent, clip: { x: 0, y: 0, width: job.size, height: job.size } });
  writeFileSync(new URL(job.name, OUT), buf);
  console.log('yazıldı', job.name);
}
writeFileSync(new URL('favicon.svg', OUT), iconSvg({ round: true }));

// ---------- iOS açılış görselleri (ana ekrandan açılınca sistemin gösterdiği) ----------
// Uygulamanın kendi yükleme ekranıyla aynı renkler: mor gökyüzü, çizgili güneş, neon ızgara.
const SPLASH_OUT = new URL('../public/splash/', import.meta.url);
mkdirSync(SPLASH_OUT, { recursive: true });
const IOS_SPLASH = [
  [430, 932, 3], [393, 852, 3], [428, 926, 3], [390, 844, 3], [375, 812, 3],
  [414, 896, 3], [414, 896, 2], [375, 667, 2], [414, 736, 3], [320, 568, 2],
];
function startupSvg(w, h) {
  const sun = Math.min(w * 0.7, h * 0.32);
  const cx = w / 2, cy = h * 0.42, hz = h * 0.6;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#170a2c"/><stop offset=".45" stop-color="#3b0f5c"/><stop offset=".6" stop-color="#c2185b"/><stop offset=".6" stop-color="#12061f"/><stop offset="1" stop-color="#12061f"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff176"/><stop offset=".45" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff3cac"/></linearGradient>
    <clipPath id="c"><rect x="0" y="0" width="${w}" height="${cy + sun * 0.08}"/>
      <rect x="0" y="${cy + sun * 0.14}" width="${w}" height="${sun * 0.06}"/><rect x="0" y="${cy + sun * 0.25}" width="${w}" height="${sun * 0.05}"/>
      <rect x="0" y="${cy + sun * 0.35}" width="${w}" height="${sun * 0.04}"/></clipPath>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="${sun / 2}" fill="url(#sun)" clip-path="url(#c)"/>
  <g stroke="#2de2e6" stroke-width="1.5" opacity=".7">
    <line x1="0" y1="${hz}" x2="${w}" y2="${hz}" stroke="#ff3cac" stroke-width="2"/>
    ${[0.06, 0.15, 0.28].map((k) => `<line x1="0" y1="${hz + h * k}" x2="${w}" y2="${hz + h * k}"/>`).join('')}
    ${[-3, -2, -1, 0, 1, 2, 3].map((i) => `<line x1="${cx + i * w * 0.08}" y1="${hz}" x2="${cx + i * w * 0.45}" y2="${h}"/>`).join('')}
  </g>
</svg>`;
}
for (const [w, h, d] of IOS_SPLASH) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:#1a0b2e"><img src="data:image/svg+xml;base64,${Buffer.from(startupSvg(w, h)).toString('base64')}" width="${w}" height="${h}" style="display:block"></body></html>`);
  await page.waitForTimeout(30);
  const p2 = await browser.newPage({ deviceScaleFactor: d, viewport: { width: w, height: h } });
  await p2.setContent(await page.content());
  await p2.waitForTimeout(30);
  const name = `ios-${w * d}x${h * d}.png`;
  writeFileSync(new URL(name, SPLASH_OUT), await p2.screenshot());
  await p2.close();
  console.log('yazıldı', name);
}
await browser.close();
