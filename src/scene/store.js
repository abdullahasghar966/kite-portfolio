// One mutable object shared by the DOM and the 3D scene, so scrolling never re-renders React.
export const D = 12;            // camera distance to a focused project
export const GAP = 36;          // world distance between projects
export const KITES = 12;        // kites you can cut in the last section
export const STATION = 26;     // world distance between the kites in About
export const projectZ = i => -44 - i * GAP;
export const sway = i => (i % 2 ? -5 : 5);

export const S = {
  y: 0, z: 14, x: 0, tz: 14, tx: 0, tod: 0, ttod: 0, focus: -1, tfocus: -1, final: 0, endZ: -400,
  px: 0, py: 0, speed: 0, keys: [], cut: 0, reduced: false, storm: 0, hover: -1, active: 0, stormZ: -300, toolsZ: -400, toolsP: 0, tools0: 0, tools1: 1, aboutZ: -440, pan: 0, sxv: 0, stationX: i => (innerWidth < 820 ? 0 : i % 2 ? -3 : 3)
};

const subs = new Set();
export const subscribe = fn => (subs.add(fn), () => subs.delete(fn));
export const getCut = () => S.cut;
export const setCut = n => { S.cut = n; subs.forEach(f => f()); };
export const getActive = () => S.active;
export const setActive = n => { if (n !== S.active) { S.active = n; subs.forEach(f => f()); } };
export const game = { cutNext: () => {}, reset: () => {} };

// Turn page layout into camera stops: [scrollY, z, x, timeOfDay, focus, final].
export function measure(count, stations) {
  const vh = innerHeight, k = [[0, 14, 0, 0, -1, 0]];
  const box = id => { const r = document.getElementById(id).getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; };
  for (let i = 0; i < count; i++) {
    const b = box(`project-${i}`), z = projectZ(i) + D, t = 0.06 + i * 0.075;
    k.push([b.top, z + 0.9, sway(i), t, i, 0], [b.top + Math.max(1, b.h - vh), z - 0.5, sway(i), t + 0.03, i, 0]);
  }
  const end = projectZ(count - 1);
  // the whirlwind: the camera waits in front of it while scrolling turns it
  const m = box('more'); S.stormZ = end - 16; S.storm0 = m.top; S.storm1 = m.top + m.h - vh;
  k.push([m.top, S.stormZ, 0, 0.66, count, 0], [S.storm1, S.stormZ, 0, 0.72, count, 0]);
  const t = box('tools'); S.toolsZ = end - 60; S.tools0 = t.top; S.tools1 = t.top + t.h - vh;
  k.push([t.top, S.toolsZ, 0, 0.77, count, 0], [S.tools1, S.toolsZ, 0, 0.8, count, 0]);
  // each kite in About gets a pause, then the camera flies on to the next
  const a = box('about'), seg = (a.h - vh) / (stations - 0.4); S.aboutZ = S.toolsZ - 34;
  for (let i = 0; i < stations; i++) { const z = S.aboutZ - i * STATION, x = S.stationX(i), d = 0.83 + i * 0.022; k.push([a.top + i * seg, z + 0.5, x, d, count, 0], [a.top + (i + 0.6) * seg, z - 0.4, x, d + 0.01, count, 0]); }
  S.endZ = S.aboutZ - (stations - 1) * STATION - 34;
  k.push([document.documentElement.scrollHeight - vh, S.endZ, 0, 1, count, 1]);
  for (let i = 1; i < k.length; i++) k[i][0] = Math.max(k[i][0], k[i - 1][0] + 1);
  S.keys = k;
  sample(scrollY);
}

export function sample(y) {
  const k = S.keys; if (!k.length) return;
  let i = 0; while (i < k.length - 2 && y > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1];
  const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  const e = Math.abs(b[1] - a[1]) > 8 ? t * t * (3 - 2 * t) : t;
  const m = n => a[n] + (b[n] - a[n]) * e;
  S.y = y; S.tz = m(1); S.tx = m(2); S.ttod = m(3); S.tfocus = m(4); S.final = m(5);
  if (S.hover >= 0 && Math.abs(y - S.hoverY) > innerHeight * 0.12) S.hover = -1;
  S.toolsP = Math.min(1, Math.max(0, (y - S.tools0) / Math.max(1, S.tools1 - S.tools0)));
  S.storm = Math.min(1, Math.max(0, (y - S.storm0) / (S.storm1 - S.storm0)));
}
