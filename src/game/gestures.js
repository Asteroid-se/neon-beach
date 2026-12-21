// Şehir ekranındaki dokunma hareketleri (joystick ve pedallara dokunmaz, sadece boş alanda):
//  sehir: iki parmak yatay kaydırma → 90° döndür, iki parmak sıkıştırma → yakınlaş, çift dokunuş → sıfırla
//  foto : tek parmak → etrafında dön, iki parmak → kaydır + yakınlaş
// Masaüstü: Q/E döndür, tekerlek yakınlaş, çift tık sıfırla; fotoğrafta sürükle/sağ tık kaydır.
export function attachGestures(el, rig, override = () => null) {
  const pts = new Map(); // pointerId → {x, y}
  let g = null;          // iki parmak hareketi başlangıcı
  let lastTap = 0, lastTapX = 0, lastTapY = 0;
  let downAt = 0, downX = 0, downY = 0, moved = false;

  const mid = () => { const a = [...pts.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; };
  const dist = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    el.setPointerCapture?.(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, shift: e.shiftKey });
    if (pts.size === 1) { downAt = performance.now(); downX = e.clientX; downY = e.clientY; moved = false; }
    if (pts.size === 2) {
      const m = mid();
      g = { d0: dist(), mx0: m.x, my0: m.y, zoom0: rig.zoom, rotated: false, lastMx: m.x, lastMy: m.y, lastD: dist() };
    }
  }

  function onMove(e) {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) moved = true;

    // iç mekân gibi kendi kamerası olan sahne açıksa hareket ona gider
    const alt = override();
    if (alt) {
      if (pts.size === 1) alt.orbitBy(-dx * 0.006, -dy * 0.004);
      else if (pts.size === 2 && g) {
        const d = dist();
        if (g.lastD > 0) alt.dolly(g.lastD / d);
        g.lastD = d;
      }
      return;
    }

    if (rig.mode === 'foto') {
      if (pts.size === 1) {
        if (p.button === 2 || p.shift) rig.pan(dx, dy, el.clientHeight);
        else rig.orbitBy(-dx * 0.008, -dy * 0.006);
      } else if (pts.size === 2 && g) {
        const m = mid(), d = dist();
        rig.pan((m.x - g.lastMx), (m.y - g.lastMy), el.clientHeight);
        if (g.lastD > 0) rig.dolly(g.lastD / d);
        g.lastMx = m.x; g.lastMy = m.y; g.lastD = d;
      }
      return;
    }

    if (rig.mode === 'sehir' && pts.size === 2 && g) {
      const m = mid(), d = dist();
      const scale = d / g.d0;
      const swipe = m.x - g.mx0;
      // yatay kaydırma baskınsa döndür (hareket başına bir kez), değilse yakınlaş
      if (!g.rotated && Math.abs(swipe) > 70 && Math.abs(scale - 1) < 0.18) {
        rig.rotate(swipe > 0 ? -1 : 1);
        g.rotated = true;
      } else if (!g.rotated && Math.abs(scale - 1) > 0.06) {
        rig.setZoom(g.zoom0 / scale);
      }
    }
  }

  function onUp(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size < 2) g = null;
    // çift dokunuş → görünümü sıfırla (sadece şehir modunda, hareketsiz kısa dokunuş)
    if (pts.size === 0 && !moved && performance.now() - downAt < 300 && rig.mode === 'sehir') {
      const now = performance.now();
      if (now - lastTap < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 30) {
        rig.resetView(); lastTap = 0;
      } else { lastTap = now; lastTapX = e.clientX; lastTapY = e.clientY; }
    }
  }

  function onWheel(e) {
    e.preventDefault();
    const f = Math.exp(e.deltaY * 0.0012);
    const alt = override();
    if (alt) alt.dolly(f);
    else if (rig.mode === 'foto') rig.dolly(f);
    else if (rig.mode === 'sehir') rig.setZoom(rig.zoom * f);
  }

  function onKey(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (rig.mode !== 'sehir') return;
    if (e.code === 'KeyQ') rig.rotate(-1);
    else if (e.code === 'KeyE') rig.rotate(1);
  }

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', onKey);
  el.style.touchAction = 'none';

  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    el.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKey);
  };
}
