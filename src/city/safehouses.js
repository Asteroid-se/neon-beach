// Üyelerin safehouse'ları: renkli 80'ler villası + neon tabela + wanted yıldızları.
import * as THREE from 'three';
import { faceCamera } from './facing.js';
import { applySeeThrough } from '../game/seethrough.js';
import { MeshBuilder } from './builder.js';
import { PLOTS } from './map.js';
import { starsCanvas, canvasTexture } from './textures.js';
import { makeSign } from './world.js';

function houseGeometry() {
  const b = new MeshBuilder();
  const W = '#ffffff';
  // Ön yüz +z. Ölçüler 14×12 içinde.
  b.box(-1.5, 0, 0.5, 10, 5.5, 9, W, { windows: true, uvOffset: [0.125, 0.5], top: false });
  b.box(4, 0, -1, 5, 8.5, 7, W, { windows: true, uvOffset: [0.5, 0.25], top: false });
  b.box(-1.5, 5.5, 0.5, 10.6, 0.5, 9.6, '#f2f2f2');           // çatı kenarı
  b.box(4, 8.5, -1, 5.6, 0.5, 7.6, '#f2f2f2');
  b.box(-4, 0, 5.6, 3, 3.2, 1.6, '#f2f2f2', { top: true });   // giriş saçağı
  b.box(-4, 0, 5.4, 1.4, 2.4, 0.2, '#3a1d4f');                // kapı
  return b.build();
}

export function createSafehouses({ wallMat, neonMat }) {
  const group = new THREE.Group();
  const geo = houseGeometry();
  const houses = new Map(); // plot_index → {group, key}
  const t0 = performance.now();

  // Boş parseller: "SATILIK" tabelası
  const forSale = [];
  for (const p of PLOTS) {
    const s = makeSign('SATILIK', '#f9c80e', 7, 2.2, { frame: true });
    s.position.set(p.x, 3, p.z);
    faceCamera(s);
    group.add(s);
    forSale[p.index] = s;
  }

  function build(sh, member, stars) {
    const p = PLOTS[sh.plot_index];
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    const facing = p.z < 80 ? 0 : Math.PI; // ön yüz yola baksın
    const mat = applySeeThrough(wallMat.clone());
    mat.color = new THREE.Color(sh.building_color);
    const house = new THREE.Mesh(geo, mat);
    house.rotation.y = facing;
    g.add(house);
    // çatı neon şeridi
    const rim = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.25, 9.7), new THREE.MeshBasicMaterial({ color: sh.sign_color }));
    rim.position.set(facing ? 1.5 : -1.5, 6.1, facing ? -0.5 : 0.5);
    g.add(rim);
    // tabela
    const text = (sh.sign_text || member?.display_name || '').toUpperCase().slice(0, 16) || 'EV';
    const sign = makeSign(text, sh.sign_color, 11, 3, {});
    sign.position.set(0, 12, 0);
    faceCamera(sign);
    g.add(sign);
    // wanted yıldızları
    let starSprite = null;
    if (stars > 0) {
      starSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(starsCanvas(stars)), depthWrite: false, fog: false }));
      starSprite.scale.set(12, 2.7, 1);
      starSprite.position.set(0, 16, 0);
      starSprite.renderOrder = 3;
      g.add(starSprite);
    }
    g.userData = { sign, starSprite, rim };
    return g;
  }

  function dispose(g) {
    g.traverse((o) => {
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
      if (o.geometry && o.geometry !== geo) o.geometry.dispose();
    });
  }

  /** Veri değişince yeniden kur (sadece değişenleri) */
  function sync(safehouses, members, starsOf) {
    const seen = new Set();
    for (const sh of safehouses) {
      if (sh.plot_index === null || sh.plot_index === undefined) continue;
      const member = members.find((m) => m.id === sh.member_id);
      const stars = starsOf(sh.member_id);
      const key = [sh.building_color, sh.sign_text, sh.sign_color, stars, member?.display_name].join('|');
      seen.add(sh.plot_index);
      const cur = houses.get(sh.plot_index);
      if (cur && cur.key === key) continue;
      if (cur) { group.remove(cur.group); dispose(cur.group); }
      const g = build(sh, member, stars);
      group.add(g);
      houses.set(sh.plot_index, { group: g, key, memberId: sh.member_id });
    }
    for (const [idx, cur] of houses) {
      if (!seen.has(idx)) { group.remove(cur.group); dispose(cur.group); houses.delete(idx); }
    }
    PLOTS.forEach((p) => { forSale[p.index].visible = !houses.has(p.index); });
  }

  function update(dt, t, env) {
    for (const { group: g } of houses.values()) {
      const s = g.userData.starSprite;
      if (s) {
        s.position.y = 16 + Math.sin(t * 2 + g.position.x) * 0.5;
        // yanıp sönen polis ışığı gibi
        s.material.opacity = 0.75 + Math.sin(t * 6) * 0.25;
      }
      if (env) {
        g.userData.sign.material.color.setScalar(0.45 + env.neon * 0.55);
      }
    }
    void t0;
  }

  /** Haritada çatışma kutusu her zaman var (boş parsel dahil değil) */
  return { group, sync, update, occupied: () => [...houses.keys()] };
}
