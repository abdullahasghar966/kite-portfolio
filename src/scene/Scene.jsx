import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot, extend, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import lalezar from './lalezar.json';
import { MORE, PROJECTS } from '../content';
import { About, Tools } from './Lines';
import { FOG, TAN, makeKite, shared } from './kit';
import { PATTERNS } from './patterns';
import { skyFrag, skyVert } from './shaders';
import { D, KITES, S, game, projectZ, setActive, setCut, sway } from './store';

const { clamp, lerp, smoothstep, damp } = THREE.MathUtils;
// Prints a screenshot on a kite once it has loaded; until then it is just a kite.
const loader = new THREE.TextureLoader();
const paint = (kite, id) => loader.load(`./shots/${id}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; kite.cloth.uniforms.uShot.value = t; kite.cloth.uniforms.uHasShot.value = 1; });

function Sky() {
  const mat = useRef();
  const uniforms = useMemo(() => ({ uT: shared.uT, uTod: shared.uTod, uAspect: { value: 1 }, uX: { value: 0 }, uZ: { value: 0 }, uTilt: { value: 0 } }), []);
  useFrame(({ size }) => {
    const u = mat.current.uniforms;
    u.uT.value = shared.uT.value; u.uTod.value = S.tod; u.uAspect.value = size.width / size.height; u.uX.value = S.x + S.sx * 1.5; u.uZ.value = S.z; u.uTilt.value = S.sy * 0.012;
  });
  return <mesh frustumCulled={false} renderOrder={-10}><planeGeometry args={[2, 2]} /><shaderMaterial ref={mat} vertexShader={skyVert} fragmentShader={skyFrag} uniforms={uniforms} depthTest={false} depthWrite={false} /></mesh>;
}

// The name, as solid letters hanging in the wind. They scatter as you fly through them.
function Name({ onReady }) {
  const root = useRef(), t0 = useRef(null);
  const letters = useMemo(() => {
    const font = new FontLoader().parse(lalezar);
    const mats = [new THREE.MeshStandardMaterial({ color: '#fff4dc', roughness: 0.62 }), new THREE.MeshStandardMaterial({ color: '#c2154f', roughness: 0.5 })];
    const out = [];
    ['Abdullah', 'Asghar'].forEach((word, row) => {
      let x = 0;
      [...word].forEach((ch, i) => {
        const geo = new TextGeometry(ch, { font, size: 1, depth: 0.26, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.012, bevelSegments: 2 });
        const g = lalezar.glyphs[ch], w = g.ha / lalezar.resolution;
        const cx = w / 2; geo.translate(-cx, -0.36, -0.13);
        const mesh = new THREE.Mesh(geo, mats);
        out.push({ mesh, row, bx: x + cx, i: out.length, sx: 0, vx: 0, sy: 0, vy: 0, seed: Math.random(), k: i });
        x += w + 0.015;
      });
      out.filter(l => l.row === row).forEach(l => (l.total = x));
    });
    return out;
  }, []);
  useEffect(() => { onReady(); }, [onReady]);
  useFrame(({ clock, size }, dt) => {
    t0.current ??= clock.elapsedTime;
    dt = Math.min(dt, 0.04);
    const t = clock.elapsedTime, a = size.width / size.height, H = 28 * TAN, W = H * a, tall = a < 0.9;
    root.current.visible = S.z > -6;
    if (!root.current.visible) return;
    const wide = letters[0].total, scale = tall ? (W * 0.86) / wide : Math.min((W * 0.555) / wide, H * 0.33, (((size.height - 365) / size.height) * H) / 1.86); // leave room for the bar above and the copy below
    const left = tall ? -W * 0.43 : -W / 2 + W * 0.045, top = tall ? H * 0.27 : Math.max(H * 0.21, H / 2 - (108 / size.height) * H - 0.42 * scale);
    const out = clamp((13.4 - S.z) / 12, 0, 1.4);
    const hx = S.px * W / 2, hy = S.py * H / 2;
    for (const l of letters) {
      const age = t - t0.current - 0.25 - l.i * 0.055;
      const e = S.reduced ? 1 : age <= 0 ? 0 : 1 - Math.exp(-age * 3.4) * Math.cos(age * 6.5);
      const x = left + l.bx * scale, y = top - l.row * scale * 0.93;
      const near = Math.exp(-((hx - x) ** 2 + (hy - y) ** 2) / (scale * scale * 0.7)) * Math.min(1, S.speed * 18);
      l.vy += ((hx > x ? -1 : 1) * near * 60 - l.sy * 34 - l.vy * 3.2) * dt; l.sy += l.vy * dt;
      l.vx += ((hy > y ? 1 : -1) * near * 34 - l.sx * 34 - l.vx * 3.2) * dt; l.sx += l.vx * dt;
      const wind = S.reduced ? 0 : 1, gust = Math.sin(t * 1.3 - l.bx * 0.9 - l.row) * wind;
      const dir = l.seed * 6.28;
      l.mesh.position.set(x + Math.cos(dir) * out * 9, y + (1 - e) * 9 + Math.sin(dir) * out * 6 + gust * 0.04, out * out * (l.seed * 9 - 2));
      l.mesh.rotation.set(l.sx + gust * 0.07 + out * (l.seed - 0.5) * 7 + (1 - e) * 1.4, l.sy + 0.2 + gust * 0.17 + S.sx * 0.12 + out * (l.seed - 0.4) * 6, (l.seed - 0.5) * 0.05 + out * (l.seed - 0.5) * 3);
      l.mesh.scale.setScalar(scale);
    }
  });
  return <group ref={root}>{letters.map(l => <primitive key={l.i} object={l.mesh} />)}</group>;
}

// A project: a kite far away, a flat screenshot up close.
function Projects() {
  const kites = useMemo(() => PROJECTS.map((p, i) => makeKite({ colors: p.kite, pattern: p.pattern, size: 2.1 })), []);
  useEffect(() => { PROJECTS.forEach((p, i) => paint(kites[i], p.id)); }, [kites]);
  useFrame(({ size, clock }) => {
    const a = size.width / size.height, H = 2 * D * TAN, W = H * a, tall = a < 0.9, t = clock.elapsedTime;
    kites.forEach((k, i) => {
      const d = S.focus - i, near = Math.abs(d); k.group.visible = d > -3.2 && d < 0.75; k.string.visible = k.group.visible && near > 0.04;
      if (!k.group.visible) return;
      const m = 1 - smoothstep(near, 0.03, 0.5), side = i % 2 ? -1 : 1;
      const w = tall ? W * 0.88 : Math.min(W * 0.5, H * 0.98), h = w / 1.6;
      k.cloth.uniforms.uRect.value.set(w, h); k.cloth.uniforms.uMorph.value = m;
      const far = 1 - m, dir = d < 0 ? 1 : -1;
      const x = sway(i) + (tall ? 0 : side * W * 0.215) + side * far * 2.4, y = (tall ? H * 0.23 : 0) + far * 1.6 + Math.sin(t * 0.9 + k.phase) * lerp(0.05, 0.5, far) * (S.reduced ? 0.2 : 1);
      k.group.position.set(x, y, projectZ(i));
      const face = tall ? 0 : -side * 0.17;
      k.group.rotation.set(-S.sy * 0.07 * m - far * 0.15, face * m + S.sx * 0.1 * m + (S.reduced ? 0 : dir * far * Math.PI * (near < 0.5 ? 1.0 : 2)), Math.sin(t * 0.8 + k.phase) * 0.12 * far);
      k.tailMesh.scale.setScalar(Math.max(0.001, 1 - m * 1.6)); k.tailMesh.visible = m < 0.6;
      k.line.uniforms.uA.value.set(x + side * 9, -16, projectZ(i) + 9); k.line.uniforms.uB.value.copy(k.group.position); k.line.uniforms.uAlpha.value = 0.8 * smoothstep(far, 0.3, 0.9);
    });
  });
  return <>{kites.map((k, i) => <group key={i}><primitive object={k.group} /><primitive object={k.string} /></group>)}</>;
}

const PAPERS = [['#c2154f', '#fff4dc', '#f2a31b'], ['#17539b', '#f2a31b', '#fff4dc'], ['#12745a', '#fff4dc', '#e2442b'], ['#f2a31b', '#12745a', '#c2154f'], ['#fff4dc', '#e2442b', '#17539b'], ['#e2442b', '#f2a31b', '#fff4dc']];

// Eight more projects in a whirlwind. Scrolling (or pointing at a name) turns it, and the front kite unfolds.
const TURN = (Math.PI * 2) / 5;
function Storm() {
  const kites = useMemo(() => MORE.map((p, i) => { const k = makeKite({ colors: PAPERS[(i * 5 + 1) % 6], pattern: PATTERNS[(i * 5 + 2) % 6], size: 1.5, tail: 2.2, px: 1 }); k.string.visible = false; return k; }), []);
  const bits = useMemo(() => {
    const n = 420, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), c = new THREE.Color();
    for (let i = 0; i < n; i++) m.setColorAt(i, c.set(['#c2154f', '#f2a31b', '#fff4dc', '#e2442b', '#1f9a78'][i % 5]).multiplyScalar(0.85));
    m.frustumCulled = false; return m;
  }, []);
  const seeds = useMemo(() => Array.from({ length: 420 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]), []);
  const st = useRef({ f: 0, v: 0 }), o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => { MORE.forEach((p, i) => paint(kites[i], p.id)); }, [kites]);
  useFrame(({ size, clock }, dt) => {
    dt = Math.min(dt, 0.05);
    const dz = S.z - S.stormZ, on = dz < 60 && dz > -34; bits.visible = on; kites.forEach(k => (k.group.visible = on)); if (!on) return;
    const last = MORE.length - 1, raw = S.storm * last, base = Math.floor(raw), scrolled = base + smoothstep(raw - base, 0.25, 0.75);
    const goal = S.hover >= 0 ? S.hover : scrolled, s = st.current, was = s.f;
    s.f = damp(s.f, goal, S.reduced ? 40 : 5.5, dt); s.v = damp(s.v, (s.f - was) / dt, 6, dt); setActive(Math.round(goal));
    const a = size.width / size.height, H = 2 * D * TAN, W = H * a, tall = a < 0.9, t = clock.elapsedTime, calm = S.reduced ? 0.15 : 1;
    const R = tall ? 5 : 7.5, cx = tall ? 0 : W * 0.215, cy = tall ? H * 0.22 : 0, cz = S.stormZ - D - R;
    // gathers as you arrive, bursts as you fly out through the middle
    const loose = smoothstep(dz, 4, 34) + smoothstep(-dz, 2, 26) * 1.6;
    const w = tall ? W * 0.86 : Math.min(W * 0.49, H * 0.96);
    kites.forEach((k, i) => {
      const d = i - s.f, near = Math.abs(d), m = (1 - smoothstep(near, 0.06, 0.55)) * (1 - smoothstep(loose, 0, 0.5)), far = 1 - m;
      const th = d * TURN, r = R * (1 + loose * 2.2 + 0.16 * Math.min(near, 3) * far), sx = Math.sin(th), x = cx + sx * r * (tall || sx > 0 ? 1 : lerp(0.5, 1, Math.min(1, loose))), z = cz + Math.cos(th) * r;
      k.cloth.uniforms.uRect.value.set(w, w / 1.6); k.cloth.uniforms.uMorph.value = m;
      k.group.position.set(x, cy + (tall ? near * 1.1 : -d * 1.75) + Math.sin(t * 1.1 + k.phase) * 0.35 * far * calm + loose * Math.sin(k.phase) * 6, z);
      k.group.rotation.set(-S.sy * 0.07 * m - far * 0.2, (S.sx * 0.12 - (tall ? 0 : 0.15)) * m + far * (Math.sin(th) * 0.9 + (near < 1 ? d * Math.PI * 2 * calm * (S.reduced ? 0 : 1) : 0)), far * (Math.sin(t * 0.9 + k.phase) * 0.25 - clamp(s.v * 0.12, -0.6, 0.6)));
      k.tailMesh.scale.setScalar(Math.max(0.001, 1 - m * 1.6)); k.tailMesh.visible = m < 0.6; k.ribbon.uniforms.uDrag.value = clamp(-s.v * 0.2, -0.9, 0.9) + Math.cos(th) * 0.2;
    });
    // paper scraps carried by the same wind
    const spin = t * 0.55 * calm + s.f * TURN;
    for (let i = 0; i < seeds.length; i++) {
      const [p, q, u, v] = seeds[i], h = ((q + t * 0.035 * calm * (0.5 + v)) % 1) * 2 - 1, r = (1.6 + Math.pow((h + 1) / 2, 1.4) * 8 + u * 1.6) * (1 + loose * 1.6), th = p * 6.283 + spin * (1.7 - v);
      o.position.set(cx + Math.cos(th) * r, cy + h * 8.5, cz + Math.sin(th) * r * 0.85); o.rotation.set(t * (1 + u * 2) * calm + p * 9, t * (1 + v) * calm + q * 9, 0);
      const reach = Math.max(0.1, (S.z - o.position.z) * TAN), clear = loose > 0.6 ? 1 : tall ? smoothstep(o.position.y / reach, -0.05, 0.12) : smoothstep(o.position.x / (reach * a), -0.3, -0.16);
      o.scale.setScalar(Math.max(0.0001, (0.5 + u) * (1 - Math.abs(h) ** 6) * clear)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
    }
    bits.instanceMatrix.needsUpdate = true;
  });
  return <><primitive object={bits} />{kites.map((k, i) => <primitive key={i} object={k.group} />)}</>;
}

// Loose kites along the route, for depth.
function Drifters() {
  const list = useMemo(() => Array.from({ length: 16 }, (_, i) => {
    const k = makeKite({ colors: PAPERS[(i * 5) % 6], pattern: PATTERNS[(i * 7) % 6], size: 0.8 + (i % 3) * 0.3, small: true, px: 0.8 });
    k.home = new THREE.Vector3((i % 2 ? 1 : -1) * (11 + (i * 37) % 17), -1 + (i * 53) % 11, -14 - i * 15); k.group.renderOrder = -1; return k;
  }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (S.reduced ? 0.2 : 1);
    for (const k of list) {
      const dz = S.z - k.home.z; const v = dz > 1 && dz < 130; k.group.visible = k.string.visible = v; if (!v) continue;
      k.group.position.set(k.home.x + Math.sin(t * 0.5 + k.phase) * 1.6, k.home.y + Math.sin(t * 0.8 + k.phase * 2) * 0.9, k.home.z);
      k.group.rotation.set(-0.2, Math.sin(t * 0.4 + k.phase) * 0.6, Math.sin(t * 0.9 + k.phase) * 0.3);
      k.line.uniforms.uA.value.set(k.home.x * 1.3, -26, k.home.z + 8); k.line.uniforms.uB.value.copy(k.group.position); k.line.uniforms.uAlpha.value = 0.5;
    }
  });
  return <>{list.map((k, i) => <group key={i}><primitive object={k.group} /><primitive object={k.string} /></group>)}</>;
}

const P = new THREE.Vector3();
const stringPoint = (line, s, cam, out) => {
  const { uA, uB, uSag } = line.uniforms; P.lerpVectors(uA.value, uB.value, s); P.y -= uSag.value * 4 * s * (1 - s); P.project(cam); return out.set(P.x, P.y);
};
const cross = (a, b, c, d) => { const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };

// Your kite, plus the rivals in the last section. Cross strings, or click, to cut them.
function Fight() {
  const { camera, size } = useThree();
  const mine = useMemo(() => {
    const k = makeKite({ colors: ['#c2154f', '#f2a31b', '#fff4dc'], pattern: '', size: 1.55, tail: innerWidth < innerHeight * 0.9 ? 1.5 : 3, px: 2, urdu: ['\u0639\u0628\u062f\u0627\u0644\u0644\u06c1', '\u0627\u0635\u063a\u0631'] });
    k.pos = new THREE.Vector3(12, 9, -12); k.vel = new THREE.Vector3(); return k;
  }, []);
  const rivals = useMemo(() => Array.from({ length: KITES }, (_, i) => {
    const k = makeKite({ colors: PAPERS[i % 6], pattern: PATTERNS[(i * 5 + 1) % 6], size: 1, small: true, px: 1.3 });
    k.u = ((0.5 + i * 0.7549) % 1) * 2 - 1; k.v = (0.5 + i * 0.5698) % 1; k.d = 19 + (i * 5) % 9; k.dead = false; k.vel = new THREE.Vector3(); k.fall = new THREE.Vector3(); k.spin = 0; k.fade = 1; return k;
  }), []);
  const pts = useMemo(() => ({ m: Array.from({ length: 13 }, () => new THREE.Vector2()), r: Array.from({ length: 9 }, () => new THREE.Vector2()), t: new THREE.Vector3() }), []);

  useEffect(() => {
    const cut = k => {
      if (k.dead) return; k.dead = true; k.fall.copy(k.group.position); k.spin = 0; k.fade = 1;
      k.vel.set((Math.random() - 0.2) * 3, 2.2, (Math.random() - 0.5) * 3); setCut(rivals.filter(r => r.dead).length);
    };
    game.cut = cut;
    game.cutNext = () => { const k = rivals.find(r => !r.dead); if (k) cut(k); };
    game.reset = () => { rivals.forEach(k => { k.dead = false; k.fade = 1; k.rise = 0; }); setCut(0); };
    const click = e => {
      if (S.final < 0.85 || e.target.closest('a,button')) return;
      const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - (e.clientY / innerHeight) * 2, a = innerWidth / innerHeight; let best = null, bd = 0.16;
      for (const k of rivals) { if (k.dead) continue; P.copy(k.group.position).project(camera); const d = Math.hypot((P.x - x) * a, P.y - y); if (d < bd) { bd = d; best = k; } }
      if (best) cut(best);
    };
    addEventListener('click', click); return () => removeEventListener('click', click);
  }, [camera, rivals]);

  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, 0.04); const t = clock.elapsedTime, a = size.width / size.height, tall = a < 0.9;
    // where your kite wants to be, in camera space
    const h = 1 - smoothstep(S.focus, -1, -0.55), f = S.final, dist = lerp(lerp(26, 11.5, h), 15, f), H = 2 * dist * TAN, W = H * a;
    const tx = lerp(lerp(0.40, tall ? 0.2 : 0.285, h), 0, f) * W + S.px * W * lerp(0.05 + h * 0.07, 0.46, f);
    const ty = lerp(lerp(0.31, tall ? -0.045 : 0.12, h), 0.1, f) * H + S.py * H * lerp(0.05 + h * 0.07, 0.4, f) + Math.sin(t * 1.1) * 0.25 * (S.reduced ? 0.2 : 1);
    // it climbs out of the way while the tags and scrolls are being read
    const hide = (1 - smoothstep(S.z, S.toolsZ + 4, S.toolsZ + 24)) * (1 - smoothstep(f, 0.1, 0.6));
    mine.line.uniforms.uAlpha.value = 0.85 * (1 - hide);
    pts.t.set(tx, ty + hide * H * 0.75, -dist).applyMatrix4(camera.matrixWorld);
    // camera travel is carried directly, so only the hand's motion feels springy
    P.copy(camera.position); if (mine.last) mine.pos.add(P.clone().sub(mine.last)); mine.last = P.clone();
    const stiff = lerp(16, 42, f);
    mine.vel.addScaledVector(pts.t.sub(mine.pos), stiff * dt).multiplyScalar(Math.exp(-(lerp(4.6, 7, f)) * dt)); mine.pos.addScaledVector(mine.vel, dt);
    mine.group.position.copy(mine.pos);
    mine.group.rotation.set(clamp(-0.18 + mine.vel.y * 0.03, -0.7, 0.6), clamp(-0.28 * h + mine.vel.x * 0.04, -0.9, 0.9), clamp(-mine.vel.x * 0.07, -1, 1) + Math.sin(t * 1.4) * 0.05);
    mine.ribbon.uniforms.uDrag.value = damp(mine.ribbon.uniforms.uDrag.value, clamp(-mine.vel.x * 0.12, -1, 1), 5, dt);
    const s = lerp(1, 0.72, f) * (tall ? 0.52 : 1) * lerp(1, tall ? 1 : 1.08, h); mine.group.scale.setScalar(s);
    mine.line.uniforms.uA.value.set(lerp(0.42, 0.06, f) * 10 * TAN * a, -10 * TAN * 1.25, -10).applyMatrix4(camera.matrixWorld); mine.line.uniforms.uB.value.copy(mine.pos); mine.line.uniforms.uSag.value = lerp(1.1, 0.3, f);

    const on = f > 0.02, up = smoothstep(f, 0.15, 0.95);
    if (f > 0.85) for (let i = 0; i < 13; i++) stringPoint(mine.line, i / 12, camera, pts.m[i]);
    for (const k of rivals) {
      k.group.visible = k.string.visible = on && k.fade > 0; if (!k.group.visible) continue;
      const kh = 2 * k.d * TAN, kw = kh * a, tt = t * (S.reduced ? 0.2 : 1); k.rise = damp(k.rise ?? 1, 1, 1.6, dt); k.group.scale.setScalar(tall ? 0.62 : 1);
      const hx = k.u * kw * 0.45 + Math.sin(tt * 0.7 + k.phase) * 0.9, hy = lerp(0.02, 0.4, k.v) * kh + Math.sin(tt + k.phase * 2) * 0.5 - (1 - k.rise * up) * kh, hz = S.endZ - k.d;
      if (k.dead) {
        k.vel.y -= 3.6 * dt; k.vel.multiplyScalar(Math.exp(-0.7 * dt)); k.vel.x += Math.sin(t * 3 + k.phase) * 5 * dt; k.fall.addScaledVector(k.vel, dt); k.spin += dt;
        k.group.position.copy(k.fall); k.group.rotation.set(k.spin * 2.3, k.spin * 3.1, Math.sin(k.spin * 4) * 1.3);
        k.fade = clamp(1.5 - k.spin / 4, 0, 1); k.line.uniforms.uAlpha.value = Math.max(0, 0.8 - k.spin * 1.2); k.line.uniforms.uB.value.y -= dt * 9;
      } else {
        k.group.position.set(hx, hy, hz); k.group.rotation.set(-0.15, Math.sin(tt * 0.6 + k.phase) * 0.5, Math.sin(tt * 0.9 + k.phase) * 0.28);
        k.line.uniforms.uA.value.set(k.u * kw * 0.62, -kh * 0.75, hz + 4); k.line.uniforms.uB.value.copy(k.group.position); k.line.uniforms.uAlpha.value = 0.8;
        if (f > 0.85 && k.rise > 0.9 && S.speed > 0.012) {
          for (let i = 0; i < 9; i++) stringPoint(k.line, 0.35 + (i / 8) * 0.65, camera, pts.r[i]);
          hit: for (let i = 3; i < 12; i++) for (let j = 0; j < 8; j++) if (cross(pts.m[i], pts.m[i + 1], pts.r[j], pts.r[j + 1])) { game.cut(k); break hit; }
        }
      }
      k.cloth.uniforms.uAlpha.value = k.ribbon.uniforms.uAlpha.value = k.fade;
    }
  });
  return <><primitive object={mine.group} /><primitive object={mine.string} />{rivals.map((k, i) => <group key={i}><primitive object={k.group} /><primitive object={k.string} /></group>)}</>;
}

function Rig() {
  const sun = useRef();
  useFrame(({ camera, clock, size, gl }, dt) => {
    dt = Math.min(dt, 0.05); const q = S.reduced ? 40 : 6;
    S.z = damp(S.z, S.tz, q, dt); const px = S.x; S.x = damp(S.x, S.tx, q, dt); S.tod = damp(S.tod, S.ttod, 4, dt); S.focus = damp(S.focus, S.tfocus, q, dt);
    const sx = S.sx || 0; S.sx = damp(sx, S.reduced ? 0 : S.px, 3, dt); S.sy = damp(S.sy || 0, S.reduced ? 0 : S.py, 3, dt); S.sxv = (S.sx - sx) / dt; S.speed = damp(S.speed, 0, 6, dt);
    S.roll = damp(S.roll || 0, S.reduced ? 0 : clamp(((px - S.x) / dt) * 0.018, -0.2, 0.2), 4, dt);
    camera.position.set(S.x, 0, S.z); camera.rotation.set(0, 0, S.roll); camera.updateMatrixWorld();
    shared.uT.value = clock.elapsedTime; shared.uTod.value = S.tod; gl.getDrawingBufferSize(shared.uRes.value); shared.uRes.value.multiplyScalar(size.width / shared.uRes.value.x);
    const k = clamp(S.tod, 0, 0.999) * 3, i = Math.floor(k); shared.uFog.value.lerpColors(FOG[i], FOG[i + 1], k - i);
    sun.current.position.set(S.x + 8, 9, S.z + 6); sun.current.target.position.set(S.x, 0, S.z - 14); sun.current.target.updateMatrixWorld();
  }, -1);
  return <><directionalLight ref={sun} intensity={2.5} color="#fff1cf" /><hemisphereLight args={['#bfe6ef', '#a45a34', 1.7]} /></>;
}

function Ending() { const width = useThree(s => Math.round(s.size.width)); return <><Tools width={width} /><About width={width} /></>; }

// The opening goes first. Later sections are built one at a time once it has settled, or at once if you start scrolling.
const LATER = [Drifters, Projects, Storm, Ending];
function Later() {
  const [n, setN] = useState(0), { gl, scene, camera } = useThree();
  useEffect(() => {
    if (n === LATER.length) { gl.compileAsync(scene, camera).catch(() => {}); return; }
    const next = () => setN(k => (k === n ? n + 1 : k)), hurry = scrollY > 40, id = setTimeout(next, hurry ? 0 : [60, 1700, 250, 250][n]);
    addEventListener('scroll', next, { once: true, passive: true });
    return () => { clearTimeout(id); removeEventListener('scroll', next); };
  }, [n, gl, scene, camera]);
  return LATER.slice(0, n).map((Part, i) => <Part key={i} />);
}

// <Canvas> would bundle all of three.js, so the root is made by hand with just these.
extend({ Group: THREE.Group, Mesh: THREE.Mesh, PlaneGeometry: THREE.PlaneGeometry, ShaderMaterial: THREE.ShaderMaterial, DirectionalLight: THREE.DirectionalLight, HemisphereLight: THREE.HemisphereLight });

class Catch extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function Scene({ onReady, onFail }) {
  const canvas = useRef();
  useEffect(() => {
    const el = canvas.current, root = createRoot(el); let live = true;
    const fit = () => root.configure({ flat: true, dpr: [1, 1.75], camera: { fov: 45, near: 0.1, far: 400, position: [0, 0, 14] }, gl: { antialias: true, powerPreference: 'high-performance' }, size: { width: el.parentElement.clientWidth, height: el.parentElement.clientHeight, top: 0, left: 0 } });
    fit().then(() => {
      if (live) root.render(<Catch onFail={onFail}><Rig /><Sky /><Name onReady={onReady} /><Later /><Fight /></Catch>);
    }).catch(onFail);
    const ro = new ResizeObserver(() => { fit(); }); ro.observe(el.parentElement);
    return () => { live = false; ro.disconnect(); root.unmount(); };
  }, [onReady, onFail]);
  return <canvas ref={canvas} />;
}
