import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { S } from './scene/store';

const LINKS = [['work', 'Work'], ['tools', 'Tools'], ['about', 'About'], ['contact', 'Contact']];
const N = 44; // points along the string

// The top bar is a taut kite string: it can be plucked, and the links hang from it as paper pennants.
export default function NavString() {
  const root = useRef(), path = useRef(), runner = useRef(), flags = useRef([]);
  const [here, setHere] = useState('');

  useEffect(() => {
    const y = new Float32Array(N), v = new Float32Array(N), load = new Float32Array(N);
    const swing = LINKS.map((_, i) => ({ a: 0.5 - i * 0.2, va: 0, p: 0, vp: 0 }));
    const m = { x: -1, y: -1, vx: 0, vy: 0, t: 0 };
    let width = 0, x0 = 0, step = 1, spots = [], tops = [], lastY = scrollY, gust = 0, now = '', prog = 0, acc = 0, half = 0, max = 0;

    const layout = () => {
      width = innerWidth; x0 = root.current.querySelector('.home').offsetLeft + 26; step = (width + 12 - x0) / (N - 1);
      load.fill(0); half = flags.current[0].offsetWidth / 2; max = document.documentElement.scrollHeight - innerHeight; spots = flags.current.map(f => f.offsetParent.offsetLeft + f.offsetLeft + f.offsetWidth / 2);
      for (const x of spots) load[Math.round((x - x0) / step)] = 0.16;
      tops = LINKS.map(([id]) => document.getElementById(id).getBoundingClientRect().top + scrollY);
    };
    const at = x => { const k = Math.min(N - 1.001, Math.max(0, (x - x0) / step)), i = Math.floor(k); return y[i] + (y[i + 1] - y[i]) * (k - i); };
    const solve = () => {
      for (let i = 1; i < N - 1; i++) v[i] = (v[i] + (y[i - 1] - 2 * y[i] + y[i + 1]) * 0.42 + 0.018 + load[i]) * 0.985;
      for (let i = 1; i < N - 1; i++) y[i] += v[i];
    };
    const draw = () => {
      let d = `M${x0} ${20 + y[0]}`; for (let i = 1; i < N; i++) d += `L${(x0 + i * step).toFixed(1)} ${(20 + y[i]).toFixed(2)}`;
      path.current.setAttribute('d', d);
      flags.current.forEach((f, i) => { const s = swing[i]; f.style.transform = `translate3d(0,${(20 + at(spots[i])).toFixed(2)}px,0) rotateZ(${s.a.toFixed(3)}rad) rotateX(${s.p.toFixed(3)}rad)`; });
      const end = (spots[0] ?? width) - half - 22, rx = x0 + 42 + (end - x0 - 42) * prog;
      const slope = (at(rx + 14) - at(rx - 14)) / 28;
      runner.current.style.transform = `translate3d(${rx.toFixed(1)}px,${(20 + at(rx)).toFixed(2)}px,0) rotate(${(slope + gust * 0.5).toFixed(3)}rad)`;
    };
    const tick = (_, ms) => {
      const sy = scrollY;
      gust += ((sy - lastY) / Math.max(ms, 1) * 0.12 - gust) * 0.12; gust = Math.max(-1, Math.min(1, gust)); lastY = sy; prog = max > 0 ? Math.min(1, sy / max) : 0;
      const i = tops.findLastIndex(t => sy >= t - innerHeight * 0.4), id = i < 0 ? '' : LINKS[i][0]; if (id !== now) setHere((now = id));
      if (!S.reduced) for (acc = Math.min(acc + ms, 50); acc > 8; acc -= 8) {
        const t = performance.now() / 1000;
        solve();
        swing.forEach((s, j) => {
          s.va += (-s.a * 46 + Math.sin(t * 1.7 + j * 1.1) * 1.8 - s.va * 2.2 + gust * (j % 2 ? 9 : -9)) * 0.008; s.a += s.va * 0.008;
          s.vp += ((Math.abs(gust) * 0.9 - s.p) * 60 - s.vp * 4) * 0.008; s.p += s.vp * 0.008;
        });
      }
      draw();
    };
    const move = e => {
      const t = performance.now(), dt = Math.max(4, t - m.t), vx = (e.clientX - m.x) / dt, vy = (e.clientY - m.y) / dt, fresh = t - m.t < 100; Object.assign(m, { x: e.clientX, y: e.clientY, t });
      if (!fresh || S.reduced || e.clientY > 110) return;
      const line = 20 + at(e.clientX), k = Math.round((e.clientX - x0) / step);
      if (Math.abs(e.clientY - line) < 26) for (let i = -3; i <= 3; i++) if (k + i > 0 && k + i < N - 1) v[k + i] += Math.max(-3, Math.min(3, vy)) * (1 - Math.abs(i) / 4) * 1.1;
      spots.forEach((x, i) => { if (Math.abs(x - e.clientX) < 46) swing[i].va += Math.max(-4, Math.min(4, -vx)) * 1.1; });
    };
    layout(); for (let i = 0; i < 3000; i++) solve(); v.fill(0); draw();
    const ro = new ResizeObserver(layout); ro.observe(document.body);
    gsap.ticker.add(tick); addEventListener('pointermove', move, { passive: true });
    return () => { ro.disconnect(); gsap.ticker.remove(tick); removeEventListener('pointermove', move); };
  }, []);

  return (
    <header className="nav" ref={root}>
      <svg className="nav-line" aria-hidden="true"><path ref={path} /></svg>
      <a className="home" href="#top" aria-label="Abdullah Asghar, back to top">
        <svg viewBox="0 0 48 62" aria-hidden="true"><path fill="#c2154f" d="M24 1 47 24 24 47 1 24z" /><path fill="#f2a31b" d="M1 24 12 13v22zM47 24 36 13v22zM24 45l6 10H18z" /><path className="spar" d="M24 1v46M4 23q20-22 40 0" /></svg>
      </a>
      <span className="runner" ref={runner} aria-hidden="true"><svg viewBox="0 0 24 34"><path fill="#fff4dc" d="M12 0 24 12 12 24 0 12z" /><path fill="#c2154f" d="M12 0v24L0 12zM12 23l4 8H8z" /></svg></span>
      <nav aria-label="Main">
        {LINKS.map(([id, label], i) => (
          <a key={id} href={`#${id}`} ref={el => { flags.current[i] = el; }} className={`flag f${i}`} aria-current={here === id ? 'location' : undefined}>
            <span className="cloth"><span className="face">{label}</span><span className="face back" aria-hidden="true">{label}</span></span>
          </a>
        ))}
      </nav>
    </header>
  );
}
