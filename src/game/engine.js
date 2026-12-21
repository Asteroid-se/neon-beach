// Three.js motoru: renderer, kamera, ışıklar, döngü, FPS izleme.
import * as THREE from 'three';
import { CAMERA, CAMERA_MODES } from '../config/car.js';
import { QUALITY, FPS_TARGET, DYN_RES, getGraphicsSetting, lowerTier } from '../config/graphics.js';
import { createCameraRig } from './camera.js';
import { createPostFX } from './postfx.js';
import { updateSeeThrough } from './seethrough.js';

export function createEngine(container, { quality }) {
  let q = quality;
  const renderer = new THREE.WebGLRenderer({ antialias: QUALITY[q].antialias, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  let photoRes = false;   // fotoğraf modunda çözünürlük yükselir (oyun duruk)
  // Dinamik çözünürlük: piksel oranı kademenin [minRatio, pixelRatio] aralığında FPS'e göre gezer
  const maxRatio = () => Math.min(window.devicePixelRatio || 1, QUALITY[q].pixelRatio);
  const minRatio = () => Math.min(maxRatio(), QUALITY[q].minRatio);
  let ratio = maxRatio();
  const pixelRatio = () => (photoRes ? 2 : ratio);
  renderer.setPixelRatio(pixelRatio());
  renderer.domElement.className = 'city-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x24103f, 140, 430);
  const camera = new THREE.PerspectiveCamera(50, 1, 5, 900);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(-120, 200, 60);
  scene.add(hemi, sun);

  // Kamera düzeneği: şehir (izometrik, döner) / takip / fotoğraf
  const rig = createCameraRig(camera);
  rig.setQuality(q);
  const fogBase = { near: 140, far: 430 };
  let post = null;       // fotoğraf modu filtresi (yoksa doğrudan çizilir)
  let view = null;       // { scene, camera }: şehir yerine çizilen sahne (safehouse iç mekânı)

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const landscape = w > h;
    let distance = landscape ? CAMERA.distanceLandscape : CAMERA.distancePortrait;
    // geniş ekranda biraz daha uzak
    if (w > 1100) distance *= 1.15;
    rig.setLayout({ distance, fov: landscape ? CAMERA.fovLandscape : CAMERA.fovPortrait });
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  /** car: { x, z, vx, vz, heading, speed } */
  function updateCamera(dt, car, snap = false) {
    rig.update(dt, car, snap);
    camera.updateMatrixWorld();
    // takip kamerası ufku görür: düşük grafikte sis daha yakın
    const chase = rig.mode === 'takip';
    scene.fog.near = chase ? Math.min(fogBase.near, 90) : fogBase.near;
    scene.fog.far = chase ? Math.min(fogBase.far, q === 'low' ? 300 : q === 'medium' ? 360 : 420) : fogBase.far;
    updateSeeThrough(renderer, camera, car.x, car.z, rig.mode === 'sehir', CAMERA_MODES.seeThroughRadius / rig.zoom, CAMERA_MODES.seeThroughMargin);
  }
  function follow(x, z, vx, vz, dt, snap = false) {
    updateCamera(dt, { x, z, vx, vz, heading: 0, speed: 0 }, snap);
  }

  function applyEnv(env) {
    scene.fog.color.copy(env.fog);
    fogBase.near = env.fogNear;
    fogBase.far = env.fogFar;
    scene.fog.near = env.fogNear;
    scene.fog.far = env.fogFar;
    renderer.setClearColor(env.fog);
    hemi.color.copy(env.hemiSky);
    hemi.groundColor.copy(env.hemiGround);
    hemi.intensity = env.hemi * Math.PI * 0.55;
    sun.color.copy(env.sun);
    sun.intensity = env.sunI * Math.PI * 0.5;
  }

  // ---- Döngü + FPS izleme + dinamik çözünürlük + kare sınırı ----
  const updaters = new Set();
  let running = false, last = 0, raf = 0;
  const fpsListeners = new Set();
  let fps = 60;
  let winTime = 0, winFrames = 0, winCapped = false, warm = 2;
  let upStreak = 0, lowStreak = 0, noGain = 0, fpsAtStep = 0, dynLocked = false;
  const caps = new Map(); // sebep → en fazla FPS (boşta, panel açık…)
  const capFps = () => (caps.size ? Math.min(...caps.values()) : 0);

  function setRatio(r) {
    r = Math.max(minRatio(), Math.min(maxRatio(), r));
    if (Math.abs(r - ratio) < 0.01) return false;
    ratio = r;
    if (!photoRes) { renderer.setPixelRatio(ratio); resize(); }
    return true;
  }

  // Her ölçüm penceresinde: düşükse kıs, uzun süre yüksekse aç; en dipte de düşükse alt kademe
  function evaluate(f) {
    if (warm > 0) { warm--; return; }
    if (winCapped || photoRes || document.hidden) { upStreak = 0; return; }
    if (f < DYN_RES.down) {
      upStreak = 0;
      // Kısmak işe yaramıyorsa (ekran 30 Hz, işlemci darboğazı) boşuna bulanıklaştırma
      if (fpsAtStep && f < fpsAtStep + 2) noGain++; else noGain = 0;
      if (noGain >= 2) dynLocked = true;
      if (!dynLocked && setRatio(ratio - DYN_RES.step)) { fpsAtStep = f; warm = 1; return; }
      if (f < FPS_TARGET && getGraphicsSetting() === 'auto' && lowerTier(q) !== q) {
        lowStreak++;
        if (lowStreak >= DYN_RES.tierDownWindows) setQuality(lowerTier(q));
      } else lowStreak = 0;
    } else {
      lowStreak = 0; noGain = 0; fpsAtStep = 0;
      if (f > DYN_RES.up && ++upStreak >= DYN_RES.upWindows) {
        upStreak = 0;
        if (setRatio(ratio + DYN_RES.step)) warm = 1;
      }
    }
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const cap = capFps();
    // Kare sınırı: hedef aralık dolmadıysa bu kareyi atla (pil/ısınma)
    if (cap && now - last < 1000 / cap - 3) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    for (const fn of updaters) fn(dt, now / 1000);
    draw(now / 1000);

    winTime += dt; winFrames++;
    if (cap) winCapped = true;
    if (winTime >= DYN_RES.window) {
      fps = winFrames / winTime;
      fpsListeners.forEach((fn) => fn(fps));
      evaluate(fps);
      winTime = 0; winFrames = 0; winCapped = false;
    }
  }

  function draw(t = performance.now() / 1000) {
    const sc = view ? view.scene : scene, cam = view ? view.camera : camera;
    if (post) post.render(sc, cam, t);
    else renderer.render(sc, cam);
  }

  const qualityListeners = new Set();
  function setQuality(nq) {
    if (nq === q || !QUALITY[nq]) return;
    q = nq;
    rig.setQuality(q);
    ratio = maxRatio();
    dynLocked = false; noGain = 0; fpsAtStep = 0; lowStreak = 0; upStreak = 0; warm = 2;
    renderer.setPixelRatio(pixelRatio());
    resize();
    qualityListeners.forEach((f) => f(q));
  }

  let paused = false;
  function resumeLoop() {
    if (!started || paused || document.hidden || running) return;
    running = true; last = performance.now(); warm = 2; winTime = 0; winFrames = 0; raf = requestAnimationFrame(frame);
  }
  function stopLoop() { running = false; cancelAnimationFrame(raf); }
  const onVis = () => { if (document.hidden) stopLoop(); else resumeLoop(); };
  document.addEventListener('visibilitychange', onVis);
  let started = false;

  return {
    renderer, scene, camera, rig,
    get quality() { return q; },
    get fps() { return fps; },
    get pixelRatio() { return pixelRatio(); },
    get fpsCap() { return capFps(); },
    /** Kare hızı sınırı: sebep başına en fazla FPS; null → kaldır */
    limitFps(reason, max) { if (max) caps.set(reason, max); else caps.delete(reason); },
    follow, updateCamera, applyEnv, setQuality, resize,
    /** Fotoğraf filtresi: null → kapalı */
    setFilter(name) {
      if (!name) { post?.dispose(); post = null; return; }
      if (!post) post = createPostFX(renderer);
      post.setFilter(name);
    },
    /** Fotoğraf modu: keskin kayıt için piksel oranını 2'ye çıkar / geri al */
    setPhotoResolution(on) {
      if (photoRes === on) return;
      photoRes = on;
      renderer.setPixelRatio(pixelRatio());
      resize();
    },
    /** O anki görüntüyü (filtreli) bir 2D tuvale kopyala */
    capture(maxSize = 2048) {
      draw();
      const src = renderer.domElement;
      const k = Math.min(1, maxSize / Math.max(src.width, src.height));
      const out = document.createElement('canvas');
      out.width = Math.round(src.width * k); out.height = Math.round(src.height * k);
      out.getContext('2d').drawImage(src, 0, 0, out.width, out.height);
      return out;
    },
    /** Şehir yerine başka bir sahne çiz (null → şehre dön). Kamerasını sahibi yönetir. */
    setView(v) { view = v || null; },
    get view() { return view; },
    onUpdate(fn) { updaters.add(fn); return () => updaters.delete(fn); },
    onFps(fn) { fpsListeners.add(fn); return () => fpsListeners.delete(fn); },
    onQuality(fn) { qualityListeners.add(fn); return () => qualityListeners.delete(fn); },
    renderOnce() { draw(); },
    /** Tam ekran panel açıkken şehri dondur (pil için) */
    setPaused(v) { paused = v; if (v) stopLoop(); else resumeLoop(); },
    get paused() { return paused; },
    start() {
      if (started) return;
      started = true;
      resumeLoop();
    },
    /** GPU'ya önceden yükle (ilk karedeki takılmayı azaltır) */
    async compile() {
      // compileAsync: tarayıcı destekliyorsa shader'ları arka planda derler (ilk karede takılma olmaz)
      try {
        if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
        else renderer.compile(scene, camera);
      } catch { renderer.compile(scene, camera); }
    },
    destroy() {
      running = false; started = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      post?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
