// Three.js motoru: renderer, kamera, ışıklar, döngü, FPS izleme.
import * as THREE from 'three';
import { CAMERA, CAMERA_MODES } from '../config/car.js';
import { QUALITY, FPS_TARGET, getGraphicsSetting } from '../config/graphics.js';
import { createCameraRig } from './camera.js';
import { createPostFX } from './postfx.js';
import { updateSeeThrough } from './seethrough.js';

export function createEngine(container, { quality }) {
  let q = quality;
  const renderer = new THREE.WebGLRenderer({ antialias: QUALITY[q].antialias, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  let photoRes = false;   // fotoğraf modunda çözünürlük yükselir (oyun duruk)
  const pixelRatio = () => (photoRes ? 2 : Math.min(window.devicePixelRatio || 1, QUALITY[q].pixelRatio));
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
    scene.fog.far = chase ? Math.min(fogBase.far, q === 'low' ? 300 : 420) : fogBase.far;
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

  // ---- Döngü + FPS izleme ----
  const updaters = new Set();
  let running = false, last = 0, raf = 0;
  let fpsAcc = 0, fpsFrames = 0, lowStreak = 0;
  const fpsListeners = new Set();
  let fps = 60;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    for (const fn of updaters) fn(dt, now / 1000);
    draw(now / 1000);

    fpsAcc += dt; fpsFrames++;
    if (fpsAcc >= 2) {
      fps = fpsFrames / fpsAcc;
      fpsAcc = 0; fpsFrames = 0;
      fpsListeners.forEach((f) => f(fps));
      // otomatik mod: 3 ölçüm üst üste düşükse düşük kaliteye geç
      if (getGraphicsSetting() === 'auto' && q === 'high' && !document.hidden && !photoRes) {
        lowStreak = fps < FPS_TARGET ? lowStreak + 1 : 0;
        if (lowStreak >= 3) { lowStreak = 0; setQuality('low'); }
      }
    }
  }

  function draw(t = performance.now() / 1000) {
    if (post) post.render(scene, camera, t);
    else renderer.render(scene, camera);
  }

  const qualityListeners = new Set();
  function setQuality(nq) {
    if (nq === q) return;
    q = nq;
    rig.setQuality(q);
    renderer.setPixelRatio(pixelRatio());
    resize();
    qualityListeners.forEach((f) => f(q));
  }

  let paused = false;
  function resumeLoop() {
    if (!started || paused || document.hidden || running) return;
    running = true; last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function stopLoop() { running = false; cancelAnimationFrame(raf); }
  const onVis = () => { if (document.hidden) stopLoop(); else resumeLoop(); };
  document.addEventListener('visibilitychange', onVis);
  let started = false;

  return {
    renderer, scene, camera, rig,
    get quality() { return q; },
    get fps() { return fps; },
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
    compile() { renderer.compile(scene, camera); },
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
