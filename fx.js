/* ------------------------------------------------------------------
   fx.js — confetti, light bursts and tap ripples (no emoji, no clip-art)
------------------------------------------------------------------- */
(function () {
  'use strict';
  const DARK_COLORS = ['#f7d794', '#f5b94a', '#ffe3a8', '#ff6b9d', '#ff4d8d', '#ffffff', '#c9a7ff', '#ffd1dc'];
  const LIGHT_COLORS = ['#ff7eb3', '#ff5c93', '#ffb3d1', '#c79bff', '#8fd3ff', '#ffd36e', '#ffffff', '#ff9ecd'];
  let COLORS = DARK_COLORS;

  let canvas = null, ctx = null, raf = null, last = 0, dpr = 1, W = 0, H = 0;
  const parts = [];

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }

  function setup() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function draw(p) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / 28);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.fillStyle = p.c;
    if (p.k === 0) {                      // fluttering paper
      ctx.scale(1, Math.cos(p.tilt));
      ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.62);
    } else if (p.k === 1) {               // round
      ctx.beginPath();
      ctx.arc(0, 0, p.s / 3, 0, 6.2832);
      ctx.fill();
    } else {                              // four-point sparkle
      const s = p.s * 0.7;
      ctx.shadowColor = p.c;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s); ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
    }
    ctx.restore();
  }

  function loop(ts) {
    const dt = Math.min(32, ts - last) / 16.67;
    last = ts;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += p.g * dt;
      p.vx *= Math.pow(0.99, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      p.tilt += p.vt * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 60) { parts.splice(i, 1); continue; }
      draw(p);
    }
    if (parts.length) raf = requestAnimationFrame(loop);
    else { raf = null; ctx.clearRect(0, 0, W, H); }
  }

  function kick() {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  function make(x, y, vx, vy, g, life) {
    const k = Math.random();
    return {
      x: x, y: y, vx: vx, vy: vy, g: g, life: life,
      r: rand(0, 6.28), vr: rand(-0.2, 0.2), tilt: rand(0, 6.28), vt: rand(0.1, 0.35),
      s: rand(7, 13), c: pick(COLORS), k: k < 0.55 ? 0 : (k < 0.78 ? 1 : 2)
    };
  }

  function burst(x, y, n) {
    setup();
    n = n || 80;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(3, 13);
      parts.push(make(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 4.5, 0.26, rand(70, 130)));
    }
    kick();
  }

  let showerTimer = null;
  function shower(ms) {
    setup();
    const end = performance.now() + (ms || 2500);
    clearInterval(showerTimer);
    showerTimer = setInterval(function () {
      if (performance.now() > end) { clearInterval(showerTimer); return; }
      for (let i = 0; i < 4; i++) {
        parts.push(make(rand(0, W), -20, rand(-1.2, 1.2), rand(2, 4.5), 0.05, 230));
      }
      kick();
    }, 110);
  }

  function tap(x, y) {
    const ring = document.createElement('span');
    ring.className = 'tap-ring';
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    document.body.appendChild(ring);
    for (let i = 0; i < 6; i++) {
      const s = document.createElement('span');
      s.className = 'tap-spark';
      const a = (i / 6) * Math.PI * 2 + rand(-0.3, 0.3);
      const d = rand(26, 46);
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      document.body.appendChild(s);
      setTimeout(function () { s.remove(); }, 700);
    }
    setTimeout(function () { ring.remove(); }, 700);
  }


  /* =======================================================
     REALISTIC FIREWORKS  (own canvas, sits behind the screens)
     rockets with spark trails → shells that burst, drag, fall and twinkle
     ======================================================= */
  const fw = (function () {
    const mobile = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || window.innerWidth < 760;
    const CAP = mobile ? 1300 : 2600;
    let cv = null, c = null, fdpr = 1, FW = 0, FH = 0, fraf = null, flast = 0, light = false;
    let timer = null, sfx = true, off = false, heartOnly = false;
    const fwTimers = [];
    const rockets = [], ps = [], glows = [];
    const PAL_DARK = [[345, 95, 66], [42, 100, 66], [280, 85, 72], [195, 95, 68], [15, 100, 64], [330, 90, 78], [50, 100, 78]];
    const PAL_LIGHT = [[340, 90, 60], [320, 85, 62], [265, 80, 66], [200, 90, 56], [28, 95, 56], [350, 95, 62]];

    function fsetup() {
      if (cv) return;
      cv = document.createElement('canvas');
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:8';
      document.body.appendChild(cv);
      c = cv.getContext('2d');
      fresize();
      window.addEventListener('resize', fresize);
    }
    function fresize() {
      fdpr = Math.min(window.devicePixelRatio || 1, 2);
      FW = window.innerWidth; FH = window.innerHeight;
      cv.width = FW * fdpr; cv.height = FH * fdpr;
    }
    function palette() { return light ? PAL_LIGHT : PAL_DARK; }
    function pickCol() { const a = palette(); return a[(Math.random() * a.length) | 0]; }

    function spark(x, y, vx, vy, col, o) {
      if (ps.length > CAP) return;
      o = o || {};
      ps.push({
        x: x, y: y, px: x, py: y, vx: vx, vy: vy,
        drag: o.drag || 0.972, g: o.g == null ? 0.07 : o.g,
        life: o.life || 90, max: o.life || 90,
        h: col[0], s: col[1], l: col[2], size: o.size || 1.7,
        tw: !!o.tw, trail: o.trail || 0, crack: !!o.crack, white: o.white !== false
      });
    }

    function shellType() {
      if (heartOnly) return 'heart';
      const r = Math.random();
      return r < 0.26 ? 'peony' : r < 0.46 ? 'chrys' : r < 0.6 ? 'willow' : r < 0.74 ? 'ring' : r < 0.88 ? 'heart' : 'double';
    }

    function explode(x, y, type, big, snd) {
      const col = pickCol(), col2 = pickCol();
      const k = (mobile ? 0.8 : 1) * (big ? 1.25 : 1);
      glows.push({ x: x, y: y, life: 26, max: 26, h: col[0], r: (big ? 330 : 240) });
      if (snd && window.Sound && Sound.fwBoom) Sound.fwBoom(big);
      let i, n, a, sp;
      if (type === 'peony' || type === 'chrys') {
        n = Math.round(120 * k);
        for (i = 0; i < n; i++) {
          a = Math.random() * 6.2832;
          sp = 6.2 * Math.sqrt(1 - Math.pow(Math.random() * 2 - 1, 2)) * (0.85 + Math.random() * 0.3) * (big ? 1.2 : 1);
          spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, col, { life: 80 + Math.random() * 40, trail: type === 'chrys' ? 0.5 : 0.08, tw: true, crack: Math.random() < 0.12 });
        }
      } else if (type === 'willow') {
        const gold = [38, 100, 66];
        n = Math.round(95 * k);
        for (i = 0; i < n; i++) {
          a = Math.random() * 6.2832;
          sp = 4.6 * Math.sqrt(Math.random()) + 0.6;
          spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, light ? col : gold, { drag: 0.962, g: 0.055, life: 150 + Math.random() * 60, trail: 0.7, tw: true, size: 1.4 });
        }
      } else if (type === 'ring') {
        n = Math.round(80 * k);
        const tilt = 0.35 + Math.random() * 0.6, rot = Math.random() * 3.14;
        for (i = 0; i < n; i++) {
          a = (i / n) * 6.2832;
          const vx0 = Math.cos(a) * 6.2, vy0 = Math.sin(a) * 6.2 * tilt;
          spark(x, y, vx0 * Math.cos(rot) - vy0 * Math.sin(rot), vx0 * Math.sin(rot) + vy0 * Math.cos(rot), col, { drag: 0.968, life: 85, tw: true, trail: 0.15 });
        }
        for (i = 0; i < 26 * k; i++) { a = Math.random() * 6.2832; sp = Math.random() * 2.2; spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, col2, { life: 70, tw: true }); }
      } else if (type === 'heart') {
        const hc = light ? [338, 92, 60] : [345, 100, 68];
        n = Math.round(110 * k);
        for (i = 0; i < n; i++) {
          const t = (i / n) * 6.2832;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          spark(x, y, (hx / 16) * 5.6, (hy / 16) * 5.6 - 0.4, hc, { drag: 0.968, life: 100, tw: true, trail: 0.12, size: 1.9 });
        }
        for (i = 0; i < 22 * k; i++) { a = Math.random() * 6.2832; sp = Math.random() * 2; spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, [42, 100, 76], { life: 60, tw: true }); }
      } else {                                        // double: two colour shells
        n = Math.round(90 * k);
        for (i = 0; i < n; i++) {
          a = Math.random() * 6.2832;
          sp = 6.4 * Math.sqrt(1 - Math.pow(Math.random() * 2 - 1, 2));
          spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, col, { life: 95, tw: true, trail: 0.15 });
        }
        for (i = 0; i < n * 0.6; i++) {
          a = Math.random() * 6.2832;
          sp = 3.2 * Math.sqrt(1 - Math.pow(Math.random() * 2 - 1, 2));
          spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, col2, { life: 80, tw: true, trail: 0.1 });
        }
      }
    }

    function launch(o) {
      fsetup();
      if (off) return;
      o = o || {};
      const x = o.x == null ? FW * (0.12 + Math.random() * 0.76) : o.x;
      const ty = o.y == null ? FH * (0.14 + Math.random() * 0.34) : o.y;
      const g = 0.1;
      const v0 = Math.sqrt(2 * g * Math.max(60, FH + 10 - ty));
      const snd = o.sound === undefined ? sfx : !!o.sound;
      rockets.push({ snd: snd, x: x, y: FH + 12, vx: (Math.random() - 0.5) * 0.8, vy: -v0, g: g, ty: ty, type: o.type || shellType(), big: !!o.big, col: pickCol(), t: 0 });
      if (snd && window.Sound && Sound.fwLaunch) Sound.fwLaunch();
      kickfw();
    }

    function kickfw() { if (!fraf) { flast = performance.now(); fraf = requestAnimationFrame(floop); } }

    function floop(ts) {
      const dt = Math.min(2.2, (ts - flast) / 16.67);
      flast = ts;
      c.setTransform(fdpr, 0, 0, fdpr, 0, 0);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = 'rgba(0,0,0,' + (0.2 * Math.min(1.5, dt)) + ')';
      c.fillRect(0, 0, FW, FH);
      c.globalCompositeOperation = light ? 'source-over' : 'lighter';
      c.lineCap = 'round';
      let i;

      /* sky glow from each burst */
      for (i = glows.length - 1; i >= 0; i--) {
        const gl = glows[i];
        gl.life -= dt;
        if (gl.life <= 0) { glows.splice(i, 1); continue; }
        const f = gl.life / gl.max;
        const gr = c.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, gl.r);
        gr.addColorStop(0, 'hsla(' + gl.h + ',100%,' + (light ? '70%' : '75%') + ',' + (f * (light ? 0.18 : 0.26)) + ')');
        gr.addColorStop(1, 'hsla(' + gl.h + ',100%,60%,0)');
        c.fillStyle = gr;
        c.fillRect(gl.x - gl.r, gl.y - gl.r, gl.r * 2, gl.r * 2);
      }

      /* rockets */
      for (i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.vy += r.g * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.t += dt;
        const col = light ? [32, 95, 55] : [40, 100, 75];
        spark(r.x, r.y, (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.8, col, { life: 26 + Math.random() * 14, g: 0.03, drag: 0.95, size: 1.3, tw: true });
        spark(r.x, r.y, (Math.random() - 0.5) * 0.9, 0.3 + Math.random(), col, { life: 18, g: 0.04, drag: 0.94, size: 1 });
        c.fillStyle = light ? 'hsl(30,95%,55%)' : 'hsl(42,100%,88%)';
        c.beginPath(); c.arc(r.x, r.y, 2.1, 0, 6.2832); c.fill();
        if (r.vy > -1.1 || r.y <= r.ty) { rockets.splice(i, 1); explode(r.x, r.y, r.type, r.big, r.snd); }
      }

      /* sparks */
      for (i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.px = p.x; p.py = p.y;
        p.vx *= Math.pow(p.drag, dt);
        p.vy = p.vy * Math.pow(p.drag, dt) + p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          if (p.crack && ps.length < CAP) {
            for (let k = 0; k < 4; k++) spark(p.x, p.y, (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4, [50, 100, 85], { life: 14 + Math.random() * 10, size: 1.1, g: 0.04, tw: true });
          }
          ps.splice(i, 1); continue;
        }
        if (p.trail && Math.random() < p.trail * dt && ps.length < CAP) {
          spark(p.x, p.y, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, [p.h, p.s, Math.min(88, p.l + 8)], { life: 22 + Math.random() * 16, g: 0.035, drag: 0.94, size: 1, tw: false });
        }
        const f = p.life / p.max;
        let a = Math.pow(f, 0.8);
        if (p.tw && f < 0.45) a *= 0.35 + Math.random() * 0.65;
        const L = light ? p.l : (f > 0.82 && p.white ? Math.min(92, p.l + 22) : p.l);
        c.strokeStyle = 'hsla(' + p.h + ',' + p.s + '%,' + L + '%,' + a + ')';
        c.lineWidth = p.size * (0.5 + f * 0.7);
        c.beginPath(); c.moveTo(p.px, p.py); c.lineTo(p.x, p.y + 0.01); c.stroke();
        if (f > 0.7 && p.size > 1.5) {
          c.fillStyle = 'hsla(' + p.h + ',100%,' + (light ? 62 : 90) + '%,' + (a * 0.55) + ')';
          c.beginPath(); c.arc(p.x, p.y, p.size * 1.7, 0, 6.2832); c.fill();
        }
      }
      c.globalCompositeOperation = 'source-over';
      if (ps.length || rockets.length || glows.length) fraf = requestAnimationFrame(floop);
      else { fraf = null; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); }
    }

    function schedule(min, max, withSound) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (document.hidden) { schedule(min, max, withSound); return; }
        launch({ sound: withSound });
        if (!heartOnly && Math.random() < 0.35) setTimeout(function () { launch({ sound: false }); }, 260 + Math.random() * 300);
        schedule(min, max, withSound);
      }, min + Math.random() * (max - min));
    }

    return {
      launch: launch,
      /* ambient show: a shell every min..max ms (silent unless withSound) */
      start: function (min, max, withSound) { fsetup(); off = false; sfx = !!withSound; schedule(min || 2200, max || 4200, !!withSound); },
      /* stop everything now: no new shells, timers cancelled, sky cleared */
      stop: function () {
        clearTimeout(timer); timer = null; off = true;
        fwTimers.forEach(clearTimeout); fwTimers.length = 0;
        rockets.length = 0; ps.length = 0; glows.length = 0;
        if (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); }
      },
      setHeartOnly: function (b) { heartOnly = !!b; },
      /* a salvo of n shells over `span` ms */
      finale: function (n, span, soundOn) {
        fsetup();
        n = n || 8; span = span || 2600;
        for (let i = 0; i < n; i++) {
          fwTimers.push(setTimeout(function () {
            launch({ big: i === n - 1 || Math.random() < 0.2, type: i === n - 1 ? 'heart' : undefined, sound: soundOn === false ? false : i % 2 === 0 });
          }, (i / n) * span + Math.random() * 160));
        }
      },
      setLight: function (b) { light = !!b; },
      setSound: function (b) { sfx = !!b; }
    };
  })();

  /* colour palette for confetti follows the theme */
  function theme(name) {
    COLORS = name === 'light' ? LIGHT_COLORS : DARK_COLORS;
    fw.setLight(name === 'light');
  }

  window.FX = { burst: burst, shower: shower, tap: tap, fw: fw, theme: theme };
})();
