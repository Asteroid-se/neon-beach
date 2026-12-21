// Üyelerin safehouse'ları: tasarımdan üretilen ev + neon (efektli) + tabela + wanted yıldızları.
// Gövde geometrisi city/house-model.js'den (aynı biçimler paylaşılır), tüm evler TEK gövde malzemesi kullanır.
import * as THREE from 'three';
import { faceCamera } from './facing.js';
import { applySeeThrough } from '../game/seethrough.js';
import { PLOTS } from './map.js';
import { starsCanvas, canvasTexture } from './textures.js';
import { makeSign } from './world.js';
import { acquireHouse, releaseHouse, houseWindowTextures, neonColor } from './house-model.js';
import { houseOf } from '../safehouse/design.js';
import { createGardens } from './garden-model.js';

export function createSafehouses() {
  const group = new THREE.Group();
  const win = houseWindowTextures();
  const bodyMat = applySeeThrough(new THREE.MeshLambertMaterial({
    vertexColors: true, map: win.map, emissive: 0xffffff, emissiveMap: win.emissive, emissiveIntensity: 1,
  }));
  const gardens = createGardens();
  group.add(gardens.group);
  const houses = new Map(); // plot_index → { group, key, memberId, design, geoKey, neonMat }
  const previews = new Map(); // memberId → { design, sign } (editörde kaydedilmemiş hâl)
  let still = false;        // düşük grafik: neon efekti yok
  let envNeon = 1;
  let showroomId = null;    // editördeki ev: gece de renkler okunsun

  // Boş parseller: "SATILIK" tabelası
  const forSale = [];
  for (const p of PLOTS) {
    const s = makeSign('SATILIK', '#f9c80e', 7, 2.2, { frame: true });
    s.position.set(p.x, 3, p.z);
    faceCamera(s);
    group.add(s);
    forSale[p.index] = s;
  }

  function build(sh, member, stars, design, signText, signColor) {
    const p = PLOTS[sh.plot_index];
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    const facing = p.z < 80 ? 0 : Math.PI; // ön yüz yola baksın
    const geo = acquireHouse(design);
    const house = new THREE.Mesh(geo.body, bodyMat);
    house.rotation.y = facing;
    g.add(house);
    let neonMat = null;
    if (geo.neon) {
      neonMat = applySeeThrough(new THREE.MeshBasicMaterial({ color: design.neon.renk }));
      const n = new THREE.Mesh(geo.neon, neonMat);
      n.rotation.y = facing;
      g.add(n);
    }
    // tabela
    const text = (signText || member?.display_name || '').toUpperCase().slice(0, 16) || 'EV';
    const sign = makeSign(text, signColor, 11, 3, {});
    sign.position.set(0, geo.height + 3.4, 0);
    faceCamera(sign);
    g.add(sign);
    // wanted yıldızları
    let starSprite = null;
    if (stars > 0) {
      starSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(starsCanvas(stars)), depthWrite: false, fog: false }));
      starSprite.scale.set(12, 2.7, 1);
      starSprite.position.set(0, geo.height + 7.4, 0);
      starSprite.renderOrder = 3;
      g.add(starSprite);
    }
    g.userData = { sign, starSprite, starY: geo.height + 7.4, phase: sh.plot_index * 0.7 };
    return { group: g, geoKey: geo.key, neonMat, design };
  }

  function dispose(entry) {
    entry.group.traverse((o) => {
      if (o.material && o.material !== bodyMat) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    releaseHouse(entry.geoKey);
  }

  let last = { safehouses: [], members: [], starsOf: () => 0 };

  /** Veri değişince yeniden kur (sadece değişenleri) */
  function sync(safehouses, members, starsOf) {
    last = { safehouses, members, starsOf };
    const seen = new Set();
    for (const sh of safehouses) {
      if (sh.plot_index === null || sh.plot_index === undefined) continue;
      const member = members.find((m) => m.id === sh.member_id);
      const stars = starsOf(sh.member_id);
      const pv = previews.get(sh.member_id);
      const design = pv?.design || houseOf(sh);
      const signText = pv ? pv.signText : sh.sign_text;
      const signColor = pv ? pv.signColor : sh.sign_color;
      // bahçe evden ayrı çizilir: bahçe değişince ev yeniden kurulmasın
      const key = [JSON.stringify({ ...design, bahce: null }), signText, signColor, stars, member?.display_name].join('|');
      seen.add(sh.plot_index);
      gardens.setPlot(sh.plot_index, design.bahce, sh.photo_paths || []);
      const cur = houses.get(sh.plot_index);
      if (cur && cur.key === key) continue;
      if (cur) { group.remove(cur.group); dispose(cur); }
      const entry = build(sh, member, stars, design, signText, signColor);
      group.add(entry.group);
      houses.set(sh.plot_index, { ...entry, key, memberId: sh.member_id });
    }
    for (const [idx, cur] of houses) {
      if (!seen.has(idx)) { group.remove(cur.group); dispose(cur); houses.delete(idx); gardens.setPlot(idx, null); }
    }
    PLOTS.forEach((p) => { forSale[p.index].visible = !houses.has(p.index); });
  }

  /** Editör: kaydedilmemiş tasarımı göster (null → kaydedilmiş hâline dön) */
  function preview(memberId, pv) {
    if (pv) previews.set(memberId, pv); else previews.delete(memberId);
    sync(last.safehouses, last.members, last.starsOf);
  }

  function setShowroom(memberId) {
    showroomId = memberId;
  }

  function update(dt, t, env) {
    if (env) envNeon = env.neon;
    for (const h of houses.values()) {
      const u = h.group.userData;
      const s = u.starSprite;
      if (s) {
        s.position.y = u.starY + Math.sin(t * 2 + h.group.position.x) * 0.5;
        s.material.opacity = 0.75 + Math.sin(t * 6) * 0.25; // polis ışığı gibi
      }
      const lift = h.memberId === showroomId ? 1 : envNeon;
      if (env) u.sign.material.color.setScalar(0.45 + lift * 0.55);
      if (h.neonMat) neonColor(h.neonMat.color, h.design.neon.renk, h.design.neon.efekt, t, lift, still, u.phase);
    }
    gardens.update(dt, envNeon);
    // editörde gövde gece de okunur olsun
    bodyMat.emissiveIntensity = env ? env.windows : bodyMat.emissiveIntensity;
  }

  function setQuality(q) { still = q === 'low'; gardens.setQuality(q); }

  /** Bir üyenin evinin dünya konumu ve yüksekliği (editör kamerası için) */
  function info(memberId) {
    for (const [idx, h] of houses) {
      if (h.memberId !== memberId) continue;
      const p = PLOTS[idx];
      const geo = h.group.children[0].geometry;
      geo.computeBoundingBox();
      return { x: p.x, z: p.z, facing: p.z < 80 ? 0 : Math.PI, height: geo.boundingBox.max.y };
    }
    return null;
  }

  return { group, sync, update, preview, setShowroom, setQuality, info, occupied: () => [...houses.keys()] };
}
