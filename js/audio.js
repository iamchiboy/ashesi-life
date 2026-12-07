// ===== MUSIC & AMBIENT SOUND =====
// Procedural West African–inspired music made live with Web Audio (no audio files needed):
//   campus   – gentle highlife: interlocking guitar plucks, bass, bell and shaker
//   accra    – faster, busier groove with brass stabs and claps
//   village  – drums, bell, talking-drum glides and a pentatonic flute
//   night    – slow warm pads and sparse plucks
//   indoors  – the campus groove, softer
// Ambience follows where you are: birds, crickets, traffic, sea waves, Hive chatter, fans.
// Footsteps change between grass, paving and road. M key = map, N key = music on/off.
const AU = {
  ready: false, style: null, nextT: 0, step: 0, bar: 0,
  set: Object.assign({ music: 0.55, amb: 0.6, on: true }, JSON.parse(localStorage.getItem('ashesiAudio') || '{}')),
};
function auSave() { localStorage.setItem('ashesiAudio', JSON.stringify(AU.set)); }
function auInit() {
  if (AU.ready || !AC) return;
  AU.master = AC.createGain(); AU.master.gain.value = 0.9; AU.master.connect(AC.destination);
  AU.comp = AC.createDynamicsCompressor(); AU.comp.threshold.value = -18; AU.comp.ratio.value = 4; AU.comp.connect(AU.master);
  AU.music = AC.createGain(); AU.music.gain.value = 0; AU.music.connect(AU.comp);
  AU.amb = AC.createGain(); AU.amb.gain.value = AU.set.amb; AU.amb.connect(AU.comp);
  AU.fx = AC.createGain(); AU.fx.gain.value = 0.8; AU.fx.connect(AU.comp);
  // a short room reverb for the music
  const len = AC.sampleRate * 1.6, ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  AU.rev = AC.createConvolver(); AU.rev.buffer = ir;
  AU.revGain = AC.createGain(); AU.revGain.gain.value = 0.22; AU.rev.connect(AU.revGain); AU.revGain.connect(AU.music);
  AU.musicIn = AC.createGain(); AU.musicIn.connect(AU.music); AU.musicIn.connect(AU.rev);
  // white noise buffer shared by drums, shakers and ambience
  const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  AU.noise = nb;
  // looping ambience beds
  AU.beds = {};
  const bed = (name, type, freq, q) => {
    const src = AC.createBufferSource(); src.buffer = nb; src.loop = true;
    const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
    const g = AC.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(AU.amb); src.start();
    AU.beds[name] = { g, f };
  };
  bed('traffic', 'lowpass', 260); bed('waves', 'bandpass', 520, 0.6); bed('wind', 'bandpass', 900, 0.4); bed('chatter', 'bandpass', 1100, 1.2); bed('hum', 'lowpass', 110);
  AU.nextT = AC.currentTime + 0.1;
  AU.ready = true;
}

// ------------------------------------------------------------ INSTRUMENTS
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note → Hz
function env(g, t, a, peak, d) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(t, freq, type, peak, dur, opts = {}) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (opts.glide) o.frequency.exponentialRampToValueAtTime(freq * opts.glide, t + dur * 0.8);
  if (opts.detune) o.detune.value = opts.detune;
  let out = g;
  if (opts.lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(opts.lp, t); if (opts.lpEnd) f.frequency.exponentialRampToValueAtTime(opts.lpEnd, t + dur); o.connect(f); f.connect(g); } else o.connect(g);
  env(g, t, opts.a || 0.005, peak, dur);
  out.connect(opts.dest || AU.musicIn);
  o.start(t); o.stop(t + (opts.a || 0.005) + dur + 0.05);
}
function noiseHit(t, peak, dur, type, freq, q, dest) {
  const s = AC.createBufferSource(); s.buffer = AU.noise;
  const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
  const g = AC.createGain(); s.connect(f); f.connect(g); g.connect(dest || AU.musicIn);
  env(g, t, 0.002, peak, dur);
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
const kick = (t, v = 1) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); o.connect(g); g.connect(AU.musicIn); env(g, t, 0.002, 0.5 * v, 0.25); o.start(t); o.stop(t + 0.3); };
const shaker = (t, v) => noiseHit(t, 0.05 * v, 0.05, 'highpass', 7000, 0.7);
const clap = (t, v = 1) => { for (let k = 0; k < 3; k++) noiseHit(t + k * 0.012, 0.12 * v, 0.09, 'bandpass', 1500, 1.2); };
const bell = (t, hi) => { tone(t, hi ? 1760 : 1320, 'square', 0.035, 0.08, { lp: 5000 }); tone(t, hi ? 2640 : 1980, 'sine', 0.025, 0.12); };
const drum = (t, freq, v = 1, glide) => { tone(t, freq, 'sine', 0.35 * v, 0.22, { glide: glide || 0.6 }); noiseHit(t, 0.06 * v, 0.03, 'lowpass', 1200); };
const pluck = (t, n, v = 1, lp = 2600) => { tone(t, NOTE(n), 'triangle', 0.13 * v, 0.32, { lp, lpEnd: 600 }); tone(t, NOTE(n + 12), 'sine', 0.03 * v, 0.18); };
const bass = (t, n, dur, v = 1) => { tone(t, NOTE(n), 'triangle', 0.32 * v, dur, { lp: 700 }); tone(t, NOTE(n), 'sine', 0.2 * v, dur); };
const pad = (t, ns, dur, v = 1) => { for (const n of ns) { tone(t, NOTE(n), 'triangle', 0.045 * v, dur, { a: dur * 0.35, lp: 1400, detune: -7 }); tone(t, NOTE(n), 'triangle', 0.045 * v, dur, { a: dur * 0.35, lp: 1400, detune: 7 }); } };
const brass = (t, ns, v = 1) => { for (const n of ns) tone(t, NOTE(n), 'sawtooth', 0.05 * v, 0.16, { lp: 2200, lpEnd: 700 }); };
const flute = (t, n, dur) => { tone(t, NOTE(n), 'sine', 0.09, dur, { a: 0.06 }); tone(t, NOTE(n) * 1.004, 'sine', 0.03, dur, { a: 0.08 }); };

// ------------------------------------------------------------ STYLES (16 sixteenth-steps per bar)
const CHORDS = {
  campus: [[48, 52, 55, 60], [53, 57, 60, 65], [55, 59, 62, 67], [48, 52, 55, 60]],          // C  F  G  C
  accra: [[45, 48, 52, 57], [41, 45, 48, 53], [48, 52, 55, 60], [43, 47, 50, 55]],           // Am F  C  G
  night: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]],           // Am F  G  Em
  village: [[50, 53, 57, 62], [50, 53, 57, 62], [48, 52, 55, 60], [50, 53, 57, 62]],          // Dm-ish modal
};
const STYLE = {
  campus: { bpm: 104, play(t, s, bar, sp) {
    const ch = CHORDS.campus[bar % 4];
    if (s === 0 || s === 8) kick(t, s === 0 ? 0.9 : 0.6);
    if ([0, 3, 6, 8, 11, 14].includes(s)) bass(t, ch[0] - 12 + (s === 6 || s === 14 ? 7 : 0), 0.22, s % 8 === 0 ? 1 : 0.7);
    // two interlocking guitar lines, the heart of highlife
    const g1 = [0, 2, 1, 3, 2, 1, 3, 2], g2 = [3, 1, 2, 0];
    if (s % 2 === 0) pluck(t, ch[g1[(s / 2) % 8]] + 12, 0.8);
    if (s % 4 === 3) pluck(t + sp * 0.1, ch[g2[(s >> 2) % 4]] + 24, 0.45, 3400);
    if ([0, 2, 4, 7, 9, 11, 14].includes(s % 16)) bell(t, s % 4 === 0);
    shaker(t, s % 4 === 2 ? 1 : 0.45);
  } },
  indoors: { bpm: 96, play(t, s, bar, sp) {
    const ch = CHORDS.campus[bar % 4];
    if ([0, 6, 8].includes(s)) bass(t, ch[0] - 12, 0.25, 0.6);
    if (s % 4 === 0) pluck(t, ch[(s >> 2) % 4] + 12, 0.55, 1800);
    if (s === 0 && bar % 2 === 0) pad(t, ch, sp * 30, 0.6);
    if (s % 4 === 2) shaker(t, 0.35);
  } },
  accra: { bpm: 118, play(t, s, bar, sp) {
    const ch = CHORDS.accra[bar % 4];
    if (s % 4 === 0) kick(t, s === 0 ? 1 : 0.75);
    if (s === 4 || s === 12) clap(t, 0.8);
    if ([0, 3, 7, 8, 10, 14].includes(s)) bass(t, ch[0] - 12 + (s === 10 ? 12 : s === 7 ? 7 : 0), 0.16, 0.9);
    if (s === 2 || s === 6 || s === 10 || s === 14) brass(t, ch.slice(1).map((n) => n + 12), bar % 2 ? 0.7 : 0.55);
    if (s % 2 === 1) pluck(t, ch[(s >> 1) % 4] + 24, 0.4, 3600);
    shaker(t, s % 2 ? 0.9 : 0.5);
    if ([0, 3, 6, 10, 12].includes(s)) bell(t, s === 0);
  } },
  village: { bpm: 96, play(t, s, bar, sp) {
    // kpanlogo-style hand drums, bell and talking-drum glides
    if ([0, 6, 8, 11].includes(s)) drum(t, 110, 1);
    if ([3, 10, 14].includes(s)) drum(t, 190, 0.7);
    if (s === 13 && bar % 2) drum(t, 260, 0.6, 0.45);
    if (s === 15 && bar % 4 === 3) drum(t, 160, 0.8, 1.6);
    if ([0, 2, 4, 5, 7, 9, 11].includes(s % 12)) bell(t, s === 0);
    if (s % 2 === 0) shaker(t, 0.6);
    // pentatonic flute phrase every other bar
    const mel = [74, 72, 69, 67, 69, 62, 64, 67];
    if (bar % 2 === 1 && s % 4 === 0) flute(t, mel[(bar * 4 + (s >> 2)) % 8], sp * 3.5);
    if (s === 0) bass(t, 38, sp * 6, 0.6);
  } },
  night: { bpm: 78, play(t, s, bar, sp) {
    const ch = CHORDS.night[bar % 4];
    if (s === 0) { pad(t, ch, sp * 17, 1); bass(t, ch[0] - 12, sp * 8, 0.5); }
    if (s === 8) bass(t, ch[0] - 5, sp * 6, 0.4);
    if ([2, 7, 11].includes(s) && Math.random() < 0.7) pluck(t, ch[Math.floor(Math.random() * 4)] + 12, 0.35, 1500);
  } },
};

// ------------------------------------------------------------ WHAT IS PLAYING WHERE
function auWhere() {
  const h = hourNow();
  const p = G.player;
  if (G.mode !== 'play') return { style: 'campus', zone: 'campus' };
  if (G.inside) return { style: h > 21 || h < 5.5 ? 'night' : 'indoors', zone: 'inside' };
  const z = W.zoneAt(p.x, p.y).name || '';
  const zone = /Ashesi/.test(z) ? 'campus' : /Berekuso/.test(z) ? 'village' : p.y > 3600 ? 'city' : 'village';
  const night = h > 21 || h < 5.5;
  if (night && zone !== 'city') return { style: 'night', zone };
  return { style: zone === 'city' ? 'accra' : zone === 'village' ? 'village' : 'campus', zone };
}
function auTick() {
  if (!AC) return;
  if (!AU.ready) auInit();
  if (!AU.ready) return;
  const now = AC.currentTime;
  const where = auWhere();
  // music: crossfade on style changes
  const wantVol = AU.set.on ? AU.set.music * (G.mode === 'play' ? 0.5 : 0.42) : 0;
  if (where.style !== (AU.pending || AU.style)) {
    if (AU.style) { AU.music.gain.cancelScheduledValues(now); AU.music.gain.setTargetAtTime(0, now, 0.35); AU.switchAt = now + 1.1; AU.pending = where.style; }
    else { AU.style = where.style; }
  }
  if (AU.pending && now >= AU.switchAt) { AU.style = AU.pending; AU.pending = null; AU.step = 0; AU.bar = 0; AU.nextT = now + 0.05; }
  if (!AU.pending) AU.music.gain.setTargetAtTime(wantVol, now, 0.6);
  const st = STYLE[AU.style];
  if (st) {
    const sp = 60 / st.bpm / 4;
    if (AU.nextT < now - 0.5) AU.nextT = now + 0.05;
    while (AU.nextT < now + 0.25) {
      if (AU.set.on && !AU.pending) { try { st.play(AU.nextT, AU.step, AU.bar, sp); } catch (e) { } }
      AU.nextT += sp * (AU.step % 2 ? 0.94 : 1.06); // a little swing
      AU.step = (AU.step + 1) % 16; if (AU.step === 0) AU.bar++;
    }
  }
  auAmbience(now, where);
}
function auAmbience(now, where) {
  const B = AU.beds, h = hourNow(), p = G.player, out = G.mode !== 'play' ? 0.3 : 1;
  const day = h > 5.8 && h < 18.8;
  const set = (name, v) => B[name].g.gain.setTargetAtTime(v * out, now, 0.8);
  const inside = where.zone === 'inside';
  const city = where.zone === 'city';
  // traffic: loud in Accra, faint near roads elsewhere
  let carsNear = 0; for (const c of CARS) { const d = U.dist(c.x, c.y, p.x, p.y); if (d < 500) carsNear += 1 - d / 500; }
  set('traffic', inside ? 0 : Math.min(0.5, (city ? 0.18 : 0.02) + carsNear * 0.05));
  const sea = !inside && p.y > W.seaY - 700 ? U.clamp(1 - (W.seaY - p.y) / 700, 0, 1) : 0;
  set('waves', sea * (0.25 + 0.2 * Math.sin(now * 0.9)));
  set('wind', inside ? 0 : weatherOf(dayOf()) === 'harmattan' ? 0.12 : where.zone === 'village' ? 0.04 : 0.025);
  const room = G.inside;
  set('chatter', room && room.people.length > 12 ? 0.07 + 0.03 * Math.sin(now * 2.3) : city ? 0.03 : 0);
  set('hum', inside ? 0.12 : 0);
  // birds by day (campus and village), crickets at night
  if (!inside && G.mode === 'play') {
    if (day && where.zone !== 'city' && Math.random() < 0.012) auBird(now);
    if (!day && Math.random() < 0.05) auCricket(now);
    if (city && Math.random() < 0.003) sfx('honk');
  }
}
function auBird(t) {
  const base = 2200 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 4);
  for (let k = 0; k < n; k++) tone(t + k * 0.11, base * (1 + (k % 2) * 0.15), 'sine', 0.03 * AU.set.amb, 0.07, { glide: 1.25, dest: AU.amb });
}
function auCricket(t) { for (let k = 0; k < 3; k++) tone(t + k * 0.045, 4600 + Math.random() * 300, 'sine', 0.012 * AU.set.amb, 0.025, { dest: AU.amb }); }

// footsteps: soft on grass, crisp on paving and roads
let auLastStep = 0;
function auFootsteps() {
  if (!AU.ready || G.mode !== 'play' || !G.player.moving || G.modal || G.busy) return;
  const ph = Math.floor(G.player.walk / Math.PI);
  if (ph === auLastStep) return;
  auLastStep = ph;
  const t = AC.currentTime;
  let surface = 'grass';
  if (G.inside) surface = G.inside.floor === 'wood' ? 'wood' : 'tile';
  else if (W.roads.some((r) => r.pts && r.pts.some((q, i) => i && U.segDist(G.player.x, G.player.y, r.pts[i - 1][0], r.pts[i - 1][1], q[0], q[1]) < (r.w || 30) / 2))) surface = 'road';
  const P = { grass: ['lowpass', 900, 0.05], road: ['bandpass', 2200, 0.05], tile: ['bandpass', 3000, 0.045], wood: ['bandpass', 700, 0.08] }[surface];
  noiseHit(t, P[2] * AU.set.amb * 1.4, 0.045, P[0], P[1], 1.2, AU.fx);
}

// ------------------------------------------------------------ HOOK INTO THE GAME LOOP & UI
setInterval(() => { try { auTick(); } catch (e) { console.warn(e); } }, 60);
(function footLoop() { try { auFootsteps(); } catch (e) { } requestAnimationFrame(footLoop); })();
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'n' && !e.repeat && !document.activeElement.matches('input,textarea')) { AU.set.on = !AU.set.on; auSave(); toast(AU.set.on ? '🎵 Music on' : '🔇 Music off'); }
});
// sound controls in the phone's Settings tab
const _au_renderPhone = renderPhone;
renderPhone = function () {
  _au_renderPhone();
  if (phoneTab !== 'settings') return;
  const el = $('phoneBody');
  const div = document.createElement('div');
  div.innerHTML = `<h3>🎵 Sound</h3>
    <label class="aurow">Music <input type="range" min="0" max="1" step="0.05" value="${AU.set.music}" oninput="AU.set.music=+this.value;auSave()"></label>
    <label class="aurow">Ambience <input type="range" min="0" max="1" step="0.05" value="${AU.set.amb}" oninput="AU.set.amb=+this.value;if(AU.amb)AU.amb.gain.value=AU.set.amb;auSave()"></label>
    <button class="big" onclick="AU.set.on=!AU.set.on;auSave();renderPhone()">${AU.set.on ? '🔇 Turn music off' : '🎵 Turn music on'}</button>
    <p class="muted">Press N anytime to switch music on or off.</p>`;
  el.appendChild(div);
};
(function () { const st = document.createElement('style'); st.textContent = '.aurow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;font-weight:600}.aurow input{flex:1;accent-color:#7a1f2b}'; document.head.appendChild(st); })();
