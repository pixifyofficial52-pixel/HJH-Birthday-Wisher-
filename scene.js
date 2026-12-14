/* ------------------------------------------------------------------
   scene.js — Three.js (r149 UMD) 3D layer
     Scene3D.init(canvas)       full-screen animated backdrop:
                                glossy hearts · butterflies · balloons · bubbles
                                + star dust + particle heart / particle "I Love U"
     Scene3D.setMode(name)      'warp' | 'hero' | 'calm' | 'love' | 'light'
     Scene3D.ready()            true once WebGL started
     Scene3D.mountHearts(...)   three glossy 3D hearts (tap-to-open screen)
   If WebGL / Three.js is unavailable everything silently no-ops and the
   CSS background is still shown.
------------------------------------------------------------------- */
(function () {
  'use strict';
  const T = window.THREE;
  const NOOP = {
    init: function () {}, setMode: function () {}, ready: function () { return false; },
    mountHearts: function () { return null; }
  };
  if (!T) { window.Scene3D = NOOP; return; }

  const isMobile = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || window.innerWidth < 760;
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const lerp = function (a, b, t) { return a + (b - a) * t; };
  const pickOf = function (a) { return a[(Math.random() * a.length) | 0]; };
  const safe = function (fn, fallback) { try { return fn(); } catch (e) { if (window.console) console.warn('[scene]', e); return fallback; } };

  /* mode presets: star speed, how many of each floating thing, particle heart/text, theme */
  const MODES = {
    warp:  { speed: 46,  balloons: 0,  hearts: 0, flies: 0, bubbles: 0,  love: 0, light: 0 },
    lock:  { speed: 0.6, balloons: 3,  hearts: 0, flies: 0, bubbles: 0,  love: 0, light: 0 },
    fly:   { speed: 1.6, balloons: 18, hearts: 16, flies: 0, bubbles: 0, love: 0, light: 0, boost: 2.3 },
    end:   { speed: 0.2, balloons: 14, hearts: 6, flies: 0, bubbles: 14, love: 0, light: 1 },
    hero:  { speed: 1.2, balloons: 7,  hearts: 6, flies: 4, bubbles: 0,  love: 0, light: 0 },
    calm:  { speed: 0.9, balloons: 5,  hearts: 5, flies: 3, bubbles: 0,  love: 0, light: 0 },
    love:  { speed: 0.3, balloons: 0,  hearts: 0, flies: 0, bubbles: 0,  love: 1, light: 0, stars: 0 },
    light: { speed: 0.2, balloons: 16, hearts: 7, flies: 5, bubbles: 14, love: 0, light: 1 }
  };
  const POOL = { balloons: 18, hearts: 16, flies: 6, bubbles: 16 };
  const MOBILE_K = 0.65;

  const BAL_DARK = [0xe9a98f, 0xf3d49c, 0xff7aa8, 0xc43d7e, 0x8a63ff, 0xfff1e0, 0xff9fbf];
  const BAL_LIGHT = [0xff9ec7, 0xffc2dc, 0xc9a7ff, 0xa8d8ff, 0xffd6a5, 0xffb3c7, 0xfff0f6, 0xb5ead7];
  const HEART_DARK = [0xff4d8d, 0xd81b4f, 0xf5c26b, 0xff8fb3, 0xa855f7];
  const HEART_LIGHT = [0xff7eb3, 0xff5c93, 0xffa6c9, 0xc79bff, 0xff9ecd];
  const FLY_SETS = [
    ['#ff6fa5', '#ffd1e3', '#fff3a8'],
    ['#b48cff', '#e5d4ff', '#ffe3a8'],
    ['#ffb347', '#ffe0a3', '#ff7aa8'],
    ['#5cc8ff', '#c9ecff', '#ffd1e3']
  ];

  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.22, 'rgba(255,255,255,0.6)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }

  /* soft "studio" environment so the balloons / hearts get real reflections */
  function envTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#fff6fb'); gr.addColorStop(0.5, '#c9b2ea'); gr.addColorStop(1, '#6a4a86');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.fillRect(60, 40, 120, 54);            // soft boxes
    g.fillRect(330, 28, 90, 70);
    g.fillStyle = 'rgba(255,214,230,.8)';
    g.fillRect(230, 150, 130, 34);
    const t = new T.CanvasTexture(c);
    t.mapping = T.EquirectangularReflectionMapping;
    t.encoding = T.sRGBEncoding;
    return t;
  }

  /* hand-painted butterfly wing (body edge at x = 0, right wing) */
  function wingTexture(set) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 128, 250, 128);
    grad.addColorStop(0, set[1]); grad.addColorStop(0.55, set[0]); grad.addColorStop(1, set[0]);
    const up = new Path2D('M2,122 C20,40 70,4 150,6 C215,8 252,40 246,84 C240,112 150,128 2,126 Z');
    const lo = new Path2D('M2,130 C90,128 190,138 196,184 C198,226 140,250 92,240 C44,230 10,190 2,134 Z');
    [up, lo].forEach(function (p, k) {
      g.save();
      g.fillStyle = grad; g.fill(p);
      g.clip(p);
      // soft inner glow
      const rg = g.createRadialGradient(40, 128, 4, 40, 128, 190);
      rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
      // veins
      g.strokeStyle = 'rgba(60,10,70,.28)'; g.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        g.beginPath(); g.moveTo(2, 126 + (k ? 6 : -2));
        const a = (k ? 0.15 : -0.95) + i * (k ? 0.22 : 0.3);
        g.lineTo(2 + Math.cos(a) * 270, 126 + Math.sin(a) * 270); g.stroke();
      }
      // spots along the rim
      g.fillStyle = set[2];
      for (let i = 0; i < 7; i++) {
        const a = (k ? 0.05 : -1.0) + i * (k ? 0.2 : 0.22);
        const r = k ? 150 : 215;
        g.beginPath(); g.arc(8 + Math.cos(a) * r * (k ? 0.95 : 1), 128 + Math.sin(a) * r * (k ? 0.62 : 0.55), 7 - i * 0.3, 0, 6.3); g.fill();
      }
      g.restore();
      g.lineWidth = 7; g.strokeStyle = 'rgba(55,12,70,.85)'; g.lineJoin = 'round'; g.stroke(p);
    });
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  }

  /* pear-shaped balloon body */
  function balloonGeometry() {
    const geo = new T.SphereGeometry(0.5, 32, 26);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ny = y / 0.5;
      if (ny < 0) { const k = 1 - 0.3 * Math.pow(-ny, 1.7); x *= k; z *= k; }
      pos.setXYZ(i, x, y * 1.16, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  /* heart outline → extruded glossy heart (shared) */
  let _heartGeo = null;
  function sharedHeart() { return _heartGeo || (_heartGeo = heartGeometry()); }

  /* sample a text string into particle targets (unit width = TW) */
  const TEXT_W = 6;
  function sampleText(str, count) {
    const cw = 760, ch = 240;
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    let fs = 190;
    const fam = 'Boldonse, Fredoka, "Arial Black", sans-serif';
    g.font = '400 ' + fs + 'px ' + fam;
    const m = g.measureText(str).width;
    fs = Math.floor(fs * Math.min(1, (cw - 40) / Math.max(1, m)));
    g.font = '400 ' + fs + 'px ' + fam;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText(str, cw / 2, ch / 2 + fs * 0.04);
    const data = g.getImageData(0, 0, cw, ch).data;
    const pts = [];
    let minY = ch, maxY = 0;
    for (let y = 0; y < ch; y += 2) {
      for (let x = 0; x < cw; x += 2) {
        if (data[(y * cw + x) * 4 + 3] > 140) { pts.push(x, y); if (y < minY) minY = y; if (y > maxY) maxY = y; }
      }
    }
    const n = pts.length / 2;
    if (!n) return null;
    const out = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const midY = (minY + maxY) / 2;
    // random order over ALL sampled pixels (raster order would only cover the top of the letters)
    const perm = new Uint32Array(n);
    for (let i = 0; i < n; i++) perm[i] = i;
    for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < count; i++) {
      const reuse = i >= n;
      const k = perm[i % n] * 2;
      const px = pts[k] + (reuse ? rnd(-1.4, 1.4) : 0), py = pts[k + 1] + (reuse ? rnd(-1.4, 1.4) : 0);
      const nx = px / cw - 0.5;
      out[i * 3] = nx * TEXT_W * (cw / (cw - 40)) * 0.98;
      out[i * 3 + 1] = -(py - midY) / cw * TEXT_W * 0.98;
      out[i * 3 + 2] = rnd(-0.07, 0.07);
      const t = nx + 0.5;                                  // rose → gold → rose
      const mix = Math.sin(t * Math.PI);
      col[i * 3] = 1; col[i * 3 + 1] = 0.42 + mix * 0.5; col[i * 3 + 2] = 0.62 - mix * 0.34;
    }
    // shuffle so the "assembly order" is random across the word
    for (let i = count - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      for (let q = 0; q < 3; q++) {
        let tmp = out[i * 3 + q]; out[i * 3 + q] = out[j * 3 + q]; out[j * 3 + q] = tmp;
        tmp = col[i * 3 + q]; col[i * 3 + q] = col[j * 3 + q]; col[j * 3 + q] = tmp;
      }
    }
    return { pos: out, col: col };
  }

  /* generic "particles fly in and form a shape" points object */
  function makeFormation(targets, colors, count, size) {
    const lp = new Float32Array(count * 3), ls = new Float32Array(count);
    for (let k = 0; k < count; k++) {
      const r = rnd(5, 11), th = rnd(0, 6.28), ph = Math.acos(rnd(-1, 1));
      lp[k * 3] = r * Math.sin(ph) * Math.cos(th);
      lp[k * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      lp[k * 3 + 2] = r * Math.cos(ph) - 2;
      ls[k] = Math.random();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(lp, 3));
    geo.setAttribute('aTarget', new T.BufferAttribute(targets, 3));
    geo.setAttribute('aColor', new T.BufferAttribute(colors, 3));
    geo.setAttribute('aSeed', new T.BufferAttribute(ls, 1));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { uProgress: { value: 0 }, uTime: { value: 0 }, uSize: { value: size * Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2) }, uScale: { value: 1 } },
      vertexShader: [
        'attribute vec3 aTarget; attribute vec3 aColor; attribute float aSeed;',
        'uniform float uProgress; uniform float uTime; uniform float uSize; uniform float uScale;',
        'varying vec3 vColor; varying float vAlpha;',
        'void main(){',
        '  float k = smoothstep(0.0, 1.0, clamp(uProgress * 1.35 - aSeed * 0.35, 0.0, 1.0));',
        '  vec3 tg = aTarget * uScale;',
        '  vec3 p = mix(position, tg, k);',
        '  float beat = 1.0 + (0.045 * sin(uTime * 5.2) + 0.022 * sin(uTime * 10.4)) * k;',
        '  p.xy *= beat;',
        '  p.y += sin(uTime * 2.2 + tg.x * 2.4) * 0.05 * k;',
        '  p += vec3(sin(uTime*0.8 + aSeed*30.0), cos(uTime*0.9 + aSeed*17.0), sin(uTime*0.7 + aSeed*9.0)) * 0.05 * (1.0 - k * 0.8);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  float tw = 0.75 + 0.25 * sin(uTime * 3.0 + aSeed * 60.0);',
        '  gl_PointSize = uSize * (0.6 + aSeed * 0.9) * tw * (8.0 / -mv.z);',
        '  gl_Position = projectionMatrix * mv;',
        '  float sweep = pow(max(0.0, sin(tg.x * 1.5 - uTime * 2.0)), 10.0);',
        '  vColor = aColor * (1.0 + 0.9 * sweep * k);',
        '  vAlpha = 0.3 + 0.7 * k;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vColor; varying float vAlpha;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5);',
        '  if (d > 0.5) discard;',
        '  gl_FragColor = vec4(vColor, smoothstep(0.5, 0.0, d) * vAlpha);',
        '}'
      ].join('\n')
    });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false;
    pts.visible = false;
    return { pts: pts, mat: mat };
  }

  /* =================================================================
     BACKDROP
  ================================================================= */
  let started = false;
  let targetMode = MODES.calm;
  let modeKey = 'calm';
  let modeSince = 0;

  function init(canvas) {
    if (started || !canvas) return;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { return; }
    started = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2));
    renderer.outputEncoding = T.sRGBEncoding;

    const scene = new T.Scene();
    const FOG_DARK = new T.Color(0x07040f), FOG_LIGHT = new T.Color(0xffd9e8);
    scene.fog = new T.FogExp2(0x07040f, 0.028);
    const camera = new T.PerspectiveCamera(55, 1, 0.1, 100);
    const CAM_Z = 8;
    camera.position.set(0, 0, CAM_Z);

    /* reflections */
    safe(function () {
      const pm = new T.PMREMGenerator(renderer);
      const tex = envTexture();
      scene.environment = pm.fromEquirectangular(tex).texture;
      tex.dispose(); pm.dispose();
    });

    /* lights */
    const amb = new T.AmbientLight(0x8a6fb0, 0.55); scene.add(amb);
    const lRose = new T.PointLight(0xff6f9f, 1.7, 0, 1); lRose.position.set(-5, 3, 5); scene.add(lRose);
    const lGold = new T.PointLight(0xffd08a, 1.5, 0, 1); lGold.position.set(5, -2, 6); scene.add(lGold);
    const lTop = new T.PointLight(0xffffff, 0.9, 0, 1); lTop.position.set(0, 6, 7); scene.add(lTop);
    const AMB_DARK = new T.Color(0x8a6fb0), AMB_LIGHT = new T.Color(0xfff0f6);

    /* ---------- stars / dust ---------- */
    const N = isMobile ? 800 : 1500;
    const sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), sv = new Float32Array(N);
    const pal = [[1, 0.97, 0.92], [1, 0.82, 0.45], [1, 0.5, 0.7], [0.65, 0.5, 1], [1, 1, 1]];
    function place(i, far) {
      sp[i * 3] = rnd(-17, 17);
      sp[i * 3 + 1] = rnd(-11, 11);
      sp[i * 3 + 2] = far ? rnd(-44, -38) : rnd(-44, 6);
    }
    for (let i = 0; i < N; i++) {
      place(i, false);
      const c = pal[(Math.random() * pal.length) | 0];
      const b = rnd(0.55, 1);
      sc[i * 3] = c[0] * b; sc[i * 3 + 1] = c[1] * b; sc[i * 3 + 2] = c[2] * b;
      sv[i] = rnd(0.6, 1.6);
    }
    const starGeo = new T.BufferGeometry();
    starGeo.setAttribute('position', new T.BufferAttribute(sp, 3));
    starGeo.setAttribute('color', new T.BufferAttribute(sc, 3));
    const stars = new T.Points(starGeo, new T.PointsMaterial({
      size: 0.13, map: glowTexture(), vertexColors: true, transparent: true, opacity: 0.95,
      depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true
    }));
    stars.frustumCulled = false;
    scene.add(stars);

    let visW = 8, visH = 8;

    /* generic rising-thing pool helper */
    function risePool(count, build) {
      const list = [];
      for (let i = 0; i < count; i++) {
        const it = build(i);
        it.g.visible = false;
        it.on = false; it.y = 0; it.x = 0; it.z = 0; it.ph = rnd(0, 6.28);
        list.push(it);
      }
      return list;
    }
    function spawn(it, wide) {
      it.on = true;
      it.x = rnd(-0.55, 0.55) * visW;
      it.z = rnd(-3.2, 1.2);
      it.y = -visH / 2 - rnd(1, 2 + visH * (wide ? 0.9 : 0.4));
      it.ph = rnd(0, 6.28);
    }

    /* ---------- balloons ---------- */
    const balGroup = new T.Group(); scene.add(balGroup);
    const balGeo = safe(balloonGeometry, new T.SphereGeometry(0.5, 24, 18));
    const knotGeo = new T.ConeGeometry(0.07, 0.14, 10);
    const stringGeo = new T.BufferGeometry().setFromPoints(new T.CatmullRomCurve3([
      new T.Vector3(0, -0.6, 0), new T.Vector3(0.07, -1.0, 0), new T.Vector3(-0.06, -1.5, 0),
      new T.Vector3(0.06, -2.05, 0), new T.Vector3(0, -2.7, 0)
    ]).getPoints(24));
    const balloons = risePool(POOL.balloons, function (i) {
      const g = new T.Group();
      const kind = i % 3;                                   // glossy · pearl · metallic foil
      const mat = new T.MeshPhysicalMaterial({
        color: 0xff7aa8, metalness: kind === 2 ? 0.85 : 0.1, roughness: kind === 2 ? 0.22 : 0.14,
        clearcoat: kind === 1 ? 0.6 : 1, clearcoatRoughness: 0.05, emissive: 0xff7aa8, emissiveIntensity: 0.1,
        envMapIntensity: 1.2
      });
      const body = new T.Mesh(balGeo, mat);
      const knot = new T.Mesh(knotGeo, mat);
      knot.rotation.z = Math.PI; knot.position.y = -0.63;
      const line = new T.Line(stringGeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
      g.add(body, knot, line);
      balGroup.add(g);
      return { g: g, mat: mat, rate: rnd(0.8, 1.5), sw: rnd(0.4, 0.9), sc: rnd(0.8, 1.25) };
    });
    function recolorBalloon(b, light) {
      const col = pickOf(light ? BAL_LIGHT : BAL_DARK);
      b.mat.color.set(col); b.mat.emissive.set(col);
    }

    /* ---------- floating glossy hearts ---------- */
    const heartGroup = new T.Group(); scene.add(heartGroup);
    const hearts = safe(function () {
      const geo = sharedHeart();
      return risePool(POOL.hearts, function (i) {
        const mat = new T.MeshPhysicalMaterial({ color: 0xff4d8d, metalness: 0.15, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0xff4d8d, emissiveIntensity: 0.22, envMapIntensity: 1.3 });
        const m = new T.Mesh(geo, mat);
        const g = new T.Group(); g.add(m);
        heartGroup.add(g);
        return { g: g, mat: mat, rate: rnd(0.45, 0.85), sc: rnd(0.55, 1.05), spin: rnd(0.6, 1.3) };
      });
    }, []);
    function recolorHeart(h, light) {
      const col = pickOf(light ? HEART_LIGHT : HEART_DARK);
      h.mat.color.set(col); h.mat.emissive.set(col);
    }

    /* ---------- butterflies ---------- */
    const flyGroup = new T.Group(); scene.add(flyGroup);
    const flies = safe(function () {
      const wingGeo = new T.PlaneGeometry(1, 0.96); wingGeo.translate(0.5, 0, 0);
      const texes = FLY_SETS.map(wingTexture);
      return risePool(POOL.flies, function (i) {
        const mat = new T.MeshBasicMaterial({ map: texes[i % texes.length], transparent: true, side: T.DoubleSide, depthWrite: false });
        const g = new T.Group();
        const wr = new T.Mesh(wingGeo, mat);
        const wl = new T.Mesh(wingGeo, mat); wl.scale.x = -1;
        const pivR = new T.Group(), pivL = new T.Group();
        pivR.add(wr); pivL.add(wl);
        const body = new T.Mesh(new T.CylinderGeometry(0.022, 0.03, 0.34, 8), new T.MeshBasicMaterial({ color: 0x3a1450 }));
        const ant = new T.LineSegments(new T.BufferGeometry().setFromPoints([
          new T.Vector3(0, 0.17, 0), new T.Vector3(-0.1, 0.34, 0), new T.Vector3(0, 0.17, 0), new T.Vector3(0.1, 0.34, 0)
        ]), new T.LineBasicMaterial({ color: 0x3a1450 }));
        g.add(pivR, pivL, body, ant);
        flyGroup.add(g);
        return { g: g, pivR: pivR, pivL: pivL, size: rnd(0.5, 0.82), flap: rnd(7, 11), ax: rnd(0.9, 1.9), ay: rnd(0.5, 1.2), fx: rnd(0.15, 0.32), fy: rnd(0.2, 0.4), vx: rnd(-0.35, 0.35), vy: rnd(0.1, 0.28), cx: 0, cy: 0, ox: 0, oy: 0, lx: 0 };
      });
    }, []);
    function spawnFly(f) {
      f.on = true;
      f.cx = rnd(-0.5, 0.5) * visW;
      f.cy = -visH / 2 - rnd(0.5, 2.5);
      f.z = rnd(-1.5, 1.6);
      f.ph = rnd(0, 6.28);
      f.g.scale.setScalar(f.size * (isMobile ? 0.9 : 1.15));
    }

    /* ---------- bubbles (light theme) ---------- */
    const bubGroup = new T.Group(); scene.add(bubGroup);
    const bubbles = safe(function () {
      const geo = new T.SphereGeometry(0.5, 24, 18);
      const tints = [0xffffff, 0xffd1e8, 0xd9c7ff, 0xcfeaff];
      return risePool(POOL.bubbles, function (i) {
        const mat = new T.MeshPhysicalMaterial({ color: tints[i % tints.length], metalness: 0, roughness: 0.02, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.2, depthWrite: false });
        mat.iridescence = 1; mat.iridescenceIOR = 1.35;
        const m = new T.Mesh(geo, mat);
        const g = new T.Group(); g.add(m);
        bubGroup.add(g);
        return { g: g, rate: rnd(0.35, 0.9), sc: rnd(0.25, 0.8), wob: rnd(0.5, 1.2) };
      });
    }, []);

    /* ---------- particle heart + particle "I Love U" ---------- */
    const heartN = isMobile ? 1600 : 2600;
    const ht = new Float32Array(heartN * 3), hc = new Float32Array(heartN * 3);
    let k = 0;
    while (k < heartN) {
      const x = rnd(-1.35, 1.35), y = rnd(-1.3, 1.3);
      const a = x * x + y * y - 1;
      if (a * a * a - x * x * y * y * y > 0) continue;
      ht[k * 3] = x; ht[k * 3 + 1] = y + 0.08; ht[k * 3 + 2] = rnd(-0.28, 0.28);
      const mix = clamp((y + 1.2) / 2.5, 0, 1);
      hc[k * 3] = 1; hc[k * 3 + 1] = 0.35 + mix * 0.5; hc[k * 3 + 2] = 0.55 - mix * 0.25;
      k++;
    }
    const loveHeart = makeFormation(ht, hc, heartN, 4.4);
    scene.add(loveHeart.pts);
    let loveText = null;
    const textN = isMobile ? 3800 : 6200;
    safe(function () {
      const build = function () {
        const word = (window.CONFIG && CONFIG.text && CONFIG.text.iLoveYou && CONFIG.text.iLoveYou.word) || 'I Love U';
        const s = sampleText(word, textN);
        if (!s || loveText) return;
        loveText = makeFormation(s.pos, s.col, textN, 3.6);
        scene.add(loveText.pts);
        layout();
      };
      if (document.fonts && document.fonts.load) {
        Promise.race([document.fonts.load('400 120px Boldonse'), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { safe(build); }, function () { safe(build); });
      } else build();
    });

    /* ---------- layout ---------- */
    function layout() {
      const w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      visH = 2 * CAM_Z * Math.tan((camera.fov * Math.PI) / 360);
      visW = visH * camera.aspect;
      const bs = clamp(visW * 0.2, 0.75, 1.7);
      balloons.forEach(function (b) { b.g.scale.setScalar(b.sc * bs * 0.75); });
      hearts.forEach(function (hh) { hh.g.scale.setScalar(hh.sc * clamp(visW * 0.16, 0.5, 1.2)); });
      bubbles.forEach(function (bb) { bb.g.scale.setScalar(bb.sc * clamp(visW * 0.28, 0.7, 1.6)); });
      flies.forEach(function (f) { f.g.scale.setScalar(f.size * (isMobile ? 0.9 : 1.15)); });
      const hs = Math.min(visW * 0.6, visH * 0.27) / 2.3;
      loveHeart.mat.uniforms.uScale.value = hs;
      loveHeart.pts.position.y = visH * 0.17;
      if (loveText) {
        loveText.mat.uniforms.uScale.value = Math.min(visW * 0.88 / TEXT_W, visH * 0.2 / 2.0);
        loveText.pts.position.y = -visH * 0.1;
      }
    }
    layout();
    window.addEventListener('resize', layout);

    /* pointer parallax */
    const ptr = { x: 0, y: 0 };
    window.addEventListener('pointermove', function (e) {
      ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    /* ---------- loop ---------- */
    const cur = { speed: 0.9, love: 0, light: 0, stars: 1 };
    const tmpCol = new T.Color();
    let last = performance.now(), time = 0;
    const want = function (n) { return Math.round(n * (isMobile ? MOBILE_K : 1)); };

    function updateRisers(list, n, dt, topPad, moveFn, respawn, recolor) {
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        if (!it.on) {
          if (i < n) { respawn(it); if (recolor) recolor(it, targetMode.light > 0.5); it.g.visible = true; }
          else continue;
        }
        moveFn(it, i, dt);
        if (it.y > visH / 2 + topPad) {
          if (i < n) { respawn(it); if (recolor) recolor(it, targetMode.light > 0.5); it.y = -visH / 2 - rnd(1, 2.5); }
          else { it.on = false; it.g.visible = false; }
        }
      }
    }

    let failed = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      if (failed > 30) return;
      try { tick(now); } catch (e) { failed++; if (failed === 1 && window.console) console.warn('[scene]', e); }
    }
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      const m = targetMode;
      cur.speed += (m.speed - cur.speed) * Math.min(1, dt * 2.2);
      const dl = dt / (m.love > cur.love ? 3.4 : 1.0);          // fixed-time assembly so the words always finish
      cur.love = m.love > cur.love ? Math.min(m.love, cur.love + dl) : Math.max(m.love, cur.love - dl);
      cur.stars += ((m.stars == null ? 1 : m.stars) - cur.stars) * Math.min(1, dt * 2.5);
      cur.light += (m.light - cur.light) * Math.min(1, dt * 1.1);

      /* theme: fog, ambient, stars */
      scene.fog.color.copy(FOG_DARK).lerp(FOG_LIGHT, cur.light);
      scene.fog.density = lerp(0.028, 0.016, cur.light);
      amb.color.copy(AMB_DARK).lerp(AMB_LIGHT, cur.light);
      amb.intensity = lerp(0.55, 1.1, cur.light);
      lRose.intensity = lerp(1.7, 1.1, cur.light);
      stars.material.opacity = 0.95 * (1 - cur.light) * cur.stars;
      stars.visible = cur.light < 0.98 && cur.stars > 0.02;

      /* stars */
      if (stars.visible) {
        const pa = starGeo.attributes.position.array;
        for (let i = 0; i < N; i++) {
          pa[i * 3 + 2] += cur.speed * sv[i] * dt;
          pa[i * 3 + 1] += Math.sin(time * 0.3 + i) * 0.0015;
          if (pa[i * 3 + 2] > 7) place(i, true);
        }
        starGeo.attributes.position.needsUpdate = true;
        stars.rotation.z = Math.sin(time * 0.05) * 0.04;
      }

      /* balloons */
      updateRisers(balloons, want(m.balloons), dt, 3.4, function (b, i) {
        b.y += b.rate * dt * (m.light ? 1.25 : 1) * (m.boost || 1);
        b.g.position.set(b.x + Math.sin(time * b.sw + b.ph) * 0.22, b.y, b.z);
        b.g.rotation.z = Math.sin(time * b.sw + b.ph) * 0.1;
        b.g.rotation.y += dt * 0.5;
      }, function (b) { spawn(b, true); }, recolorBalloon);

      /* hearts */
      updateRisers(hearts, want(m.hearts), dt, 1.6, function (h) {
        h.y += h.rate * dt * (m.boost || 1);
        h.g.position.set(h.x + Math.sin(time * 0.7 + h.ph) * 0.35, h.y, h.z);
        h.g.rotation.y += dt * h.spin;
        h.g.rotation.z = Math.sin(time * 0.9 + h.ph) * 0.3;
        h.g.rotation.x = Math.sin(time * 0.6 + h.ph) * 0.2;
      }, function (h) { spawn(h, true); }, recolorHeart);

      /* bubbles */
      updateRisers(bubbles, want(m.bubbles), dt, 1.6, function (b) {
        b.y += b.rate * dt;
        const s = b.sc * clamp(visW * 0.28, 0.7, 1.6);
        b.g.position.set(b.x + Math.sin(time * b.wob + b.ph) * 0.3, b.y, b.z);
        b.g.scale.set(s * (1 + Math.sin(time * 2.1 + b.ph) * 0.03), s * (1 - Math.sin(time * 2.1 + b.ph) * 0.03), s);
      }, function (b) { spawn(b, true); });

      /* butterflies: lazy figure-eight flight while drifting upward, then across */
      const nf = want(m.flies);
      for (let i = 0; i < flies.length; i++) {
        const f = flies[i];
        if (!f.on) {
          if (i < nf) { spawnFly(f); f.g.visible = true; } else continue;
        }
        f.cx += f.vx * dt;
        f.cy += f.vy * dt * 1.4;
        const tt = time + f.ph;
        const px = f.cx + Math.sin(tt * f.fx * 2.4) * f.ax;
        const py = f.cy + Math.sin(tt * f.fy * 3.1) * f.ay * 0.5;
        const vx = px - f.lx; f.lx = px;
        f.g.position.set(px, py, f.z);
        const fl = Math.sin(time * f.flap + f.ph);
        const ang = 0.15 + (fl * 0.5 + 0.5) * 1.15;
        f.pivR.rotation.y = -ang;
        f.pivL.rotation.y = ang;
        f.g.rotation.z = clamp(-vx * 9, -0.5, 0.5);
        f.g.rotation.x = 0.35 + Math.sin(tt * 1.3) * 0.12;
        if (f.cy > visH / 2 + 1.5 || Math.abs(f.cx) > visW * 0.9) {
          if (i < nf) spawnFly(f); else { f.on = false; f.g.visible = false; }
        }
      }

      /* particle heart + text */
      loveHeart.mat.uniforms.uProgress.value = cur.love;
      loveHeart.mat.uniforms.uTime.value = time;
      loveHeart.pts.visible = cur.love > 0.004;
      if (loveText) {
        loveText.mat.uniforms.uProgress.value = clamp(cur.love * 1.3 - 0.2, 0, 1);
        loveText.mat.uniforms.uTime.value = time;
        loveText.pts.visible = cur.love > 0.04;
      }

      /* lights + camera */
      lRose.position.x = -5 + Math.sin(time * 0.4) * 2;
      lGold.position.y = -2 + Math.cos(time * 0.35) * 2;
      camera.position.x += (ptr.x * 0.6 - camera.position.x) * Math.min(1, dt * 2);
      camera.position.y += (-ptr.y * 0.4 - camera.position.y) * Math.min(1, dt * 2);
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
    modeSince = 0;
    Scene3D.time = function () { return time; };
  }

  function setMode(name) {
    modeKey = name;
    targetMode = MODES[name] || MODES.calm;
    modeSince = 0;
  }

  /* =================================================================
     3D HEARTS (tap to open)
  ================================================================= */
  function heartGeometry() {
    const pts = [];
    const n = 140;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push(new T.Vector2(x / 32, y / 32));
    }
    const shape = new T.Shape(pts);
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.2, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.11,
      bevelOffset: 0, bevelSegments: 10, curveSegments: 16
    });
    geo.center();
    geo.computeBoundingBox();
    const w = geo.boundingBox.max.x - geo.boundingBox.min.x;
    geo.scale(1 / w, 1 / w, 1 / w);
    return smoothGeometry(geo);
  }

  /* weld duplicate vertices so the bevel shades smoothly instead of faceted */
  function smoothGeometry(geo) {
    const pos = geo.attributes.position;
    const map = new Map();
    const out = [], idx = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const key = Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
      let k = map.get(key);
      if (k === undefined) { k = out.length / 3; map.set(key, k); out.push(x, y, z); }
      idx.push(k);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(out, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function mountHearts(canvas, opts) {
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0, 10);
    safe(function () {
      const pm = new T.PMREMGenerator(renderer);
      const tex = envTexture();
      scene.environment = pm.fromEquirectangular(tex).texture;
      tex.dispose(); pm.dispose();
    });
    scene.add(new T.AmbientLight(0xffffff, 0.5));
    const l1 = new T.PointLight(0xfff0e0, 1.9, 0, 1); l1.position.set(-3, 4, 7); scene.add(l1);
    const l2 = new T.PointLight(0xff7aa8, 1.5, 0, 1); l2.position.set(4, -2, 6); scene.add(l2);
    const l3 = new T.PointLight(0x9b7bff, 1.2, 0, 1); l3.position.set(0, 2, -4); scene.add(l3);

    const geo = sharedHeart();
    const hitGeo = new T.SphereGeometry(0.62, 12, 8);
    const items = [];
    const hits = [];
    opts.colors.forEach(function (col, i) {
      const mat = new T.MeshPhysicalMaterial({
        color: col, metalness: 0.2, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04,
        emissive: col, emissiveIntensity: 0.22, envMapIntensity: 1.3
      });
      const m = new T.Mesh(geo, mat);
      scene.add(m);
      const h = new T.Mesh(hitGeo, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      h.userData.i = i;
      scene.add(h);
      hits.push(h);
      items.push({ m: m, h: h, ph: i * 1.7, spinT: 0, done: false, base: 1 });
    });

    let scale = 1;
    function layout() {
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 160;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const visH = 2 * 10 * Math.tan((camera.fov * Math.PI) / 360);
      const visW = visH * camera.aspect;
      const colW = visW / items.length;
      scale = Math.min(colW * 0.82, visH * 0.8);
      items.forEach(function (it, i) {
        it.x = (i - (items.length - 1) / 2) * colW;
        it.h.position.set(it.x, 0, 0);
        it.h.scale.setScalar(scale * 1.15);
      });
    }
    layout();
    const onResize = function () { layout(); };
    window.addEventListener('resize', onResize);

    let alive = true, last = performance.now(), time = 0;
    function frame(now) {
      if (!alive) return;
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      items.forEach(function (it, i) {
        let ry = Math.sin(time * 0.8 + it.ph) * 0.55;
        let pulse = 1 + 0.045 * Math.pow(Math.max(0, Math.sin(time * 3 + it.ph)), 6);
        if (it.spinT > 0) {
          it.spinT = Math.max(0, it.spinT - dt);
          const p = 1 - it.spinT / 1.0;
          ry += (1 - Math.pow(1 - p, 3)) * Math.PI * 2;
          pulse *= 1 + 0.3 * Math.sin(p * Math.PI);
        }
        it.m.rotation.y = ry;
        it.m.rotation.x = Math.sin(time * 0.6 + it.ph) * 0.1;
        it.m.position.set(it.x, Math.sin(time * 1.1 + it.ph) * 0.06 * scale * 3, 0);
        it.m.scale.setScalar(scale * pulse * (it.done ? 0.92 : 1));
      });
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);

    const ray = new T.Raycaster();
    const v = new T.Vector2();
    return {
      pick: function (cx, cy) {
        const r = canvas.getBoundingClientRect();
        v.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(v, camera);
        const hit = ray.intersectObjects(hits, false)[0];
        return hit ? hit.object.userData.i : -1;
      },
      spin: function (i) { if (items[i]) items[i].spinT = 1.0; },
      setDone: function (i) {
        const it = items[i];
        if (!it) return;
        it.done = true;
        it.m.material.color.set(0xf1c27d);
        it.m.material.emissive.set(0xc98a2b);
        it.m.material.metalness = 0.55;
      },
      dispose: function () {
        alive = false;
        window.removeEventListener('resize', onResize);
        renderer.dispose();
      }
    };
  }

  const Scene3D = { init: init, setMode: setMode, mountHearts: mountHearts, ready: function () { return started; } };
  window.Scene3D = Scene3D;
})();
