// Kameraya dönük durması gereken nesneler (tabelalar, billboardlar).
// Kamera 90° döndükçe hepsi yeni köşegene çevrilir. Tabelalar iki yüzlüdür.
const items = new Set();
let current = -Math.PI / 4;

export function faceCamera(obj, offset = 0) {
  obj.userData.faceOffset = offset;
  obj.rotation.y = current + offset;
  items.add(obj);
  return obj;
}

export function setFacing(rotY) {
  if (rotY === current) return;
  current = rotY;
  for (const o of items) {
    if (!o.parent) { items.delete(o); continue; }
    o.rotation.y = current + (o.userData.faceOffset || 0);
  }
}
