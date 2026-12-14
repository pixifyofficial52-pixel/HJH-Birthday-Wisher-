/* ------------------------------------------------------------------
   app.js — React (UMD) + htm templates, Tailwind utility classes,
   Font Awesome icons, Three.js 3D (scene.js).  No build step.

   Flow:
   intro → hero → cake → env(letter) → secret → kiss → open(3 gifts)
         → lock(password) → memories → iloveyou → love(gif, light theme) → end
------------------------------------------------------------------- */
(function () {
  'use strict';

  if (!window.CONFIG) {
    const r = document.getElementById('root');
    if (r) r.innerHTML = '<div style="padding:24px;color:#fff;font:16px/1.5 sans-serif">config.js load nahi hui. Check karein ke <b>config.js</b> file index.html ke saath root folder mein upload hui hai.</div>';
    return;
  }
  const { useState, useEffect, useRef, useMemo } = React;
  const html = htm.bind(React.createElement);
  const S = window.Sound;
  const FX = window.FX;
  const Scene = window.Scene3D;

  /* =====================================================
     CONTENT  (all text lives in config.js)
  ===================================================== */
  /* every text / link / password lives in config.js — edit that file, not this one */
  const CFG = window.CONFIG;
  const SET = CFG.settings;
  const TX = CFG.text;
  const PHOTO_MAX = SET.photoMax;
  const KEEP_TEXT_EMOJI = SET.keepEmoji;
  const PASSWORD = String(SET.password);
  const G = CFG.gifs;
  const LETTER = TX.letter.paragraphs;
  const NOTE = TX.letter.note;
  const CAPTIONS = TX.gifts.captions;

  const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));

  /* colour ramps for Boldonse titles */
  const WHITE = ['#ffffff', '#ffe9d6'];
  const GOLD = ['#fff1c9', '#f5c26b', '#ffb199'];
  const ROSEGOLD = ['#ffd1dc', '#ff8fb3', '#f5c26b'];

  /* =====================================================
     HELPERS
  ===================================================== */
  const cx = (...a) => a.filter(Boolean).join(' ');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}️‍]+/gu;
  const tx = (s) => (KEEP_TEXT_EMOJI ? s : s.replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim());

  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const graphemes = (s) => (seg ? Array.from(seg.segment(s), (x) => x.segment) : Array.from(s));

  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function lerpStops(stops, t) {
    const n = stops.length - 1;
    const x = Math.min(n - 1e-6, Math.max(0, t * n));
    const i = Math.floor(x), f = x - i;
    const a = hex(stops[i]), b = hex(stops[i + 1]);
    return 'rgb(' + [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * f)).join(',') + ')';
  }

  function useTimers() {
    const ref = useRef([]);
    useEffect(() => () => ref.current.forEach(clearTimeout), []);
    return (fn, ms) => { ref.current.push(setTimeout(fn, ms)); };
  }

  /* Boldonse is very wide — shrink a title if any word is wider than its box */
  function useFit(ref, dep) {
    useEffect(() => {
      const el = ref.current;
      if (!el) return undefined;
      const fit = () => {
        el.style.fontSize = '';
        const box = Math.min(el.parentElement.clientWidth, window.innerWidth) - 24;
        let widest = 0;
        el.querySelectorAll('.tw').forEach((w) => { widest = Math.max(widest, w.offsetWidth); });
        if (widest > box && widest > 0) {
          el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * (box / widest) + 'px';
        }
      };
      fit();
      if (document.fonts) {
        if (document.fonts.ready) document.fonts.ready.then(fit);
        document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', fit);
      }
      window.addEventListener('resize', fit);
      return () => {
        window.removeEventListener('resize', fit);
        document.fonts && document.fonts.removeEventListener && document.fonts.removeEventListener('loadingdone', fit);
      };
    }, [dep]);
  }

  function probePhotos() {
    const exts = ['png', 'jpg', 'jpeg', 'webp'];
    const one = (i) => new Promise((resolve) => {
      let k = 0;
      const next = () => {
        if (k >= exts.length) return resolve(null);
        const src = 'media/' + i + '.' + exts[k++];
        const im = new Image();
        im.onload = () => (im.naturalWidth > 0 ? resolve({ src, w: im.naturalWidth, h: im.naturalHeight }) : next());
        im.onerror = next;
        im.src = src;
      };
      next();
    });
    return Promise.all(Array.from({ length: PHOTO_MAX }, (_, i) => one(i + 1))).then((r) => r.filter(Boolean));
  }

  /* read the real length of a GIF so the screen can move on when it has played once */
  function gifDuration(url) {
    return fetch(url, { mode: 'cors' }).then((r) => r.arrayBuffer()).then((buf) => {
      const b = new Uint8Array(buf);
      if (b[0] !== 0x47) return 0;
      let ms = 0;
      for (let i = 0; i < b.length - 8; i++) {
        if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 0x04) ms += ((b[i + 4] | (b[i + 5] << 8)) * 10) || 100;
      }
      return ms;
    }).catch(() => 0);
  }

  /* =====================================================
     SMALL COMPONENTS
  ===================================================== */
  function I({ n, cls = '' }) {
    return html`<i className=${cx(n, cls)} aria-hidden="true"></i>`;
  }

  function Gif({ src, cls = '', alt = '', onLoad }) {
    return html`<img className=${cx('gif', cls)} src=${src} alt=${alt} draggable="false" referrerPolicy="no-referrer" decoding="async"
      onLoad=${onLoad} onError=${(e) => { e.target.style.visibility = 'hidden'; }} />`;
  }

  function Btn({ children, onClick, icon = 'fa-solid fa-arrow-right', variant = 'primary', className = '' }) {
    return html`<button type="button" className=${cx('btn', 'btn-' + variant, className)} onClick=${onClick}>
      <span>${children}</span><${I} n=${icon} />
    </button>`;
  }

  function TapHint({ children = TX.tapContinue, onClick }) {
    return html`<button type="button" className="tap-hint" onClick=${onClick}><${I} n="fa-solid fa-hand-pointer" /><span>${children}</span></button>`;
  }

  function Title({ text, size = 'lg', stops = WHITE, start = 0.15, step = 0.045, className = '' }) {
    const ref = useRef(null);
    useFit(ref, text);
    const total = Math.max(1, text.replace(/\s/g, '').length - 1);
    let n = 0;
    return html`<h1 ref=${ref} className=${cx('title', 't-' + size, className)}>
      ${text.split(' ').map((w, wi) => html`<span className="tw" key=${wi}>
        ${graphemes(w).map((ch, ci) => {
          const i = n++;
          return html`<span key=${ci} className="tl" style=${{
            color: lerpStops(stops, i / total),
            animationDelay: (start + i * step) + 's, ' + (start + 1.2 + i * 0.07) + 's'
          }}>${ch}</span>`;
        })}
      </span>`)}
    </h1>`;
  }

  /* "cute 3D" Fredoka text — three looks: 1 candy-pink, 2 bubble-lavender, 3 sweet gradient */
  function Cute({ text, fx = 1, size = 'lg', delay = 0.2, step = 0.05, className = '' }) {
    let n = 0;
    return html`<div className=${cx('cute', 'cute-' + size, 'fx' + fx, className)}>
      ${text.split(' ').map((w, wi) => html`<span className="cw" key=${wi}>
        ${graphemes(w).map((ch, ci) => {
          const i = n++;
          const em = /\p{Extended_Pictographic}/u.test(ch);
          return html`<span key=${ci} className=${cx('cl', em && 'em')} style=${{ animationDelay: (i * 0.11) + 's, ' + (delay + i * step) + 's' }}>${ch}</span>`;
        })}
      </span>`)}
    </div>`;
  }

  function Screen({ children, leaving, exit = 'fade', cls = '', onClick }) {
    return html`<section onClick=${onClick} className=${cx('screen', leaving ? 'leave-' + exit : 'enter', cls)}>${children}</section>`;
  }

  /* animated aurora + WebGL backdrop that lives behind every screen */
  /* Error guard: a crash in one part (e.g. 3D) can never blank the whole site */
  class Guard extends React.Component {
    constructor(p) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(err) { return { err: err }; }
    componentDidCatch(err) { if (window.console) console.error(err); }
    render() { return this.state.err ? (this.props.fallback ? this.props.fallback(this.state.err) : null) : this.props.children; }
  }

  function Backdrop() {
    const cv = useRef(null);
    useEffect(() => { try { Scene.init(cv.current); } catch (e) { if (window.console) console.warn('3D background skipped:', e); } }, []);
    return html`<div className="backdrop" aria-hidden="true">
      <div className="aurora"><i className="a1"></i><i className="a2"></i><i className="a3"></i><i className="a4"></i></div>
      <div className="soft"><i className="s1"></i><i className="s2"></i><i className="s3"></i><i className="s4"></i></div>
      <canvas ref=${cv} className="gl"></canvas>
      <div className="grain"></div>
      <div className="vignette"></div>
    </div>`;
  }

  /* =====================================================
     1. CINEMATIC INTRO — black → opens → date → 1 2 3
  ===================================================== */
  function Reel({ items, index, h, dur, go }) {
    return html`<div className="reel-win" style=${{ height: h * 3 + 'em' }}>
      <div className="reel-track" style=${{
        transform: 'translateY(' + (-(go ? index : 0) * h + h) + 'em)',
        transition: go ? 'transform ' + dur + 's cubic-bezier(.12,.8,.2,1)' : 'none'
      }}>
        ${items.map((t, i) => html`<div key=${i} className="reel-item" style=${{ height: h + 'em', lineHeight: h + 'em' }}>${t}</div>`)}
      </div>
    </div>`;
  }

  function Intro({ onNext, leaving, exit }) {
    const [stage, setStage] = useState('gate');   // gate opening date landed out count flash
    const [num, setNum] = useState(0);
    const [go, setGo] = useState(false);
    const T = useTimers();
    const started = useRef(false);
    const MC = 4, DC = 3;
    const months = useMemo(() => Array.from({ length: 12 * (MC + 1) }, (_, i) => MONTHS[i % 12]), []);
    const days = useMemo(() => Array.from({ length: 31 * (DC + 1) }, (_, i) => DAYS[i % 31]), []);

    const begin = () => {
      if (started.current) return;
      started.current = true;
      S.unlock(); S.music.start(); S.boom(); S.riser(2.8);
      setStage('opening');
      const open = 1900;
      T(() => setStage('date'), open);
      T(() => setGo(true), open + 500);
      let t = open + 500, gap = 70;
      while (t < open + 500 + 3700) { T(() => S.tick(), t); t += gap; gap *= 1.06; }
      const land = open + 500 + 4300;
      T(() => {
        setStage('landed');
        S.chime(); S.sparkle();
        FX.burst(window.innerWidth / 2, window.innerHeight / 2, 80);
      }, land);
      T(() => { setStage('out'); S.whoosh(); }, land + 1500);
      const c0 = land + 2300;
      T(() => { setStage('count'); Scene.setMode('calm'); }, c0);
      [0, 1, 2].forEach((k) => T(() => { setNum(k + 1); S.count(k); }, c0 + k * 1000));
      T(() => {
        setStage('flash'); setNum(0);
        S.boom(); S.fanfare();
        FX.burst(window.innerWidth / 2, window.innerHeight / 2, 120);
        FX.fw.finale(7, 2600, true);
        FX.fw.start(3200, 5600, false);
        Scene.setMode('hero');
      }, c0 + 3000);
      T(() => onNext(), c0 + 3500);
    };

    const dateShown = ['date', 'landed'].includes(stage);
    const cine = ['date', 'landed', 'out', 'count'].includes(stage);
    return html`<${Screen} leaving=${leaving} exit=${exit} cls=${cx('intro', stage !== 'gate' && 'opening')}>
      <div className="gate-bar top"></div>
      <div className="gate-bar bottom"></div>
      <div className="beam"></div>
      <div className="gate-ui" onClick=${begin}>
        <div className="gate-glow"></div>
        <div className="gate-title">
          <${Cute} text=${TX.gate.line1} fx=${1} size="xl" delay=${0.3} />
          <${Cute} text=${TX.gate.line2} fx=${1} size="md" delay=${1.1} />
        </div>
        <button type="button" className="start-btn">
          <i className="start-ring"></i><i className="start-ring r2"></i>
          <${I} n="fa-solid fa-heart" cls="start-heart" /><span>${TX.gate.button}</span>
        </button>
      </div>
      <div className=${cx('cine top', cine && 'show')}></div>
      <div className=${cx('cine bottom', cine && 'show')}></div>
      ${['gate', 'opening', 'date', 'landed', 'out'].includes(stage) && html`
        <div className=${cx('date-wrap', dateShown && 'in', stage === 'landed' && 'landed', stage === 'out' && 'out')}>
          <div className="date-day"><${Reel} items=${days} index=${31 * DC + (SET.date.day - 1)} h=${1.25} dur=${3.9} go=${go} /></div>
          <div className="date-line"></div>
          <div className="date-month"><${Reel} items=${months} index=${(SET.date.month - 1) + 12 * MC} h=${1.7} dur=${3.5} go=${go} /></div>
        </div>`}
      ${stage === 'count' && num > 0 && html`
        <div key=${num} style=${{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3 }}>
          <div className="count-ring"></div>
          <div className="count-num">${num}</div>
        </div>`}
      <div className=${cx('flash', stage === 'flash' && 'go')}></div>
    <//>`;
  }

  /* =====================================================
     2. HERO — Happy Birthday
  ===================================================== */
  function Hero({ onNext, leaving, exit }) {
    const T = useTimers();
    useEffect(() => {
      T(() => FX.burst(window.innerWidth / 2, window.innerHeight * 0.36, 90), 500);
      T(() => S.sparkle(), 1500);
    }, []);
    return html`<${Screen} leaving=${leaving} exit=${exit}>
      <div className="rays"></div>
      <div className="relative z-[3] flex w-full max-w-xl flex-col items-center gap-5">
        <div className="eyebrow">${TX.hero.eyebrow}</div>
        <div className="flex flex-col items-center">
          <${Title} text=${TX.hero.title1} size="xl" stops=${WHITE} start=${0.3} />
          <${Title} text=${TX.hero.title2} size="xxl" stops=${GOLD} start=${1.0} />
        </div>
        <div className="relative mt-2 flex items-center justify-center">
          <div className="glow-disc"></div>
          <${Gif} src=${G.hero} cls="float w-36 sm:w-44" />
        </div>
      </div>
      <${Btn} className="hero-btn mt-9" icon="fa-solid fa-arrow-right" onClick=${() => { S.pop2(); S.whoosh(); onNext(); }}>${TX.hero.button}<//>
    <//>`;
  }

  /* =====================================================
     3. CAKE — tap the knife, cut it, the screen flies up
  ===================================================== */
  function wave(x0, x1, y, count, amp) {
    const sw = (x1 - x0) / count;
    let d = 'M' + x0 + ',' + (y - 16) + ' L' + x1 + ',' + (y - 16) + ' L' + x1 + ',' + y;
    for (let k = 0; k < count; k++) {
      const xr = x1 - k * sw;
      const a = k % 2 ? amp * 0.45 : amp;
      d += ' Q' + (xr - sw / 2) + ',' + (y + a * 2) + ' ' + (xr - sw) + ',' + y;
    }
    return d + ' Z';
  }

  function CakeArt() {
    const candles = [118, 160, 202];
    const pearls = [];
    for (let x = 50; x <= 270; x += 16) pearls.push(x);
    return html`<g>
      <rect x="36" y="170" width="248" height="98" rx="16" fill="url(#gT1)" />
      <path d=${wave(36, 284, 192, 9, 12)} fill="url(#gCream)" />
      <rect x="36" y="254" width="248" height="14" rx="4" fill="url(#gGold)" />
      ${pearls.map((x, i) => html`<circle key=${'p' + i} cx=${x} cy="247" r="3.2" fill="#fff6dc" opacity=".95" />`)}
      <text x="160" y="233" textAnchor="middle" fontFamily="Boldonse, Fredoka, sans-serif" fontSize="15" letterSpacing="3" fill="#fff8e6" stroke="#a8722a" strokeWidth=".5" paintOrder="stroke">${TX.cake.cakeName}</text>

      <rect x="76" y="104" width="168" height="72" rx="14" fill="url(#gT2)" />
      <path d=${wave(76, 244, 122, 7, 10)} fill="#fff" />
      <rect x="76" y="158" width="168" height="8" fill="url(#gGold)" />

      ${candles.map((cx0, i) => html`<g key=${'c' + i}>
        <rect x=${cx0 - 4} y="68" width="8" height="38" rx="3" fill="url(#gCandle)" />
        <rect x=${cx0 - 4} y="79" width="8" height="3" fill="#f1c15f" />
        <rect x=${cx0 - 4} y="91" width="8" height="3" fill="#f1c15f" />
        <circle cx=${cx0} cy="56" r="20" fill="url(#gGlow)" />
        <g className="flame" style=${{ animationDelay: i * 0.06 + 's' }}>
          <path d=${'M' + cx0 + ',42 C' + (cx0 + 7) + ',51 ' + (cx0 + 6) + ',60 ' + cx0 + ',63 C' + (cx0 - 6) + ',60 ' + (cx0 - 7) + ',51 ' + cx0 + ',42 Z'} fill="url(#gFlame)" />
          <ellipse cx=${cx0} cy="58" rx="2.3" ry="4.6" fill="#fff8d6" />
        </g>
      </g>`)}
    </g>`;
  }

  function Cake({ onNext, leaving, exit }) {
    const [phase, setPhase] = useState('idle');     // idle | cutting | cut
    const [pos, setPos] = useState({ fx: 0.89, fy: -0.04 });   // knife position as a fraction of the cake box
    const [touched, setTouched] = useState(false);
    const [cutX, setCutX] = useState(160);
    const wrapRef = useRef(null);
    const g = useRef({ down: false });
    const T = useTimers();

    const cut = () => {
      if (phase !== 'idle') return;
      setCutX(clamp(pos.fx * 320, 80, 240));       // where the blade goes through the cake
      setPhase('cutting');
      S.whoosh();
      T(() => S.cut(), 950);
      T(() => {
        setPhase('cut');
        S.bday(); S.chime();
        FX.burst(window.innerWidth / 2, window.innerHeight * 0.5, 120);
        FX.shower(2800);
        FX.fw.finale(9, 3400, true);
      }, 1500);
      T(() => { S.whoosh(); onNext(); }, 5600);
    };

    const onDown = (e) => {
      if (phase !== 'idle' || !wrapRef.current) return;
      e.preventDefault();
      const r = wrapRef.current.getBoundingClientRect();
      g.current = { down: true, x0: e.clientX, y0: e.clientY, fx0: pos.fx, fy0: pos.fy, moved: 0, w: r.width, h: r.height };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      setTouched(true);
      S.pop();
    };
    const onMove = (e) => {
      const s = g.current;
      if (!s.down) return;
      const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
      s.moved = Math.max(s.moved, Math.hypot(dx, dy));
      setPos({ fx: clamp(s.fx0 + dx / s.w, 0.1, 0.94), fy: clamp(s.fy0 + dy / s.h, -0.42, 0.5) });
    };
    const onUp = () => {
      const s = g.current;
      if (!s.down) return;
      s.down = false;
      if (s.moved < 8) cut();                       // a tap (not a drag) cuts the cake right there
    };

    const done = phase === 'cut';
    const wrapCls = cx('cake-wrap', done && 'cut', phase === 'cutting' && 'cutting');
    const knifeCls = cx('knife', !touched && 'idle', phase === 'cutting' && 'cutting', done && 'gone');
    const pct = (v) => (v * 100) + '%';
    const knifeStyle = {
      left: pct(pos.fx), top: pct(pos.fy),
      '--sx': pct(pos.fx), '--sy': pct(pos.fy), '--kx': pct(cutX / 320)
    };
    const half = { transformOrigin: cutX + 'px 270px' };

    return html`<${Screen} leaving=${leaving} exit="fly">
      <div className="mb-6 min-h-[5.5rem] flex items-center">
        <${Title} key=${done ? 'b' : 'a'} text=${done ? TX.cake.doneTitle : TX.cake.askTitle} size="md" stops=${done ? GOLD : ROSEGOLD} start=${0.2} step=${0.04} />
      </div>
      <div ref=${wrapRef} className=${wrapCls}>
        <svg className="cake-svg" viewBox="0 0 320 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="gT1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbbdd0" /><stop offset="1" stopColor="#dd6a8c" /></linearGradient>
            <linearGradient id="gT2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4ea" /><stop offset="1" stopColor="#f3cdbd" /></linearGradient>
            <linearGradient id="gCream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbf6" /><stop offset="1" stopColor="#f8e3d8" /></linearGradient>
            <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1bd" /><stop offset=".5" stopColor="#f1c15f" /><stop offset="1" stopColor="#b9852c" /></linearGradient>
            <linearGradient id="gCandle" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f3e6d6" /><stop offset=".5" stopColor="#fff" /><stop offset="1" stopColor="#e6d3be" /></linearGradient>
            <radialGradient id="gFlame" cx="50%" cy="70%" r="60%"><stop offset="0" stopColor="#fff4b0" /><stop offset=".55" stopColor="#ffb02e" /><stop offset="1" stopColor="#ff6a2a" /></radialGradient>
            <radialGradient id="gGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffd28a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd28a" stopOpacity="0" /></radialGradient>
            <linearGradient id="gPlate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d7cbe4" /></linearGradient>
            <clipPath id="clipL"><rect x="-20" y="0" width=${cutX + 20.6} height="300" /></clipPath>
            <clipPath id="clipR"><rect x=${cutX - 0.6} y="0" width="340" height="300" /></clipPath>
          </defs>
          <ellipse cx="160" cy="276" rx="150" ry="16" fill="#000" opacity=".25" />
          <ellipse cx="160" cy="270" rx="148" ry="16" fill="url(#gPlate)" />
          <ellipse cx="160" cy="268" rx="132" ry="11" fill="#f4edf9" opacity=".9" />
          <g>
            <rect x="40" y="170" width="240" height="98" fill="#fde6c8" />
            <rect x="40" y="204" width="240" height="6" fill="#e6809f" />
            <rect x="40" y="236" width="240" height="6" fill="#e6809f" />
            <rect x="80" y="104" width="160" height="70" fill="#fdebd6" />
            <rect x="80" y="136" width="160" height="5" fill="#e6809f" />
          </g>
          <g className="half l" style=${half}><g clipPath="url(#clipL)"><${CakeArt} /></g></g>
          <g className="half r" style=${half}><g clipPath="url(#clipR)"><${CakeArt} /></g></g>
        </svg>
        ${phase === 'idle' && html`<div className="guide" style=${{ left: pct(pos.fx) }}></div>`}
        <div className="slice" style=${{ left: pct(cutX / 320) }}></div>
        <button className=${knifeCls} style=${knifeStyle} aria-label=${TX.cake.knifeAria}
          onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp}>
          <span className="knife-tag"><${I} n="fa-solid fa-hand-pointer" />${TX.cake.knifeTag}</span>
          <svg viewBox="0 0 60 232" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="gBlade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f6f8fc" /><stop offset=".5" stopColor="#c6cedb" /><stop offset="1" stopColor="#8d98aa" /></linearGradient>
              <linearGradient id="gHandle" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4a2160" /><stop offset="1" stopColor="#1f0b2e" /></linearGradient>
            </defs>
            <rect x="17" y="0" width="26" height="72" rx="12" fill="url(#gHandle)" />
            <circle cx="30" cy="16" r="3" fill="#f5c26b" /><circle cx="30" cy="36" r="3" fill="#f5c26b" /><circle cx="30" cy="56" r="3" fill="#f5c26b" />
            <rect x="12" y="70" width="36" height="9" rx="4" fill="#f5c26b" />
            <path d="M16 80 H46 V198 Q46 218 30 230 Q20 214 16 190 Z" fill="url(#gBlade)" stroke="#7d8798" strokeWidth="1.2" />
            <path d="M24 86 V196" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".8" />
          </svg>
        </button>
      </div>
      <div className="hint-inline mt-8 min-h-[1.5rem]">${phase === 'idle' ? html`<${I} n="fa-solid fa-hand-pointer" /><span>${TX.cake.hint}</span>` : ' '}</div>
    <//>`;
  }

  /* =====================================================
     4. ENVELOPE → LETTER
  ===================================================== */
  function LetterPage({ onNext }) {
    const paras = useMemo(() => [...LETTER, ...NOTE].map((p) => graphemes(tx(p))), []);
    const total = useMemo(() => paras.reduce((s, p) => s + p.length, 0), [paras]);
    const [n, setN] = useState(0);
    const k = useRef(0);
    const follow = useRef(true);
    const scroller = useRef(null);
    const caret = useRef(null);

    useEffect(() => {
      S.sparkle();
      let step = 0;
      const id = setInterval(() => {
        k.current = Math.min(total, k.current + 3);
        step++;
        if (step % 4 === 0) S.type();
        setN(k.current);
        if (k.current >= total) { clearInterval(id); S.twinkle(); }
      }, 30);
      return () => clearInterval(id);
    }, []);

    useEffect(() => {
      if (follow.current && caret.current && n < total) {
        const sc = scroller.current;
        const r = caret.current.getBoundingClientRect(), s = sc.getBoundingClientRect();
        if (r.bottom > s.bottom - 40) sc.scrollTop += r.bottom - s.bottom + 120;
      }
    }, [n]);

    const skip = () => { k.current = total; setN(total); };
    let off = 0;
    return html`<div className="letter-overlay" onClick=${(e) => e.stopPropagation()}>
      <div className="letter-scroll" ref=${scroller} onTouchStart=${() => { follow.current = false; }} onWheel=${() => { follow.current = false; }}>
        <article className="paper" onClick=${skip}>
          <h2>${TX.letter.heading}</h2>
          ${paras.map((p, i) => {
            const r = clamp(n - off, 0, p.length);
            const active = n < total && r > 0 && r < p.length;
            off += p.length;
            const last = i === paras.length - 1;
            return html`<p key=${i} className=${last ? 'sign' : ''}>
              <span>${p.slice(0, r).join('')}</span>${active && html`<i className="caret" ref=${caret}></i>`}<span className="ghost">${p.slice(r).join('')}</span>
            </p>`;
          })}
        </article>
      </div>
      <div className="letter-bar">
        <${Btn} className="btn-sm" onClick=${() => { S.pop2(); S.whoosh(); onNext(); }}>${TX.letter.next}<//>
        <${Gif} src=${G.rose} cls="lp-gif" />
      </div>
    </div>`;
  }

  function Envelope({ onNext, leaving, exit }) {
    const [phase, setPhase] = useState('closed');   // closed | opening | page
    const T = useTimers();
    const open = () => {
      if (phase !== 'closed') return;
      setPhase('opening');
      S.paper();
      T(() => S.chime(), 650);
      T(() => { FX.burst(window.innerWidth / 2, window.innerHeight * 0.42, 70); FX.fw.launch({ sound: true, big: true }); }, 700);
      T(() => setPhase('page'), 2200);
    };
    return html`<${Screen} leaving=${leaving} exit=${exit} onClick=${open}>
      <div className="mb-12 z-[3]"><${Title} text=${TX.envelope.title} size="md" stops=${ROSEGOLD} /></div>
      <div className="env-3d">
        <div className=${cx('envelope', phase !== 'closed' && 'open')}>
          <div className="env-back"></div>
          <div className="env-letter"><span>${TX.envelope.sealText}</span></div>
          <div className="env-front"><i className="l"></i><i className="r"></i><i className="b"></i></div>
          <div className="env-flap"></div>
          <div className="env-seal"><${I} n="fa-solid fa-heart" /></div>
          <div className="env-label">${TX.envelope.labelTo}<small>${TX.envelope.labelFrom}</small></div>
        </div>
      </div>
      <div className="hint-inline mt-10 min-h-[1.5rem]">${phase === 'closed' ? html`<${I} n="fa-solid fa-hand-pointer" /><span>${TX.envelope.hint}</span>` : ' '}</div>
      ${phase === 'page' && html`<${LetterPage} onNext=${onNext} />`}
    <//>`;
  }

  /* =====================================================
     5. SECRET KEEPER
  ===================================================== */
  function Secret({ onNext, leaving, exit }) {
    const T = useTimers();
    useEffect(() => { S.sparkle(); T(() => S.twinkle(), 1200); }, []);
    return html`<${Screen} leaving=${leaving} exit=${exit} onClick=${() => { S.pop2(); onNext(); }}>
      <div className="rays"></div>
      <${Title} text=${TX.secret.title} size="lg" stops=${GOLD} start=${0.2} />
      <${Gif} src=${G.secret} cls="secret-gif float mt-8" />
      <${TapHint} />
    <//>`;
  }

  /* =====================================================
     6. KISS QUESTION
  ===================================================== */
  function Kiss({ onNext, leaving, exit }) {
    const [stage, setStage] = useState('ask');      // ask | no | yes
    const clickNo = (e) => {
      e.stopPropagation();
      if (stage !== 'ask') return;
      setStage('no'); S.no(); S.boing();
    };
    const clickYes = (e) => {
      e.stopPropagation();
      if (stage === 'yes') return;
      setStage('yes');
      S.kiss(); S.yes();
      FX.burst(window.innerWidth / 2, window.innerHeight * 0.55, 110);
      FX.shower(2000);
      FX.fw.finale(4, 1600, true);
    };
    return html`<${Screen} leaving=${leaving} exit=${exit}>
      <div className="kiss-box">
        ${stage === 'ask' && html`<${Title} key="q" text=${TX.kiss.question} size="lg" stops=${ROSEGOLD} start=${0.2} />`}
        ${stage === 'yes' && html`<${Title} key="y" text=${TX.kiss.thanksTitle} size="lg" stops=${GOLD} start=${0.1} />`}
        ${stage === 'ask' && html`<${Gif} src=${G.girl} cls="girl float" />`}
        ${stage === 'no' && html`<${Gif} src=${G.no} cls="no-gif pop-in" />`}
        ${stage === 'yes' && html`<${Gif} src=${G.yes} cls="sticker pop-in" />`}
        ${stage === 'ask' && html`<div className="mt-2 flex gap-4">
          <${Btn} variant="ghost" icon="fa-solid fa-xmark" onClick=${clickNo}>${TX.kiss.noButton}<//>
          <${Btn} icon="fa-solid fa-heart" onClick=${clickYes}>${TX.kiss.yesButton}<//>
        </div>`}
        ${stage === 'no' && html`<${Btn} className="only-yes pop-in" icon="fa-solid fa-heart" onClick=${clickYes}>${TX.kiss.onlyYes}<//>`}
        ${stage === 'yes' && html`<${Btn} className="pop-in" onClick=${(e) => { e.stopPropagation(); S.pop2(); S.whoosh(); onNext(); }}>${TX.kiss.next}<//>`}
      </div>
    <//>`;
  }

  /* =====================================================
     7. TAP TO OPEN — three 3D hearts (Three.js)
  ===================================================== */
  const HEARTS = [
    { g: G.h1, color: 0xd81b4f },
    { g: G.h2, color: 0xff6f9f },
    { g: G.h3, color: 0xa855f7 }
  ];

  function OpenHearts({ onNext, leaving, exit }) {
    const cv = useRef(null);
    const api = useRef(null);
    const busy = useRef(false);
    const [noGL, setNoGL] = useState(false);
    const [opened, setOpened] = useState([false, false, false]);
    const [modal, setModal] = useState(null);
    const all = opened.every(Boolean);
    const T = useTimers();

    useEffect(() => {
      api.current = Scene.mountHearts(cv.current, { colors: HEARTS.map((h) => h.color) });
      if (!api.current) setNoGL(true);
      return () => { api.current && api.current.dispose(); };
    }, []);

    const openHeart = (i, x, y) => {
      if (busy.current || modal !== null) return;
      busy.current = true;
      S.heart();
      api.current && api.current.spin(i);
      FX.burst(x, y, 55);
      FX.fw.launch({ sound: true });
      setOpened((o) => o.map((v, k) => (k === i ? true : v)));
      T(() => S.pop2(), 450);
      T(() => { api.current && api.current.setDone(i); setModal(i); busy.current = false; }, 700);
    };
    const onCanvas = (e) => {
      e.stopPropagation();
      if (!api.current) return;
      const i = api.current.pick(e.clientX, e.clientY);
      if (i >= 0) openHeart(i, e.clientX, e.clientY);
    };
    const closeModal = (e) => {
      e.stopPropagation();
      S.pop(); setModal(null);
      if (opened.every(Boolean)) { T(() => { S.sparkle(); S.whoosh(); onNext(); }, 350); }   // closing the last gift moves on
    };

    return html`<${Screen} leaving=${leaving} exit=${exit}>
      <div className="rays"></div>
      <${Title} text=${TX.gifts.title} size="xxl" stops=${ROSEGOLD} start=${0.2} />
      <div className="heart-stage">
        ${noGL
          ? html`<div className="flex justify-around py-6">${HEARTS.map((h, i) => html`<button key=${i} type="button" className="text-5xl" style=${{ color: opened[i] ? '#f1c27d' : '#ff5c93' }}
              onClick=${(e) => { e.stopPropagation(); openHeart(i, e.clientX, e.clientY); }}><${I} n="fa-solid fa-heart" /></button>`)}</div>`
          : html`<canvas ref=${cv} className="heart-canvas" onClick=${onCanvas}></canvas>`}
        <div className="heart-labels">
          ${HEARTS.map((h, i) => html`<div key=${i} className=${cx('heart-label', opened[i] && 'done')}>
            <b>${opened[i] ? html`<${I} n="fa-solid fa-check" />` : i + 1}</b><span>${opened[i] ? TX.gifts.openedLabel : TX.gifts.tapLabel}</span>
          </div>`)}
        </div>
      </div>
      ${modal === null && !all && html`<div className="hint-inline mt-6"><${I} n="fa-solid fa-hand-pointer" /><span>${TX.gifts.hint}</span></div>`}
      ${modal !== null && html`<div className="modal" onClick=${closeModal}>
        <div className="modal-card glass"><p className="gift-cap">${tx(CAPTIONS[modal])}</p><${Gif} src=${HEARTS[modal].g} /><p>${TX.gifts.closeHint}</p></div>
      </div>`}
    <//>`;
  }

  /* =====================================================
     7b. LOCK — 4-digit password before Memories
  ===================================================== */
  function Lock({ onNext, leaving, exit }) {
    const [code, setCode] = useState('');
    const [st, setSt] = useState('enter');          // enter | wrong | ok
    const T = useTimers();
    const live = useRef(null);

    const check = (c) => {
      if (c === PASSWORD) {
        setSt('ok');
        S.unlock2();
        FX.burst(window.innerWidth / 2, window.innerHeight * 0.3, 90);
        T(() => { S.whoosh(); onNext(); }, 1700);
      } else {
        setSt('wrong'); S.wrong();
      }
    };
    const press = (d) => {
      if (st !== 'enter' || code.length >= 4) return;
      S.key();
      const c = code + d;
      setCode(c);
      if (c.length === 4) T(() => check(c), 280);
    };
    const back = () => { if (st === 'enter' && code) { S.tick(); setCode(code.slice(0, -1)); } };
    const retry = () => { S.pop2(); setCode(''); setSt('enter'); };
    live.current = { press, back };
    useEffect(() => {
      const onKey = (e) => {
        if (/^[0-9]$/.test(e.key)) live.current.press(e.key);
        else if (e.key === 'Backspace') live.current.back();
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, []);

    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    return html`<${Screen} leaving=${leaving} exit=${exit} cls="lock">
      <div className="lock-wrap">
        <svg className=${cx('lock-svg', st === 'ok' && 'open', st === 'wrong' && 'shake')} viewBox="0 0 80 92" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="lkBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd1dc" /><stop offset=".5" stopColor="#ff8fb3" /><stop offset="1" stopColor="#d6457c" /></linearGradient>
            <linearGradient id="lkGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1c9" /><stop offset=".5" stopColor="#f5c26b" /><stop offset="1" stopColor="#c4872e" /></linearGradient>
          </defs>
          <g className="shackle"><path d="M22 44 V28 a18 18 0 0 1 36 0 V44" fill="none" stroke="url(#lkGold)" strokeWidth="8" strokeLinecap="round" /></g>
          <rect x="8" y="40" width="64" height="48" rx="14" fill="url(#lkBody)" />
          <rect x="8" y="40" width="64" height="20" rx="14" fill="#fff" opacity=".16" />
          <path d="M40 74 C28 66 27 58 33 56 C37 55 40 57 40 60 C40 57 43 55 47 56 C53 58 52 66 40 74Z" fill="#fff6dc" />
        </svg>
        <${Title} text=${TX.lock.title} size="sm" stops=${ROSEGOLD} start=${0.2} step=${0.03} />
        <${Gif} src=${G.lock} cls="lock-gif" />
        <div className=${cx('pin', st === 'wrong' && 'shake', st === 'ok' && 'okpin')}>
          ${[0, 1, 2, 3].map((i) => html`<i key=${i} className=${cx(i < code.length && 'on')}></i>`)}
        </div>
        <div className="lock-msg">
          ${st === 'enter' && html`<p className="lock-hint">${tx(TX.lock.hint)}</p>`}
          ${st === 'wrong' && html`<div className="wrong-box"><p className="lock-wrong">${TX.lock.wrong}</p>
            <${Btn} className="btn-sm" icon="fa-solid fa-rotate-right" onClick=${retry}>${TX.lock.tryAgain}<//></div>`}
          ${st === 'ok' && html`<p className="lock-ok"><${I} n="fa-solid fa-lock-open" /> ${TX.lock.unlocked}</p>`}
        </div>
        <div className=${cx('keypad', st !== 'enter' && 'off')}>
          ${keys.map((k) => html`<button key=${k} type="button" className="key" onClick=${() => press(k)}>${k}</button>`)}
          <button type="button" className="key alt" aria-label="Delete" onClick=${back}><${I} n="fa-solid fa-delete-left" /></button>
          <button type="button" className="key" onClick=${() => press('0')}>0</button>
          <span className="key ghost"><${I} n="fa-solid fa-heart" /></span>
        </div>
      </div>
    <//>`;
  }

  /* =====================================================
     8. MEMORIES — 3D coverflow strip of media/1.png … N.png
  ===================================================== */
  function CoverStrip({ photos, onOpen }) {
    const root = useRef(null);
    const cardRefs = useRef([]);
    const [items, setItems] = useState([]);
    const geo = useRef({ L: 1, xs: [], ws: [], vw: 1 });
    const st = useRef({ off: 0, vel: 0, drag: false, lx: 0, lt: 0, moved: 0, t: 0, down: null });

    useEffect(() => {
      const layout = () => {
        const el = root.current;
        if (!el) return;
        if (!photos.length) { setItems([]); return; }
        const vw = el.clientWidth, vh = el.clientHeight;
        const H = Math.max(120, Math.min(vh * 0.84, 560));
        const gap = Math.max(22, vw * 0.05);
        const base = photos.map((p, idx) => {
          const ar = p.w / p.h;
          let h = H, w = H * ar;
          const maxW = vw * 0.74;
          if (w > maxW) { w = maxW; h = w / ar; }
          return { src: p.src, idx, cw: w + 12, ch: h + 12 };
        });
        const L0 = base.reduce((s, b) => s + b.cw + gap, 0);
        const reps = Math.max(1, Math.ceil((vw * 2.6) / L0));
        const list = [];
        for (let r = 0; r < reps; r++) base.forEach((b) => list.push({ ...b, key: r + '-' + b.idx }));
        let x = 0;
        const xs = [], ws = [];
        list.forEach((b) => { xs.push(x); ws.push(b.cw); x += b.cw + gap; });
        if (!geo.current.xs.length) st.current.off = ws[0] / 2;      // first photo starts centred
        geo.current = { L: x, xs, ws, vw };
        setItems(list);
      };
      layout();
      window.addEventListener('resize', layout);
      return () => window.removeEventListener('resize', layout);
    }, [photos]);

    useEffect(() => {
      let raf, last = performance.now();
      const loop = (now) => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const s = st.current, g = geo.current;
        if (!g.xs.length) return;
        s.t += dt;
        if (!s.drag) { s.off += (30 + s.vel) * dt; s.vel *= Math.pow(0.04, dt); }
        const k = Math.min(1, s.t / 1.8);
        const ke = 1 - Math.pow(1 - k, 3);
        const half = g.L / 2;
        for (let i = 0; i < g.xs.length; i++) {
          const el = cardRefs.current[i];
          if (!el) continue;
          let d = g.xs[i] + g.ws[i] / 2 - s.off;
          d = ((((d + half) % g.L) + g.L) % g.L) - half;
          const n = Math.max(-1, Math.min(1, d / (g.vw * 0.6)));
          const an = Math.abs(n);
          el.style.transform = 'translate3d(' + (d * ke) + 'px,0,' + (-an * 220) + 'px) rotateY(' + (-n * 52 * ke) + 'deg) scale(' + (1 - an * 0.06) + ')';
          el.style.opacity = String(Math.max(0, Math.min(1, ke * 1.4) * (1 - Math.max(0, an - 0.75) * 3.2)));
          el.style.zIndex = String(Math.round(100 - an * 60));
        }
      };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }, []);

    const onDown = (e) => {
      const s = st.current;
      s.drag = true; s.lx = e.clientX; s.lt = performance.now(); s.moved = 0; s.down = e.target;
      try { root.current.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      root.current.classList.add('drag');
    };
    const onMove = (e) => {
      const s = st.current;
      if (!s.drag) return;
      const dx = e.clientX - s.lx;
      const now = performance.now();
      s.lx = e.clientX;
      s.moved += Math.abs(dx);
      s.off -= dx;
      s.vel = Math.max(-700, Math.min(700, (-dx / Math.max(0.008, (now - s.lt) / 1000)) * 0.5));
      s.lt = now;
    };
    const onUp = () => {
      const s = st.current;
      if (!s.drag) return;
      s.drag = false;
      root.current.classList.remove('drag');
      if (s.moved < 8 && s.down && s.down.closest) {
        const card = s.down.closest('[data-idx]');
        if (card) onOpen(Number(card.getAttribute('data-idx')));
      }
    };

    return html`<div ref=${root} className="mem-stage" onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp}>
      ${items.map((it, i) => html`<div key=${it.key} data-idx=${it.idx} className="mem-card" ref=${(el) => { cardRefs.current[i] = el; }}
        style=${{ width: it.cw + 'px', height: it.ch + 'px', marginLeft: -it.cw / 2 + 'px', marginTop: -it.ch / 2 + 'px', opacity: 0 }}>
        <img src=${it.src} alt="" draggable="false" />
      </div>`)}
    </div>`;
  }

  function Memories({ photos, onNext, leaving, exit }) {
    const [view, setView] = useState(-1);
    const T = useTimers();
    useEffect(() => { S.sparkle(); T(() => S.twinkle(), 1000); }, []);
    return html`<${Screen} leaving=${leaving} exit=${exit} cls="mem">
      <div className="eyebrow mt-3">${TX.memories.eyebrow}</div>
      <${Title} text=${TX.memories.title} size="xxl" stops=${ROSEGOLD} start=${0.2} />
      <${CoverStrip} photos=${photos} onOpen=${(i) => { S.pop2(); setView(i); }} />
      <div className="mem-bar">
        <div className="hint-inline"><${I} n="fa-solid fa-hand-pointer" /><span>${TX.memories.hint}</span></div>
        <${Btn} variant="ghost" className="btn-sm" onClick=${() => { S.pop2(); S.whoosh(); onNext(); }}>${TX.memories.button}<//>
      </div>
      ${view >= 0 && html`<div className="lightbox" onClick=${() => { S.pop(); setView(-1); }}>
        <img src=${photos[view].src} alt="" />
        <div className="count">${view + 1} / ${photos.length} · ${TX.memories.closePhoto}</div>
      </div>`}
    <//>`;
  }

  /* =====================================================
     9. I LOVE YOU — particles gather into a heart + "I Love U"
  ===================================================== */
  function ILoveYou({ onNext, leaving, exit }) {
    const [formed, setFormed] = useState(false);
    const [flash, setFlash] = useState(false);
    const [ready, setReady] = useState(false);
    const T = useTimers();
    const gl = Scene.ready();                      // particles draw the words; HTML title is only the no-WebGL fallback
    useEffect(() => {
      S.riser(2.2);
      T(() => {
        S.boom(); S.chime();
        setFormed(true); setFlash(true);
      }, 2300);
      T(() => { S.heart(); }, 3600);
      T(() => S.sparkle(), 4300);
      T(() => setReady(true), 5400);
    }, []);
    return html`<${Screen} leaving=${leaving} exit=${exit} onClick=${() => { if (ready) { S.pop2(); S.whoosh(); onNext(); } }}>
      <div className="absolute left-0 right-0 z-[3]" style=${{ top: 'max(5vh, 38px)' }}><div className="eyebrow">${TX.iLoveYou.eyebrow}</div></div>
      <div className="flex-1"></div>
      <div className="relative z-[3] flex flex-col items-center gap-4 pb-24">
        ${formed && !gl && html`<${Title} text=${TX.iLoveYou.word} size="mega" stops=${ROSEGOLD} start=${0.1} step=${0.09} />`}
        ${formed && html`<p className="love-sub" style=${{ animationDelay: '1.5s' }}>${TX.iLoveYou.sub}</p>`}
      </div>
      <div className=${cx('love-flash', flash && 'go')}></div>
      ${ready && html`<${TapHint} />`}
    <//>`;
  }

  /* =====================================================
     9b. TRANSITION — a flood of hearts + balloons flies up, then the light theme arrives
  ===================================================== */
  function FlyBy({ onNext, leaving, exit }) {
    const T = useTimers();
    const hearts = useMemo(() => Array.from({ length: 38 }, (_, i) => ({
      x: 2 + Math.random() * 96, s: 22 + Math.random() * 46, d: Math.random() * 1.9, dur: 2.6 + Math.random() * 2.2,
      c: ['#ff4d8d', '#ff8fb3', '#ffd1dc', '#ffffff', '#d6457c', '#c79bff'][i % 6], sw: 1.8 + Math.random() * 1.6
    })), []);
    useEffect(() => {
      S.whoosh(); S.riser(2.6);
      [200, 700, 1200, 1700, 2300].forEach((ms) => T(() => S.pop(), ms));
      T(() => S.sparkle(), 1500);
      T(() => { S.whoosh(); onNext(); }, 3900);
    }, []);
    return html`<${Screen} leaving=${leaving} exit=${exit} cls="flyby">
      ${hearts.map((h, i) => html`<span key=${i} className="fh" style=${{ left: h.x + '%', width: h.s + 'px', height: h.s + 'px', animationDuration: h.dur + 's', animationDelay: h.d + 's' }}>
        <svg viewBox="0 0 24 24" style=${{ fill: h.c, animationDuration: h.sw + 's' }}><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.3 2.6 4.5 6.3 4.5c2.1 0 3.7 1.1 5.7 3.2 2-2.1 3.6-3.2 5.7-3.2 3.7 0 5.5 3.8 3.9 7.3C19.5 16.4 12 21 12 21z" /></svg>
      </span>`)}
    <//>`;
  }

  /* =====================================================
     10. SECOND-LAST — love gif (light, pink, bubbly) plays once, then ending
  ===================================================== */
  function LoveGif({ onNext, leaving, exit }) {
    const [ready, setReady] = useState(false);
    const T = useTimers();
    const fired = useRef(false);
    const goNext = () => { if (fired.current) return; fired.current = true; S.sparkle(); S.whoosh(); onNext(); };
    useEffect(() => {
      S.yes();
      T(() => setReady(true), 1200);
      let wait = 5200;                                          // v2 was 6200 → 1 second less
      gifDuration(G.love).then((ms) => { if (ms > 0) wait = Math.min(11000, Math.max(2800, ms - 600)); });
      T(() => T(goNext, Math.max(0, wait - 600)), 600);
    }, []);
    return html`<${Screen} leaving=${leaving} exit=${exit} onClick=${() => { if (ready) goNext(); }}>
      <div className="orb"><${Gif} src=${G.love} cls="float" /></div>
      ${ready && html`<${TapHint} />`}
    <//>`;
  }

  /* =====================================================
     11. ENDING (light, pink, bubbly · three cute 3D text effects)
  ===================================================== */
  function Reveal({ children }) {
    const ref = useRef(null);
    const [on, setOn] = useState(false);
    useEffect(() => {
      if (!('IntersectionObserver' in window)) { setOn(true); return undefined; }
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { setOn(true); S.twinkle(); io.disconnect(); }
      }, { threshold: 0.2 });
      io.observe(ref.current);
      return () => io.disconnect();
    }, []);
    return html`<div ref=${ref} className=${cx('sec reveal', on && 'in')}>${children}</div>`;
  }

  function End({ leaving, exit }) {
    const T = useTimers();
    const [hint, setHint] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
      S.fanfare();
      FX.shower(3500);
      T(() => S.sparkle(), 1200);
      T(() => setHint(true), 5000);                 // not scrolled for 5s → show how to scroll
    }, []);
    return html`<${Screen} leaving=${leaving} exit=${exit}>
      <div className="end-scroll" onScroll=${(e) => { const el = e.currentTarget; if (el.scrollTop > 40) setScrolled(true); }}>
        <div className="sec">
          <div className="eyebrow">${TX.end.eyebrow}</div>
          <${Cute} text=${TX.end.title} fx=${1} size="lg" delay=${0.2} step=${0.035} />
          <div className="forever cute fx3"><span className="cl">${TX.end.letter1}</span><${I} n="fa-solid fa-heart" /><span className="cl" style=${{ animationDelay: '.3s' }}>${TX.end.letter2}</span></div>
          <${Cute} text=${TX.end.forever} fx=${2} size="md" delay=${1.4} />
          <${Gif} src=${G.forever} cls="end-gif float" />
        </div>

        <${Reveal}>
          <div className="card glass">
            <${Cute} text=${tx(TX.end.card1)} fx=${2} size="sm" delay=${0.1} step=${0.025} />
            <${Gif} src=${G.promise} cls="end-gif" />
          </div>
        <//>

        <${Reveal}>
          <div className="card glass">
            <${Cute} text=${tx(TX.end.card2)} fx=${3} size="sm" delay=${0.1} step=${0.025} />
            <${Gif} src=${G.dance} cls="end-gif" />
          </div>
        <//>

        <div className="footer">
          <div className="orn"><${I} n="fa-solid fa-heart" /></div>
          ${TX.end.footerBefore} <b>${TX.end.footerName}</b> ${TX.end.footerAfter}
        </div>
      </div>
      ${hint && !scrolled && html`<div className="scroll-hint"><span>${TX.end.scrollHint}</span><i className="fa-solid fa-chevron-down"></i><i className="fa-solid fa-chevron-down d2"></i></div>`}
    <//>`;
  }

  /* =====================================================
     APP — screen flow
  ===================================================== */
  const ORDER = ['intro', 'hero', 'cake', 'env', 'secret', 'kiss', 'open', 'lock', 'memories', 'iloveyou', 'fly', 'love', 'end'];
  const COMP = { intro: Intro, hero: Hero, cake: Cake, env: Envelope, secret: Secret, kiss: Kiss, open: OpenHearts, lock: Lock, memories: Memories, iloveyou: ILoveYou, fly: FlyBy, love: LoveGif, end: End };
  const MODE = { intro: 'warp', hero: 'hero', cake: 'calm', env: 'calm', secret: 'calm', kiss: 'calm', open: 'calm', lock: 'lock', memories: 'calm', iloveyou: 'love', fly: 'fly', love: 'light', end: 'end' };
  const LIGHT = { love: 1, end: 1 };
  const LEAVE = { intro: ['fade', 900], hero: ['fade', 700], cake: ['fly', 1150] };

  function App() {
    const start = (location.hash || '').replace('#', '');          // e.g. index.html#cake to preview a screen
    const initial = ORDER.includes(start) ? start : 'intro';
    const [screen, setScreen] = useState(initial);
    const [ghost, setGhost] = useState(null);
    const [photos, setPhotos] = useState([]);
    const cur = useRef(initial);
    const photosRef = useRef([]);

    useEffect(() => {
      probePhotos().then((p) => { photosRef.current = p; setPhotos(p); });
      Object.values(G).forEach((u) => { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = u; });
      const onDown = (e) => { S.unlock(); S.tap(); FX.tap(e.clientX, e.clientY); };
      document.addEventListener('pointerdown', onDown, { passive: true });
      return () => document.removeEventListener('pointerdown', onDown);
    }, []);

    useEffect(() => {
      try { Scene.setMode(MODE[screen] || 'calm'); } catch (e) { /* 3D optional */ }
      const th = LIGHT[screen] ? 'light' : 'dark';
      document.body.setAttribute('data-theme', th);
      FX.theme(th);
      const m = document.querySelector('meta[name=theme-color]');
      if (m) m.setAttribute('content', th === 'light' ? '#ffd9e8' : '#07040f');
      document.body.setAttribute('data-clean', screen === 'iloveyou' ? '1' : '0');
      /* fireworks per screen: none on lock / I-Love-U / transition / gif; hearts only (few) on memories + ending */
      if (screen === 'lock' || screen === 'iloveyou' || screen === 'fly' || screen === 'love') {
        FX.fw.stop();
      } else if (screen === 'memories') {
        FX.fw.setHeartOnly(true); FX.fw.start(7000, 11000, false);
      } else if (screen === 'end') {
        FX.fw.setHeartOnly(true); FX.fw.start(6500, 10000, false);
        setTimeout(() => FX.fw.launch({ sound: true, type: 'heart' }), 900);
        setTimeout(() => FX.fw.launch({ sound: false, type: 'heart' }), 2400);
      }
    }, [screen]);

    const go = (name) => {
      if (cur.current !== name) return;
      let i = ORDER.indexOf(name) + 1;
      if (ORDER[i] === 'lock' && photosRef.current.length === 0) i += 2;       // no photos added → skip lock + memories
      const next = ORDER[i];
      if (!next) return;
      const lv = LEAVE[name] || ['fade', 700];
      setGhost({ name, exit: lv[0] });
      setTimeout(() => setGhost((g) => (g && g.name === name ? null : g)), lv[1]);
      cur.current = next;
      setScreen(next);
    };

    const list = ghost && ghost.name !== screen ? [ghost.name, screen] : [screen];
    return html`<div>
      <${Guard}><${Backdrop} /><//>
      ${list.map((n) => {
        const C = COMP[n];
        const fb = (err) => html`<div className="crash"><p>Oops — yeh screen load nahi hui.</p><small>${String(err && err.message || err)}</small><button type="button" onClick=${() => go(n)}>Continue</button></div>`;
        return html`<${Guard} key=${n} fallback=${fb}><${C} leaving=${n !== screen} exit=${ghost && ghost.name === n ? ghost.exit : 'fade'} photos=${photos} onNext=${() => go(n)} /><//>`;
      })}
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
})();
