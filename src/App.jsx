import { Component, Suspense, lazy, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SplitText from './reactbits/SplitText';
import Magnet from './reactbits/Magnet';
import NavString from './NavString';
import { EMAIL, GITHUB, LINKEDIN, MORE, NOW, PROJECTS, TOOLS } from './content';
import { KITES, S, game, getActive, getCut, measure, sample, subscribe } from './scene/store';

gsap.registerPlugin(ScrollTrigger);
const hasWebGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const scene = hasWebGL ? import('./scene/Scene') : null; // starts now, not when React gets to it
const Scene = lazy(() => scene);
const out = { target: '_blank', rel: 'noreferrer' };

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
S.reduced = reduced;

export class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// The kites have words painted on them, so their fonts must be in before the first frame. Screenshots follow later.
const fonts = Promise.all([['600 84px "Noto Nastaliq Urdu"', '\u0639'], ['400 40px Lalezar'], ['400 20px "Instrument Sans"'], ['600 20px "Instrument Sans"']].map(f => document.fonts.load(...f))).catch(() => {});

function useWorld(on3D) {
  useEffect(() => {
    const lenis = reduced ? null : new Lenis({ lerp: 0.09, anchors: true });
    const tick = t => lenis.raf(t * 1000);
    if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }
    const layout = () => measure(PROJECTS.length, NOW.length), scroll = () => sample(scrollY);
    const move = e => { const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - (e.clientY / innerHeight) * 2; S.speed = Math.min(0.3, S.speed + Math.hypot(x - S.px, y - S.py) * 0.5); S.px = x; S.py = y; };
    layout(); document.fonts.ready.then(layout);
    const ro = new ResizeObserver(layout); ro.observe(document.body);
    addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', layout); addEventListener('pointermove', move, { passive: true });
    return () => { lenis?.destroy(); gsap.ticker.remove(tick); ro.disconnect(); removeEventListener('scroll', scroll); removeEventListener('resize', layout); removeEventListener('pointermove', move); };
  }, [on3D]);
}

const Heading = ({ children, className = '' }) => (
  <SplitText tag="h2" text={children} className={className} textAlign="left" effect="flip" delay={28} duration={0.7} rootMargin="-40px" />
);

function Project({ p, i }) {
  return (
    <article id={`project-${i}`} className={`project ${i % 2 ? 'right' : 'left'}`} aria-labelledby={`t-${p.id}`}>
      <div className="project-pin">
        <div className="paper card" style={{ '--a': p.kite[0] === '#fff4dc' ? p.kite[1] : p.kite[0] }}>
          <img className="fallback-shot" src={`./shots/${p.id}.webp`} alt={p.alt} width="1280" height="800" loading="lazy" />
          <h3 id={`t-${p.id}`}>{p.name}</h3>
          <p>{p.text}</p>
          <p className="meta">{p.tools}</p>
          <div className="actions">
            <a className="btn" href={p.live} {...out}>{p.action}</a>
            <a className="link" href={p.code} {...out}>Read the code<span className="sr"> for {p.name}</span></a>
          </div>
        </div>
      </div>
    </article>
  );
}

function Storm() {
  const at = useSyncExternalStore(subscribe, getActive), p = MORE[at];
  const point = i => () => { S.hover = i; S.hoverY = scrollY; }; // stays picked until you scroll on
  return (
    <section id="more" className="more" aria-labelledby="more-title">
      <div className="storm">
        <div className="storm-copy">
          <h2 id="more-title">Also in the air</h2>
          <ul>
            {MORE.map((m, i) => (
              <li key={m.id} className={i === at ? 'on' : ''}>
                <a href={m.live} {...out} onPointerEnter={e => e.pointerType === 'mouse' && point(i)()} onFocus={e => e.target.matches(':focus-visible') && point(i)()} aria-describedby={`d-${m.id}`}>
                  <img className="fallback-shot" src={`./shots/${m.id}.webp`} alt="" width="1280" height="800" loading="lazy" />{m.name}</a>
                <p id={`d-${m.id}`}>{m.text}</p>
              </li>
            ))}
          </ul>
          <a className="btn hot" href={p.live} {...out}>Open {p.name}</a>
        </div>
        <a className="storm-hit" href={p.live} {...out} tabIndex={-1} aria-hidden="true" />
      </div>
    </section>
  );
}

function Score() {
  const cut = useSyncExternalStore(subscribe, getCut), done = cut === KITES;
  return (
    <div className="score paper">
      <p aria-live="polite">{done ? <><b lang="ur" dir="rtl">بو کاٹا</b> All {KITES} are down</> : cut ? `${cut} of ${KITES} cut` : `${KITES} rival kites are up. Swing your string across theirs, or tap one, to cut it loose`}</p>
      {done ? <button className="link" onClick={() => game.reset()}>Fly them again</button> : <button className="link" onClick={() => game.cutNext()}>Cut one for me</button>}
    </div>
  );
}

export default function App() {
  const [painted, setPainted] = useState(false);
  const [mode, setMode] = useState(hasWebGL ? 'loading' : 'flat');
  const ready = useCallback(() => setMode('world'), []), flat = useCallback(() => setMode('flat'), []);
  useEffect(() => { if (hasWebGL) fonts.then(() => setPainted(true)); }, [flat]);
  // The first paint is only one screen tall, so the browser can't restore a scroll position or find /#about. Do both here.
  useEffect(() => {
    const key = 'scroll', keep = () => sessionStorage.setItem(key, String(scrollY)), back = performance.getEntriesByType('navigation')[0]?.type !== 'navigate', y = Number(sessionStorage.getItem(key));
    history.scrollRestoration = 'manual';
    if (back && y) scrollTo(0, y); else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    addEventListener('pagehide', keep); return () => removeEventListener('pagehide', keep);
  }, []);
  useWorld(mode);

  return (
    <div className={`site ${mode}`}>
      <a className="skip" href="#work">Skip to work</a>
      <div className="stage" aria-hidden="true">
        {painted && mode !== 'flat' && <Guard onFail={flat}><Suspense fallback={null}><Scene onReady={ready} onFail={flat} /></Suspense></Guard>}
      </div>

      <NavString />

      <main>
        <section id="top" className="hero">
          <h1>Abdullah Asghar</h1>
          <div className="hero-copy">
            <p className="lead">I build games, tools and storefronts for the web, and most of them move</p>
            <p>Full-stack developer and computer science student in Islamabad.</p>
            <div className="actions"><Magnet padding={50} magnetStrength={3}><a className="btn hot" href="#work">See the work</a></Magnet><a className="link light" href="#contact">Get in touch</a></div>
          </div>
        </section>

        <section id="work" aria-labelledby="work-title"><h2 id="work-title" className="sr">Selected work</h2>{PROJECTS.map((p, i) => <Project key={p.id} p={p} i={i} />)}</section>

        <Storm />

        <section id="tools" className="tools">
          <div className="pin"><Heading>What I reach for</Heading>
            <dl className="words">{TOOLS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
        </section>

        <section id="about" className="about">
          <div className="pin"><Heading>What I’m doing now</Heading>
            <ol className="words">{NOW.map(([w, n, d]) => <li key={n}><span className="when">{w}</span><h3>{n}</h3><p>{d}</p></li>)}</ol></div>
        </section>

        <section id="contact" className="contact">
          <Score />
          <div className="contact-copy">
            <Heading>Got something to fly?</Heading>
            <p>I’m open to full-time roles, freelance work and collaborations.</p>
            <div className="actions">
              {EMAIL ? <Magnet padding={70} magnetStrength={3}><a className="btn hot" href={`mailto:${EMAIL}`}>{EMAIL}</a></Magnet> : <Magnet padding={70} magnetStrength={3}><a className="btn hot" href={LINKEDIN} {...out}>Message me on LinkedIn</a></Magnet>}
              {EMAIL && <a className="link light" href={LINKEDIN} {...out}>LinkedIn</a>}
              <a className="link light" href={GITHUB} {...out}>GitHub</a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
