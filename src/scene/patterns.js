import * as THREE from 'three';
const R = 362; // half diagonal of a 512 square

const disc = (c, f, x, y, r) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.fill(); };
const tri = (c, a, b, d, e, f, g) => poly(c, [[a, b], [d, e], [f, g]]);

const shapes = {
  moon(c, [, b, w]) { c.fillStyle = b; tri(c, -R, 0, 0, R, 0, 150); tri(c, R, 0, 0, R, 0, 150); disc(c, w, 0, -30, 118); disc(c, c.base, 34, -54, 98); },
  chevron(c, [, b, w]) { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? w : b; const y = -150 + i * 110; poly(c, [[-R, y + 150], [0, y - 90], [R, y + 150], [R, y + 205], [0, y - 35], [-R, y + 205]]); } },
  eye(c, [, b, w]) { for (const s of [-1, 1]) { disc(c, b, s * 150, 0, 92); disc(c, w, s * 150, 0, 58); disc(c, '#1b2a2b', s * 150, 0, 26); } c.fillStyle = b; tri(c, -110, 252, 110, 252, 0, 120); },
  split(c, [, b, w]) { c.fillStyle = b; c.fillRect(0, -R, R, 2 * R); c.fillStyle = w; tri(c, -90, -272, 90, -272, 0, -110); disc(c, w, 0, 70, 66); },
  stripes(c, [, b, w]) { for (let i = -5; i < 5; i++) { c.fillStyle = i % 2 ? b : w; if (i % 4) c.fillRect(-R, i * 72, 2 * R, 36); } },
  check(c, [, b, w]) { c.rotate(Math.PI / 4); for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) if ((i + j) & 1) { c.fillStyle = (i ^ j) & 2 ? w : b; c.fillRect(i * 64, j * 64, 64, 64); } c.rotate(-Math.PI / 4); }
};
export const PATTERNS = Object.keys(shapes);

const painted = new Map(); // identical kites share one texture
export function kiteTexture(...args) {
  const key = JSON.stringify(args);
  if (!painted.has(key)) painted.set(key, paintKite(...args));
  return painted.get(key);
}

function paintKite(name, colors, urdu, year) {
  const el = document.createElement('canvas'); el.width = el.height = 512;
  const c = el.getContext('2d'); c.base = colors[0];
  c.fillStyle = colors[0]; c.fillRect(0, 0, 512, 512);
  c.save(); c.translate(256, 256); c.rotate(Math.PI / 4); shapes[name]?.(c, colors);
  // bamboo: a straight spine and a bowed cross spar
  c.strokeStyle = 'rgba(70,38,14,.55)'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, -R); c.lineTo(0, R); c.stroke();
  c.lineWidth = 6; c.beginPath(); c.moveTo(-R, 0); c.quadraticCurveTo(0, -330, R, 0); c.stroke();
  if (urdu) {
    c.fillStyle = colors[1]; tri(c, -R, 0, -190, -172, -190, 172); tri(c, R, 0, 190, -172, 190, 172);
    c.fillStyle = colors[2]; c.font = '600 84px "Noto Nastaliq Urdu"'; c.textAlign = 'center'; c.direction = 'rtl';
    urdu.forEach((w, i) => c.fillText(w, 0, -4 + i * 128));
  }
  if (year) {
    c.fillStyle = colors[1]; tri(c, -R, 0, -215, -147, -215, 147); tri(c, R, 0, 215, -147, 215, 147);
    c.fillStyle = colors[2]; c.font = '400 172px Lalezar'; c.textAlign = 'center'; c.fillText(year, 0, 74);
  }
  c.restore();
  c.strokeStyle = 'rgba(255,244,220,.75)'; c.lineWidth = 10; c.strokeRect(3, 3, 506, 506);
  c.globalAlpha = 0.05; for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 22, 1); }
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
