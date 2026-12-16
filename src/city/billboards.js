// Şehirdeki dev reklam panoları: üyelerin fotoğrafları/memeleri döner.
// Biri "son yarış kazananı" için ayrılmış (yarışlar Aşama 5'te).
import * as THREE from 'three';
import { faceCamera } from './facing.js';
import { signedUrl } from '../lib/storage.js';
import { BILLBOARD_DEFAULT, RACE_UI } from '../content.js';
import { fmtTime } from '../race/geometry.js';

const SPOTS = [
  { x: 30, z: -4, h: 9 },     // diner otoparkı
  { x: 112, z: 0, h: 9 },     // benzinlik yanı
  { x: 141, z: 100, h: 10, race: true }, // kumsal (yarış kazananı)
  { x: -90, z: 155, h: 9 },   // kanal gezinti yolu
];
const W = 16, H = 9;
const CW = 640, CH = 360;

function drawPlaceholder(g, lines, accent = '#ff3cac') {
  const gr = g.createLinearGradient(0, 0, 0, CH);
  gr.addColorStop(0, '#2b0f4c'); gr.addColorStop(1, '#ff6c9c');
  g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
  g.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = CH * 0.55; y < CH; y += 18) g.fillRect(0, y, CW, 2);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = accent; g.shadowBlur = 16;
  g.fillStyle = '#fff';
  g.font = '54px "Righteous", sans-serif';
  g.fillText(lines[0], CW / 2, CH * 0.4);
  g.shadowBlur = 0;
  g.font = '30px "Chakra Petch", sans-serif';
  g.fillStyle = '#ffe3f1';
  if (lines[1]) g.fillText(lines[1], CW / 2, CH * 0.62);
}

// Sarı billboard: son bahisli yarışın kazananı ve dileği (metin canvas'a çizilir, HTML değil)
function drawRaceWinner(g, w, lines) {
  const gr = g.createLinearGradient(0, 0, 0, CH);
  gr.addColorStop(0, '#3a1500'); gr.addColorStop(1, '#f9c80e');
  g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff6c2';
  g.font = '30px "Chakra Petch", sans-serif';
  g.fillText(`🏁 ${w.track} · ${lines.title}`, CW / 2, 48);
  g.shadowColor = '#ff3cac'; g.shadowBlur = 18;
  g.fillStyle = '#fff';
  g.font = '64px "Righteous", sans-serif';
  const name = w.name.length > 16 ? `${w.name.slice(0, 15)}…` : w.name;
  g.fillText(name, CW / 2, 128);
  g.shadowBlur = 0;
  // dilek: en fazla 2 satır
  g.font = '600 40px "Chakra Petch", sans-serif';
  g.fillStyle = '#1a0730';
  const words = `“${w.wish}”`.split(' ');
  const rows = [''];
  for (const wd of words) {
    const tryRow = rows[rows.length - 1] ? `${rows[rows.length - 1]} ${wd}` : wd;
    if (g.measureText(tryRow).width > CW - 60 && rows[rows.length - 1]) rows.push(wd); else rows[rows.length - 1] = tryRow;
  }
  rows.slice(0, 2).forEach((r, i) => g.fillText(r, CW / 2, 214 + i * 50));
  g.font = '26px "Chakra Petch", sans-serif';
  g.fillStyle = '#3a1500';
  if (w.timeText) g.fillText(w.timeText, CW / 2, CH - 34);
}

function drawImage(g, img, caption, owner) {
  g.fillStyle = '#000'; g.fillRect(0, 0, CW, CH);
  const s = Math.max(CW / img.width, CH / img.height);
  const w = img.width * s, h = img.height * s;
  g.drawImage(img, (CW - w) / 2, (CH - h) / 2, w, h);
  if (caption || owner) {
    g.fillStyle = 'rgba(15,5,30,0.72)';
    g.fillRect(0, CH - 58, CW, 58);
    g.fillStyle = '#fff';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = '28px "Chakra Petch", sans-serif';
    const text = [caption, owner ? `— ${owner}` : ''].filter(Boolean).join('  ');
    g.fillText(text.length > 52 ? `${text.slice(0, 50)}…` : text, 18, CH - 29);
  }
}

export function createBillboards() {
  const group = new THREE.Group();
  const boards = [];
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x2a2236 });
  for (const sp of SPOTS) {
    const g = new THREE.Group();
    g.position.set(sp.x, 0, sp.z);
    // tek orta direk: kamera dönünce pano direğin etrafında döner, çarpışma kutusu değişmez
    const pole1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, sp.h, 1.1), frameMat);
    pole1.position.set(0, sp.h / 2, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(W * 0.7, 0.5, 0.5), frameMat);
    arm.position.set(0, sp.h - 0.2, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, H + 0.8, 0.5), frameMat);
    frame.position.set(0, sp.h + H / 2, -0.35);
    const canvas = document.createElement('canvas');
    canvas.width = CW; canvas.height = CH;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex }));
    screen.position.set(0, sp.h + H / 2, 0.01);
    const screenBack = new THREE.Mesh(screen.geometry, screen.material);
    screenBack.position.set(0, sp.h + H / 2, -0.71);
    screenBack.rotation.y = Math.PI;
    // üst neon çizgi
    const neon = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: sp.race ? 0xf9c80e : 0xff3cac }));
    neon.position.set(0, sp.h + H + 0.55, -0.35);
    g.add(pole1, arm, frame, screen, screenBack, neon);
    group.add(g);
    faceCamera(g);
    const ctx = canvas.getContext('2d');
    drawPlaceholder(ctx, sp.race ? RACE_UI.billboardEmpty : BILLBOARD_DEFAULT, sp.race ? '#f9c80e' : '#ff3cac');
    tex.needsUpdate = true;
    boards.push({ ...sp, ctx, tex, screen, idx: -1 });
  }

  let items = [];       // [{ path, caption, owner }]
  let rotation = 0;
  let timer = 0;
  const imgCache = new Map();

  async function loadImg(path) {
    if (imgCache.has(path)) return imgCache.get(path);
    const p = (async () => {
      const url = await signedUrl('billboard', path);
      if (!url) throw new Error('url');
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      return img;
    })();
    imgCache.set(path, p);
    p.catch(() => imgCache.delete(path));
    return p;
  }

  async function show(board, item) {
    try {
      const img = await loadImg(item.path);
      drawImage(board.ctx, img, item.caption, item.owner);
      board.tex.needsUpdate = true;
    } catch { /* görsel yüklenemezse eski kalır */ }
  }

  function refresh() {
    const normal = boards.filter((b) => !b.race);
    if (!items.length) {
      normal.forEach((b) => { drawPlaceholder(b.ctx, BILLBOARD_DEFAULT); b.tex.needsUpdate = true; });
      return;
    }
    normal.forEach((b, i) => show(b, items[(rotation + i) % items.length]));
  }

  return {
    group,
    setItems(list) {
      const sig = list.map((x) => x.path).join(',');
      if (sig === items.map((x) => x.path).join(',')) { items = list; return; }
      items = list;
      rotation = 0;
      refresh();
    },
    update(dt, t, env) {
      timer += dt;
      if (timer > 12 && items.length > 1) { timer = 0; rotation = (rotation + 1) % items.length; refresh(); }
      if (env) {
        const k = 0.55 + env.neon * 0.45;
        boards.forEach((b) => b.screen.material.color.setScalar(k));
      }
    },
    /** Sarı billboard'u güncelle (null → kazanan yok) */
    setRaceWinner(w) {
      const b = boards.find((x) => x.race);
      if (!b) return;
      if (!w) drawPlaceholder(b.ctx, RACE_UI.billboardEmpty, '#f9c80e');
      else drawRaceWinner(b.ctx, { ...w, timeText: w.ms ? `${fmtTime(w.ms)} sn` : '' }, { title: RACE_UI.billboardTitle });
      b.tex.needsUpdate = true;
    },
    spots: SPOTS,
  };
}
