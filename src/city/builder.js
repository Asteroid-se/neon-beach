// Birleştirilmiş geometri üretici: yüzlerce kutuyu TEK bir çizim çağrısına toplar.
// (Telefonda performansın sırrı: az sayıda draw call.)
import * as THREE from 'three';

const CELL_W = 4;    // pencere hücresi genişliği (m)
const CELL_H = 3.5;  // kat yüksekliği (m)
const CELLS = 8;     // dokudaki hücre sayısı

export class MeshBuilder {
  constructor() {
    this.pos = []; this.nrm = []; this.uv = []; this.col = []; this.idx = [];
    this._c = new THREE.Color();
  }

  /** Dört köşeli yüz (a,b,c,d saat yönünün tersine) */
  quad(a, b, c, d, n, uvs, color) {
    const i = this.pos.length / 3;
    for (const p of [a, b, c, d]) this.pos.push(p[0], p[1], p[2]);
    for (let k = 0; k < 4; k++) this.nrm.push(n[0], n[1], n[2]);
    for (const t of uvs) this.uv.push(t[0], t[1]);
    this._c.set(color);
    for (let k = 0; k < 4; k++) this.col.push(this._c.r, this._c.g, this._c.b);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  /**
   * Kutu: merkez (x,z), taban y, ölçüler w(x) h(y) d(z).
   * windows: duvarlara pencere UV'si; uvOffset: binalar arası farklı pencere düzeni.
   */
  box(x, y, z, w, h, d, color, { top = true, bottom = false, walls = true, windows = false, uvOffset = [0, 0], topColor } = {}) {
    const x1 = x - w / 2, x2 = x + w / 2, z1 = z - d / 2, z2 = z + d / 2, y1 = y, y2 = y + h;
    const uw = (len) => (windows ? len / (CELL_W * CELLS) : 0);
    const vh = windows ? h / (CELL_H * CELLS) : 0;
    const [ou, ov] = uvOffset;
    const fuv = (len) => [[ou, ov], [ou + uw(len), ov], [ou + uw(len), ov + vh], [ou, ov + vh]];
    if (walls) {
      // güney (+z)
      this.quad([x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2], [0, 0, 1], fuv(w), color);
      // kuzey (-z)
      this.quad([x2, y1, z1], [x1, y1, z1], [x1, y2, z1], [x2, y2, z1], [0, 0, -1], fuv(w), color);
      // doğu (+x)
      this.quad([x2, y1, z2], [x2, y1, z1], [x2, y2, z1], [x2, y2, z2], [1, 0, 0], fuv(d), color);
      // batı (-x)
      this.quad([x1, y1, z1], [x1, y1, z2], [x1, y2, z2], [x1, y2, z1], [-1, 0, 0], fuv(d), color);
    }
    const z0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
    if (top) this.quad([x1, y2, z2], [x2, y2, z2], [x2, y2, z1], [x1, y2, z1], [0, 1, 0], z0, topColor || color);
    if (bottom) this.quad([x1, y1, z1], [x2, y1, z1], [x2, y1, z2], [x1, y1, z2], [0, -1, 0], z0, color);
  }

  /** Eğik/dönmüş kutu (palmiye yaprağı, rampa vb.) — matris ile */
  transformedBox(matrix, w, h, d, color) {
    const start = this.pos.length;
    this.box(0, -h / 2, 0, w, h, d, color, { bottom: true });
    const v = new THREE.Vector3();
    const nm = new THREE.Matrix3().getNormalMatrix(matrix);
    for (let i = start; i < this.pos.length; i += 3) {
      v.set(this.pos[i], this.pos[i + 1], this.pos[i + 2]).applyMatrix4(matrix);
      this.pos[i] = v.x; this.pos[i + 1] = v.y; this.pos[i + 2] = v.z;
      v.set(this.nrm[i], this.nrm[i + 1], this.nrm[i + 2]).applyMatrix3(nm).normalize();
      this.nrm[i] = v.x; this.nrm[i + 1] = v.y; this.nrm[i + 2] = v.z;
    }
  }

  /** Silindir (fener, direk) */
  cylinder(x, y, z, rTop, rBottom, h, color, seg = 10) {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const p = (a, r, yy) => [x + Math.cos(a) * r, yy, z + Math.sin(a) * r];
      const am = (a0 + a1) / 2;
      this.quad(p(a1, rBottom, y), p(a0, rBottom, y), p(a0, rTop, y + h), p(a1, rTop, y + h), [Math.cos(am), 0, Math.sin(am)], [[0, 0], [0, 0], [0, 0], [0, 0]], color);
    }
  }

  get empty() { return this.pos.length === 0; }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** Renkleri doğrusal renk uzayına çevirmeden önce: vertex color sRGB kabul edilir */
export const SRGB = THREE.SRGBColorSpace;
