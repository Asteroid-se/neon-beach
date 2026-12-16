// Fotoğraf modu filtreleri: sahne bir dokuya çizilir, sonra tam ekran bir geçişle
// filtre uygulanır. Ekranda görülen ile kaydedilen birebir aynıdır.
import * as THREE from 'three';

export const FILTERS = ['yok', 'vhs', 'gunbatimi', 'neon', 'sb'];

const frag = `
uniform sampler2D tDiffuse;
uniform int uMode;
uniform float uTime;
uniform vec2 uRes;
varying vec2 vUv;
vec3 toG(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 toL(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(2.2)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec2 uv = vUv;
  vec3 c = toG(texture2D(tDiffuse, uv).rgb);
  float vig = smoothstep(0.95, 0.35, length(uv - 0.5));
  if (uMode == 1) {
    // VHS: renk kayması, tarama çizgileri, kumlanma, soluk renk
    float wob = sin(uv.y * 220.0 + uTime * 5.0) * 0.0009;
    float off = 0.003;
    c.r = toG(texture2D(tDiffuse, uv + vec2(off + wob, 0.0)).rgb).r;
    c.b = toG(texture2D(tDiffuse, uv - vec2(off - wob, 0.0)).rgb).b;
    c = mix(c, vec3(luma(c)), 0.22);
    c *= 0.88 + 0.12 * sin(uv.y * uRes.y * 1.1);
    c += (hash(uv * uRes + uTime) - 0.5) * 0.09;
    c = c * vec3(1.04, 0.97, 1.1) + vec3(0.02, 0.0, 0.04);
    c *= mix(0.72, 1.0, vig);
    float band = smoothstep(0.0, 0.01, abs(fract(uv.y * 0.7 + uTime * 0.05) - 0.5) - 0.48);
    c += (1.0 - band) * 0.06;
  } else if (uMode == 2) {
    // Gün batımı: sıcak pembe-turuncu degrade, yüksek kontrast
    vec3 top = vec3(1.0, 0.45, 0.65), bottom = vec3(1.0, 0.68, 0.32);
    vec3 grad = mix(bottom, top, uv.y);
    c = mix(c, c * grad * 1.35, 0.6);
    c = (c - 0.5) * 1.12 + 0.52;
    c *= mix(0.78, 1.0, vig);
  } else if (uMode == 3) {
    // Neon parıltı: parlak kısımlar etrafa taşar
    vec3 glow = vec3(0.0);
    float tot = 0.0;
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 0.3927;
      for (int j = 1; j <= 3; j++) {
        vec2 o = vec2(cos(a), sin(a)) * float(j) * 6.0 / uRes;
        vec3 s = toG(texture2D(tDiffuse, uv + o).rgb);
        float w = 1.0 / float(j);
        glow += max(s - 0.55, 0.0) * w;
        tot += w;
      }
    }
    c += glow / tot * 3.2;
    c = mix(vec3(luma(c)), c, 1.25);
    c *= mix(0.85, 1.0, vig);
  } else if (uMode == 4) {
    // Siyah-beyaz: kontrast + kumlanma
    float l = luma(c);
    l = smoothstep(0.03, 0.97, l);
    l += (hash(uv * uRes) - 0.5) * 0.06;
    c = vec3(l) * mix(0.7, 1.0, vig);
  }
  gl_FragColor = vec4(toL(c), 1.0);
  #include <colorspace_fragment>
}`;

export function createPostFX(renderer) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: rt.texture }, uMode: { value: 0 }, uTime: { value: 0 }, uRes: { value: size.clone() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    setFilter(name) { mat.uniforms.uMode.value = Math.max(0, FILTERS.indexOf(name)); },
    render(mainScene, camera, t) {
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      mat.uniforms.uRes.value.copy(size);
      mat.uniforms.uTime.value = t;
      renderer.setRenderTarget(rt);
      renderer.render(mainScene, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    },
    dispose() { rt.dispose(); mat.dispose(); quad.geometry.dispose(); },
  };
}
