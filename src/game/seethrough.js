// Arabanın önündeki binaları yarı saydam yapar (izometrik kamerada).
// Binalar birleştirilmiş tek geometri olduğu için bunu gölgelendiricide yaparız:
// ekranda arabanın çevresindeki dairede, kameraya arabadan daha yakın olan parçalar
// "ekran kapısı" desenle (dithering) seyreltilir. Sıralama sorunu olmaz, maliyeti çok düşük.
import * as THREE from 'three';

export const seeThroughUniforms = {
  uSTCar: { value: new THREE.Vector2() },   // arabanın ekran konumu (çizim tamponu pikseli)
  uSTDepth: { value: 0 },                   // arabanın kameraya uzaklığı (görüş uzayı)
  uSTRadius: { value: 0 },                  // daire yarıçapı (piksel)
  uSTOn: { value: 0 },
};

export function applySeeThrough(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    Object.assign(shader.uniforms, seeThroughUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float vSTDepth;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvSTDepth = -mvPosition.z;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `
uniform vec2 uSTCar;
uniform float uSTDepth;
uniform float uSTRadius;
uniform float uSTOn;
varying float vSTDepth;
void main() {
  if (uSTOn > 0.5 && vSTDepth < uSTDepth) {
    float r = length(gl_FragCoord.xy - uSTCar);
    if (r < uSTRadius) {
      float edge = smoothstep(uSTRadius * 0.65, uSTRadius, r);
      float keep = mix(0.3, 1.0, edge);
      float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if (n > keep) discard;
    }
  }`);
  };
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|st`;
  mat.needsUpdate = true;
  return mat;
}

const v = new THREE.Vector3();
const size = new THREE.Vector2();
/** Her karede: arabanın ekran konumu ve derinliği */
export function updateSeeThrough(renderer, camera, x, z, on, radiusFrac, margin) {
  seeThroughUniforms.uSTOn.value = on ? 1 : 0;
  if (!on) return;
  renderer.getDrawingBufferSize(size);
  v.set(x, 1.5, z).applyMatrix4(camera.matrixWorldInverse);
  seeThroughUniforms.uSTDepth.value = -v.z - margin;
  v.set(x, 1.5, z).project(camera);
  seeThroughUniforms.uSTCar.value.set((v.x * 0.5 + 0.5) * size.x, (v.y * 0.5 + 0.5) * size.y);
  seeThroughUniforms.uSTRadius.value = Math.min(size.x, size.y) * radiusFrac;
}
