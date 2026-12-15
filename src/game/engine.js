// Three.js motoru: renderer, kamera, ışıklar, döngü, FPS izleme.
import * as THREE from 'three';
import { CAMERA } from '../config/car.js';
import { QUALITY, FPS_TARGET, getGraphicsSetting } from '../config/graphics.js';

export function createEngine(container, { quality }) {
  let q = quality;
  const renderer = new THREE.WebGLRenderer({ antialias: QUALITY[q].antialias, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[q].pixelRatio));
  renderer.domElement.className = 'city-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x24103f, 140, 430);
  const camera = new THREE.PerspectiveCamera(50, 1, 5, 900);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(-120, 200, 60);
  scene.add(hemi, sun);

  // Kamera: güneybatıdan kuzeydoğuya bakan sabit izometrik açı
  const camDir = new THREE.Vector3(-1, CAMERA.height, 1).normalize();
  const target = new THREE.Vector3();
  let distance = CAMERA.distancePortrait;

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const landscape = w > h;
    camera.fov = landscape ? CAMERA.fovLandscape : CAMERA.fovPortrait;
    distance = landscape ? CAMERA.distanceLandscape : CAMERA.distancePortrait;
    // geniş ekranda biraz daha uzak
    if (w > 1100) distance *= 1.15;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  function follow(x, z, vx, vz, dt, snap = false) {
    const ax = x + vx * CAMERA.lookAhead, az = z + vz * CAMERA.lookAhead;
    const k = snap ? 1 : 1 - Math.exp(-CAMERA.smooth * dt);
    target.x += (ax - target.x) * k;
    target.z += (az - target.z) * k;
    target.y = 0;
    camera.position.copy(target).addScaledVector(camDir, distance);
    camera.lookAt(target);
  }

  function applyEnv(env) {
    scene.fog.color.copy(env.fog);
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
    renderer.render(scene, camera);

    fpsAcc += dt; fpsFrames++;
    if (fpsAcc >= 2) {
      fps = fpsFrames / fpsAcc;
      fpsAcc = 0; fpsFrames = 0;
      fpsListeners.forEach((f) => f(fps));
      // otomatik mod: 3 ölçüm üst üste düşükse düşük kaliteye geç
      if (getGraphicsSetting() === 'auto' && q === 'high' && !document.hidden) {
        lowStreak = fps < FPS_TARGET ? lowStreak + 1 : 0;
        if (lowStreak >= 3) { lowStreak = 0; setQuality('low'); }
      }
    }
  }

  const qualityListeners = new Set();
  function setQuality(nq) {
    if (nq === q) return;
    q = nq;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[q].pixelRatio));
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
    renderer, scene, camera,
    get quality() { return q; },
    get fps() { return fps; },
    follow, applyEnv, setQuality, resize,
    onUpdate(fn) { updaters.add(fn); return () => updaters.delete(fn); },
    onFps(fn) { fpsListeners.add(fn); return () => fpsListeners.delete(fn); },
    onQuality(fn) { qualityListeners.add(fn); return () => qualityListeners.delete(fn); },
    renderOnce() { renderer.render(scene, camera); },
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
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
