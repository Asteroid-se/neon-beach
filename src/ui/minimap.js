// Mini harita (sağ üst) ve tam ekran harita. Kamera açısıyla aynı yöne döndürülmüş.
import { el } from '../lib/dom.js';
import { BOUNDS, PLOTS, PLACES, placePos } from '../city/map.js';
import { toPx, toPy, MAP_SIZE } from '../city/textures.js';
import { city } from '../city/data.js';
import { state } from '../lib/state.js';

const DEFAULT_ROT = -Math.PI / 4; // kuzeydoğu yukarıda (başlangıç kamerasıyla aynı)
const rotOf = (cityApi) => cityApi.rig?.mapRotation?.() ?? DEFAULT_ROT;
const SMALL = 512;        // küçültülmüş zemin dokusu

let small = null;
function smallMap(groundCanvas) {
  if (small) return small;
  small = document.createElement('canvas');
  small.width = small.height = SMALL;
  const g = small.getContext('2d');
  g.fillStyle = '#2f1d6a'; // deniz/kanal
  g.fillRect(0, 0, SMALL, SMALL);
  g.drawImage(groundCanvas, 0, 0, SMALL, SMALL);
  return small;
}

const k = SMALL / MAP_SIZE;
const mx = (x) => toPx(x) * k;
const my = (z) => toPy(z) * k;

function dot(g, x, y, r, fill, stroke = 'rgba(0,0,0,.6)') {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill; g.fill();
  g.lineWidth = Math.max(1, r * 0.35); g.strokeStyle = stroke; g.stroke();
}

function drawPoints(g, scale, { car, remotes = [], nav, rot = DEFAULT_ROT, race = null }) {
  const s = 1 / scale;
  // yarış: pist çizgisi ve sıradaki kapı
  if (race) {
    g.strokeStyle = race.color; g.globalAlpha = 0.75; g.lineWidth = 3 * s; g.lineJoin = 'round';
    g.beginPath();
    race.path.forEach(([x, z], i) => (i ? g.lineTo(mx(x), my(z)) : g.moveTo(mx(x), my(z))));
    g.closePath(); g.stroke(); g.globalAlpha = 1;
    g.strokeStyle = '#fff'; g.lineWidth = 2.5 * s;
    g.beginPath(); g.arc(mx(race.next[0]), my(race.next[1]), 6 * s, 0, Math.PI * 2); g.stroke();
  }
  // safehouse'lar
  for (const sh of city.safehouses) {
    if (sh.plot_index === null) continue;
    const p = PLOTS[sh.plot_index];
    const mine = sh.member_id === state.user?.id;
    g.save(); g.translate(mx(p.x), my(p.z)); g.rotate(-rot);
    g.fillStyle = sh.building_color; g.strokeStyle = mine ? '#fff' : 'rgba(0,0,0,.7)'; g.lineWidth = 1.5 * s;
    const r = (mine ? 6 : 4.5) * s;
    g.beginPath(); g.moveTo(0, -r * 1.3); g.lineTo(r, -r * 0.2); g.lineTo(r, r); g.lineTo(-r, r); g.lineTo(-r, -r * 0.2); g.closePath();
    g.fill(); g.stroke(); g.restore();
  }
  // yerler
  for (const [key, p] of Object.entries(PLACES)) {
    const special = ['diner', 'police', 'pier', 'downtown'].includes(key);
    if (special) dot(g, mx(p.x), my(p.z), 3.4 * s, '#2de2e6');
  }
  // görevler
  for (const m of city.missions) {
    const p = placePos(m.place_key);
    if (!p || new Date(m.starts_at).getTime() < Date.now() - 3 * 3600e3) continue;
    dot(g, mx(p.x + 6), my(p.z - 6), 4 * s, '#f9c80e', '#000');
  }
  for (const r of remotes) dot(g, mx(r.x), my(r.z), 4 * s, r.color, '#fff');
  if (nav) {
    g.strokeStyle = '#f9c80e'; g.lineWidth = 2.5 * s;
    g.beginPath(); g.arc(mx(nav.x), my(nav.z), 7 * s, 0, Math.PI * 2); g.stroke();
  }
  if (car) {
    g.save(); g.translate(mx(car.x), my(car.z)); g.rotate(-car.heading + Math.PI);
    g.fillStyle = '#fff'; g.strokeStyle = state.profile?.color || '#ff3cac'; g.lineWidth = 2 * s;
    const r = 6 * s;
    g.beginPath(); g.moveTo(0, -r * 1.2); g.lineTo(r * 0.8, r); g.lineTo(0, r * 0.5); g.lineTo(-r * 0.8, r); g.closePath();
    g.fill(); g.stroke(); g.restore();
  }
}

export function createMinimap(cityApi, { onOpen }) {
  const size = 116;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = el('canvas', { class: 'minimap-canvas', width: size * dpr, height: size * dpr });
  const wrap = el('button', { class: 'minimap', type: 'button', attrs: { 'aria-label': 'Haritayı aç' }, onclick: onOpen }, cv);
  const g = cv.getContext('2d');
  const base = smallMap(cityApi.groundCanvas);
  const SPAN = 260; // mini haritada görünen genişlik (metre)
  let acc = 0;

  function draw(dt) {
    acc += dt;
    if (acc < 0.1) return; // 10 fps yeter
    acc = 0;
    const car = cityApi.physics;
    const W = size * dpr;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#2f1d6a';
    g.fillRect(0, 0, W, W);
    const scale = W / (SMALL * SPAN / (BOUNDS.maxX - BOUNDS.minX));
    const rot = rotOf(cityApi);
    g.translate(W / 2, W / 2);
    g.rotate(rot);
    g.scale(scale, scale);
    g.translate(-mx(car.x), -my(car.z));
    g.drawImage(base, 0, 0);
    drawPoints(g, scale / dpr, { car, remotes: cityApi.remotePositions(), nav: cityApi.markers.nav, rot, race: cityApi.race?.mapInfo() });
    // pusula: kuzeyin (−z) olduğu kenarda "K"
    g.setTransform(1, 0, 0, 1, 0, 0);
    const r = W / 2 - 9 * dpr;
    const kx = W / 2 + Math.sin(rot) * r, ky = W / 2 - Math.cos(rot) * r;
    g.beginPath(); g.arc(kx, ky, 7.5 * dpr, 0, Math.PI * 2);
    g.fillStyle = 'rgba(20,8,40,.85)'; g.fill();
    g.lineWidth = 1.5 * dpr; g.strokeStyle = '#ff3cac'; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${10 * dpr}px "Chakra Petch", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('K', kx, ky + 0.5 * dpr);
  }
  return { root: wrap, draw };
}

/** Tam harita: tıklanan noktaya en yakın hedefi seçer */
export function renderFullMap(container, cityApi, { onPick }) {
  const cv = el('canvas', { class: 'fullmap-canvas' });
  container.appendChild(cv);
  const base = smallMap(cityApi.groundCanvas);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let view = null;

  function draw() {
    const W = Math.max(200, container.clientWidth);
    const H = Math.min(W, Math.round(window.innerHeight * 0.5));
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = `${W}px`; cv.style.height = `${H}px`;
    const g = cv.getContext('2d');
    g.fillStyle = '#2f1d6a';
    g.fillRect(0, 0, cv.width, cv.height);
    // döndürülmüş haritanın sığması için ölçek
    const diag = SMALL * Math.SQRT2 * 0.9;
    const scale = Math.min(cv.width, cv.height) / diag;
    const cx = mx((BOUNDS.minX + 175) / 2), cz = my((BOUNDS.minZ + BOUNDS.maxZ) / 2);
    const rot = rotOf(cityApi);
    g.translate(cv.width / 2, cv.height / 2);
    g.rotate(rot);
    g.scale(scale, scale);
    g.translate(-cx, -cz);
    g.drawImage(base, 0, 0);
    drawPoints(g, scale / dpr / 1.3, { car: cityApi.physics, remotes: cityApi.remotePositions(), nav: cityApi.markers.nav, rot, race: cityApi.race?.mapInfo() });
    view = { scale, cx, cz, rot };
  }

  cv.addEventListener('click', (e) => {
    if (!view) return;
    const r = cv.getBoundingClientRect();
    // ekran → harita koordinatı (ters dönüşüm)
    let x = (e.clientX - r.left) * dpr - cv.width / 2;
    let y = (e.clientY - r.top) * dpr - cv.height / 2;
    const c = Math.cos(-view.rot), s = Math.sin(-view.rot);
    [x, y] = [x * c - y * s, x * s + y * c];
    const px = x / view.scale + view.cx, py = y / view.scale + view.cz;
    const wx = BOUNDS.minX + (px / SMALL) * (BOUNDS.maxX - BOUNDS.minX);
    const wz = BOUNDS.minZ + (py / SMALL) * (BOUNDS.maxZ - BOUNDS.minZ);
    onPick?.(wx, wz);
  });

  draw();
  const ro = new ResizeObserver(() => draw());
  ro.observe(container);
  return { redraw: draw, destroy: () => ro.disconnect() };
}
