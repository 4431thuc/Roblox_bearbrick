'use strict';
/* ---------- Cờ công sở — audio (Web Audio, synthesized). Bật/tắt theo nút âm thanh của game chính ---------- */
const AU = { ctx: null, on: { m: false, s: false }, mode: 'prep', next: 0, step: 0, last: {}, motif: null };
const mtof = m => 440 * 2 ** ((m - 69) / 12);
function ainit() {
  if (!OFFICE.active) return;
  try {
    if (!AU.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      const c = (AU.ctx = new A());
      AU.master = c.createGain();
      AU.master.gain.value = 0.9;
      AU.master.connect(c.destination);
      AU.sfx = c.createGain();
      AU.sfx.gain.value = AU.on.s ? 0.5 : 0;
      AU.sfx.connect(AU.master);
      AU.mus = c.createGain();
      AU.mus.gain.value = AU.on.m ? 0.22 : 0;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3400;
      AU.mus.connect(lp);
      lp.connect(AU.master);
      AU.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const ch = AU.nb.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      AU.next = c.currentTime + 0.1;
      setInterval(sched, 25);
    }
    if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {});
  } catch (e) {}
}
function tone(f, d, o = {}) {
  const c = AU.ctx;
  if (!c) return;
  const t = (o.at ?? c.currentTime) + (o.dl || 0);
  const os = c.createOscillator(),
    g = c.createGain();
  os.type = o.type || 'sine';
  os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.v ?? 0.3, t + (o.a || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let n = os;
  if (o.lp) {
    const fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = o.lp;
    os.connect(fl);
    n = fl;
  }
  n.connect(g);
  g.connect(o.bus || AU.sfx);
  os.start(t);
  os.stop(t + d + 0.05);
}
function noise(d, o = {}) {
  const c = AU.ctx;
  if (!c) return;
  const t = (o.at ?? c.currentTime) + (o.dl || 0);
  const s = c.createBufferSource();
  s.buffer = AU.nb;
  const fl = c.createBiquadFilter();
  fl.type = o.ft || 'bandpass';
  fl.frequency.setValueAtTime(o.f || 1000, t);
  if (o.fe) fl.frequency.exponentialRampToValueAtTime(o.fe, t + d);
  fl.Q.value = o.q || 1;
  const g = c.createGain();
  g.gain.setValueAtTime(o.v ?? 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl);
  fl.connect(g);
  g.connect(o.bus || AU.sfx);
  s.start(t, Math.random() * 0.6);
  s.stop(t + d + 0.05);
}
const THR = { hit: 0.05, slash: 0.05, punch: 0.05, shoot: 0.06, death: 0.08, heal: 0.15, crit: 0.08, dodge: 0.1 };
function sfx(n) {
  if (!AU.ctx || !AU.on.s) return;
  const now = AU.ctx.currentTime;
  if (THR[n] && AU.last[n] && now - AU.last[n] < THR[n]) return;
  AU.last[n] = now;
  const T = (f, d, o) => tone(f, d, o),
    N = (d, o) => noise(d, o);
  switch (n) {
    case 'click':
      T(740, 0.05, { type: 'square', v: 0.08, lp: 2500 });
      break;
    case 'buy':
      T(988, 0.07, { type: 'square', v: 0.12, lp: 3000 });
      T(1319, 0.16, { type: 'square', v: 0.12, lp: 3000, dl: 0.07 });
      break;
    case 'roll':
      N(0.16, { f: 700, fe: 3500, q: 0.8, v: 0.25 });
      N(0.14, { f: 900, fe: 4000, q: 0.8, v: 0.2, dl: 0.1 });
      break;
    case 'pick':
      T(320, 0.08, { to: 480, type: 'triangle', v: 0.2 });
      break;
    case 'drop':
      T(200, 0.1, { to: 110, type: 'triangle', v: 0.3 });
      N(0.07, { ft: 'lowpass', f: 600, v: 0.25 });
      break;
    case 'sell':
      T(1319, 0.08, { type: 'square', v: 0.1, lp: 2500 });
      T(880, 0.08, { type: 'square', v: 0.1, lp: 2500, dl: 0.07 });
      T(587, 0.14, { type: 'square', v: 0.1, lp: 2500, dl: 0.14 });
      break;
    case 'combine':
      [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0.18, { type: 'triangle', v: 0.2, dl: i * 0.07 }));
      N(0.4, { ft: 'highpass', f: 6000, v: 0.12, dl: 0.3 });
      break;
    case 'level':
      [392, 523, 659].forEach((f, i) => T(f, 0.15, { type: 'square', v: 0.1, lp: 2600, dl: i * 0.08 }));
      break;
    case 'start':
      T(1047, 0.35, { v: 0.25, type: 'triangle' });
      T(784, 0.6, { v: 0.25, type: 'triangle', dl: 0.22 });
      T(2094, 0.3, { v: 0.05, dl: 0.0 });
      N(0.25, { f: 3000, v: 0.08, dl: 0.05 });
      break;
    case 'win':
      [523, 659, 784].forEach((f, i) => T(f, 0.14, { type: 'square', v: 0.13, lp: 3000, dl: i * 0.11 }));
      T(1047, 0.55, { type: 'square', v: 0.15, lp: 3000, dl: 0.33 });
      T(784, 0.55, { type: 'triangle', v: 0.12, dl: 0.33 });
      break;
    case 'lose':
      [
        [392, 370],
        [349, 330],
        [311, 233],
      ].forEach(([a, b], i) => T(a, i === 2 ? 0.8 : 0.3, { to: b, type: 'sawtooth', v: 0.12, lp: 1200, dl: i * 0.32 }));
      break;
    case 'punch':
      N(0.07, { ft: 'lowpass', f: 500, v: 0.35 });
      T(140, 0.09, { to: 60, v: 0.3 });
      break;
    case 'slash':
      N(0.09, { ft: 'highpass', f: 2500, fe: 6000, v: 0.18 });
      break;
    case 'shoot':
      T(900, 0.05, { to: 1500, type: 'triangle', v: 0.06 });
      break;
    case 'hit':
      N(0.05, { f: 1500, v: 0.12 });
      break;
    case 'crit':
      T(1800, 0.08, { to: 900, type: 'square', v: 0.08, lp: 4000 });
      N(0.08, { ft: 'highpass', f: 3000, v: 0.15 });
      break;
    case 'dodge':
      N(0.12, { f: 2500, fe: 600, q: 2, v: 0.12 });
      break;
    case 'death':
      T(420, 0.3, { to: 140, type: 'triangle', v: 0.2 });
      break;
    case 'nuke':
      T(1300, 0.28, { to: 180, type: 'sawtooth', v: 0.12, lp: 3000 });
      N(0.2, { f: 1200, v: 0.15 });
      break;
    case 'boom':
      N(0.55, { ft: 'lowpass', f: 900, fe: 80, v: 0.5 });
      T(95, 0.5, { to: 38, v: 0.45 });
      break;
    case 'heal':
      [784, 988, 1175].forEach((f, i) => T(f, 0.35, { v: 0.12, dl: i * 0.06 }));
      break;
    case 'shield':
      T(523, 0.35, { to: 1047, type: 'triangle', v: 0.14 });
      T(659, 0.35, { to: 1319, type: 'triangle', v: 0.08, dl: 0.05 });
      break;
    case 'stun':
      T(1568, 0.45, { v: 0.12 });
      T(2093, 0.35, { v: 0.06, dl: 0.05 });
      break;
    case 'taunt':
      T(200, 0.25, { to: 330, type: 'sawtooth', v: 0.16, lp: 1400 });
      N(0.2, { f: 500, v: 0.12 });
      break;
    case 'buff':
      T(440, 0.22, { to: 880, type: 'square', v: 0.08, lp: 2500 });
      T(660, 0.22, { to: 1320, type: 'square', v: 0.06, lp: 2500, dl: 0.06 });
      break;
    case 'gold':
      [1319, 1760, 1319, 1760].forEach((f, i) => T(f, 0.08, { type: 'square', v: 0.08, lp: 4000, dl: i * 0.06 }));
      break;
    case 'blink':
      N(0.22, { f: 3500, fe: 400, q: 3, v: 0.22 });
      break;
    case 'exec':
      N(0.18, { ft: 'highpass', f: 1500, fe: 5000, v: 0.3 });
      T(220, 0.3, { to: 70, type: 'sawtooth', v: 0.15, lp: 900 });
      break;
    case 'gong':
      [110, 220, 331, 442].forEach((f, i) => T(f, 1.4, { v: 0.18 / (i + 1), a: 0.01 }));
      N(0.6, { ft: 'lowpass', f: 600, v: 0.2 });
      break;
    case 'combo':
      [392, 494, 587].forEach((f, i) => T(f, 0.5, { type: 'square', v: 0.08, lp: 2500, dl: i * 0.05 }));
      [523, 659, 784].forEach((f, i) => T(f, 0.7, { type: 'square', v: 0.08, lp: 2500, dl: 0.25 + i * 0.05 }));
      N(0.5, { f: 3000, fe: 500, v: 0.15 });
      T(110, 1, { v: 0.2, dl: 0.25 });
      break;
    case 'cast':
      T(660, 0.12, { to: 990, type: 'triangle', v: 0.12 });
      N(0.2, { f: 2000, fe: 6000, v: 0.08 });
      break;
    case 'build':
      [0, 0.1, 0.2].forEach(d => {
        N(0.08, { ft: 'lowpass', f: 700, v: 0.35, dl: d });
        T(160, 0.08, { to: 90, v: 0.25, dl: d });
      });
      break;
    case 'clang':
      [1200, 1650, 2300].forEach((f, i) => T(f, 0.5, { type: 'triangle', v: 0.1 / (i + 1) }));
      break;
    case 'scan':
      T(400, 0.4, { to: 1600, type: 'sawtooth', v: 0.06, lp: 3000 });
      T(2400, 0.06, { type: 'square', v: 0.06, dl: 0.3 });
      T(2400, 0.06, { type: 'square', v: 0.06, dl: 0.4 });
      break;
    case 'beep':
      [0, 0.25].forEach(d => T(1046, 0.1, { type: 'square', v: 0.08, lp: 3000, dl: d }));
      break;
    case 'siren':
      for (let i = 0; i < 4; i++) T(i % 2 ? 660 : 880, 0.18, { type: 'square', v: 0.07, lp: 2000, dl: i * 0.18 });
      break;
    case 'whoosh':
      N(0.3, { f: 600, fe: 3000, q: 2, v: 0.2 });
      break;
    case 'splash':
      N(0.3, { ft: 'lowpass', f: 2500, fe: 300, v: 0.3 });
      [0, 0.06, 0.12].forEach(d => T(900 + Math.random() * 600, 0.06, { v: 0.06, dl: d }));
      break;
    case 'vroom':
      T(90, 0.45, { to: 220, type: 'sawtooth', v: 0.12, lp: 700 });
      break;
    case 'fire':
      N(0.5, { ft: 'lowpass', f: 1500, fe: 400, v: 0.3 });
      break;
    case 'ring':
      for (let i = 0; i < 6; i++) T(i % 2 ? 1320 : 1760, 0.05, { type: 'square', v: 0.06, lp: 3500, dl: i * 0.05 });
      break;
    case 'cash':
      T(2093, 0.08, { type: 'square', v: 0.08, lp: 4000 });
      T(2637, 0.25, { type: 'square', v: 0.08, lp: 4000, dl: 0.08 });
      N(0.1, { ft: 'highpass', f: 4000, v: 0.1 });
      break;
    case 'type':
      for (let i = 0; i < 6; i++) N(0.02, { ft: 'highpass', f: 3000, v: 0.15, dl: i * 0.05 });
      break;
    case 'swarm':
      T(180, 0.4, { to: 220, type: 'sawtooth', v: 0.07, lp: 900 });
      T(190, 0.4, { to: 170, type: 'sawtooth', v: 0.06, lp: 900 });
      break;
    case 'glitch':
      for (let i = 0; i < 5; i++) T(200 + Math.random() * 1800, 0.04, { type: 'square', v: 0.06, dl: i * 0.05 });
      break;
    case 'zap':
      N(0.12, { ft: 'highpass', f: 2500, v: 0.2 });
      T(1800, 0.12, { to: 300, type: 'sawtooth', v: 0.08, lp: 4000 });
      break;
    case 'lullaby':
      [784, 659, 523, 659].forEach((f, i) => T(f, 0.3, { type: 'triangle', v: 0.1, dl: i * 0.14 }));
      break;
    case 'whistle':
      T(2600, 0.35, { to: 2500, v: 0.12 });
      T(2650, 0.35, { v: 0.05 });
      break;
    case 'bell':
      T(1760, 0.6, { v: 0.12 });
      T(2637, 0.4, { v: 0.05 });
      break;
    case 'camera':
      N(0.04, { ft: 'highpass', f: 4000, v: 0.3 });
      N(0.1, { f: 1500, v: 0.15, dl: 0.05 });
      break;
  }
}
const PROG = [
  [48, [60, 64, 67, 71]],
  [45, [57, 60, 64, 67]],
  [50, [62, 65, 69, 72]],
  [43, [59, 62, 65, 67]],
];
const PENT = [72, 74, 76, 79, 81, 84, 86];
function sched() {
  const c = AU.ctx;
  if (!c) return;
  while (AU.next < c.currentTime + 0.15) {
    playStep(AU.step, AU.next);
    AU.next += 60 / (AU.mode === 'combat' ? 132 : 92) / 2;
    AU.step++;
  }
}
function playStep(s, t) {
  if (!AU.on.m || document.hidden) return;
  const bus = AU.mus,
    cb = AU.mode === 'combat',
    pos = s % 8,
    [root, ch] = PROG[Math.floor(s / 8) % 4];
  if (pos === 0)
    ch.forEach((n, i) =>
      tone(mtof(n), cb ? 1.5 : 2.4, { at: t, type: 'triangle', v: 0.045, a: 0.03, bus, dl: i * 0.015 }),
    );
  if (cb) {
    if (pos % 2 === 0)
      tone(mtof(root - 12 + (pos === 6 ? 7 : 0)), 0.2, { at: t, type: 'square', v: 0.07, lp: 500, bus });
    if (pos === 0 || pos === 4) tone(150, 0.2, { at: t, to: 40, v: 0.45, bus });
    if (pos === 2 || pos === 6) noise(0.13, { at: t, f: 1800, v: 0.16, bus });
    noise(0.03, { at: t, ft: 'highpass', f: 7000, v: 0.05, bus });
  } else {
    if (pos === 0 || pos === 4) tone(mtof(root - 12 + (pos === 4 ? 7 : 0)), 0.6, { at: t, v: 0.15, bus });
    if (pos % 2 === 1) noise(0.04, { at: t, ft: 'highpass', f: 8000, v: 0.02, bus });
  }
  if (s % 32 === 0 || !AU.motif)
    AU.motif = Array.from({ length: 16 }, () => (Math.random() < (cb ? 0.55 : 0.32) ? rnd(PENT) : 0));
  const n = AU.motif[s % 16];
  if (n)
    tone(mtof(n - (cb ? 0 : 12)), cb ? 0.14 : 0.32, {
      at: t,
      type: cb ? 'square' : 'triangle',
      v: cb ? 0.03 : 0.06,
      lp: cb ? 2400 : undefined,
      bus,
    });
}
/* chỉ kêu khi đang mở chế độ cờ và nút âm thanh của game chính (sound.muted) đang bật */
function setAudio() {
  const on = OFFICE.active && !(typeof sound !== 'undefined' && sound.muted);
  AU.on = { m: on, s: on };
  if (AU.ctx) {
    AU.mus.gain.value = AU.on.m ? 0.22 : 0;
    AU.sfx.gain.value = AU.on.s ? 0.5 : 0;
  }
}
