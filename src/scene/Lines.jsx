import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NOW, TOOLS } from '../content';
import { TAN, lineGeo, makeKite, makeLine, shared } from './kit';
import { D, STATION, S } from './store';

const { clamp, lerp, smoothstep, damp } = THREE.MathUtils;
const HUES = ['#c2154f', '#17539b', '#12745a', '#e2442b', '#8a4b12'];
const CREAM = '#fff4dc', INK = '#14272a', K = 2; // K: texture pixels per CSS pixel

const canvas = (w, h) => { const el = document.createElement('canvas'); el.width = Math.ceil(w * K); el.height = Math.ceil(h * K); const c = el.getContext('2d'); c.scale(K, K); return [el, c]; };
const toTexture = el => { const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const ruler = document.createElement('canvas').getContext('2d');

/* ---------- Tools: paper tags on kite strings ---------- */

const tagGeo = new THREE.PlaneGeometry(1, 1, 8, 8).translate(0, -0.5, 0);
const tagVert = `
uniform float uT, uPhase, uBend, uCalm; uniform vec2 uSize; varying vec2 vUv; varying vec3 vW;
void main(){ vUv=uv; float v=1.-uv.y; vec3 p=vec3(position.xy*uSize, 0.);
  p.z+=(uBend*v*v*.9 + uCalm*(sin(uv.x*4.+uT*3.+uPhase)*.07*v + (uv.x-.5)*(uv.x-.5)*.5))*uSize.y;
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const tagFrag = `
uniform sampler2D uMap; varying vec2 vUv; varying vec3 vW;
void main(){ vec2 uv=vUv; if(!gl_FrontFacing) uv.x=1.-uv.x; vec4 c=texture2D(uMap,uv); if(c.a<.4) discard;
  vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(n.z<0.) n=-n; float l=.60+.44*max(dot(n,normalize(vec3(.35,.5,.8))),0.);
  gl_FragColor=vec4(c.rgb*l,1.);
  #include <colorspace_fragment>
}`;

function drawTag(text, hue, head, fs, h) {
  const font = `400 ${fs}px Lalezar`; ruler.font = font;
  const w = Math.ceil(ruler.measureText(text).width + fs * (head ? 2 : 1.7)), top = 12, [el, c] = canvas(w, h), n = 9;
  c.strokeStyle = CREAM; c.lineWidth = 1.8; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, top + 8); c.stroke();
  c.fillStyle = head ? hue : CREAM; c.beginPath();
  if (head) { c.moveTo(0, top); c.lineTo(w, top); c.lineTo(w - n, (h + top) / 2); c.lineTo(w, h); c.lineTo(0, h); c.lineTo(n, (h + top) / 2); }
  else { c.moveTo(n, top); c.lineTo(w - n, top); c.lineTo(w, top + n); c.lineTo(w, h); c.lineTo(0, h); c.lineTo(0, top + n); }
  c.closePath(); c.fill();
  if (!head) { c.fillStyle = hue; c.fillRect(0, h - 5, w, 5); }
  c.fillStyle = head ? CREAM : hue; c.beginPath(); c.arc(w / 2, top + 7, 2.6, 0, 7); c.fill();
  c.fillStyle = head ? CREAM : INK; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, top + (h - top) / 2 + 4);
  return { map: toTexture(el), w, h };
}

function buildTags(vw) {
  const phone = vw < 820, fs = phone ? 18 : clamp(vw * 0.0172, 19, 28), edge = clamp(vw * 0.045, 20, 72), h = phone ? 54 : fs * 2.75, gap = phone ? 10 : 18, rows = [];
  TOOLS.forEach(([name, list], g) => {
    let row = null, x = 0;
    [name, ...list.split(', ')].forEach((text, i) => {
      const t = drawTag(text, HUES[g], i === 0, i === 0 ? fs * 1.08 : fs, h);
      if (!row || x + t.w > vw - edge * 2) { rows.push((row = { tags: [], g, sag: 0, vs: 0 })); x = 0; }
      row.tags.push({ ...t, a: 0, va: 0, p: 0, vp: 0, y: 0, vy: 0, phase: Math.random() * 20 }); x += t.w + gap; row.used = x - gap;
    });
  });
  rows.forEach((r, i) => {
    const spare = r.tags.length > 1 ? clamp((vw - edge * 2 - r.used) / (r.tags.length - 1), 0, phone ? 14 : 46) : 0; let x = edge;
    r.dir = i % 2 ? 1 : -1; r.line = makeLine('#fff4dc', 1.6); r.string = new THREE.Mesh(lineGeo, r.line); r.string.frustumCulled = false;
    for (const t of r.tags) {
      t.x = x + t.w / 2; x += t.w + gap + spare;
      t.mesh = new THREE.Mesh(tagGeo, new THREE.ShaderMaterial({ vertexShader: tagVert, fragmentShader: tagFrag, side: THREE.DoubleSide, uniforms: { uT: shared.uT, uMap: { value: t.map }, uPhase: { value: t.phase }, uBend: { value: 0 }, uCalm: { value: S.reduced ? 0 : 1 }, uSize: { value: new THREE.Vector2() } } }));
      t.mesh.frustumCulled = false;
    }
  });
  return { rows, h, phone };
}

export function Tools({ width }) {
  const set = useMemo(() => buildTags(width), [width]), last = useRef({ x: 0, y: 0 });
  useEffect(() => () => set.rows.forEach(r => { r.line.dispose(); r.tags.forEach(t => { t.map.dispose(); t.mesh.material.dispose(); }); }), [set]);
  useEffect(() => {
    const click = e => {
      if (!set.live || e.target.closest('a,button')) return;
      for (const r of set.rows) for (const t of r.tags) if (Math.abs(e.clientX - t.sx) < t.w / 2 + 6 && e.clientY > t.sy - 4 && e.clientY < t.sy + t.h + 8) { t.vy += e.clientX < t.sx ? 15 : -15; t.vp -= 5; r.vs += 160; return; }
    };
    addEventListener('click', click); return () => removeEventListener('click', click);
  }, [set]);
  useFrame(({ size, clock }, dt) => {
    dt = Math.min(dt, 0.033);
    const dz = S.z - S.toolsZ, on = dz < 24 && dz > -11.5, vw = size.width, vh = size.height, u = (2 * D * TAN) / vh, t = clock.elapsedTime, calm = S.reduced ? 0 : 1;
    set.live = Math.abs(dz) < 2;
    const mx = (S.px + 1) * vw / 2, my = (1 - S.py) * vh / 2, l = last.current, mvx = clamp(mx - l.x, -60, 60), mvy = clamp(my - l.y, -60, 60); l.x = mx; l.y = my;
    const head = set.phone ? 168 : vh < 760 ? 150 : 214, n = set.rows.length, rh = set.phone ? 82 : clamp((vh - head - 24) / n, set.h + 22, 142);
    const pan = Math.max(0, head + n * rh + 16 - vh) * smoothstep(S.toolsP, 0.2, 0.85);
    if (pan !== S.pan) { S.pan = pan; document.querySelector('.tools .pin').style.transform = `translateY(${-pan}px)`; }
    set.rows.forEach((r, i) => {
      // each string swoops in from its own side, then blows past as you fly through
      const e = 1 - smoothstep(dz, 1 + i * (9 / n), 11 + i * (9 / n)), away = 1 - e, out = smoothstep(-dz, 0.5, 11);
      r.vs += (-r.sag * 90 - r.vs * 3.4) * dt; r.sag += r.vs * dt;
      const y = head + i * rh - pan, sag = 20 + r.sag, x0 = -80 + r.dir * away * vw * 1.35, x1 = vw + 80 + r.dir * away * vw * 1.35, y0 = y - 6 + r.dir * 7, y1 = y - 6 - r.dir * 7, z = S.toolsZ - D - away * 16 + out * (i % 3) * 1.6;
      const wx = x => (x - vw / 2) * u, wy = q => (vh / 2 - q) * u, { uA, uB, uSag } = r.line.uniforms;
      r.string.visible = on; uA.value.set(wx(x0), wy(y0), z); uB.value.set(wx(x1), wy(y1), z); uSag.value = sag * u;
      const mt = clamp((mx - x0) / (x1 - x0), 0, 1), ly = lerp(y0, y1, mt) + sag * 4 * mt * (1 - mt);
      if (set.live && calm && Math.abs(my - ly) < 14 && Math.abs(mvy) > 3) r.vs += mvy * 5;
      for (const g of r.tags) {
        g.mesh.visible = on; if (!on) continue;
        const s = (g.x + 80) / (vw + 160), b = 4 * s * (1 - s); g.sx = lerp(x0, x1, s); g.sy = lerp(y0, y1, s) + sag * b;
        const cy = g.sy + g.h * 0.6, hit = set.live && calm ? Math.exp(-(((mx - g.sx) / (g.w * 0.6 + 14)) ** 2) - ((my - cy) / (g.h * 0.75)) ** 2) : 0;
        g.va += (mvx * hit * 0.55 - g.a * 42 * dt - g.va * 1.7 * dt + (Math.sin(t * 1.5 + g.phase) * 1.5 * calm + r.dir * away * 26) * dt);
        g.vp += (-(Math.abs(mvx) + Math.abs(mvy)) * hit * 0.34 - g.p * 46 * dt - g.vp * 2 * dt - out * 40 * dt);
        const rest = Math.round(g.y / (Math.PI * 2)) * Math.PI * 2; g.vy += (mvx * hit * 0.16 - (g.y - rest) * 20 * dt - g.vy * 1.6 * dt); g.y += g.vy * dt;
        g.a += g.va * dt; g.p += g.vp * dt;
        g.mesh.position.set(wx(g.sx) + Math.sin(uTime(t) + s * 6) * 0.06 * b, wy(g.sy), z + 0.02);
        g.mesh.rotation.set(clamp(g.p, -1.5, 1.5), g.y, clamp(g.a, -1.4, 1.4) * 0.8);
        const q = g.mesh.material.uniforms; q.uSize.value.set(g.w * u, g.h * u); q.uBend.value = clamp(-g.vp * 0.05, -0.5, 0.5);
      }
    });
  });
  return <group key={width}>{set.rows.map((r, i) => <group key={i}><primitive object={r.string} />{r.tags.map((t, j) => <primitive key={j} object={t.mesh} />)}</group>)}</group>;
}
const uTime = t => t * 1.7;

/* ---------- About: kites that drop an unrolling scroll ---------- */

const scrollGeo = new THREE.PlaneGeometry(1, 1, 20, 110);
const scrollVert = `
uniform float uT, uOpen, uWind; uniform vec2 uSize; varying vec2 vUv; varying vec3 vW;
void main(){ vUv=uv; float L=(1.-uv.y)*uSize.y, U=uOpen*uSize.y, R=.17; vec3 p=vec3(position.x*uSize.x,0.,0.);
  float a=min(L,U)/uSize.y, wave=(sin(p.x*1.1+uT*1.9)*.09+sin(L*1.7-uT*2.6+p.x*.6)*.07)*a*uWind;
  if(L<=U){ p.y=-L; p.z=wave; } else { float th=(L-U)/R, r=R*max(.35,1.-.018*th); p.y=-U-r*sin(th); p.z=wave+R-r*cos(th); }
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const scrollFrag = `
uniform sampler2D uMap; uniform vec3 uBack; varying vec2 vUv; varying vec3 vW;
void main(){ vec3 c=gl_FrontFacing?texture2D(uMap,vUv).rgb:uBack; vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(n.z<0.) n=-n;
  float l=.55+.47*max(dot(n,normalize(vec3(.3,.45,.85))),0.); gl_FragColor=vec4(c*l,1.);
  #include <colorspace_fragment>
}`;

function drawScroll([when, name, text], hue, w, phone) {
  const pad = phone ? 22 : w * 0.065, t1 = phone ? 36 : w * 0.092, t2 = phone ? 16.5 : Math.max(17, w * 0.036), t0 = phone ? 15.5 : Math.max(16, w * 0.031), body = `400 ${t2}px "Instrument Sans"`;
  ruler.font = body; const lines = []; let line = '';
  for (const word of text.split(' ')) { const next = line ? `${line} ${word}` : word; if (ruler.measureText(next).width > w - pad * 2 && line) { lines.push(line); line = word; } else line = next; } lines.push(line);
  const lh = t2 * 1.5, h = pad + t0 * 1.3 + t1 * 1.38 + lines.length * lh + pad * 1.15, [el, c] = canvas(w, h);
  c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.fillStyle = hue; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 12, w, 12);
  c.fillStyle = '#f2a31b'; for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, h - 12); c.lineTo(x + 12, h - 12); c.lineTo(x + 6, h - 3); c.fill(); }
  c.textBaseline = 'alphabetic'; let y = pad + t0;
  c.fillStyle = hue; c.font = `600 ${t0}px "Instrument Sans"`; c.fillText(when, pad, y); y += t1 * 1.02;
  c.fillStyle = INK; c.font = `400 ${t1}px Lalezar`; c.fillText(name, pad, y); y += t1 * 0.34 + t2;
  c.font = body; c.fillStyle = '#26393c'; for (const s of lines) { c.fillText(s, pad, y); y += lh; }
  return { map: toTexture(el), w, h };
}

const YEARS = ['2026', '2024', '2024', '2023', '2027'];
const KITE_COLORS = [['#c2154f', '#f2a31b', CREAM], ['#17539b', '#f2a31b', CREAM], ['#12745a', '#fff4dc', CREAM], ['#e2442b', '#f2a31b', CREAM], ['#8a4b12', '#f2a31b', CREAM]];

export function About({ width }) {
  const phone = width < 820;
  const list = useMemo(() => NOW.map((n, i) => {
    const s = drawScroll(n, HUES[i], phone ? width * 0.9 : clamp(width * 0.47, 380, 760), phone), k = makeKite({ colors: KITE_COLORS[i], pattern: '', size: 1, tail: 0.01, px: 1.4, year: YEARS[i] });
    k.tailMesh.visible = false;
    const mat = new THREE.ShaderMaterial({ vertexShader: scrollVert, fragmentShader: scrollFrag, side: THREE.DoubleSide, uniforms: { uT: shared.uT, uMap: { value: s.map }, uOpen: { value: 0 }, uWind: { value: S.reduced ? 0.15 : 1 }, uSize: { value: new THREE.Vector2(1, 1) }, uBack: { value: new THREE.Color(HUES[i]) } } });
    const paper = new THREE.Mesh(scrollGeo, mat); paper.frustumCulled = false;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7a4a22', roughness: 0.7 }));
    const caps = [-1, 1].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: '#f2a31b', roughness: 0.5 })));
    const ties = [-1, 1].map(() => { const m = new THREE.Mesh(lineGeo, makeLine(CREAM, 1.6)); m.frustumCulled = false; return m; });
    const hang = new THREE.Group(); hang.add(paper, rod, ...caps);
    return { ...s, k, mat, paper, rod, caps, ties, hang, sw: 0, vs: 0 };
  }), [width, phone]);
  useEffect(() => () => list.forEach(s => { s.map.dispose(); s.mat.dispose(); }), [list]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ size, clock }, dt) => {
    dt = Math.min(dt, 0.033); const vh = size.height, H = 2 * D * TAN, W = H * size.width / vh, u = H / vh, t = clock.elapsedTime, calm = S.reduced ? 0.15 : 1;
    list.forEach((s, i) => {
      const dz = S.z - (S.aboutZ - i * STATION), on = dz < 32 && dz > -11.5, grow = 1 - smoothstep(dz, 27, 32); s.hang.visible = s.k.group.visible = on; s.ties.forEach(m => (m.visible = on && grow > 0.9)); if (!on) return;
      const side = i % 2 ? -1 : 1, come = smoothstep(dz, 2, 22), go = smoothstep(-dz, 1, 9), open = (1 - smoothstep(dz, 2.5, 13)) * (1 - smoothstep(-dz, 2, 8));
      const fit = phone ? 1 : Math.min(1, (vh * 0.56) / s.h), w = s.w * u * fit, h = s.h * u * fit, ks = phone ? 0.92 : clamp(H * 0.135, 1, 1.45);
      const cx = S.stationX(i) + (phone ? 0 : W * 0.205), top = phone ? H * 0.01 : clamp(h - H * 0.44, H * 0.03, H * 0.12), bob = Math.sin(t * 0.9 + i) * 0.1 * calm, z = S.aboutZ - i * STATION - D;
      s.vs += (-s.sw * 26 - s.vs * 2.2 + Math.sin(t * 1.2 + i * 2) * 0.5 * calm + S.sxv * -0.5) * dt; s.sw += s.vs * dt;
      const kx = cx + Math.sin(t * 0.7 + i) * 0.22 * calm + come * side * 3, ky = top + bob + ks * 1.55 + 0.25 + come * 1.4 + go * 2;
      s.k.group.position.set(kx, ky, z - 0.35); s.k.group.scale.setScalar(Math.max(0.001, ks * grow)); s.hang.scale.setScalar(Math.max(0.001, grow)); s.k.group.rotation.set(-0.12, S.sx * 0.12 + come * side * Math.PI * 2 * (S.reduced ? 0 : 1), Math.sin(t * 0.8 + i * 3) * 0.06 * calm + come * 0.3);
      const hx = cx + come * side * 3.4, hy = top + bob; s.hang.position.set(hx, hy, z); s.hang.rotation.set(go * -0.5, S.sx * 0.08 - (phone ? 0 : 0.1) + come * side * 0.9, s.sw * 0.12 + come * side * 0.2);
      s.mat.uniforms.uSize.value.set(w, h); s.mat.uniforms.uOpen.value = 0.015 + open * 0.985; s.paper.position.z = 0.08;
      s.rod.scale.x = w + 0.36; s.caps[0].position.x = -(w / 2 + 0.2); s.caps[1].position.x = w / 2 + 0.2; s.hang.updateMatrixWorld();
      s.ties.forEach((m, j) => { v.set((j ? 1 : -1) * w * 0.42, 0, 0).applyMatrix4(s.hang.matrixWorld); const q = m.material.uniforms; q.uB.value.copy(v); q.uA.value.set(kx + (j ? 0.35 : -0.35) * ks, ky - ks * 0.9, z - 0.3); q.uSag.value = 0.04; });
    });
  });
  return <group key={width}>{list.map((s, i) => <group key={i}><primitive object={s.k.group} /><primitive object={s.hang} />{s.ties.map((m, j) => <primitive key={j} object={m} />)}</group>)}</group>;
}
