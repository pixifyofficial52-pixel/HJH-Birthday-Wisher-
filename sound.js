/* ------------------------------------------------------------------
   sound.js — every sound effect is synthesised with the Web Audio API,
   so there are NO audio files to download or host.
------------------------------------------------------------------- */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, noiseBuf = null;
  let muted = false, activated = false;

  function ensure() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function canUse() {
    return activated || (navigator.userActivation && navigator.userActivation.hasBeenActive);
  }

  // Runs fn(ctx) only when audio is allowed and running.
  function run(fn) {
    if (muted || !AC) return;
    if (!ctx && !canUse()) return;
    const c = ensure();
    if (!c) return;
    if (c.state === 'running') { fn(c); return; }
    if (canUse()) {
      c.resume().then(function () { if (c.state === 'running') fn(c); }).catch(function () {});
    }
  }

  function envelope(g, t0, d, v, a, swell) {
    g.gain.setValueAtTime(0.0001, t0);
    if (swell) {
      g.gain.exponentialRampToValueAtTime(v, t0 + d * 0.93);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    } else {
      g.gain.exponentialRampToValueAtTime(v, t0 + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    }
  }

  function tone(c, o) {
    const t0 = c.currentTime + (o.t || 0);
    const d = o.d || 0.15;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
    envelope(g, t0, d, o.v == null ? 0.25 : o.v, o.a || 0.008, o.swell);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + d + 0.05);
  }

  function noise(c, o) {
    const t0 = c.currentTime + (o.t || 0);
    const d = Math.min(o.d || 0.3, 6);
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
    const g = c.createGain();
    envelope(g, t0, d, o.v || 0.3, Math.min(0.03, d / 3), o.swell);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + d + 0.05);
  }

  const NOTES = [523.25, 659.25, 783.99, 1046.5];

  const Sound = {
    unlock: function () {
      activated = true;
      if (!AC) return;
      const c = ensure();
      if (c && c.state !== 'running') c.resume().catch(function () {});
    },
    get muted() { return muted; },
    setMuted: function (m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.9;
    },

    /* soft glassy tap on anything */
    tap: function () {
      run(function (c) {
        tone(c, { f: 640, f2: 980, d: 0.09, v: 0.14 });
        tone(c, { f: 1320, d: 0.06, t: 0.03, v: 0.05 });
      });
    },
    pop: function () {
      run(function (c) {
        tone(c, { f: 380, f2: 1100, d: 0.13, v: 0.26 });
        tone(c, { f: 1500, d: 0.07, t: 0.04, v: 0.08 });
      });
    },
    pop2: function () {
      run(function (c) {
        tone(c, { f: 520, f2: 1500, d: 0.14, v: 0.26 });
        tone(c, { f: 2000, d: 0.08, t: 0.05, v: 0.09 });
      });
    },
    tick: function () {
      run(function (c) { tone(c, { f: 1500, d: 0.035, type: 'square', v: 0.04 }); });
    },
    sparkle: function () {
      run(function (c) {
        [1318, 1568, 1760, 2093, 2637, 3136].forEach(function (f, i) {
          tone(c, { f: f, d: 0.28, t: i * 0.06, v: 0.08, type: 'triangle' });
        });
      });
    },
    twinkle: function () {
      run(function (c) { tone(c, { f: 2349, d: 0.3, v: 0.05, type: 'triangle' }); });
    },
    chime: function () {
      run(function (c) {
        NOTES.forEach(function (f, i) {
          tone(c, { f: f, d: 1.1, t: i * 0.05, v: 0.12, type: 'triangle' });
        });
      });
    },
    whoosh: function () {
      run(function (c) {
        noise(c, { d: 0.75, f: 250, f2: 2800, q: 0.8, v: 0.28 });
        tone(c, { f: 180, f2: 700, d: 0.5, v: 0.05, type: 'sawtooth' });
      });
    },
    /* cinematic */
    boom: function () {
      run(function (c) {
        tone(c, { f: 95, f2: 28, d: 1.5, v: 0.65, a: 0.004 });
        tone(c, { f: 55, d: 1.9, v: 0.22 });
        noise(c, { d: 0.6, f: 320, f2: 60, type: 'lowpass', v: 0.32 });
      });
    },
    riser: function (dur) {
      dur = dur || 2.4;
      run(function (c) {
        noise(c, { d: dur, f: 200, f2: 7500, q: 1.1, v: 0.2, swell: true });
        tone(c, { f: 110, f2: 880, d: dur, v: 0.05, type: 'sawtooth', swell: true });
        tone(c, { f: 220, f2: 1760, d: dur, v: 0.05, swell: true });
      });
    },
    count: function (i) {
      const f = [523.25, 659.25, 783.99][i] || 880;
      run(function (c) {
        tone(c, { f: 120, f2: 48, d: 0.3, v: 0.45 });
        tone(c, { f: f, d: 0.5, v: 0.17, type: 'triangle' });
        tone(c, { f: f * 2, d: 0.35, t: 0.02, v: 0.05 });
      });
    },
    cut: function () {
      run(function (c) {
        noise(c, { d: 0.16, f: 4000, type: 'highpass', v: 0.4 });
        tone(c, { f: 220, f2: 60, d: 0.3, v: 0.28, type: 'sawtooth' });
        tone(c, { f: 1800, f2: 400, d: 0.12, v: 0.1, type: 'square' });
      });
    },
    boing: function () {
      run(function (c) {
        tone(c, { f: 200, f2: 700, d: 0.22, v: 0.22 });
        tone(c, { f: 700, f2: 300, d: 0.2, t: 0.2, v: 0.14 });
      });
    },
    kiss: function () {
      run(function (c) {
        tone(c, { f: 700, f2: 1700, d: 0.09, v: 0.2 });
        noise(c, { d: 0.06, f: 2600, q: 2, v: 0.26, t: 0.08 });
        tone(c, { f: 1100, f2: 500, d: 0.1, t: 0.1, v: 0.11 });
      });
    },
    no: function () {
      run(function (c) {
        tone(c, { f: 440, f2: 260, d: 0.3, v: 0.2, type: 'triangle' });
        tone(c, { f: 330, f2: 170, d: 0.4, t: 0.25, v: 0.18, type: 'triangle' });
      });
    },
    yes: function () {
      run(function (c) {
        [659.25, 783.99, 987.77, 1318.5].forEach(function (f, i) {
          tone(c, { f: f, d: 0.35, t: i * 0.08, v: 0.15, type: 'triangle' });
        });
      });
    },
    heart: function () {
      run(function (c) {
        tone(c, { f: 130, f2: 70, d: 0.18, v: 0.5 });
        tone(c, { f: 130, f2: 70, d: 0.2, t: 0.2, v: 0.4 });
        tone(c, { f: 1568, d: 0.35, t: 0.3, v: 0.08, type: 'triangle' });
      });
    },
    paper: function () {
      run(function (c) {
        noise(c, { d: 0.22, f: 3500, type: 'highpass', v: 0.13 });
        noise(c, { d: 0.28, f: 2800, type: 'highpass', v: 0.11, t: 0.25 });
      });
    },
    fanfare: function () {
      run(function (c) {
        NOTES.forEach(function (f, i) {
          tone(c, { f: f, d: 0.35, t: i * 0.11, v: 0.16, type: 'triangle' });
          tone(c, { f: f * 2, d: 0.3, t: i * 0.11, v: 0.04 });
        });
        NOTES.forEach(function (f) {
          tone(c, { f: f, d: 1.2, t: 0.5, v: 0.1, type: 'triangle' });
        });
      });
    },
    /* music-box "Happy Birthday" (public domain tune) */
    bday: function () {
      run(function (c) {
        const G4 = 392, A4 = 440, B4 = 493.88, C5 = 523.25, D5 = 587.33,
              E5 = 659.25, F5 = 698.46, G5 = 783.99;
        const seq = [
          [G4, .75], [G4, .25], [A4, 1], [G4, 1], [C5, 1], [B4, 2],
          [G4, .75], [G4, .25], [A4, 1], [G4, 1], [D5, 1], [C5, 2],
          [G4, .75], [G4, .25], [G5, 1], [E5, 1], [C5, 1], [B4, 1], [A4, 1],
          [F5, .75], [F5, .25], [E5, 1], [C5, 1], [D5, 1], [C5, 2]
        ];
        const beat = 0.27;
        let t = 0.05;
        seq.forEach(function (n) {
          const d = n[1] * beat;
          tone(c, { f: n[0], d: d + 0.35, t: t, v: 0.15, type: 'triangle' });
          tone(c, { f: n[0] * 2, d: 0.25, t: t, v: 0.05 });
          t += d;
        });
      });
    }
  };

  /* ---------- extra effects (v3) ---------- */
  Sound.type = function () {
    run(function (c) { tone(c, { f: 1900 + Math.random() * 500, d: 0.03, v: 0.025, type: 'triangle' }); });
  };
  Sound.key = function () {
    run(function (c) {
      tone(c, { f: 880, f2: 1250, d: 0.07, v: 0.16 });
      tone(c, { f: 1760, d: 0.05, t: 0.02, v: 0.05, type: 'triangle' });
    });
  };
  Sound.wrong = function () {
    run(function (c) {
      tone(c, { f: 220, d: 0.16, v: 0.2, type: 'square' });
      tone(c, { f: 165, d: 0.26, t: 0.15, v: 0.2, type: 'square' });
    });
  };
  Sound.unlock2 = function () {
    run(function (c) {
      noise(c, { d: 0.12, f: 3000, type: 'highpass', v: 0.2 });
      [783.99, 1046.5, 1318.5, 1568].forEach(function (f, i) { tone(c, { f: f, d: 0.5, t: 0.1 + i * 0.09, v: 0.13, type: 'triangle' }); });
    });
  };
  /* firework: whistle up, then a deep thump with a crackle */
  Sound.fwLaunch = function () {
    run(function (c) {
      noise(c, { d: 0.7, f: 900, f2: 3600, q: 3, v: 0.07, swell: true });
      tone(c, { f: 700, f2: 2400, d: 0.7, v: 0.02, swell: true });
    });
  };
  Sound.fwBoom = function (big) {
    run(function (c) {
      tone(c, { f: big ? 110 : 140, f2: 36, d: big ? 1.1 : 0.8, v: big ? 0.42 : 0.3, a: 0.003 });
      noise(c, { d: 0.45, f: 1800, f2: 180, type: 'lowpass', v: big ? 0.3 : 0.2 });
      for (let i = 0; i < (big ? 7 : 4); i++) {
        noise(c, { d: 0.05, f: 4200 + Math.random() * 2500, type: 'highpass', v: 0.1, t: 0.12 + Math.random() * 0.7 });
      }
    });
  };

  /* ---------- background music: song.mp3 in the root folder ---------- */
  const CF = (window.CONFIG && CONFIG.settings) || {};
  let audio = null, musicWanted = false, musicVol = CF.musicVolume == null ? 0.6 : CF.musicVolume;
  const music = {
    start: function () {
      musicWanted = true;
      if (!audio) {
        audio = new Audio(CF.musicFile || 'song.mp3');
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = musicVol;
        audio.addEventListener('error', function () { /* no song.mp3 yet — stay silent */ });
      }
      const p = audio.play();
      if (p && p.catch) p.catch(function () { /* retried on the next tap */ });
    },
    duck: function (on) {
      if (!audio) return;
      audio.volume = on ? musicVol * 0.45 : musicVol;
    }
  };
  Sound.music = music;
  document.addEventListener('visibilitychange', function () {
    if (!audio || !musicWanted) return;
    if (document.hidden) audio.pause(); else audio.play().catch(function () {});
  });
  // if the browser blocked the first attempt, any further tap starts it
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      if (musicWanted && audio && audio.paused && !document.hidden) audio.play().catch(function () {});
    }, { passive: true });
  });

  window.Sound = Sound;

  // unlock audio on the very first user gesture
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, Sound.unlock, { passive: true });
  });
})();
