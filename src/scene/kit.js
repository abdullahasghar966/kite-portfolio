import * as THREE from 'three';
import { kiteTexture } from './patterns';
import { clothFrag, clothVert, lineFrag, lineVert, tailFrag, tailVert } from './shaders';
import { S } from './store';

export const TAN = Math.tan(THREE.MathUtils.degToRad(22.5));
export const shared = { uT: { value: 0 }, uTod: { value: 0 }, uFog: { value: new THREE.Color() }, uRes: { value: new THREE.Vector2(1, 1) } };
export const FOG = ['#dcd3a4', '#e79a58', '#6b2420', '#0d2430'].map(c => new THREE.Color(c));
const blank = new THREE.Texture();

const clothGeo = new THREE.PlaneGeometry(2, 2, 36, 36);
const smallGeo = new THREE.PlaneGeometry(2, 2, 10, 10);
const tailGeo = new THREE.PlaneGeometry(1, 1, 1, 28);
export const lineGeo = (() => {
  const g = new THREE.BufferGeometry(), n = 40, p = [], s = [], ix = [];
  for (let i = 0; i <= n; i++) { p.push(i / n, 0, 0, i / n, 0, 0); s.push(-1, 1); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('side', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(ix); return g;
})();

export const makeLine = (color, px) => new THREE.ShaderMaterial({ vertexShader: lineVert, fragmentShader: lineFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {
  ...shared, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uSag: { value: 1.2 }, uPx: { value: px }, uC: { value: new THREE.Color(color) }, uAlpha: { value: 0.85 } } });

export function makeKite({ colors, pattern, size, small, shot, urdu, year, tail = 2.6, px = 1.2, lineColor = '#fff4dc' }) {
  const phase = Math.random() * 20, group = new THREE.Group();
  const cloth = new THREE.ShaderMaterial({ vertexShader: clothVert, fragmentShader: clothFrag, side: THREE.DoubleSide, transparent: true, uniforms: {
    ...shared, uPat: { value: kiteTexture(pattern, colors, urdu, year) }, uShot: { value: shot || blank }, uHasShot: { value: shot ? 1 : 0 }, uMorph: { value: 0 },
    uS: { value: size }, uRect: { value: new THREE.Vector2(6, 3.75) }, uPhase: { value: phase }, uWind: { value: S.reduced ? 0.25 : 1 }, uAlpha: { value: 1 } } });
  const mesh = new THREE.Mesh(small ? smallGeo : clothGeo, cloth); mesh.frustumCulled = false;
  const ribbon = new THREE.ShaderMaterial({ vertexShader: tailVert, fragmentShader: tailFrag, side: THREE.DoubleSide, transparent: true, uniforms: {
    ...shared, uA: { value: new THREE.Color(colors[1]) }, uB: { value: new THREE.Color(colors[0]) }, uPhase: { value: phase }, uLen: { value: size * tail }, uWide: { value: size * 0.16 }, uDrag: { value: 0 }, uAlpha: { value: 1 } } });
  const tailMesh = new THREE.Mesh(tailGeo, ribbon); tailMesh.position.y = -size * 1.38; tailMesh.frustumCulled = false;
  const line = makeLine(lineColor, px);
  const string = new THREE.Mesh(lineGeo, line); string.frustumCulled = false;
  group.add(mesh, tailMesh);
  return { group, mesh, cloth, tailMesh, ribbon, string, line, phase, size };
}
