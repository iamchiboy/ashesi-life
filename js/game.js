// ===== ASHESI LIFE: main game =====
const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
const mini = document.getElementById('minimap');
const mctx = mini.getContext('2d');
const $ = (id) => document.getElementById(id);
ART.init(ctx);

let VW = 0, VH = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth; VH = window.innerHeight;
  cvs.width = VW * DPR; cvs.height = VH * DPR;
  cvs.style.width = VW + 'px'; cvs.style.height = VH + 'px';
}
window.addEventListener('resize', resize); resize();
// phones and iPads report the new size late after a rotation, so measure again a moment later
const resizeSoon = () => { resize(); setTimeout(resize, 150); setTimeout(resize, 500); };
window.addEventListener('orientationchange', resizeSoon);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);

// ------------------------------------------------------------ STATE
const SAVE_KEY = 'ashesiLifeSave_v1';
const G = {
  mode: 'title', modal: 0, busy: false,
  time: 14 * 60, zoom: 1.35,
  player: { x: CX(-40), y: CY(612), dir: 2, walk: 0, moving: false },
  name: 'Kofi', gender: 'male', major: 'cs', track: 'prog',
  look: null,
  stats: { money: 800, energy: 85, hunger: 70, stress: 20, social: 30, rep: 50, fitness: 20 },
  know: { lead: 0, comm: 0, calc: 0, fde: 0, prog: 0, eng: 0, biz: 0 },
  courses: {}, classLog: {}, seenQ: {}, exams: {},
  counters: { classes: 0, study: 0, interviews: 0 },
  story: { i: 0, base: 0 }, flags: {}, inventory: [], messages: [], unread: 0,
  hall: 'H1', startup: null, waypoint: null, lastDay: 0, classChecked: 14 * 60,
};
let COMP = companions('male');
// pace knobs (set by calm.js from G.flags.pace): clock speed, needs drain, passive stress
let TIME_SCALE = 1, NEEDS_SCALE = 1, STRESS_SCALE = 1;
const PACES = {
  chill:    { id: 'chill',    icon: '🌿', name: 'Chill',       speed: 0.5,  late: 10, needs: 0.75, homework: 0.7,  stress: 0.35, relief: 1.5,  classStress: -3, forgiveMiss: true,  alarms: false,
              desc: 'Slow clock, 10 min late limit, lighter homework. A missed class is only a warning.' },
  balanced: { id: 'balanced', icon: '⚖️', name: 'Balanced',    speed: 0.67, late: 5,  needs: 0.9,  homework: 0.85, stress: 0.5,  relief: 1.3,  classStress: -2, forgiveMiss: false, alarms: false,
              desc: 'A calmer clock and a little less homework. Recommended.' },
  real:     { id: 'real',     icon: '🔥', name: 'Real Ashesi', speed: 1,    late: 5,  needs: 1,    homework: 1,    stress: 1,    relief: 1,    classStress: 4,  forgiveMiss: false, alarms: true,
              desc: 'The full pressure: fast clock, every rule enforced.' },
};
let PACE = PACES.balanced;
function setPace(id) {
  PACE = PACES[id] || PACES.balanced;
  G.flags.pace = PACE.id;
  TIME_SCALE = PACE.speed; NEEDS_SCALE = PACE.needs; STRESS_SCALE = PACE.stress; LATE_LIMIT = PACE.late;
}
const T0 = performance.now();
let gameT = 0;

// ------------------------------------------------------------ AUDIO
let AC = null;
// browsers only allow audio after a user gesture
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { } }, { passive: true }));
function sfx(kind) {
  try {
    if (!AC) return;
    const o = AC.createOscillator(), g = AC.createGain();
    o.connect(g); g.connect(AC.destination);
    const t = AC.currentTime;
    const P = { blip: [660, 0.06, 'square', 0.05], coin: [880, 0.15, 'triangle', 0.08], honk: [330, 0.25, 'sawtooth', 0.04], bad: [180, 0.25, 'sawtooth', 0.05], good: [990, 0.2, 'sine', 0.08], msg: [1200, 0.12, 'sine', 0.06] }[kind] || [500, 0.1, 'sine', 0.05];
    o.type = P[2]; o.frequency.setValueAtTime(P[0], t);
    if (kind === 'coin' || kind === 'good') o.frequency.linearRampToValueAtTime(P[0] * 1.5, t + P[1]);
    g.gain.setValueAtTime(P[3], t); g.gain.exponentialRampToValueAtTime(0.0001, t + P[1]);
    o.start(t); o.stop(t + P[1] + 0.02);
  } catch (e) { }
}

// ------------------------------------------------------------ TIME HELPERS
const dayOf = (t = G.time) => Math.floor(t / 1440);
const minOfDay = (t = G.time) => t % 1440;
const hourNow = () => minOfDay() / 60;
const weekday = (t = G.time) => dayOf(t) % 7;
const isWeekday = () => weekday() >= 1 && weekday() <= 5;
const clockStr = (t = G.time) => U.pad2(Math.floor(minOfDay(t) / 60)) + ':' + U.pad2(Math.floor(minOfDay(t) % 60));
const courseOf = (key) => (key === 'track' ? G.track : key);
function classesOn(day) {
  const list = SCHEDULE[day % 7] || [];
  if (day < 1) return [];
  return list.map(([h, k]) => ({ course: courseOf(k), start: day * 1440 + h * 60, day, key: day + '-' + courseOf(k) }));
}
function weatherOf(day) {
  const r = U.rng(day * 7919 + 13)();
  return r < 0.58 ? 'clear' : r < 0.85 ? 'harmattan' : 'rain';
}

// ------------------------------------------------------------ UI HELPERS (toasts, banners, modals)
function toast(text, kind = '', dur = 3600) {
  const el = document.createElement('div');
  el.className = 'toast ' + kind; el.innerHTML = text;
  $('toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), dur);
  setTimeout(() => el.remove(), dur + 600);
}
function banner(title, sub) {
  $('bannerTitle').textContent = title; $('bannerSub').textContent = sub || '';
  const b = $('banner'); b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}
function who(k) {
  if (!k) return { name: '', role: '', look: null };
  if (typeof k === 'object') return k;
  if (k === 'me') return { name: G.name, role: 'You', look: G.look };
  if (k === 'roommate' || k === 'buddy') return COMP[k];
  return CAST[k] || { name: k, role: '', look: null };
}
function drawPortrait(look) {
  const c = $('dlgPortrait'), g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  const grd = g.createLinearGradient(0, 0, 0, c.height); grd.addColorStop(0, '#f3e3c3'); grd.addColorStop(1, '#c98a52');
  g.fillStyle = grd; g.fillRect(0, 0, c.width, c.height);
  if (look) ART.drawPerson(g, c.width / 2, c.height * 1.5, look, 0, 0, { scale: 3.3, moving: false });
  else { g.fillStyle = '#7a1f2b'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.fillText('…', c.width / 2, c.height / 2 + 10); }
}
let dlgResolve = null, dlgTyping = null, dlgFull = '';
function openModal() { G.modal++; }
function closeModal() { G.modal = Math.max(0, G.modal - 1); }
function say(k, text) { return dialog(k, text, null); }
function choose(k, text, options) { return dialog(k, text, options); }
function dialog(k, text, options) {
  return new Promise((res) => {
    const p = who(k);
    G.speaker = null;
    if (G.mode === 'play') bringActor(k, p);
    openModal();
    $('dialog').classList.add('show');
    $('dlgName').textContent = p.name || '';
    $('dlgRole').textContent = p.role || '';
    $('dlgPortrait').style.display = p.look || p.name ? 'block' : 'none';
    drawPortrait(p.look);
    text = text.replace(/\{name\}/g, G.name);
    dlgFull = text;
    const tEl = $('dlgText'); tEl.textContent = '';
    const ch = $('dlgChoices'); ch.innerHTML = '';
    $('dlgNext').style.display = options ? 'none' : 'block';
    $('dlgNext').textContent = document.body.classList.contains('touch') ? '▶ Tap to continue' : '▶ Space / click';
    let i = 0;
    clearInterval(dlgTyping);
    const showChoices = () => {
      if (!options) return;
      options.forEach((o, idx) => {
        const b = document.createElement('button');
        b.className = 'choice';
        b.innerHTML = `<span class="k">${idx + 1}</span> ${o}`;
        b.onclick = () => finish(idx);
        ch.appendChild(b);
      });
    };
    dlgTyping = setInterval(() => {
      i += 2; tEl.textContent = text.slice(0, i);
      if (i % 6 === 0) sfx('blip');
      if (i >= text.length) { clearInterval(dlgTyping); dlgTyping = null; showChoices(); }
    }, 16);
    const finish = (v) => {
      $('dialog').classList.remove('show');
      G.speaker = null;
      dlgResolve = null; closeModal(); res(v);
    };
    dlgResolve = (v) => {
      if (dlgTyping) { clearInterval(dlgTyping); dlgTyping = null; tEl.textContent = text; showChoices(); return; }
      if (options) { if (typeof v === 'number' && v >= 0 && v < options.length) finish(v); return; }
      finish(0);
    };
  });
}
$('dialog').addEventListener('click', (e) => { if (!e.target.closest('.choice') && dlgResolve) dlgResolve(); });
// on phones and tablets: a tap anywhere (map, joystick, buttons) moves the conversation on,
// so new players aren't stuck pushing the joystick while a line of dialogue waits
document.addEventListener('touchstart', (e) => {
  if (!dlgResolve || !$('dialog').classList.contains('show')) return;
  if (e.target instanceof Element && e.target.closest('#dialog, #phone, #menu, #pause, #mini, .screen')) return;
  if ($('dlgChoices').children.length) return;
  dlgResolve();
}, { capture: true, passive: true });

let menuResolve = null;
function menu(title, sub, items) {
  return new Promise((res) => {
    openModal();
    $('menuTitle').innerHTML = title; $('menuSub').innerHTML = sub || '';
    const list = $('menuList'); list.innerHTML = '';
    items.forEach((it, idx) => {
      const b = document.createElement('button');
      b.className = 'mitem' + (it.disabled ? ' disabled' : '') + (it.star ? ' star' : '');
      b.innerHTML = `<span class="k">${idx + 1}</span><span class="ml">${it.label}${it.sub ? `<small>${it.sub}</small>` : ''}</span>${it.right ? `<span class="mr">${it.right}</span>` : ''}`;
      b.onclick = () => { if (!it.disabled) done(idx); else { sfx('bad'); if (it.why) toast(it.why, 'warn'); } };
      list.appendChild(b);
    });
    const close = document.createElement('button'); close.className = 'mitem leave'; close.innerHTML = '<span class="k">Esc</span><span class="ml">Leave</span>';
    close.onclick = () => done(-1); list.appendChild(close);
    $('menu').classList.add('show');
    const done = (v) => { $('menu').classList.remove('show'); menuResolve = null; closeModal(); res(v); };
    menuResolve = (v) => { if (v === -1) return done(-1); const it = items[v]; if (!it) return; if (it.disabled) { sfx('bad'); if (it.why) toast(it.why, 'warn'); return; } done(v); };
  });
}
function fade(text, ms = 1300) {
  return new Promise((res) => {
    openModal();
    $('fadeText').innerHTML = text || '';
    $('fade').classList.add('show');
    setTimeout(() => { res(); }, ms * 0.55);
    setTimeout(() => { $('fade').classList.remove('show'); closeModal(); }, ms);
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ STATS & TIME
function addStat(k, v) {
  const S = G.stats;
  S[k] = k === 'money' ? S[k] + v : U.clamp(S[k] + v, 0, 100);
}
function spend(amount, what) {
  if (G.stats.money < amount) { toast(`Not enough money for ${what}. You have ${U.fmtMoney(G.stats.money)}.`, 'warn'); sfx('bad'); return false; }
  G.stats.money -= amount; sfx('coin');
  return true;
}
function earn(amount, why) { G.stats.money += amount; sfx('coin'); toast(`+${U.fmtMoney(amount)} <small>${why || ''}</small>`, 'good'); }
function tickNeeds(min, o = {}) {
  const h = min / 60, S = G.stats;
  if (o.sleep) { S.energy += 13 * h; S.hunger -= 2 * h; S.stress -= 3 * h; }
  else {
    S.energy -= 3.6 * h * (o.work || 1) * NEEDS_SCALE;
    S.hunger -= 4.6 * h * NEEDS_SCALE;
    S.stress += (isWeekday() ? 0.8 * STRESS_SCALE : -0.6) * h * (o.work || 1);
  }
  ['energy', 'hunger', 'stress'].forEach((k) => (S[k] = U.clamp(S[k], 0, 100)));
}
function advanceTime(min, o = {}) {
  let left = min;
  while (left > 0) {
    const step = Math.min(10, left);
    tickNeeds(step, o);
    G.time += step; left -= step;
    dailyCheck();
  }
  checkClasses();
}
function dailyCheck() {
  const d = dayOf();
  while (G.lastDay < d) {
    G.lastDay++;
    const wd = G.lastDay % 7;
    if (wd === 1) { G.stats.money += 300; message('Mum', 'Sent you GH₵ 300 for the week via mobile money. Eat well and study hard! ❤️'); }
    if (G.startup) {
      const s = G.startup;
      const profit = Math.round(s.level * 85 * (0.75 + Math.random() * 0.6) * (1 + G.stats.rep / 200));
      s.total += profit; s.last = profit;
      G.stats.money += profit;
      if (Math.random() < 0.5) message(s.name, `Yesterday's profit: ${U.fmtMoney(profit)}. Valuation now ${U.fmtMoney(valuation())}.`);
    }
  }
}
function checkClasses() {
  const from = G.classChecked, to = G.time;
  if (to <= from) return;
  for (let d = dayOf(from); d <= dayOf(to); d++) {
    for (const c of classesOn(d)) {
      const end = c.start + CLASS_LEN;
      if (end > from && end <= to && !G.classLog[c.key]) {
        G.classLog[c.key] = 'missed';
        if (PACE.forgiveMiss) { if (G.story.i >= 5) toast(`🌿 You missed ${COURSES[c.course].short}. On Chill pace it won't count, but try to make the next one.`); }
        else {
          courseRec(c.course).tot++;
          if (G.story.i >= 5) toast(`❌ You missed ${COURSES[c.course].short}. Attendance matters!`, 'warn');
        }
      }
    }
  }
  G.classChecked = to;
}
const REMINDED = new Set();
function classReminders() {
  if (dayOf() < 1 || G.inside && G.inside.kind === 'class') return;
  for (const c of classesOn(dayOf())) {
    if (G.classLog[c.key]) continue;
    const left = c.start - G.time, C = COURSES[c.course], pl = W.placeById(C.place);
    const far = !pl || U.dist(G.player.x, G.player.y, pl.x, pl.y) > 120;
    if (left <= 30 && left > 10 && !REMINDED.has(c.key + 'a')) { REMINDED.add(c.key + 'a'); sfx('blip'); toast(`📚 ${C.short} starts at ${clockStr(c.start)} in ${C.room} (${C.place}). More than ${LATE_LIMIT} min late = absent!`, 'obj'); }
    if (PACE.alarms && left <= 8 && left > 0 && far && !REMINDED.has(c.key + 'b')) { REMINDED.add(c.key + 'b'); sfx('bad'); toast(`⏰ ${C.short} starts in ${Math.ceil(left)} min! Hurry to ${C.place}.`, 'warn'); }
  }
}
function courseRec(k) { return (G.courses[k] = G.courses[k] || { att: 0, tot: 0, quiz: [] }); }
function activeCourses() { return ['lead', 'comm', 'calc', 'fde', G.track]; }
function gpa() {
  const cs = activeCourses().map((k) => G.courses[k]).filter((c) => c && c.tot > 0);
  if (!cs.length && G.exams.mid == null) return null;
  let course = 0;
  if (cs.length) course = cs.reduce((s, c) => s + 40 * (c.att / c.tot) + 60 * (c.quiz.length ? c.quiz.reduce((a, b) => a + b, 0) / c.quiz.length : 0.6), 0) / cs.length;
  let parts = [[course, cs.length ? 0.5 : 0]];
  if (G.exams.mid != null) parts.push([G.exams.mid * 100, 0.25]);
  if (G.exams.fin != null) parts.push([G.exams.fin * 100, 0.25]);
  const wsum = parts.reduce((s, p) => s + p[1], 0) || 1;
  let score = parts.reduce((s, p) => s + p[0] * p[1], 0) / wsum;
  if (G.flags.honorPenalty) score -= 15;
  return U.clamp((score - 35) / 16.25, 0, 4);
}
function message(from, text) {
  G.messages.unshift({ from, text, t: G.time });
  G.unread++; sfx('msg');
  toast(`📱 <b>${from}</b>: ${text.length > 70 ? text.slice(0, 70) + '…' : text}`);
}
function valuation() { const s = G.startup; if (!s) return 0; return Math.round(s.level * 85 * 365 * (2 + s.level * 1.6) * (1 + G.stats.rep / 200)); }

// ------------------------------------------------------------ QUIZ
async function quiz(course, n, title, opts = {}) {
  let correct = 0;
  const pool = course === 'mixed' ? activeCourses() : [course];
  for (let q = 0; q < n; q++) {
    const ck = pool[q % pool.length];
    const bank = QUIZ[ck];
    const seen = (G.seenQ[ck] = G.seenQ[ck] || []);
    if (seen.length >= bank.length) seen.length = 0;
    let qi; do { qi = Math.floor(Math.random() * bank.length); } while (seen.includes(qi));
    seen.push(qi);
    const [text, options, ans] = bank[qi];
    let idxs = options.map((_, i) => i);
    let k = G.know[ck] || 0;
    if (G.stats.stress > 75) k *= 0.5;
    const remove = opts.cheat ? 0 : k >= 75 ? 2 : k >= 35 ? 1 : 0;
    const wrong = idxs.filter((i) => i !== ans).sort(() => Math.random() - 0.5).slice(0, remove);
    idxs = idxs.filter((i) => !wrong.includes(i));
    const labels = idxs.map((i) => options[i] + (opts.cheat && i === ans ? '  ✔️ <i>(leaked)</i>' : ''));
    const pick = await choose({ name: title || (COURSES[ck] ? COURSES[ck].name : 'Question'), role: `Question ${q + 1} of ${n}${remove ? ` · your study removed ${remove} wrong option${remove > 1 ? 's' : ''}` : ''}`, look: null }, text, labels);
    if (idxs[pick] === ans) { correct++; sfx('good'); toast('✅ Correct!', 'good'); }
    else { sfx('bad'); toast(`❌ Answer: ${options[ans]}`, 'warn'); }
  }
  return correct / n;
}

// ------------------------------------------------------------ PLAYER LOOK / CREATION
function defaultLook(gender) {
  return gender === 'female'
    ? { skin: '#5a3a24', hair: 'braids', hairColor: '#111', top: '#7a1f2b', bottom: '#2b3a55', bottomType: 'skirt', female: true, bag: true, bagColor: '#2c3e50', lanyard: true }
    : { skin: '#4a2f1d', hair: 'short', hairColor: '#111', top: '#7a1f2b', bottom: '#2b3a55', bottomType: 'pants', bag: true, bagColor: '#2c3e50', lanyard: true };
}
const CC = { skins: ['#3f2817', '#4a2f1d', '#5a3a24', '#6b4429', '#7a5034', '#8d5d3b', '#b07a50'], tops: ['#7a1f2b', '#1f6fb5', '#27ae60', '#f1c40f', '#ecf0f1', '#111111', '#8e44ad', '#e67e22', '#16a085'], bottoms: ['#2b3a55', '#111111', '#7a5232', '#bdc3c7', '#5d6d7e', '#7a1f2b'] };
function buildCreator() {
  const look = (G.look = G.look || defaultLook(G.gender));
  const sw = (id, arr, key) => {
    const el = $(id); el.innerHTML = '';
    arr.forEach((c) => { const b = document.createElement('button'); b.className = 'sw' + (look[key] === c ? ' on' : ''); b.style.background = c; b.onclick = () => { look[key] = c; buildCreator(); }; el.appendChild(b); });
  };
  sw('ccSkin', CC.skins, 'skin'); sw('ccTop', CC.tops, 'top'); sw('ccBottom', CC.bottoms, 'bottom');
  const hairs = G.gender === 'female' ? ['braids', 'puff', 'bun', 'afro', 'duku', 'hijab', 'short'] : ['short', 'afro', 'cap', 'bald'];
  const styles = G.gender === 'female' ? ['plain', 'ashesi tee'] : ['plain', 'ashesi tee', 'kaftan'];
  const curStyle = look.kaftan ? 'kaftan' : look.tee ? 'ashesi tee' : 'plain';
  const st = $('ccStyle'); st.innerHTML = '';
  styles.forEach((v) => { const b = document.createElement('button'); b.className = 'opt' + (curStyle === v ? ' on' : ''); b.textContent = v; b.onclick = () => { look.tee = v === 'ashesi tee'; look.kaftan = v === 'kaftan'; look.teeText = look.top === '#7a1f2b' || look.top === '#111111' ? '#f4f4f4' : '#7a1f2b'; buildCreator(); }; st.appendChild(b); });
  if (look.hair === 'hijab' && !look.hijabSet) { look.hairColor = '#2c3e50'; look.hijabSet = true; }
  if (look.hair !== 'hijab' && look.hijabSet) { look.hairColor = '#111'; look.hijabSet = false; }
  const types = G.gender === 'female' ? ['skirt', 'pants', 'dress', 'shorts'] : ['pants', 'shorts'];
  if (!hairs.includes(look.hair)) look.hair = hairs[0];
  if (!types.includes(look.bottomType)) look.bottomType = types[0];
  const opt = (id, arr, key) => { const el = $(id); el.innerHTML = ''; arr.forEach((h) => { const b = document.createElement('button'); b.className = 'opt' + (look[key] === h ? ' on' : ''); b.textContent = h; b.onclick = () => { look[key] = h; buildCreator(); }; el.appendChild(b); }); };
  opt('ccHair', hairs, 'hair'); opt('ccType', types, 'bottomType');
  document.querySelectorAll('#ccGender button').forEach((b) => (b.classList.toggle('on', b.dataset.g === G.gender)));
  const sel = $('ccMajor');
  if (!sel.options.length) MAJORS.forEach((m) => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name; sel.appendChild(o); });
  sel.value = G.major;
}
document.querySelectorAll('#ccGender button').forEach((b) => (b.onclick = () => {
  G.gender = b.dataset.g;
  const keep = G.look ? { skin: G.look.skin, top: G.look.top, bottom: G.look.bottom } : {};
  G.look = Object.assign(defaultLook(G.gender), keep);
  if ($('ccName').value === 'Kofi' || $('ccName').value === 'Ama' || !$('ccName').value) $('ccName').value = G.gender === 'female' ? 'Ama' : 'Kofi';
  buildCreator();
}));
$('ccMajor').onchange = (e) => (G.major = e.target.value);
function drawCreatorPreview() {
  const c = $('ccPreview'), g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#9fca6e'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = ART.pat.paving; g.fillRect(0, c.height * 0.72, c.width, c.height);
  const t = (performance.now() - T0) / 1000;
  const dir = Math.floor(t / 1.5) % 4;
  ART.drawPerson(g, c.width / 2, c.height * 0.86, G.look, [0, 2, 3, 1][dir], t * 9, { scale: 5 });
}

// ------------------------------------------------------------ NPCs
const NPCS = [];
const SKINS = ['#3f2817', '#4a2f1d', '#5a3a24', '#6b4429', '#7a5034', '#8a5a3a', '#4a2f1d', '#5a3a24', '#c68e5e', '#e0b48a'];
const BRIGHT = ['#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#e67e22', '#16a085', '#ecf0f1', '#111111', '#7a1f2b', '#d35400', '#2c3e50', '#e84393'];
const CLOTH = ['#e67e22', '#8e44ad', '#c0392b', '#27ae60', '#2980b9', '#f1c40f', '#d35400', '#16a085'];
function randLook(r, role) {
  const female = r() < 0.5;
  const skin = role === 'student' || role === 'lecturer' ? U.pick(r, SKINS) : U.pick(r, SKINS.slice(0, 8));
  const L = { skin, female, hairColor: '#111' };
  if (role === 'kid') { L.top = '#e3c16f'; L.bottom = '#8b5a2b'; L.bottomType = female ? 'skirt' : 'shorts'; L.hair = female ? 'puff' : 'bald'; L.hairColor = '#111'; return L; }
  if (role === 'villager' || (role === 'accra' && r() < 0.35)) {
    if (female) { L.hair = 'duku'; L.hairColor = U.pick(r, CLOTH); L.top = U.pick(r, CLOTH); L.bottom = U.pick(r, CLOTH); L.bottomType = 'dress'; L.headpan = r() < 0.35; L.goods = U.pick(r, ['#e67e22', '#c0392b', '#f1c40f', '#27ae60']); }
    else { L.hair = r() < 0.5 ? 'short' : 'bald'; L.top = U.pick(r, CLOTH); L.bottom = U.pick(r, ['#2b2b2b', '#5d4a3a', '#3b5b7a']); L.bottomType = r() < 0.3 ? 'cloth' : 'pants'; L.kente = L.bottomType === 'cloth' && r() < 0.5; if (L.kente) L.bottom = '#d9a441'; }
    return L;
  }
  if (role === 'lecturer') {
    L.top = U.pick(r, ['#f0f0f0', '#3b5b7a', '#7a1f2b', '#2c3e50', '#d9a441']); L.bottom = U.pick(r, ['#222', '#333', '#4a4a4a']);
    L.bottomType = female ? U.pick(r, ['skirt', 'dress']) : 'pants'; L.hair = female ? U.pick(r, ['bun', 'braids', 'puff', 'duku']) : U.pick(r, ['short', 'bald']); L.glasses = r() < 0.4; L.tie = !female && r() < 0.5 ? '#7a1f2b' : null; L.hairColor = r() < 0.3 ? '#777' : '#111';
    return L;
  }
  L.top = U.pick(r, BRIGHT); L.bottom = U.pick(r, ['#2b3a55', '#3b5b7a', '#111', '#5d6d7e', '#7a5232', '#bdc3c7']);
  L.bottomType = female ? U.pick(r, ['skirt', 'pants', 'dress', 'pants']) : U.pick(r, ['pants', 'pants', 'shorts']);
  L.hair = female ? U.pick(r, ['braids', 'puff', 'bun', 'afro', 'short']) : U.pick(r, ['short', 'short', 'afro', 'cap', 'bald']);
  if (L.hair === 'cap') L.hairColor = U.pick(r, BRIGHT);
  L.beadColor = U.pick(r, ['#d4a017', '#c0392b', '#ecf0f1']);
  if (role === 'student') {
    const k = r();
    if (k < 0.35) { L.tee = true; const t = U.pick(r, [['#f4f4f4', '#7a1f2b'], ['#8a8d91', '#f4f4f4'], ['#7a1f2b', '#f4f4f4'], ['#f4f4f4', '#7a1f2b']]); L.top = t[0]; L.teeText = t[1]; }
    if (female && r() < 0.14) { L.hair = 'hijab'; L.hairColor = U.pick(r, ['#2c3e50', '#7a1f2b', '#d9a441', '#16a085', '#111111', '#c9b8a6']); }
    if (!female && r() < 0.1) { L.kaftan = true; L.tee = false; L.top = U.pick(r, ['#f4f1ea', '#e8dcc0', '#2c3e50', '#6b4a2a']); }
  }
  if (role === 'student') { L.bag = r() < 0.7; L.bagColor = U.pick(r, ['#2c3e50', '#7a1f2b', '#111', '#16a085']); L.lanyard = r() < 0.5; }
  if (role === 'accra' && r() < 0.2) { L.headpan = true; L.goods = U.pick(r, ['#ecf0f1', '#e67e22', '#f1c40f']); L.vendor = true; }
  L.glasses = r() < 0.15;
  return L;
}
function spawnNPCs() {
  NPCS.length = 0;
  const r = U.rng(777);
  const roadsOf = (types, filter) => W.roads.filter((rd) => types.includes(rd.type) && (!filter || filter(rd)));
  const inCampus = (rd) => U.inRect(rd.pts[0][0], rd.pts[0][1], W.CAMPUS_RECT, 100);
  const inBer = (rd) => rd.pts[0][1] < 3000 && !inCampus(rd);
  const inCity = (rd) => rd.pts[0][1] > 3700;
  const walker = (role, roads, n) => {
    for (let i = 0; i < n; i++) {
      const rd = U.pick(r, roads); if (!rd) return;
      const len = U.polyLen(rd.pts);
      NPCS.push({ role, look: randLook(r, role), mode: 'walk', pts: rd.pts, len, d: r() * len, dirSign: r() < 0.5 ? 1 : -1, off: (rd.w / 2 + 6) * (r() < 0.5 ? 1 : -1) * (rd.type === 'path' ? 0.2 : 1), spd: 32 + r() * 22, x: 0, y: 0, dir: 0, walk: r() * 6, idle: 0 });
    }
  };
  const wander = (role, rect, n, extra = {}) => {
    for (let i = 0; i < n; i++) {
      const x = rect.x + r() * rect.w, y = rect.y + r() * rect.h;
      NPCS.push(Object.assign({ role, look: randLook(r, role), mode: 'wander', rect, x, y, tx: x, ty: y, dir: 0, walk: 0, idle: r() * 4, spd: 26 + r() * 16 }, extra));
    }
  };
  const stand = (role, x, y, extra = {}) => NPCS.push(Object.assign({ role, look: randLook(r, role), mode: 'stand', x, y, dir: 0, walk: 0 }, extra));
  walker('student', roadsOf(['campus', 'path'], inCampus), 46);
  walker('lecturer', roadsOf(['campus'], inCampus), 6);
  const A = (code) => W.areas.find((a) => a.code === code);
  wander('student', A('O1'), 7); wander('student', A('O2'), 6); wander('student', W.areas.find((a) => a.kind === 'hostelLawn'), 10);
  wander('student', { x: CX(460), y: CY(675), w: 300, h: 40 }, 6);
  wander('student', { x: CX(470), y: CY(220), w: 180, h: 80 }, 8);
  walker('villager', roadsOf(['dirt', 'asphalt'], inBer), 32);
  wander('kid', W.areas.find((a) => a.name === 'School Park'), 10, { scale: 0.75 });
  wander('kid', W.areas.find((a) => a.name === 'Durbar Grounds'), 6, { scale: 0.75 });
  wander('villager', W.areas.find((a) => a.name === 'Berekuso Market'), 8);
  walker('accra', roadsOf(['asphalt', 'street'], inCity), 170);
  ['Madina Market', 'Makola Market'].forEach((n) => wander('accra', W.areas.find((a) => a.name === n), 22));
  wander('accra', { x: 4500, y: 8460, w: 1100, h: 80 }, 22);
  wander('accra', W.areas.find((a) => a.name === 'Independence Square'), 10);
  wander('accra', W.areas.find((a) => a.kind === 'oxford'), 18);
  wander('student', W.areas.find((a) => a.kind === 'uni'), 14);
  Object.values(W.stations).forEach((s) => { const p = W.placeById(s.place); if (s.place !== 'st_ashesi') stand('mate', p.x + 30, p.y - 20); });
  // story characters standing at their places
  const named = (key, x, y, dir = 0) => stand('named', x, y, { castKey: key, look: CAST[key].look, dir });
  named('officer', W.P.gate.x + 30, W.P.gate.y - 6);
  named('porter', W.P.porters.x + 26, W.P.porters.y);
  named('nana', W.placeById('palace').x + 30, W.placeById('palace').y - 4);
  named('madamComfort', W.placeById('school').x + 34, W.placeById('school').y);
  named('akos', W.placeById('chopbar').x + 30, W.placeById('chopbar').y - 4);
  named('librarian', W.P.library.x + 28, W.P.library.y - 2);
  named('nurse', W.P.natembea.x + 26, W.P.natembea.y);
  named('mrAsare', W.P.eisc.x + 28, W.P.eisc.y);
  named('coach', W.P.sports.x + 30, W.P.sports.y);
}
function npcHeadingDir(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; }
function updateNPCs(dt) {
  const px = G.player.x, py = G.player.y;
  for (const n of NPCS) {
    if (Math.abs(n.x - px) > 1600 || Math.abs(n.y - py) > 1300) { if (n.mode === 'walk' && n.x === 0) placeWalker(n); continue; }
    const talking = G.speaker && G.speaker.ent === n;
    if (n.go) { n.going = true; if (stepToward(n, n.go.x, n.go.y, 120, dt)) { n.go = null; n.going = false; n.dir = npcHeadingDir(px - n.x, py - n.y); facePlayerTo(n.x, n.y); } continue; }
    if (talking) { n.talkT = Math.max(n.talkT, 1.5); continue; }
    if (n.talkT > 0) { n.talkT -= dt; continue; }
    if (n.home) { n.going = true; if (stepToward(n, n.home.x, n.home.y, 70, dt)) { n.dir = n.home.dir; n.home = null; n.going = false; } continue; }
    if (n.mode === 'walk') {
      if (n.idle > 0) { n.idle -= dt; continue; }
      n.d += n.spd * dt * n.dirSign;
      if (n.d > n.len || n.d < 0) { n.dirSign *= -1; n.d = U.clamp(n.d, 0, n.len); n.idle = 1 + Math.random() * 3; }
      const ox = n.x, oy = n.y;
      placeWalker(n);
      n.dir = npcHeadingDir(n.x - ox, n.y - oy); n.walk += dt * 9;
      if (Math.random() < 0.0015) n.idle = 2 + Math.random() * 3;
    } else if (n.mode === 'wander') {
      if (n.idle > 0) { n.idle -= dt; continue; }
      const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
      if (d < 4) { n.idle = 1 + Math.random() * 5; n.tx = n.rect.x + Math.random() * n.rect.w; n.ty = n.rect.y + Math.random() * n.rect.h; continue; }
      const nx = n.x + (dx / d) * n.spd * dt, ny = n.y + (dy / d) * n.spd * dt;
      if (W.solidAt({ x: nx - 5, y: ny - 4, w: 10, h: 5 })) { n.tx = n.x; n.ty = n.y; continue; }
      n.x = nx; n.y = ny; n.dir = npcHeadingDir(dx, dy); n.walk += dt * 9;
    }
  }
}
function placeWalker(n) {
  const p = U.polyAt(n.pts, n.d);
  n.x = p.x - Math.sin(p.a) * n.off; n.y = p.y + Math.cos(p.a) * n.off;
}

// ------------------------------------------------------------ SCENE ACTORS
// Anyone who speaks to the player is shown in the world: a nearby NPC turns to face you,
// otherwise the character walks up and stands beside you for the conversation.
const ACTORS = [];
const ACTOR_SLOTS = [[44, 4], [-44, 4], [0, 42], [36, 36], [-36, 36], [0, -40], [70, 10], [-70, 10]];
function freeSlotNear(px, py, self) {
  for (const [ox, oy] of ACTOR_SLOTS) {
    const tx = px + ox, ty = py + oy;
    if (W.solidAt({ x: tx - 7, y: ty - 5, w: 14, h: 6 })) continue;
    if (ACTORS.some((b) => !b.leaving && b.ttl > 0 && U.dist(b.tx, b.ty, tx, ty) < 26)) continue;
    if (NPCS.some((n) => n !== self && n.go && U.dist(n.go.x, n.go.y, tx, ty) < 26)) continue;
    return [tx, ty];
  }
  return null;
}
// posted NPCs called over to talk walk to you, then back to their post when the chat is over
function stepToward(n, tx, ty, spd, dt) {
  const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy);
  if (d < 3) { n.x = tx; n.y = ty; return true; }
  const st = Math.min(d, spd * dt); n.x += (dx / d) * st; n.y += (dy / d) * st;
  n.dir = npcHeadingDir(dx, dy); n.walk += dt * 11; return false;
}
function bringActor(k, p) {
  if (!k || k === 'me' || !p || !p.look || p.role === 'On the phone') return;
  const px = G.player.x, py = G.player.y;
  const key = typeof k === 'string' ? k : p.name;
  // an NPC already standing nearby (e.g. Officer Mensah at the gate, or the person you pressed E on)
  const existing = NPCS.find((n) => (typeof k === 'string' ? n.castKey === k : n.look === p.look) && U.dist(n.x, n.y, px, py) < (typeof k === 'string' ? 300 : 160));
  if (existing) {
    existing.talkT = existing.home ? 2 : 8; G.speaker = { ent: existing, name: p.name };
    // standing at a post a few steps away (e.g. the gate officer): walk over so you can see who is talking
    if (U.dist(existing.x, existing.y, px, py) > 70) {
      const slot = freeSlotNear(px, py, existing);
      if (slot) { if (!existing.home) existing.home = { x: existing.x, y: existing.y, dir: existing.dir }; existing.go = { x: slot[0], y: slot[1] }; existing.talkT = 2; facePlayerTo(slot[0], slot[1]); return; }
    }
    existing.dir = npcHeadingDir(px - existing.x, py - existing.y); facePlayerTo(existing.x, existing.y); return;
  }
  let a = ACTORS.find((x) => x.key === key);
  if (a && U.dist(a.tx, a.ty, px, py) < 160) { if (!a.crowd) a.ttl = 8; a.leaving = false; facePlayerTo(a.tx, a.ty); G.speaker = { ent: a, name: p.name }; return; }
  if (a) ACTORS.splice(ACTORS.indexOf(a), 1);
  for (const [ox, oy] of ACTOR_SLOTS) {
    const tx = px + ox, ty = py + oy;
    if (W.solidAt({ x: tx - 7, y: ty - 5, w: 14, h: 6 })) continue;
    if (ACTORS.some((b) => !b.leaving && b.ttl > 0 && U.dist(b.tx, b.ty, tx, ty) < 26)) continue;
    // walk in from a few steps further out, if that spot is open
    let sx = px + ox * 3.5, sy = py + oy * 3.5;
    if (Math.abs(ox) < 1 && Math.abs(oy) < 1) sx += 120;
    if (W.solidAt({ x: sx - 7, y: sy - 5, w: 14, h: 6 })) { sx = tx; sy = ty; }
    const na = { key, look: p.look, x: sx, y: sy, tx, ty, dir: 0, walk: 0, ttl: 8, leaving: false };
    ACTORS.push(na);
    facePlayerTo(tx, ty);
    G.speaker = { ent: na, name: p.name };
    return;
  }
}
// Orientation: the first-year class gathers in rows in the Archer Cornfield Courtyard, facing the speaker.
function orientationCrowd() {
  const A = W.areas.find((a) => a.code === 'O1');
  const free = (x, y) => !W.solidAt({ x: x - 8, y: y - 6, w: 16, h: 7 });
  // speaker spot: top centre of the courtyard
  let fx = A.x + A.w / 2, fy = A.y + 30;
  while (!free(fx, fy) && fy < A.y + A.h) fy += 8;
  const r = U.rng(dayOf() * 31 + 7);
  ACTORS.length = 0;
  const add = (o) => ACTORS.push(Object.assign({ dir: 0, walk: 0, ttl: 9999, leaving: false, crowd: true, faceX: fx, faceY: fy }, o));
  add({ key: 'drOwusu', look: CAST.drOwusu.look, x: fx, y: fy, tx: fx, ty: fy, faceX: fx, faceY: fy + 100 });
  // faculty either side of the speaker
  [[-34, 2], [34, 2], [-62, 6], [62, 6]].forEach(([ox, oy], i) => {
    const x = fx + ox, y = fy + oy;
    if (free(x, y)) add({ key: 'fac' + i, look: randLook(r, 'lecturer'), x, y, tx: x, ty: y, faceX: fx, faceY: fy + 100 });
  });
  // the class: rows of freshers spilling out of the courtyard
  const rows = [], startY = fy + 46;
  for (let y = startY; y < startY + 26 * 9; y += 26) for (let x = A.x - 40; x <= A.x + A.w + 40; x += 24) rows.push([x + (Math.round((y - startY) / 26) % 2) * 12, y]);
  rows.sort((a, b) => Math.abs(a[0] - fx) + (a[1] - startY) * 0.6 - (Math.abs(b[0] - fx) + (b[1] - startY) * 0.6));
  // keep a gap in the second row for the player
  const ps = { x: fx + 12, y: startY + 26 };
  let n = 0;
  for (const [x, y] of rows) {
    if (n >= 46) break;
    if (!free(x, y) || U.dist(x, y, ps.x, ps.y) < 20) continue;
    const look = randLook(r, 'student'); look.lanyard = true;
    // they stream in from the paths around the courtyard
    const ang = r() * Math.PI * 2;
    let sx = x + Math.cos(ang) * 160, sy = y + Math.abs(Math.sin(ang)) * 160;
    if (!free(sx, sy)) { sx = x; sy = y; }
    add({ key: 'fresher' + n, look, x: sx, y: sy, tx: x, ty: y });
    n++;
  }
  setPlayerPos(ps.x, ps.y);
  facePlayerTo(fx, fy);
  W.decor.push({ kind: 'stage', x: fx, y: fy - 2, temp: true });
  W.decor.push({ kind: 'banner', x: fx, y: fy + 18, text: 'WELCOME, CLASS OF 2030!', temp: true });
}
function dismissCrowd() {
  for (const a of ACTORS) if (a.crowd && a.key !== 'drOwusu') a.ttl = 0;
  const d = ACTORS.find((a) => a.key === 'drOwusu'); if (d) d.ttl = 6;
  for (let i = W.decor.length - 1; i >= 0; i--) if (W.decor[i].temp) W.decor.splice(i, 1);
}
function facePlayerTo(x, y) { G.player.dir = npcHeadingDir(x - G.player.x, y - G.player.y); G.player.moving = false; }
function updateActors(dt) {
  for (let i = ACTORS.length - 1; i >= 0; i--) {
    const a = ACTORS[i];
    if (U.dist(a.x, a.y, G.player.x, G.player.y) > 600) { ACTORS.splice(i, 1); continue; }
    if (!G.modal && !G.busy) a.ttl -= dt;
    if (a.ttl <= 0 && !a.leaving) {
      a.leaving = true;
      const ang = Math.atan2(a.ty - G.player.y, a.tx - G.player.x);
      a.tx = a.x + Math.cos(ang) * 260; a.ty = a.y + Math.sin(ang) * 260;
    }
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
    a.moving = d > 2;
    if (a.moving) {
      const s = Math.min(d, 150 * dt);
      a.x += (dx / d) * s; a.y += (dy / d) * s;
      a.dir = npcHeadingDir(dx, dy); a.walk += dt * 10;
    } else if (a.leaving) { ACTORS.splice(i, 1); continue; }
    else a.dir = a.faceX !== undefined ? npcHeadingDir(a.faceX - a.x, a.faceY - a.y) : npcHeadingDir(G.player.x - a.x, G.player.y - a.y);
  }
}

// ------------------------------------------------------------ TRAFFIC
const CARS = [];
function spawnCars() {
  CARS.length = 0;
  const r = U.rng(4242);
  const routes = W.roads.filter((rd) => rd.traffic);
  const colors = ['#c0392b', '#ecf0f1', '#7f8c8d', '#2c3e50', '#bdc3c7', '#1f5f8b', '#111111', '#8e44ad', '#27ae60', '#d35400'];
  const add = (rd, kind) => {
    const len = U.polyLen(rd.pts);
    const dims = { taxi: [40, 20], trotro: [58, 25], car: [42, 20], okada: [24, 10], bus: [80, 28] }[kind];
    CARS.push({ rd, pts: rd.pts, len, d: r() * len, dirSign: rd.loop ? 1 : r() < 0.5 ? 1 : -1, kind, len2: dims[0], len: len, L: dims[0], wid: dims[1], color: kind === 'taxi' ? U.pick(r, ['#c0392b', '#2c3e50', '#ecf0f1', '#7f8c8d', '#1f5f8b']) : kind === 'trotro' ? U.pick(r, ['#f4f1ea', '#e8e1c8', '#d9e3ea', '#f2d7a0']) : kind === 'bus' ? '#7a1f2b' : U.pick(r, colors), stripe: U.pick(r, ['#c0392b', '#27ae60', '#f1c40f', '#2980b9']), slogan: U.pick(r, TROTRO_SLOGANS), maxSpd: kind === 'okada' ? 200 : kind === 'trotro' ? 150 : 170 + r() * 40, spd: 0, x: 0, y: 0, a: 0, honk: 0, riderColor: U.pick(r, BRIGHT) });
  };
  routes.forEach((rd) => {
    const len = U.polyLen(rd.pts);
    const n = Math.max(1, Math.round(len / (rd.pts[0][1] < 3600 ? 700 : 380)));
    for (let i = 0; i < n; i++) {
      const x = r();
      const kind = rd.pts[0][1] < 3600 ? (x < 0.35 ? 'trotro' : x < 0.6 ? 'okada' : x < 0.8 ? 'taxi' : 'car') : (x < 0.32 ? 'taxi' : x < 0.58 ? 'trotro' : x < 0.66 ? 'okada' : x < 0.7 ? 'bus' : 'car');
      add(rd, kind);
    }
  });
  CARS.forEach((c) => { c.len = U.polyLen(c.pts); placeCar(c); });
}
function placeCar(c) {
  const p = U.polyAt(c.pts, c.d);
  const h = p.a + (c.dirSign < 0 ? Math.PI : 0);
  const lane = c.rd.w * 0.22;
  c.x = p.x - Math.sin(h) * lane; c.y = p.y + Math.cos(h) * lane; c.a = h;
}
function updateCars(dt) {
  const px = G.player.x, py = G.player.y;
  for (const c of CARS) {
    if (c.static || c.script) continue; // parked cars and scripted (cutscene) cars move themselves
    const far = Math.abs(c.x - px) > 2200 || Math.abs(c.y - py) > 1800;
    let target = c.maxSpd;
    if (!far) {
      const fx = Math.cos(c.a), fy = Math.sin(c.a);
      const dx = px - c.x, dy = py - c.y;
      const f = dx * fx + dy * fy, l = -dx * fy + dy * fx;
      if (f > -c.L / 2 - 6 && f < c.L / 2 + 55 && Math.abs(l) < c.wid / 2 + 12) {
        target = 0;
        if (c.honk <= 0 && c.spd < 20) { c.honk = 3; c.honkShow = 1.2; if (U.dist(c.x, c.y, px, py) < 300) sfx('honk'); }
      }
      for (const o of CARS) {
        if (o === c || Math.abs(o.x - c.x) > 90 || Math.abs(o.y - c.y) > 90) continue;
        const ox = o.x - c.x, oy = o.y - c.y;
        const of = ox * fx + oy * fy, ol = -ox * fy + oy * fx;
        if (of > 0 && of < (c.L + o.L) / 2 + 14 && Math.abs(ol) < 14) { target = Math.min(target, o.spd * 0.8); }
      }
    }
    c.spd += (target - c.spd) * Math.min(1, dt * (target < c.spd ? 6 : 1.5));
    c.honk -= dt; if (c.honkShow) c.honkShow -= dt;
    c.d += c.spd * dt * c.dirSign;
    if (c.rd.loop) { if (c.d > c.len) c.d -= c.len; }
    else if (c.d > c.len || c.d < 0) { c.dirSign *= -1; c.d = U.clamp(c.d, 0, c.len); }
    placeCar(c);
  }
}
function carOverlaps(c, x, y) {
  if (Math.abs(c.x - x) > 60 || Math.abs(c.y - y) > 60) return false;
  const dx = x - c.x, dy = y - c.y;
  const f = dx * Math.cos(c.a) + dy * Math.sin(c.a), l = -dx * Math.sin(c.a) + dy * Math.cos(c.a);
  return Math.abs(f) < c.L / 2 + 4 && Math.abs(l) < c.wid / 2 + 4;
}
function carBlocks(x, y) {
  const p = G.player;
  for (const c of CARS) if (carOverlaps(c, x, y) && !carOverlaps(c, p.x, p.y)) return true;
  return false;
}
// nearest spot that is off the road and not inside a building (used for the start of a new game)
function roadsideNear(x, y) {
  const onRoad = (qx, qy) => W.roads.some((r) => r.pts && r.pts.some((pt, i) => i > 0 && U.segDist(qx, qy, r.pts[i - 1][0], r.pts[i - 1][1], pt[0], pt[1]) < (r.w || 30) / 2 + 10));
  for (let rad = 0; rad <= 200; rad += 10) for (let k = 0; k < 16; k++) {
    const qx = x + Math.cos(k / 16 * Math.PI * 2) * rad, qy = y + Math.sin(k / 16 * Math.PI * 2) * rad;
    if (!onRoad(qx, qy) && !W.solidAt({ x: qx - 7, y: qy - 5, w: 14, h: 6 })) return [qx, qy];
    if (rad === 0) break;
  }
  return [x, y];
}

// lamps for night lighting
const LAMPS = [];
W.roads.forEach((rd) => {
  if (rd.type !== 'asphalt' && rd.type !== 'campus') return;
  const L = U.polyLen(rd.pts), step = rd.type === 'campus' ? 170 : 260;
  for (let d = 30; d < L; d += step) { const p = U.polyAt(rd.pts, d); LAMPS.push({ x: p.x - Math.sin(p.a) * (rd.w / 2 + 10), y: p.y + Math.cos(p.a) * (rd.w / 2 + 10), campus: rd.type === 'campus' }); }
});
W.buildings.forEach((b) => { if (!b.filler && !b.nolabel) LAMPS.push({ x: b.x + b.w / 2, y: b.y + b.h + 8, door: true }); });

// ------------------------------------------------------------ INPUT
const keys = {};
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  onKey(k, e);
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// ---- zoom: keep the browser from zooming the whole page; zoom the game camera instead
function gameZoom(f) { if (G.mode === 'play' && !G.modal) G.zoom = U.clamp(G.zoom * f, 0.45, 2.4); }
// panels that scroll or zoom on their own (phone, menus, map, help) keep their normal wheel behaviour
const ownWheel = (el) => !!(el && el.closest && el.closest('#phone, #menu, #mapScreen, #help, #dialog, #create, #ending, #pause'));
window.addEventListener('wheel', (e) => {
  if (e.ctrlKey || e.metaKey) e.preventDefault(); // Ctrl+wheel and touchpad pinch would zoom the page
  if (ownWheel(e.target)) return;
  e.preventDefault();
  // touchpads send many small steps; scale smoothly by how far the wheel moved
  const d = U.clamp(e.deltaY * (e.deltaMode === 1 ? 33 : 1), -120, 120);
  gameZoom(Math.exp(-d * (e.ctrlKey && Math.abs(d) < 50 ? 0.01 : 0.0012)));
}, { passive: false });
// Ctrl/Cmd + plus or minus: zoom the game, not the page (Ctrl+0 still resets the browser)
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  if (['+', '=', 'Add'].includes(e.key)) { e.preventDefault(); gameZoom(1.12); }
  else if (['-', '_', 'Subtract'].includes(e.key)) { e.preventDefault(); gameZoom(1 / 1.12); }
}, { capture: true });
// two-finger pinch on touch screens zooms the game
(function () {
  let pinch = null;
  const gap = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  cvs.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { pinch = { d: gap(e.touches), z: G.zoom }; e.preventDefault(); } }, { passive: false });
  cvs.addEventListener('touchmove', (e) => { if (pinch && e.touches.length === 2) { e.preventDefault(); if (G.mode === 'play' && !G.modal) G.zoom = U.clamp(pinch.z * gap(e.touches) / pinch.d, 0.45, 2.4); } }, { passive: false });
  cvs.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });
  // Safari's own pinch gesture events
  ['gesturestart', 'gesturechange'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
})();

function onKey(k, e) {
  if (miniGame && miniGame.onKey) { miniGame.onKey(k); return; }
  if (dlgResolve) {
    if (k === ' ' || k === 'enter' || k === 'e') dlgResolve();
    else if (/^[1-9]$/.test(k)) dlgResolve(parseInt(k) - 1);
    return;
  }
  if (menuResolve) {
    if (k === 'escape') menuResolve(-1);
    else if (/^[1-9]$/.test(k)) menuResolve(parseInt(k) - 1);
    return;
  }
  if ($('mapScreen').classList.contains('show')) { if (k === 'm' || k === 'escape') closeMap(); return; }
  if ($('phone').classList.contains('show')) { if (k === 'p' || k === 'tab' || k === 'escape') closePhone(); return; }
  if ($('help').classList.contains('show')) { if (k === 'h' || k === 'escape' || k === ' ') $('help').classList.remove('show'), closeModal(); return; }
  if ($('ending').classList.contains('show')) return;
  if (G.paused) { if (k === 'escape') resumeGame(); return; }
  if (k === 'escape' && G.mode === 'play' && !G.modal && !G.busy) { pauseGame(); return; }
  if (G.mode !== 'play' || G.modal) return;
  if (k === 'e' || k === 'enter') interact();
  else if (k === 'm') openMap();
  else if (k === 'p' || k === 'tab') openPhone();
  else if (k === 'h') { $('help').classList.add('show'); openModal(); }
  else if (k === '=' || k === '+') G.zoom = U.clamp(G.zoom * 1.12, 0.45, 2.4);
  else if (k === '-') G.zoom = U.clamp(G.zoom / 1.12, 0.45, 2.4);
}

// mobile controls
const touch = { active: false, dx: 0, dy: 0 };
(function setupTouch() {
  const stick = $('stick'), knob = $('knob');
  let id = null, sx = 0, sy = 0;
  stick.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; id = t.identifier; const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; touch.active = true; e.preventDefault(); }, { passive: false });
  stick.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === id) { let dx = t.clientX - sx, dy = t.clientY - sy; const d = Math.hypot(dx, dy), m = 45; if (d > m) { dx = (dx / d) * m; dy = (dy / d) * m; } knob.style.transform = `translate(${dx}px,${dy}px)`; touch.dx = dx / m; touch.dy = dy / m; } e.preventDefault(); }, { passive: false });
  const end = () => { touch.active = false; touch.dx = touch.dy = 0; knob.style.transform = ''; };
  stick.addEventListener('touchend', end); stick.addEventListener('touchcancel', end);
  $('tE').onclick = () => onKey('e'); $('tM').onclick = () => onKey('m'); $('tP').onclick = () => onKey('p');
  // iPads say they are Macs, so also check for a touch screen (coarse pointer / touch points)
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 1 || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  if (isTouch) document.body.classList.add('touch');
  // safety net: whatever the device claims, the first real touch turns the touch controls on
  const touched = () => document.body.classList.add('touch');
  window.addEventListener('touchstart', touched, { once: true, passive: true, capture: true });
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') touched(); }, { capture: true, passive: true });
  // the joystick also works with a mouse or an iPad trackpad (touch is handled above)
  let pid = null;
  stick.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; pid = e.pointerId; const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; touch.active = true; try { stick.setPointerCapture(pid); } catch (_) {} e.preventDefault(); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; let dx = e.clientX - sx, dy = e.clientY - sy; const d = Math.hypot(dx, dy), m = 45; if (d > m) { dx = (dx / d) * m; dy = (dy / d) * m; } knob.style.transform = `translate(${dx}px,${dy}px)`; touch.dx = dx / m; touch.dy = dy / m; });
  const pend = (e) => { if (e.pointerId === pid) { pid = null; end(); } };
  stick.addEventListener('pointerup', pend); stick.addEventListener('pointercancel', pend);
})();

// ------------------------------------------------------------ PLAYER UPDATE
function updatePlayer(dt) {
  const p = G.player;
  let mx = 0, my = 0;
  if (keys['w'] || keys['arrowup']) my -= 1;
  if (keys['s'] || keys['arrowdown']) my += 1;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  if (touch.active) { mx = touch.dx; my = touch.dy; }
  const len = Math.hypot(mx, my);
  p.moving = len > 0.15;
  if (!p.moving) return;
  mx /= Math.max(1, len); my /= Math.max(1, len);
  const sprint = keys['shift'] && G.stats.energy > 8;
  let spd = sprint ? 250 : 150;
  if (G.stats.energy < 15) spd *= 0.65;
  if (G.stats.stress > 85) spd *= 0.85;
  if (sprint) G.stats.energy = Math.max(0, G.stats.energy - dt * 0.35);
  const nx = p.x + mx * spd * dt, ny = p.y + my * spd * dt;
  const box = (x, y) => ({ x: x - 6, y: y - 5, w: 12, h: 6 });
  if (!W.solidAt(box(nx, p.y)) && !carBlocks(nx, p.y)) p.x = nx;
  if (!W.solidAt(box(p.x, ny)) && !carBlocks(p.x, ny)) p.y = ny;
  p.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 1 : 2) : my < 0 ? 3 : 0;
  p.walk += dt * (sprint ? 14 : 10);
}
function setPlayerPos(x, y) {
  for (let r = 0; r < 300; r += 12) {
    for (let a = 0; a < 6.28; a += 0.6) {
      const tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r;
      if (!W.solidAt({ x: tx - 6, y: ty - 5, w: 12, h: 6 })) { G.player.x = tx; G.player.y = ty; return; }
      if (r === 0) break;
    }
  }
  G.player.x = x; G.player.y = y;
}

// ------------------------------------------------------------ INTERACTION
let near = null;
function findNear() {
  const p = G.player;
  let best = null, bd = 1e9;
  const step = STORY[G.story.i];
  const tgt = step && targetId(step);
  for (const pl of W.places) {
    const d = U.dist(p.x, p.y, pl.x, pl.y);
    const r = Math.min(pl.r, 70);
    if (d < r && d < bd) { bd = d; best = { kind: 'place', o: pl, star: pl.id === tgt }; }
  }
  for (const n of NPCS) {
    const d = U.dist(p.x, p.y, n.x, n.y);
    if (d < 34 && d < bd - 8) { bd = d; best = { kind: 'npc', o: n }; }
  }
  near = best;
  const pr = $('prompt');
  if (best && !G.modal) {
    pr.classList.add('show');
    if (best.kind === 'place') pr.innerHTML = `<span class="key">E</span> ${best.o.name}${best.o.code ? ` <span class="code">${best.o.code}</span>` : ''}${best.star ? ' <span class="starm">★ STORY</span>' : ''}`;
    else pr.innerHTML = `<span class="key">E</span> Talk${best.o.castKey ? ' to ' + CAST[best.o.castKey].name : ''}`;
  } else pr.classList.remove('show');
}
async function interact() {
  if (G.busy || !near) return;
  G.busy = true;
  try {
    if (near.kind === 'npc') await talkNPC(near.o);
    else {
      const pl = near.o;
      const step = STORY[G.story.i];
      if (step && step.arrive && (targetId(step) === pl.id || (step.alt && step.alt.includes(pl.id))) && !step.reach) {
        const why = step.avail && step.avail();
        if (why) { await say(null, why); await placeMenu(pl); }
        else { const ok = await step.arrive(pl); if (ok !== false) advanceStory(); }
      } else await placeMenu(pl);
    }
  } finally { G.busy = false; }
}
async function talkNPC(n) {
  n.talkT = 4;
  n.dir = npcHeadingDir(G.player.x - n.x, G.player.y - n.y);
  const step = STORY[G.story.i];
  if (n.castKey) {
    const lines = {
      officer: ['Akwaaba! Keep your ID card on you, eh.', 'The view from this hill at night… you can see Accra glowing.', 'Trotros to Kwabenya stop right outside the gate.'],
      porter: ["If your tap or bulb is spoiled, come and tell me. I'll fix it.", 'Lights out is not compulsory, but sleep is important, my child.', 'Each hall has its own colour and adinkra symbol. Look carefully.'],
      nana: ['Berekuso and Ashesi grow together. Never forget the community.', 'Our people are Akuapem. Ohum festival celebrates the new harvest.', 'Respect the elders, and the elders will bless you.'],
      madamComfort: ['The children love it when Ashesi students visit.', 'Come and help on weekdays, we always need tutors.'],
      akos: ['My banku will make you forget your exams! Come and eat.', 'Ashesi students are my best customers. They pay on time!'],
      librarian: ['Shh… this is the library. But welcome!', 'The work-study programme helps students pay their way. Ask me any time.'],
      nurse: ['Drink water! Harmattan dehydrates you.', 'If you are stressed, our counsellors are here. It is okay to talk.'],
      mrAsare: ['Every big company started as a small idea. What is yours?', 'Talk to customers first. Then build.'],
      coach: ['Stay active! The gym is open every day.', 'Inter-class games are coming. Train well!'],
    }[n.castKey] || ['Hello!'];
    await say(n.castKey, U.pick(Math.random, lines));
    return;
  }
  let line;
  if (step && step.interview && n.role !== 'mate') {
    const idea = G.startup ? G.startup.idea : G.flags.idea || 'tro';
    line = U.pick(Math.random, LINES.customer[idea]);
    G.counters.interviews++;
    await say({ name: npcName(n), role: 'Potential customer', look: n.look }, line);
    toast(`📝 Customer interview ${Math.min(G.counters.interviews - G.story.base, 3)}/3`, 'good');
    return;
  }
  line = U.pick(Math.random, LINES[n.role] || LINES.student);
  if (line.includes('Sister/Brother')) line = line.replace('Sister/Brother', G.gender === 'female' ? 'Sister' : 'Brother');
  addStat('social', 1);
  await say({ name: npcName(n), role: { student: 'Ashesi student', lecturer: 'Ashesi faculty', villager: 'Berekuso resident', kid: 'Pupil', accra: 'Accra resident', mate: 'Trotro mate' }[n.role] || '', look: n.look }, line);
}
const FN = { f: ['Ama', 'Akosua', 'Efua', 'Abena', 'Adwoa', 'Esi', 'Yaa', 'Afua', 'Selorm', 'Dzifa', 'Nana Ama', 'Aisha', 'Amina', 'Zainab', 'Ngozi', 'Wanjiru', 'Grace', 'Naa', 'Mawusi'], m: ['Kofi', 'Kwame', 'Kwaku', 'Yaw', 'Kojo', 'Kwabena', 'Kwesi', 'Fiifi', 'Elikem', 'Senyo', 'Ibrahim', 'Musah', 'Emeka', 'Tunde', 'Jean-Paul', 'Nii', 'Kweku', 'Edem'] };
function npcName(n) { if (!n.nm) n.nm = U.pick(Math.random, n.look.female ? FN.f : FN.m); return n.nm; }

// ------------------------------------------------------------ PLACE MENUS
// Ashesi rule: more than 5 minutes late = marked absent. Classes last 75 minutes.
let LATE_LIMIT = 5; const CLASS_LEN = 75;
function activeClassAt(placeId) {
  const now = G.time;
  for (const c of classesOn(dayOf())) {
    if (COURSES[c.course].place === placeId && now >= c.start - 20 && now <= c.start + CLASS_LEN && !G.classLog[c.key]) return c;
  }
  return null;
}
async function attendClass(c) {
  const C = COURSES[c.course];
  await fade(`📚 ${C.name}<br><small>${C.room}</small>`, 1000);
  const late = G.time > c.start + 5;
  const lecturer = CAST[C.lecturer];
  const intros = {
    lead: ['Today we discuss: what does it mean to be an ethical leader in Africa today?', 'Read the case: a CEO in Accra discovers her company is polluting a river. What should she do?'],
    comm: ['Today: building a strong argument. Every claim needs evidence.', 'Presentations next week! Remember: know your audience.'],
    calc: ['Derivatives measure change. Change is everywhere: trotro speeds, cedi rates, your GPA.', 'Let us practise integration today.'],
    fde: ['Design thinking starts with empathy. Who are you solving for?', 'Today we test prototypes with real users.'],
    prog: ['Open your laptops. Today: loops and lists in Python.', 'A program is just a recipe. Let us write one.'],
    eng: ["Today: circuits. Ohm's law will be your best friend.", 'Engineering is about solving real problems: water, power, transport.'],
    biz: ['Supply and demand: why does tomato price rise in the lean season?', 'Today: how businesses in Makola set prices.'],
  }[c.course];
  if (G.time > c.start + LATE_LIMIT) {
    const mins = Math.floor(G.time - c.start);
    const rec0 = courseRec(c.course);
    G.classLog[c.key] = 'late'; rec0.tot++;
    addStat('rep', -1); sfx('bad');
    const ch = await choose(lecturer ? C.lecturer : null, `${G.name}, class started at ${clockStr(c.start)}. You are ${mins} minutes late, and the rule is clear: more than ${LATE_LIMIT} minutes late means you are marked absent. You may still sit in and listen.`, ['Sit in quietly (you learn, but you are still absent)', 'Leave']);
    toast(`❌ Marked absent: ${C.short} (${mins} min late)`, 'warn');
    if (ch === 0) { G.know[c.course] = Math.min(100, (G.know[c.course] || 0) + 4); advanceTime(Math.max(15, c.start + CLASS_LEN - G.time), { work: 1.2 }); }
    return;
  }
  await say(C.lecturer, U.pick(Math.random, intros) + ' Quick quiz!');
  const score = await quiz(c.course, 3);
  const rec = courseRec(c.course);
  rec.att++; rec.tot++; rec.quiz.push(score);
  G.classLog[c.key] = 'attended';
  G.counters.classes++;
  G.know[c.course] = Math.min(100, (G.know[c.course] || 0) + 8);
  advanceTime(Math.max(30, c.start + CLASS_LEN - G.time), { work: 1.4 });
  addStat('stress', PACE.classStress);
  toast(`📘 Class done: ${Math.round(score * 100)}% on the quiz. GPA: ${gpa() != null ? gpa().toFixed(2) : '—'}`);
}
// how long to study or work: 1 or 2 hours, chosen each time (max caps it, e.g. 1h left on a task)
async function pickStudyHours(what, max = 2) {
  if (max <= 1) return 1;
  const pick = await menu(`⏱️ How long?`, what, [
    { label: '1 hour: a quick session', sub: 'Less progress, less tiring' },
    { label: '2 hours: deep focus', sub: 'Twice the progress, a bit more stress' },
  ]);
  return pick < 0 ? 0 : pick + 1;
}
async function studySession(where, hours) {
  const cs = activeCourses();
  const pick = await menu(`📖 Study at ${where}`, `Pick a course, then study for 1 or 2 hours. Higher knowledge removes wrong answers in quizzes.`, cs.map((k) => ({ label: COURSES[k].name, right: `${Math.round(G.know[k] || 0)}/100` })));
  if (pick < 0) return false;
  const k = cs[pick];
  if (G.stats.energy < 10) { toast('Too tired to study. Get some sleep or coffee.', 'warn'); return false; }
  hours = hours || await pickStudyHours(`Studying ${COURSES[k].name}`);
  if (!hours) return false;
  await fade(`📖 Studying ${COURSES[k].short} for ${hours}h…`, 1100);
  const gain = Math.round((G.stats.energy > 30 ? 22 : 12) * hours / 2);
  G.know[k] = Math.min(100, (G.know[k] || 0) + gain);
  advanceTime(hours * 60, { work: 1.3 });
  addStat('stress', hours >= 2 ? 5 : 3);
  G.counters.study++;
  toast(`🧠 ${COURSES[k].short} knowledge +${gain} (${Math.round(G.know[k])}/100)`, 'good');
  return true;
}
// ------------------------------------------------------------ THE HIVE: banquet hall (events, fireside chats, church)
function hiveEvent() {
  const wd = weekday(), h = hourNow();
  if (wd === 0 && h >= 8 && h < 11.5) return { kind: 'church', label: '⛪ Join the Sunday church service (KCF)', sub: 'Worship, music and a short sermon in the Hive · until 11:30' };
  const pe = typeof passportNow === 'function' && passportNow();
  if (pe) return { kind: 'passport', label: `🎟️ Attend the Passport Event: ${pe.title}`, sub: `${pe.host} · ${clockStr(pe.start)}–${clockStr(pe.end)} · attendance taken at ${clockStr(pe.start)}`, pe };
  return null;
}
async function hiveMenu(pl) {
  const ev = hiveEvent();
  const items = [];
  if (ev) items.push({ label: ev.label, sub: ev.sub, star: true, ev });
  items.push({ label: 'Sit for a while (30 min)', sub: 'A calm, open hall between events' });
  items.push({ label: 'Where do I eat?', sub: 'Akorno and Hallmark Café are right next door' });
  const pick = await menu('🐝 The Hive Banquet Hall', 'Meetings, Passport Events, fireside chats and talks. Church services on Sunday mornings (such as KCF). Sunday service 08:00–11:30 · Passport Events about 3 times a month, Thu/Fri afternoons.', items);
  if (pick < 0) return;
  const it = items[pick];
  if (it.ev && it.ev.kind === 'church') {
    await rest('', Math.max(45, Math.round(11.5 * 60 - minOfDay())), { stress: -18, social: 8 }, '⛪ Singing, praying and catching up with friends…');
    toast('⛪ Sunday service done. You feel refreshed for the week.', 'good');
  } else if (it.ev && it.ev.kind === 'passport') {
    await passportAttend(it.ev.pe);
  } else if (pick === items.length - 2) await rest('', 30, { stress: -4 }, '🐝 Sitting in the quiet Hive…');
  else await say(null, 'The Hive is the banquet hall. For food, go next door: Akorno (R4) for local dishes, or Hallmark Café (R5) for continental food and the grill.');
}
async function eatMenu(menuKey) {
  const M = MENUS[menuKey];
  const pick = await menu(M.title, `Hunger ${Math.round(G.stats.hunger)}/100 · You have ${U.fmtMoney(G.stats.money)}`, M.items.map((it) => ({ label: it[0], right: U.fmtMoney(it[1]), sub: it[5] ? 'item' : `+${it[2]} food${it[3] ? `, ${it[3] > 0 ? '+' : ''}${it[3]} energy` : ''}` })));
  if (pick < 0) return;
  const it = M.items[pick];
  if (!spend(it[1], it[0])) return;
  addStat('hunger', it[2]); addStat('energy', it[3]); addStat('stress', it[4]);
  if (it[5]) { G.inventory.push(it[5]); toast(`🛍️ Bought ${it[0]}`, 'good'); }
  else { advanceTime(it[2] > 20 ? 25 : 8); toast(`😋 ${it[0]}. Delicious!`); }
}
async function rest(name, mins, eff, text) {
  await fade(text || name, 1000);
  advanceTime(mins);
  Object.entries(eff).forEach(([k, v]) => addStat(k, k === 'stress' && v < 0 ? Math.round(v * PACE.relief) : v));
}
async function sleepUntil(hour) {
  await fade('😴 Sleeping…', 1500);
  let target = dayOf() * 1440 + hour * 60;
  if (target <= G.time + 60) target += 1440;
  advanceTime(target - G.time, { sleep: true });
  G.stats.energy = Math.max(G.stats.energy, 92);
  saveGame(true);
  const w = weatherOf(dayOf());
  banner(`${DAYS[weekday()]}, Week ${Math.floor(dayOf() / 7) + 1}`, w === 'harmattan' ? 'Harmattan haze' : w === 'rain' ? 'Rainy morning' : 'Clear skies over the hill');
}
async function trotroMenu(stationKey) {
  const h = hourNow();
  const here = W.placeById(W.stations[stationKey].place);
  const items = [], keys2 = [];
  for (const [k, s] of Object.entries(W.stations)) {
    if (k === stationKey) continue;
    const p = W.placeById(s.place);
    const d = U.dist(here.x, here.y, p.x, p.y);
    const fare = Math.max(5, Math.round(d / 250));
    const mins = Math.round(20 + d / 60);
    const closed = h >= 22 || h < 5;
    items.push({ label: `🚐 ${s.name}`, right: U.fmtMoney(fare), sub: `about ${Math.floor(mins / 60) ? Math.floor(mins / 60) + 'h ' : ''}${mins % 60}min`, disabled: closed, why: 'No trotros run this late. Use the ride app on your phone.' });
    keys2.push({ k, p, fare, mins, s });
  }
  const pick = await menu(`🚐 ${W.stations[stationKey].name}: Trotro Station`, '"' + U.pick(Math.random, LINES.mate) + '"', items);
  if (pick < 0) return;
  const t = keys2[pick];
  if (!spend(t.fare, 'the trotro fare')) return;
  await travel(t.p.x, t.p.y + 20, t.mins, `🚐 Riding a trotro to <b>${t.s.name}</b>…<br><small>"${U.pick(Math.random, TROTRO_SLOGANS)}" is painted on the back.</small>`);
}
async function travel(x, y, mins, text) {
  await fade(text, 1800);
  advanceTime(mins);
  setPlayerPos(x, y);
  G.zone = null;
}

const RIDE_DEST = [['Ashesi Main Gate', 'st_ashesi'], ['Berekuso', 'st_berekuso'], ['Madina Market', 'madina'], ['University of Ghana, Legon', 'legon'], ['Accra Mall', 'mall'], ['Airport City (TechHub Africa)', 'office'], ['Kwame Nkrumah Circle', 'st_circle'], ['Makola Market', 'makola'], ['National Theatre', 'theatre'], ['Independence Square', 'square'], ['Kwame Nkrumah Memorial Park', 'nkrumah'], ['Jamestown Lighthouse', 'lighthouse'], ['Osu Oxford Street', 'osu'], ['Labadi Beach', 'labadi']];
function rideQuote(id) { const p = W.placeById(id); const d = U.dist(G.player.x, G.player.y, p.x, p.y); return { p, price: Math.round(20 + d / 45), mins: Math.round(10 + d / 120), d }; }
async function bookRide(id, name) {
  const q = rideQuote(id);
  if (q.d < 250) { toast('You are already there!'); return; }
  closePhone();
  if (!spend(q.price, 'the ride')) return;
  await travel(q.p.x, q.p.y + 24, q.mins, `🚗 Your ride is taking you to <b>${name}</b>…<br><small>The driver is playing highlife on the radio.</small>`);
}

async function placeMenu(pl) {
  const S = G.stats;
  const t = pl.type;
  const desc = pl.b && pl.b.desc ? pl.b.desc : '';
  if (t === 'food') return eatMenu(pl.menu);
  if (t === 'events') return hiveMenu(pl);
  if (t === 'station') return trotroMenu(pl.station);
  if (t === 'info') return say(null, PLACE_INFO[pl.id] || desc || pl.name);
  if (t === 'gate') return say('officer', U.pick(Math.random, ['Akwaaba! All visitors must sign in here.', 'Security is 24/7 on this hill. Sleep well, student.', 'Trotros to Kwabenya stop just outside the gate. Taxis too.']));
  if (t === 'porters') return say('porter', U.pick(Math.random, ["Your room is in " + hallName() + ". If anything is spoiled, come and see me.", 'Each hall cluster has its own highlight colour. Did you notice?', 'Some students live off-campus in Berekuso, but the halls are the best!']));
  if (t === 'admin') {
    const items = [];
    if (typeof oriMakeupItem === 'function') { const mu = oriMakeupItem(); if (mu) items.push(mu); }
    items.push({ label: 'Visit the administrative offices', sub: 'Registry · Finance · Student Life', act: () => adminOffices() });
    items.push({ label: 'About this building', act: () => say(null, desc) });
    const pick = await menu(`🏢 ${pl.name} <span class="code">${pl.code}</span>`, 'Registry, Finance and the Office of Student Life', items);
    if (pick >= 0) await items[pick].act();
    return;
  }
  if (t === 'class') {
    const c = activeClassAt(pl.id);
    const items = [];
    if (c) items.push({ label: `Attend ${COURSES[c.course].name}`, sub: G.time > c.start + LATE_LIMIT ? `Started at ${clockStr(c.start)}. You are ${Math.floor(G.time - c.start)} min late: marked absent, but you can sit in` : `${COURSES[c.course].room} · with ${CAST[COURSES[c.course].lecturer].name} · starts ${clockStr(c.start)} · be seated by ${clockStr(c.start + LATE_LIMIT)}`, star: G.time <= c.start + LATE_LIMIT, act: () => attendClass(c) });
    const next = nextClass();
    if (!c && next && COURSES[next.course].place === pl.id && dayOf(next.start) === dayOf() && next.start - G.time > 20 && next.start - G.time <= 150) {
      const N = COURSES[next.course];
      items.unshift({ label: `⏳ Wait for ${N.name}`, sub: `You're early! It starts at ${clockStr(next.start)} in ${N.room}. Relax until ${clockStr(next.start - 15)}, then take your seat`, star: true, act: async () => { await rest('', Math.round(next.start - 15 - G.time), { stress: -2 }, '⏳ Waiting for class…'); if (activeClassAt(pl.id)) await attendClass(next); } });
    }
    items.push({ label: 'Study in an empty classroom (1–2h)', act: () => studySession(pl.name) });
    if (pl.id === 'A4') items.push({ label: 'Join a campus activity (1h)', sub: hourNow() >= 17 ? 'Clubs and societies meet here in the evenings' : 'Clubs meet from 17:00', disabled: hourNow() < 17 || hourNow() > 22, why: 'Clubs and societies meet in Jackson Hall from 17:00 to 22:00.', act: () => campusActivity() });
    if (pl.id === 'A7') items.push({ label: 'Use the engineering labs (1–2h)', sub: 'Circuits, sensors and test rigs', act: async () => { const hr = await pickStudyHours('Engineering lab session'); if (!hr) return; const a = 6 * hr, b = 2 * hr; G.know.eng = Math.min(100, (G.know.eng || 0) + a); G.know.calc = Math.min(100, (G.know.calc || 0) + b); await rest('', hr * 60, { energy: -5 * hr, stress: hr }, '🔌 Testing circuits in the engineering lab…'); toast(`🧠 Engineering +${a}, Calculus +${b}`, 'good'); } });
    items.push({ label: 'About this building', act: () => say(null, desc) });
    const pick = await menu(`🏛️ ${pl.name} <span class="code">${pl.code}</span>`, (next ? `Next class: ${COURSES[next.course].short} in ${COURSES[next.course].room} (${DAYS[next.day % 7]} ${clockStr(next.start)})<br>` : '') + desc, items);
    if (pick >= 0) await items[pick].act();
    return;
  }
  const opts = [];
  const add = (label, act, o = {}) => opts.push(Object.assign({ label, act }, o));
  switch (t) {
    case 'library':
      add('Study (1–2h)', () => studySession('the Warren Library'));
      if (G.flags.job) add('Work-study shift at the desk (3h)', async () => { await rest('', 180, { energy: -10, stress: 4 }, '📚 Shelving books & helping students…'); earn(90, 'work-study pay'); }, { right: '+GH₵ 90', disabled: S.energy < 15, why: 'Too tired to work.' });
      add('Read about Ashesi history', () => say('librarian', 'Ashesi was founded in 2002 by Patrick Awuah, who left Microsoft to build a university in Ghana that trains ethical, entrepreneurial leaders. Classes began in rented houses in Labone, Accra. The Berekuso campus opened in 2011.'));
      break;
    case 'bookshop':
      add('Leadership reader', async () => { if (G.inventory.includes('reader')) return toast('You already have it.'); if (spend(150, 'the reader')) { G.inventory.push('reader'); G.know.lead += 8; toast('📕 Bought the Leadership reader (+8 Leadership)', 'good'); } }, { right: 'GH₵ 150' });
      add('Scientific calculator', async () => { if (G.inventory.includes('calc')) return toast('You already have one.'); if (spend(120, 'a calculator')) { G.inventory.push('calc'); G.know.calc += 10; toast('🧮 +10 Calculus', 'good'); } }, { right: 'GH₵ 120' });
      add('Notebook & pens', async () => { if (spend(15, 'stationery')) { G.know.comm += 3; toast('📓 Fresh notebook! (+3 Communication)'); } }, { right: 'GH₵ 15' });
      add('Ashesi hoodie (maroon)', async () => { if (spend(180, 'the hoodie')) { G.look.top = '#7a1f2b'; G.look.hoodie = true; addStat('social', 5); toast('🧥 Looking sharp in Ashesi maroon!', 'good'); } }, { right: 'GH₵ 180' });
      add('Ashesi lanyard', async () => { if (spend(20, 'a lanyard')) { G.look.lanyard = true; toast('🪪 Lanyard on.'); } }, { right: 'GH₵ 20' });
      break;
    case 'hall': {
      const mine = pl.id === G.hall;
      if (mine) {
        add('Sleep until morning (06:30)', () => sleepUntil(6.5));
        add('Take a 2-hour nap', async () => { await fade('😴 Napping…', 1000); advanceTime(120, { sleep: true }); });
        if (G.inventory.includes('noodles')) add('Cook instant noodles', async () => { G.inventory.splice(G.inventory.indexOf('noodles'), 1); await rest('', 15, { hunger: 30 }, '🍜 Cooking indomie…'); });
        add(`Hang out with ${COMP.roommate.name.split(' ')[0]} (1h)`, async () => { await say('roommate', U.pick(Math.random, ['Bro, did you see the sunset today? Ashesi hill is undefeated.', 'I called home. Everyone says hi to you!', "Let's go to Accra this weekend, I want proper kelewele.", 'This calculus is wahala. Let us study together.'].map((s) => G.gender === 'female' ? s.replace('Bro', 'Sis') : s))); await rest('', 60, { social: 8, stress: -8 }, '🎮 Chatting & laughing…'); });
        add('Save game', () => { saveGame(); toast('💾 Game saved.', 'good'); });
      } else {
        add('Visit a friend (1h)', async () => { await rest('', 60, { social: 10, stress: -6 }, '👋 Visiting friends in ' + pl.name + '…'); });
        add('About this hall', () => say(null, `${pl.name} (${pl.code}). ${(pl.b && pl.b.desc) || ''} Each hall cluster has its own highlight colour and adinkra symbol.`));
      }
      break;
    }
    case 'health':
      add(pl.id === 'S1' ? 'See the nurse (free for students)' : 'See the nurse', async () => { if (pl.id !== 'S1' && !spend(10, 'the consultation')) return; await say(pl.id === 'S1' ? 'nurse' : null, 'Drink water, eat properly, and sleep at least 7 hours. Here is some ORS.'); await rest('', 60, { energy: 20, stress: -8 }, '🩺 Check-up…'); }, { right: pl.id === 'S1' ? 'Free' : 'GH₵ 10' });
      if (pl.id === 'S1' && typeof examNoteMenu === 'function') examNoteMenu(add);
      if (pl.id === 'S1') add('Counselling session (1h)', async () => { await say(null, 'You talk about home, school and everything in between. It helps more than you expected.'); await rest('', 60, { stress: -40 }, '💬 Talking it through…'); });
      break;
    case 'sports':
      add('Gym workout (1h)', async () => { if (S.energy < 15) return toast('Too tired.', 'warn'); await rest('', 60, { energy: -15, stress: -20, fitness: 6 }, '🏋️ Working out…'); });
      add('About the Sports Centre', () => say('coach', 'Gym, changing rooms, the football field and the courts. Inter-class games happen every year. Come and train!'));
      break;
    case 'field': case 'court':
      add(t === 'field' ? 'Join a pickup football game (1h)' : 'Pickup basketball (1h)', async () => { if (S.energy < 15) return toast('Too tired.', 'warn'); await rest('', 60, { energy: -15, stress: -18, social: 8, fitness: 5 }, t === 'field' ? '⚽ Playing football…' : '🏀 Shooting hoops…'); });
      break;
    case 'eisc':
      add('Attend a startup workshop (2h)', async () => { await say('mrAsare', 'Today: how to talk to customers without leading them. Ask about their life, not your idea.'); G.know.fde = Math.min(100, G.know.fde + 15); await rest('', 120, { stress: 3 }, '💡 Workshop…'); toast('🧠 FDE +15', 'good'); });
      if (G.startup) add(`Manage ${G.startup.name}`, () => openPhone('startup'));
      add('About the EISC', () => say(null, PLACE_INFO.C1 || pl.b.desc));
      break;
    case 'fablab':
      add('3D print a design (1h)', async () => { if (!spend(20, 'filament')) return; G.know.fde = Math.min(100, G.know.fde + 6); G.know[G.track] = Math.min(100, (G.know[G.track] || 0) + 4); await rest('', 60, { stress: -4 }, '🖨️ The 3D printer hums, layer by layer…'); toast(`🧠 FDE +6, ${COURSES[G.track].short} +4`, 'good'); }, { right: 'GH₵ 20' });
      add('Laser-cut a project (1h)', async () => { if (!spend(15, 'plywood sheets')) return; G.know.fde = Math.min(100, G.know.fde + 6); G.know[G.track] = Math.min(100, (G.know[G.track] || 0) + 4); await rest('', 60, { stress: -4 }, '✨ The laser traces your design into plywood…'); toast(`🧠 FDE +6, ${COURSES[G.track].short} +4`, 'good'); }, { right: 'GH₵ 15' });
      add('About this space', () => say(null, pl.b.desc));
      break;
    case 'workshop':
      add('Work on engineering coursework (1–2h)', async () => { if (S.energy < 15) return toast('Too tired.', 'warn'); const hr = await pickStudyHours('Engineering coursework'); if (!hr) return; const a = 5 * hr, b = Math.round(2.5 * hr); G.know[G.track] = Math.min(100, (G.know[G.track] || 0) + a); G.know.fde = Math.min(100, G.know.fde + b); await rest('', hr * 60, { energy: -6 * hr, stress: Math.round(-2.5 * hr) }, '🛠️ Drilling, filing and soldering…'); toast(`🧠 ${COURSES[G.track].short} +${a}, FDE +${b}`, 'good'); });
      add('About this space', () => say(null, pl.b.desc));
      break;
    case 'hangout':
      add('Chill with friends (1h)', () => rest('', 60, { social: 10, stress: -8 }, '😄 Gisting with friends…'));
      if (hourNow() >= 17 && hourNow() <= 19) add('Watch the sunset over Accra', () => rest('', 30, { stress: -20 }, '🌅 The sun sets over Accra, far below the hill…'));
      break;
    case 'relax': add('Walk among the trees (30 min)', () => rest('', 30, { stress: -15 }, '🌳 Birds, breeze and shade…')); break;
    case 'palace': add('Greet the elders', () => say('nana', 'Akwaaba, my child. Berekuso is your home too. Come to the Ohum festival!')); break;
    case 'church':
      add(weekday() === 0 && hourNow() < 12 ? 'Attend the Sunday service (2h)' : 'Say a quiet prayer', async () => { if (weekday() === 0 && hourNow() < 12) { await rest('', 120, { stress: -25, social: 6, rep: 2 }, '🎶 Singing with the congregation…'); } else await rest('', 15, { stress: -5 }, '🙏 A quiet moment…'); });
      break;
    case 'school':
      add('Volunteer: help the pupils (1h)', async () => { if (!isWeekday() || hourNow() < 8 || hourNow() > 14) return say('madamComfort', 'School is closed now. Come on a weekday morning!'); const s = await quiz('kids', 2, 'Berekuso Basic School'); addStat('rep', 2 + Math.round(s * 2)); await rest('', 60, { stress: -5, social: 4 }, '✏️ Helping with homework…'); }, {});
      break;
    case 'legon':
      add('Visit a friend at UG (2h)', () => rest('', 120, { social: 15, stress: -10 }, '🏫 Walking around Legon with a friend…'));
      add('Study at Balme Library (1–2h)', () => studySession('Balme Library'));
      break;
    case 'mall':
      add('Watch a movie (2.5h)', async () => { if (spend(60, 'the movie')) await rest('', 150, { stress: -30, social: 5 }, '🎬 Popcorn & a blockbuster…'); }, { right: 'GH₵ 60' });
      add('Food court meal', async () => { if (spend(70, 'the meal')) await rest('', 30, { hunger: 60, stress: -5 }, '🍔 Food court…'); }, { right: 'GH₵ 70' });
      add('Buy new clothes', async () => { const c = await menu('👕 Pick a colour', 'New top: GH₵ 250', CC.tops.map((col) => ({ label: `<span class="swatch" style="background:${col}"></span> ${col}` }))); if (c >= 0 && spend(250, 'clothes')) { G.look.top = CC.tops[c]; addStat('stress', -8); toast('👕 New fit!', 'good'); } }, { right: 'GH₵ 250' });
      break;
    case 'office':
      if (!G.flags.internship) add('Apply for a weekend internship', () => internshipInterview(), { disabled: G.story.i < 22, why: 'Build your skills first. Come back after your EISC pitch.' });
      else add('Work an internship shift (4h, weekends 9–17)', async () => { if (isWeekday() || hourNow() < 9 || hourNow() > 13) return say('manager', 'Shifts are on Saturdays and Sundays, 9am to 1pm start. See you then!'); await rest('', 240, { energy: -18, stress: 6 }, '💻 Writing code at TechHub Africa…'); earn(300, 'internship pay'); G.know[G.track] = Math.min(100, G.know[G.track] + 6); }, { right: '+GH₵ 300' });
      break;
    case 'theatre': add('Watch a play (2h)', async () => { if (spend(50, 'the ticket')) await rest('', 120, { stress: -25 }, '🎭 A Ghanaian comedy-drama…'); }, { right: 'GH₵ 50' }); break;
    case 'square': add('Look around', () => say(null, 'Independence Square and the Black Star Gate commemorate Ghana\'s independence on 6 March 1957, the first sub-Saharan African country to gain independence from colonial rule. "Freedom and Justice."')); break;
    case 'nkrumah': add('Tour the memorial park (1h)', async () => { if (spend(30, 'the entry')) { await say(null, 'Kwame Nkrumah led Ghana to independence in 1957 and became its first president. He dreamed of a united Africa. His mausoleum stands here where he declared independence.'); G.know.lead += 5; await rest('', 60, { stress: -8 }, '🕊️ Touring the park…'); } }, { right: 'GH₵ 30' }); break;
    case 'lighthouse': add('Climb the lighthouse (1h)', async () => { if (spend(20, 'the climb')) { await say(null, 'From the top you see Jamestown: colourful fishing canoes on the shore, Ussher Fort, and the Atlantic stretching forever. This is one of the oldest parts of Accra.'); await rest('', 60, { stress: -12 }, '🗼 Climbing…'); } }, { right: 'GH₵ 20' }); break;
    case 'osu':
      add('Kelewele from the roadside', async () => { if (spend(20, 'kelewele')) { addStat('hunger', 25); addStat('stress', -5); toast('🌶️ Spicy fried plantain, perfect!'); } }, { right: 'GH₵ 20' });
      add('Dinner at Chop Masters (1h)', async () => { if (spend(90, 'dinner')) await rest('', 60, { hunger: 70, stress: -10, social: 6 }, '🍛 Jollof, chicken & fresh juice…'); }, { right: 'GH₵ 90' });
      add('Night out with friends (3h, after 20:00)', async () => { if (hourNow() < 20 && hourNow() > 4) return toast('Osu nightlife starts after 8pm.', 'warn'); if (spend(100, 'the night out')) await rest('', 180, { stress: -40, energy: -25, social: 20 }, '🎶 Afrobeats & dancing on Oxford Street…'); }, { right: 'GH₵ 100' });
      break;
    case 'beach':
      add('Relax on the beach (1.5h)', async () => { if (spend(20, 'entry')) await rest('', 90, { stress: -35 }, '🌊 Waves, music and coconut…'); }, { right: 'GH₵ 20' });
      add('Grilled tilapia & banku', async () => { if (spend(60, 'the food')) await rest('', 30, { hunger: 65, stress: -5 }, '🐟 Fresh from the grill…'); }, { right: 'GH₵ 60' });
      add('Ride a horse on the sand', async () => { if (spend(30, 'the horse ride')) await rest('', 20, { stress: -10, social: 3 }, '🐎 Galloping along the shore…'); }, { right: 'GH₵ 30' });
      break;
    default: return say(null, desc || pl.name);
  }
  const pick = await menu(`${pl.name}${pl.code ? ` <span class="code">${pl.code}</span>` : ''}`, desc || '', opts);
  if (pick >= 0) await opts[pick].act();
}
function nextClass() {
  for (let d = dayOf(); d < dayOf() + 8; d++) for (const c of classesOn(d)) if (c.start + 25 > G.time && !G.classLog[c.key]) return c;
  return null;
}
function hallName(code = G.hall) { return W.P[code] ? W.P[code].name : 'your hall'; }
async function adminOffices() {
  const pick = await menu('🏢 Radichel Hall: Administrative Offices', 'Registry, Finance and Student Life are all here.', [
    { label: 'Registry: check your transcript' },
    { label: 'Finance: ask about financial aid', sub: G.flags.aid ? 'Already received this year' : 'Need-based support for students', disabled: !!G.flags.aid, why: 'You already received financial aid this year.' },
    { label: 'Student Life: ask about clubs and events' },
  ]);
  if (pick === 0) {
    const gp = gpa();
    await say({ name: 'Registry Officer', role: 'Radichel Hall', look: { skin: '#5a3a24', hair: 'short', hairColor: '#111', top: '#f0f0f0', bottom: '#333', bottomType: 'pants', tie: '#7a1f2b' } }, `Here is your record, ${G.name}. Current GPA: ${gp != null ? gp.toFixed(2) : 'no grades yet'}. ${gp != null && gp >= 3.5 ? "You're on track for the Dean's List!" : 'Attend every class and study, and it will rise.'}`);
  } else if (pick === 1) {
    await say({ name: 'Finance Officer', role: 'Radichel Hall', look: { skin: '#6b4429', hair: 'braids', hairColor: '#111', top: '#2e6b8a', bottom: '#222', bottomType: 'skirt', female: true } }, 'Ashesi supports students who need help with costs. Fill this form… Approved! A small grant for books and living costs.');
    G.flags.aid = true; earn(500, 'financial aid');
  } else if (pick === 2) {
    if (typeof oriOfficeCatchup === 'function' && await oriOfficeCatchup()) return;
    await say({ name: 'Student Life Officer', role: 'Radichel Hall', look: { skin: '#4a2f1d', hair: 'puff', hairColor: '#111', top: '#8e44ad', bottom: '#222', bottomType: 'skirt', female: true } }, 'Clubs and societies meet in Jackson Hall (A4) every evening from 5pm. Debate, robotics, Model UN, faith groups, drama… join something!');
  }
}
async function campusActivity() {
  const pick = await menu('🎭 Campus activities in Jackson Hall', 'Which club will you join tonight?', CLUBS.map(([n]) => ({ label: n })));
  if (pick < 0) return;
  const [name, text] = CLUBS[pick];
  await fade(`🎭 ${name}`, 1000);
  await say(null, text);
  advanceTime(60);
  addStat('social', 10); addStat('stress', -10); addStat('rep', 1);
  G.flags.clubs = (G.flags.clubs || 0) + 1;
  toast(`🤝 ${name}: Social +10, Stress −10`, 'good');
}
async function internshipInterview() {
  await say('manager', `Welcome to TechHub Africa, ${G.name}. Ashesi students have a great reputation here. Let's see how you think.`);
  const s = await quiz('mixed', 3, 'Internship Interview');
  // preparation with the career coach lowers the bar: a CV, then interview practice
  const co = G.flags.coach || {}, need = co.interview ? 0.33 : co.cv ? 0.5 : 0.66;
  if (co.cv) await say('manager', co.interview ? 'A sharp CV, and you interview like you have practised. Good.' : 'Nice CV. Clear and to the point.');
  if (s >= need || G.stats.rep >= 70) { G.flags.internship = true; await say('manager', "Impressive. You're hired for weekend shifts: GH₵ 300 per shift. Welcome aboard!"); sfx('good'); }
  else await say('manager', 'Not bad, but not quite there yet. Keep learning and come back.');
}

// ------------------------------------------------------------ STORY
const CH = ['', 'Up the Hill', 'First Week', 'Berekuso Calling', 'Weekend in Accra', 'The Honor Code', 'Build Something', 'Inter-class Games', 'Finals', 'Free Roam'];
function targetId(step) { return typeof step.target === 'function' ? step.target() : step.target; }
function objText(step) { return typeof step.obj === 'function' ? step.obj() : step.obj; }
const STORY = [
  { // 0
    chap: 1, obj: "Go to the Porters' Lodge (04) to collect your room key", target: '04',
    arrive: async () => {
      await say('porter', `Ah, a fresher! Welcome, welcome. Name? …${G.name}. Yes, I have you here.`);
      await say('porter', `You're in Sutherland Hall (H1), the one with the red highlights. Here is your key. Don't lose it, eh!`);
      G.hall = 'H1'; G.inventory.push('key');
      toast('🔑 Got your room key: Sutherland Hall (H1)', 'good');
    },
  },
  { // 1
    chap: 1, obj: () => `Drop your bags in your room at ${hallName()} (${G.hall})`, target: () => G.hall,
    arrive: async () => {
      await fade('🧳 Unpacking…', 1000);
      const rm = COMP.roommate;
      await say('roommate', `Hey! You must be ${G.name}. I'm ${rm.name.split(' ')[0]}, your roommate! I just landed from ${G.gender === 'female' ? 'Nairobi' : 'Lagos'} yesterday.`);
      const c = await choose('me', 'How do you greet your new roommate?', ['"Akwaaba! Welcome to Ghana. I\'ll show you around!"', '"Nice to meet you. Which side of the room do you want?"', '"Hi." (keep unpacking)']);
      if (c === 0) { addStat('social', 8); await say('roommate', 'Ah, you\'re so nice! First thing: where can I find proper jollof?'); }
      else if (c === 1) { addStat('social', 4); await say('roommate', 'The window side, if you don\'t mind! I like the view of the hills.'); }
      else await say('roommate', '…Okay. We\'ll talk later, I guess.');
      await say('roommate', 'Orientation is at the Archer Cornfield Courtyard at 4pm. Let\'s not be late!');
      advanceTime(20);
    },
  },
  { // 2
    chap: 1, obj: 'Orientation at the Archer Cornfield Courtyard (O1), starts at 16:00', target: 'O1',
    avail: () => (dayOf() === 0 && hourNow() < 15.75 ? `Orientation starts at 16:00 (it's ${clockStr()}). Explore the campus until then! Tip: press M for the campus map.` : null),
    arrive: async () => {
      await fade('🎤 Orientation at the Archer Cornfield Courtyard', 1200);
      orientationCrowd();
      await wait(900);
      await say(null, 'The courtyard is packed with nervous, excited first-years from Ghana, Nigeria, Kenya, Rwanda, Zimbabwe and beyond. Faculty in Ashesi maroon stand at the front.');
      await say('drOwusu', "Good afternoon, and welcome to Ashesi University! I'm Dr. Abena Owusu. Look around you. These people will be your family for the next four years.");
      await say('drOwusu', 'Ashesi exists to educate a new generation of ethical, entrepreneurial leaders in Africa. You were chosen not only because you are smart, but because we believe you can transform this continent.');
      await say('drOwusu', 'At Ashesi, exams are written under the Honor Code, without invigilators. Your classmates voted for this system. It is built on trust.');
      const c = await choose('drOwusu', 'Will you sign the Ashesi Honor Code pledge?', ['"I will not lie, cheat or steal, nor tolerate those who do." (Sign it)', 'Sign it, but quietly think rules are made to be bent']);
      if (c === 0) { addStat('rep', 10); G.flags.pledge = true; toast('✍️ You signed the Honor Code. Reputation +10', 'good'); }
      else { addStat('rep', 2); G.flags.pledge = 'doubt'; }
      await say(null, 'One by one, the whole Class of 2030 reads the pledge aloud together. The courtyard erupts in applause.');
      await say('drOwusu', 'Welcome to the family. Your peer mentors will now find you. Enjoy your first evening on the hill!');
      dismissCrowd();
      const b = COMP.buddy;
      await say('buddy', `Hi ${G.name}! I'm ${b.name.split(' ')[0]}, your peer mentor. Third year, ${G.gender === 'female' ? 'Business Admin' : 'Computer Science'}. Any question at all, I'm your person.`);
      await say('buddy', "Let's grab dinner! We eat at Akorno (R4) or Hallmark Café (R5), the two cafeterias right next to the Hive. Akorno does local food, Hallmark does continental and grill. Pick one, I'll meet you there.");
      await say('buddy', 'The Hive (R1) itself is our banquet hall: meetings, church services on Sunday mornings like KCF, and Passport Events, about three a month.');
      await say('buddy', `Passport Events are talks and fireside chats, and they are a graduation requirement: you need ${typeof PASSPORT_REQUIRED !== 'undefined' ? PASSPORT_REQUIRED : 5} in first year. Attendance is taken at the start, so never be late!`);
      advanceTime(70);
    },
  },
  { // 3
    chap: 1, obj: 'Have dinner with your peer mentor at Akorno (R4) or Hallmark Café (R5), next to the Hive', target: 'R4', alt: ['R5'],
    arrive: async (pl) => {
      const hm = pl && pl.id === 'R5';
      G.flags.firstDinner = hm ? 'Hallmark Café' : 'Akorno';
      await fade(`🍛 Dinner at ${G.flags.firstDinner}`, 1100);
      await say('buddy', hm ? 'Good choice! Their grilled chicken is solid, and the crepes are cheap. First meal is on me. Welcome gift!' : 'Good choice! Jollof at Akorno is serious. First meal is on me. Welcome gift!');
      await say('buddy', `Tomorrow try ${hm ? 'Akorno next door for local food' : 'Hallmark Café next door for continental food'}. Most of us switch between the two.`);
      addStat('hunger', 60);
      await say('buddy', 'Quick survival guide: classes are in the STEM Building, Apt, Jackson, Nutor, Databank and King Engineering. Radichel Hall is the admin building. Check your schedule on your phone. Press P.');
      await say('buddy', 'Berekuso village is just down the road past the gate. Be respectful, we\'re guests on their land. Trotros to Accra leave from the gate and from Berekuso station.');
      await say('buddy', 'Money: you get an allowance every Monday, the library has work-study jobs, and if you\'re brave… start a business. That\'s how people here make real money.');
      const c = await choose('buddy', 'Anything you want to ask?', ['"How do I keep my grades up?"', '"What\'s the social life like?"', '"How do people start businesses here?"']);
      if (c === 0) { G.know.lead += 5; await say('buddy', 'Attend every class, there are quick quizzes. Study in the library, and sleep! Tired brains fail exams.'); }
      else if (c === 1) { addStat('social', 6); await say('buddy', 'Football and basketball at the Sports Centre, game nights at Bliss Lounge, Osu on weekends, and the sunsets from Founders Plaza. You\'ll love it.'); }
      else { G.know.fde += 8; await say('buddy', 'Take FDE seriously, Foundations of Design & Entrepreneurship. Then go to the EISC, the Entrepreneurship Centre. They fund student ventures!'); }
      advanceTime(50);
      await say('buddy', "It's late. Go and rest, classes start tomorrow at 8am. Leadership seminar in the STEM Building, room 204!");
    },
  },
  { // 4
    chap: 1, obj: () => `Go back to ${hallName()} and sleep. Classes start tomorrow!`, target: () => G.hall,
    arrive: async () => { await sleepUntil(7); message(COMP.buddy.name.split(' ')[0], 'Good morning! First class: Leadership at 8:00 in STEM Building 204 (A11). Don\'t be late! 🙌'); },
  },
  { // 5
    chap: 2, obj: () => {
      const base = `Attend 3 classes (${Math.min(3, G.counters.classes)}/3)`, c = nextClass();
      if (!c) return base + '. Check your schedule on your phone [P]';
      const C = COURSES[c.course], today = dayOf(c.start) === dayOf();
      return `${base}. Next: ${C.short}, ${today ? 'today' : DAYS[weekday(c.start)]} at ${clockStr(c.start)} in ${C.room} (${C.place}). The yellow arrow appears ${ARROW_LEAD} min before it starts`;
    },
    target: () => { const c = soonClass(); return c ? COURSES[c.course].place : null; },
    check: () => G.counters.classes >= 3,
  },
  { // 6
    chap: 2, obj: 'Buy the Leadership reader at the Ashesi Bookshop (A6)', target: 'A6',
    arrive: async () => {
      if (G.inventory.includes('reader')) return true;
      if (!spend(150, 'the reader')) return false;
      G.inventory.push('reader'); G.know.lead += 8;
      await say(null, 'You buy the Leadership reader: case studies about African leaders, ethics and society. It smells like new paper.');
    },
  },
  { // 7
    chap: 2, obj: 'Study at the Warren Library (A2)', target: 'A2',
    arrive: async () => {
      const ok = await studySession('the Warren Library');
      if (!ok) return false;
      await say('librarian', `You were very focused! I'm Mrs. Agyeman. We need a student assistant at the desk: work-study, GH₵ 90 per shift. Interested?`);
      G.flags.job = true;
      toast('💼 Unlocked: library work-study job (Warren Library)', 'good');
    },
  },
  { // 8
    chap: 3, obj: "Visit Nana Kwaku Addo at the Chief's Palace in Berekuso (walk west through the gate)", target: 'palace',
    onStart: () => message(COMP.buddy.name.split(' ')[0], "Hey! Ashesi students volunteer in Berekuso. Go greet Nana Kwaku Addo at the Chief's Palace. Walk out the main gate and follow the road west."),
    arrive: async () => {
      await say('nana', `Akwaaba, my child. Sit, sit. So you are one of the new Ashesi students. ${G.name}… a good name.`);
      await say('nana', 'When Ashesi came to this hill, some people were worried. But they built a good relationship with us: roads, jobs, water, and students who teach our children.');
      await say('nana', 'We are Akuapem people. Every year we celebrate Ohum festival to give thanks for the harvest. You must come and see the drumming!');
      const c = await choose('nana', 'Will you help at our school? The children need tutors.', ['"Yes, Nana. It would be an honour."', '"I\'m busy with school, but I\'ll try."']);
      if (c === 0) { addStat('rep', 6); await say('nana', 'God bless you. Go to Berekuso Basic School. Madam Comfort is waiting.'); }
      else await say('nana', 'Hmm. Education is not only in classrooms, my child. Go and see Madam Comfort at the school.');
    },
  },
  { // 9
    chap: 3, obj: 'Help the pupils at Berekuso Basic School', target: 'school',
    arrive: async () => {
      await say('madamComfort', "Welcome! The class 5 pupils have questions for the 'Ashesi big brother'!".replace('big brother', G.gender === 'female' ? 'big sister' : 'big brother'));
      const s = await quiz('kids', 3, 'Berekuso Basic School');
      addStat('rep', 4 + Math.round(s * 4)); addStat('social', 6); advanceTime(60);
      await say('madamComfort', s >= 0.66 ? 'The children loved you! Please come again any weekday.' : 'Ha! Even Ashesi students forget primary school things. Thank you for coming!');
      await say('madamComfort', 'You must be hungry. Go to Auntie Akos at Psalm 23 Chop Bar. Tell her I sent you.');
    },
  },
  { // 10
    chap: 3, obj: 'Eat at Psalm 23 Chop Bar in Berekuso', target: 'chopbar',
    arrive: async () => {
      await say('akos', 'Ehh, Madam Comfort sent you? Then today you eat banku and tilapia, and you pay small. GH₵ 30 only!');
      if (!spend(30, 'the banku')) { await say('akos', 'No money? Hmm, students! Eat, pay me next time.'); }
      addStat('hunger', 70); addStat('stress', -8); advanceTime(40);
      await say('akos', 'My daughter wants to go to Ashesi. She is very clever. Maybe one day you will mentor her, eh?');
      await say(null, "Chapter complete! Berekuso isn't just the village below campus anymore. It's starting to feel like home.");
    },
  },
  { // 11
    chap: 4, obj: 'Take a trotro down to Accra and get to Kwame Nkrumah Circle (trotro stops at the Ashesi gate & Berekuso station)', target: 'st_circle', reach: true,
    onStart: () => { message('Mum', 'My dear, when you go to Accra this weekend, please buy me 6 yards of Ankara fabric from Makola. I will refund you! ❤️'); message(COMP.roommate.name.split(' ')[0], "Let's go to Accra! Meet me and the gang on Oxford Street in Osu after you finish your errands."); },
    arrive: async () => { await say(null, 'Kwame Nkrumah Circle: horns, hawkers, trotro mates shouting destinations, and the smell of roasted plantain. Welcome to Accra!'); await say({ name: 'Trotro Mate', role: 'Circle Station', look: { skin: '#4a2f1d', hair: 'cap', hairColor: '#c0392b', top: '#f1c40f', bottom: '#2b2b2b', bottomType: 'pants' } }, 'Makola? Walk south down Kwame Nkrumah Avenue, or take a trotro from here, two stops!'); },
  },
  { // 12
    chap: 4, obj: "Buy Ankara fabric for Mum at Makola Market", target: 'makola',
    arrive: async () => {
      await say({ name: 'Auntie Grace', role: 'Fabric seller, Makola', look: { skin: '#5a3a24', hair: 'duku', hairColor: '#8e44ad', top: '#8e44ad', bottom: '#f1c40f', bottomType: 'dress', female: true } }, 'My customer! This ankara is original, Dutch wax! 6 yards, GH₵ 200.');
      const c = await choose('me', 'Bargain?', ['"Auntie, I am a student. GH₵ 130?"', '"Okay, GH₵ 200." (pay full price)']);
      let price = 200;
      if (c === 0) { price = 150; await say({ name: 'Auntie Grace', role: 'Fabric seller', look: null }, 'Ei! You people from the hill can talk! Okay, GH₵ 150, final.'); }
      if (!spend(price, 'the fabric')) return false;
      G.inventory.push('fabric');
      toast('🧵 Got the Ankara fabric for Mum', 'good');
    },
  },
  { // 13
    chap: 4, obj: 'Meet your friends on Osu Oxford Street (east, along Ring Road or High Street)', target: 'osu', reach: true,
    arrive: async () => {
      await say('roommate', `${G.name}! Over here! We got kelewele and grilled tilapia.`);
      await say('buddy', "Welcome to Osu, the most alive street in Accra. Shops, restaurants, music, everybody's here.");
      addStat('hunger', 30); addStat('social', 15); addStat('stress', -15); advanceTime(90);
      await say('roommate', "Let's catch the sunset at Labadi Beach! It's east along the coast.");
    },
  },
  { // 14
    chap: 4, obj: 'Watch the sunset at Labadi Beach', target: 'labadi', reach: true,
    arrive: async () => {
      const h = hourNow();
      if (h < 17) { advanceTime(Math.round((17.5 - h) * 60)); }
      await fade('🌅 Labadi Beach at sunset', 1500);
      await say(null, 'The sun melts into the Atlantic. Music plays from a beach bar, kids play football on the sand, horses trot along the shore.');
      await say('roommate', "Do you ever think about what we'll build after Ashesi? I want to start something that matters, for real.");
      const c = await choose('me', 'What do you say?', ['"Same. I want to build a company that solves real problems in Ghana."', '"I just want good grades and a good job."', '"I want to go into public service and fix the system."']);
      G.flags.dream = ['founder', 'career', 'public'][c];
      addStat('stress', -20); addStat('social', 8);
      await say('roommate', "Let's head back up the hill before it's too late. The trotros stop around 10pm, or we can use the ride app.");
    },
  },
  { // 15
    chap: 4, obj: () => `Head back up the hill to ${hallName()}`, target: () => G.hall,
    arrive: async () => {
      if (G.inventory.includes('fabric')) { message('Mum', 'Ei! The fabric is beautiful! I have sent you GH₵ 200. God bless you, my child.'); G.stats.money += 200; addStat('rep', 3); }
      await sleepUntil(7);
    },
  },
  { // 16
    chap: 5, obj: () => `Midterms are coming: study sessions (${Math.min(2, G.counters.study - G.story.base)}/2) at the library or any classroom`,
    onStart: () => { G.story.base = G.counters.study; message('Dr. Abena Owusu', 'Reminder: midterm exams are next week. Written under the Honor Code in the STEM Building. Prepare well.'); },
    target: 'A2', check: () => G.counters.study - G.story.base >= 2,
  },
  { // 17
    chap: 5, obj: 'Jerome wants to meet you at The Grill (R2)', target: 'R2',
    onStart: () => message('Jerome', `Yo ${G.name}, come to the Grill. I have something that will help you with the midterm. 😉`),
    arrive: async () => {
      await say('jerome', "Chale, sit down. Listen… someone got the midterm questions AND answers. Since it's unproctored, nobody will know. I'll send it to you, free.");
      const c = await choose('me', 'What do you do?', ['"No. I signed the Honor Code. I won\'t do it."', '"No. And I have to report this to the Honor Council."', '"…Send it."']);
      if (c === 0) { G.flags.honor = 'refused'; addStat('rep', 10); await say('jerome', 'Wow. Okay, Mr. Honor Code. Suit yourself.'.replace('Mr.', G.gender === 'female' ? 'Miss' : 'Mr.')); }
      else if (c === 1) { G.flags.honor = 'reported'; addStat('rep', 20); addStat('social', -5); await say('jerome', '…You\'re serious? Ei. Okay… maybe I deserve that.'); await say(null, 'You email the student Honor Council. It isn\'t easy, but it\'s right. The exam will be re-set.'); }
      else { G.flags.honor = 'cheated'; addStat('rep', -10); await say('jerome', 'Smart. Check your WhatsApp.'); await say(null, 'Your phone buzzes. The answers. Your stomach feels heavy.');
        const f = await choose('jerome', 'Oh, and forward it to your study group, eh? Everybody should benefit.', ['"No. I’ll keep it to myself."', '"…Okay, I’ll forward it."']);
        if (f === 1) { G.flags.sharedLeak = true; await say(null, 'You forward the file. Within minutes, it has been shared again… and again.'); } }
    },
  },
  { // 18
    chap: 5, obj: 'Write your midterm exam in the STEM Building (A11), weekdays 08:00–18:00', target: 'A11',
    avail: () => (!isWeekday() || hourNow() < 8 || hourNow() > 18 ? 'The exam hall opens on weekdays between 08:00 and 18:00.' : null),
    arrive: async () => {
      await fade('📝 Midterm Exam: STEM Building', 1300);
      await say(null, 'There is no invigilator. Just you, the paper, and the Honor Code pledge written at the top: "I will not lie, cheat or steal, nor tolerate those who do."');
      const cheat = G.flags.honor === 'cheated';
      const s = await quiz('mixed', 5, 'Midterm Exam', { cheat });
      G.exams.mid = s;
      advanceTime(120, { work: 1.6 }); addStat('stress', 10);
      toast(`📝 Midterm score: ${Math.round(s * 100)}%`, s >= 0.6 ? 'good' : 'warn');
      if (cheat) {
        await wait(300);
        await say('drOwusu', `${G.name}, the Honor Council found that the leaked answers were shared widely. Several students submitted identical answers… including you. Can you explain?`);
        const c = await choose('me', 'What do you do?', ['Confess and take responsibility', 'Deny everything']);
        if (c === 0) { G.exams.mid = 0.3; addStat('rep', 5); G.flags.confessed = true; await say('drOwusu', 'Thank you for your honesty. You will receive a reduced grade and do community service in Berekuso. Leadership is about owning your mistakes.'); }
        else { G.exams.mid = 0; G.flags.honorPenalty = true; addStat('rep', -20); await say('drOwusu', 'The evidence is clear. You will receive zero on this exam, and your case goes to the Honor Council. They will announce the sanction at the end of the year. Serious violations can mean suspension, or even expulsion.'); }
      } else if (G.flags.honor === 'reported') {
        await say('drOwusu', 'I heard what you did. Reporting the leak took courage. That is exactly the kind of leader Ashesi exists to build. Thank you.'); addStat('rep', 5);
      }
    },
  },
  { // 19
    chap: 6, obj: 'FDE project: brainstorm a startup idea at the EISC (C1)', target: 'C1',
    onStart: () => message('Mr. Kojo Asare', 'FDE teams: your semester project is to design a real venture. Come to the EISC (C1) to brainstorm. Best pitch wins seed funding!'),
    arrive: async () => {
      await say('mrAsare', 'Welcome to the Entrepreneurship, Innovation & Service Centre. Great companies solve real problems. What problem have you noticed since you arrived?');
      const c = await choose('me', 'Pick your startup idea', ['🚐 TroTro Tracker: live trotro routes, times & fares on your phone', '🥭 Berekuso Fresh: farm-to-campus produce delivery from Berekuso farmers', '☀️ SolarCharge: solar phone-charging kiosks for the village']);
      const idea = ['tro', 'farm', 'solar'][c];
      G.flags.idea = idea;
      G.flags.ideaName = ['TroTro Tracker', 'Berekuso Fresh', 'SolarCharge'][c];
      await say('mrAsare', `${G.flags.ideaName}… I like it. First, build a simple prototype at the Fab Lab. Then talk to real customers. Then pitch.`);
    },
  },
  { // 20
    chap: 6, obj: () => `Build your ${G.flags.ideaName || 'startup'} prototype at the Fab Lab (A9): materials GH₵ 100`, target: 'A9',
    arrive: async () => {
      if (!spend(100, 'materials')) return false;
      await fade('🛠️ Building your prototype…', 1600);
      advanceTime(180, { work: 1.3 });
      G.know.fde = Math.min(100, G.know.fde + 10);
      const msg = { tro: 'You hack together an app prototype with a map of trotro routes from Kwabenya, Madina and Circle.', farm: 'You design an order form and a box with the "Berekuso Fresh" logo laser-cut on the side.', solar: 'You build a small solar panel rig with 6 USB ports in a laser-cut wooden kiosk.' }[G.flags.idea];
      await say(null, msg + ' It\'s rough, but it works!');
    },
  },
  { // 21
    chap: 6, obj: () => `Customer discovery: ask people about your idea (${Math.min(3, G.counters.interviews - G.story.base)}/3). Talk to anyone with E`, interview: true,
    onStart: () => { G.story.base = G.counters.interviews; },
    target: null, check: () => G.counters.interviews - G.story.base >= 3,
  },
  { // 22
    chap: 6, obj: 'Pitch your startup at the EISC (C1)', target: 'C1',
    arrive: async () => {
      await fade('🎤 Pitch Day at the EISC', 1300);
      await say('mrAsare', 'Judges, please welcome our next team. You have 3 minutes. Go!');
      let score = 0;
      const a = await choose('investor', 'What problem are you solving, and for whom?', ['Clearly describe the customer and their pain, using what you heard in interviews', '"Everyone in Africa needs this."', 'Talk mostly about the technology']);
      if (a === 0) score++;
      const b = await choose('investor', 'How will you make money?', ['A small fee per transaction plus partnerships, with simple numbers', '"We\'ll figure it out later."', '"Ads, lots of ads."']);
      if (b === 0) score++;
      const c2 = await choose('investor', 'Why are YOU the right person to build this?', ['"I live it. I\'ve talked to customers, built a prototype, and I\'ll keep iterating."', '"Because I\'m the smartest in my class."', '"My uncle knows people."']);
      if (c2 === 0) score++;
      if (G.know.fde >= 40) score += 0.5;
      if (G.stats.rep >= 65) score += 0.5;
      const grant = score >= 3 ? 5000 : score >= 2 ? 3000 : 1500;
      await say('investor', score >= 3 ? 'That was outstanding. The judges award you the top prize: GH₵ 5,000 in seed funding, and I would like to mentor you.' : score >= 2 ? 'Solid pitch. You win GH₵ 3,000 in seed funding. Keep refining.' : 'There is potential. Here is GH₵ 1,500 to keep going, but go back to your customers.');
      earn(grant, 'seed funding');
      G.startup = { name: G.flags.ideaName, idea: G.flags.idea, level: 1, total: 0, last: 0 };
      toast(`🚀 ${G.flags.ideaName} is now a real business! It earns profit every day. Manage it on your phone [P] → Startup`, 'good');
    },
  },
  { // 23
    chap: 7, obj: 'Play in the inter-class football final at the Sports Field, 15:00–19:00', target: 'field',
    onStart: () => message('Coach Amankwah', 'Inter-class football final is this week at the Sports Field, from 3pm. Your class needs you!'),
    avail: () => (hourNow() < 15 || hourNow() > 19 ? 'The match is between 15:00 and 19:00. Come back then!' : null),
    arrive: async () => {
      await say('coach', `${G.name}! It's 1–1 and going to penalties. You're our taker. Win this for your class!`);
      const goals = await penaltyGame();
      if (goals >= 3) { addStat('social', 20); addStat('rep', 5); await say('coach', `${goals} out of 5! CHAMPIONS! The whole hill will hear about this!`); }
      else { addStat('social', 8); await say('coach', `${goals} out of 5. We lost, but you played with heart. Next year!`); }
      advanceTime(90, { work: 1.5 });
    },
  },
  { // 24
    chap: 8, obj: () => `Finals are near: study sessions (${Math.min(2, G.counters.study - G.story.base)}/2)`,
    onStart: () => { G.story.base = G.counters.study; message(COMP.buddy.name.split(' ')[0], 'Finals season! Library hours are extended. You got this 💪'); },
    target: 'A2', check: () => G.counters.study - G.story.base >= 2,
  },
  { // 25
    chap: 8, obj: 'Write your final exam at the King Engineering Building (A7), weekdays 08:00–18:00', target: 'A7',
    avail: () => (!isWeekday() || hourNow() < 8 || hourNow() > 18 ? 'The exam hall opens on weekdays between 08:00 and 18:00.' : null),
    arrive: async () => {
      await fade('📝 Final Exams', 1300);
      await say(null, 'The final exam. Once again, no invigilator. Only the Honor Code.');
      const s = await quiz('mixed', 6, 'Final Exam');
      G.exams.fin = s;
      advanceTime(150, { work: 1.6 }); addStat('stress', 12);
      toast(`📝 Final exam score: ${Math.round(s * 100)}%`, s >= 0.6 ? 'good' : 'warn');
    },
  },
  { // 26
    chap: 8, obj: 'Celebrate the end of the year at Bliss Lounge (R3), after 18:00', target: 'R3',
    avail: () => (hourNow() < 18 && hourNow() > 3 ? 'The party starts at 18:00!' : null),
    arrive: async () => {
      await fade('🎉 End-of-Year Party at Bliss Lounge', 1500);
      await say('roommate', `${G.name}! We survived first year! Can you believe it?`);
      await say('buddy', "I'm so proud of you. From lost fresher to whoever you are now.");
      if (G.flags.honor === 'reported') await say('jerome', "Hey… I wanted to say thanks. Getting caught early made me change. I'm doing things the right way now.");
      addStat('stress', -40); addStat('social', 15);
      await showEnding();
    },
  },
  { // 27
    chap: 9, obj: 'Year One complete! Grow your startup to a multi-million valuation, keep your grades up, explore Accra.', target: null,
  },
];
function advanceStory() {
  G.story.i = Math.min(G.story.i + 1, STORY.length - 1);
  const s = STORY[G.story.i];
  if (s.onStart) s.onStart();
  const prev = STORY[G.story.i - 1];
  if (prev && prev.chap !== s.chap) setTimeout(() => banner(`Chapter ${s.chap}`, CH[s.chap]), 400);
  toast(`⭐ New objective: ${objText(s)}`, 'obj');
  sfx('good');
  saveGame(true);
}
async function storyAuto() {
  const s = STORY[G.story.i];
  if (!s || G.busy || G.modal) return;
  if (s.check && s.check()) { advanceStory(); return; }
  if (s.reach && s.arrive) {
    const p = W.placeById(targetId(s));
    if (p && U.dist(G.player.x, G.player.y, p.x, p.y) < Math.max(p.r, 110)) {
      G.busy = true;
      try { const ok = await s.arrive(); if (ok !== false) advanceStory(); } finally { G.busy = false; }
    }
  }
}

// ------------------------------------------------------------ PENALTY MINIGAME
let miniGame = null;
function penaltyGame() {
  return new Promise((res) => {
    openModal();
    const el = $('mini'); el.classList.add('show');
    const c = $('miniCanvas'), g = c.getContext('2d');
    let shot = 0, goals = 0, phase = 'aim', t = 0, aimX = 0, keeperX = 0, result = '', resultT = 0, ballT = 0, lastT = performance.now();
    const zone = 0.16 + G.stats.fitness / 600;
    // timed in real seconds, so it plays the same on 30 Hz phones and 144 Hz monitors
    const loop = (now = performance.now()) => {
      if (!miniGame) return;
      const fdt = U.clamp((now - lastT) / 1000, 0, 0.1); lastT = now;
      t += fdt;
      g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = '#2f8f3f'; g.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#37a047' : '#2f8f3f'; g.fillRect(0, i * 60, c.width, 60); }
      // goal
      g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(80, 40, 440, 150);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
      for (let x = 80; x < 520; x += 16) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 190); g.stroke(); }
      for (let y = 40; y < 190; y += 16) { g.beginPath(); g.moveTo(80, y); g.lineTo(520, y); g.stroke(); }
      // aim bar
      if (phase === 'aim') aimX = Math.sin(t * (2.2 + shot * 0.35)) ;
      const ax = 300 + aimX * 220;
      // keeper
      if (phase === 'aim') keeperX = Math.sin(t * 1.3 + 1) * 120;
      const kx = 300 + keeperX;
      ART.drawPerson(g, kx, 185, { skin: '#4a2f1d', hair: 'short', hairColor: '#111', top: '#f1c40f', bottom: '#111', bottomType: 'shorts' }, 0, 0, { scale: 3, moving: false });
      // ball
      let bx = 300, by = 320;
      if (phase === 'shot') { ballT = Math.min(1, ballT + fdt * 3); bx = 300 + (ax - 300) * ballT; by = 320 - 200 * ballT; }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 9, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(bx, by, 3, 0, 7); g.fill();
      // aim marker
      if (phase === 'aim') { g.strokeStyle = '#ff0'; g.lineWidth = 3; g.beginPath(); g.arc(ax, 110, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(ax - 20, 110); g.lineTo(ax + 20, 110); g.moveTo(ax, 90); g.lineTo(ax, 130); g.stroke(); }
      g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'left';
      g.fillText(`Shot ${Math.min(shot + 1, 5)}/5   Goals: ${goals}`, 14, 26);
      g.textAlign = 'center';
      if (phase === 'aim') g.fillText('Press SPACE (or tap) to shoot, away from the keeper!', 300, 350);
      if (result) { g.font = 'bold 44px sans-serif'; g.fillStyle = result === 'GOAL!' ? '#ffd700' : '#ff6b6b'; g.fillText(result, 300, 260); }
      if (phase === 'shot' && ballT >= 1 && !result) {
        const saved = Math.abs(ax - kx) < 55 || Math.abs(aimX) > 0.97;
        result = saved ? (Math.abs(aimX) > 0.97 ? 'WIDE!' : 'SAVED!') : 'GOAL!';
        if (!saved) { goals++; sfx('good'); } else sfx('bad');
        resultT = 1.2;
      }
      if (result) { resultT -= fdt; if (resultT <= 0) { result = ''; shot++; phase = 'aim'; ballT = 0; t = Math.random() * 5; if (shot >= 5) { finish(); return; } } }
      requestAnimationFrame(loop);
    };
    const shoot = () => { if (phase === 'aim') { phase = 'shot'; keeperX = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 120) * (Math.random() < 0.5 + zone ? 1 : 0); } };
    const finish = () => { miniGame = null; el.classList.remove('show'); closeModal(); res(goals); };
    miniGame = { onKey: (k) => { if (k === ' ' || k === 'e' || k === 'enter') shoot(); } };
    c.onclick = shoot;
    requestAnimationFrame(loop);
  });
}

// ------------------------------------------------------------ ENDING
async function showEnding() {
  const gp = gpa() || 0, S = G.stats;
  const titles = [];
  if (gp >= 3.5) titles.push("🎓 Dean's List Scholar");
  if (S.rep >= 75) titles.push('🦁 Ethical Leader');
  if (G.startup) titles.push('🚀 Founder of ' + G.startup.name);
  if (S.social >= 70) titles.push('🤝 Campus Favourite');
  if (G.flags.honor === 'cheated' && !G.flags.confessed) titles.push('⚠️ Honor Code Violator');
  if (G.flags.confessed) titles.push('🌿 Owned My Mistake');
  if (!titles.length) titles.push('🌱 Survivor of First Year');
  $('endBody').innerHTML = `
    <div class="end-grid">
      <div><span>Final GPA</span><b>${gp.toFixed(2)}</b></div>
      <div><span>Money</span><b>${U.fmtMoney(S.money)}</b></div>
      <div><span>Reputation</span><b>${Math.round(S.rep)}/100</b></div>
      <div><span>Social</span><b>${Math.round(S.social)}/100</b></div>
      <div><span>Startup valuation</span><b>${U.fmtMoney(valuation())}</b></div>
      <div><span>Classes attended</span><b>${activeCourses().reduce((s, k) => s + ((G.courses[k] || {}).att || 0), 0)}</b></div>
    </div>
    <div class="titles">${titles.map((t) => `<span>${t}</span>`).join('')}</div>
    <p>${G.flags.honor === 'reported' ? 'You stood up for integrity when it was hard. Ashesi will remember that.' : G.flags.honor === 'refused' ? 'You kept your word to the Honor Code.' : G.flags.confessed ? 'You made a mistake, and you owned it. That is growth.' : G.flags.honor === 'cheated' ? 'The shortcut cost you. Year Two is a chance to rebuild trust.' : ''}
    ${G.flags.dream === 'founder' ? ' Your dream of building something big is alive. Grow your startup to millions!' : G.flags.dream === 'public' ? ' Ghana needs leaders who serve. Keep that fire.' : ' A strong career awaits. Keep your grades high.'}</p>
    <p class="muted">Year One complete. Keep playing in free roam: grow ${G.startup ? G.startup.name : 'your hustle'}, work your internship, explore Accra.</p>`;
  $('ending').classList.add('show'); openModal();
  return new Promise((res) => { $('endContinue').onclick = () => { $('ending').classList.remove('show'); closeModal(); res(); }; });
}

// ------------------------------------------------------------ PHONE
let phoneTab = 'story';
function openPhone(tab) { if (tab) phoneTab = tab; $('phone').classList.add('show'); openModal(); renderPhone(); }
function closePhone() { if ($('phone').classList.contains('show')) { $('phone').classList.remove('show'); closeModal(); } }
function bar(label, v, color) { return `<div class="pbar"><span>${label}</span><div><i style="width:${v}%;background:${color}"></i></div><b>${Math.round(v)}</b></div>`; }
function renderPhone() {
  const el = $('phoneBody');
  document.querySelectorAll('#phoneTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === phoneTab));
  $('phoneTabs').querySelector('[data-t="msgs"]').innerHTML = '💬' + (G.unread ? `<sup>${G.unread}</sup>` : '');
  const S = G.stats;
  if (phoneTab === 'story') {
    const s = STORY[G.story.i];
    el.innerHTML = `<h3>Chapter ${s.chap}: ${CH[s.chap]}</h3><div class="objbox">⭐ ${objText(s)}</div>
      <h4>Chapters</h4><ol class="chap">${CH.slice(1).map((c, i) => `<li class="${i + 1 < s.chap ? 'done' : i + 1 === s.chap ? 'cur' : ''}">${c}</li>`).join('')}</ol>
      <p class="muted">Tip: follow the golden arrow around your character, or open the map (M).</p>`;
  } else if (phoneTab === 'stats') {
    const gp = gpa();
    el.innerHTML = `<h3>${G.name}</h3><p class="muted">${MAJORS.find((m) => m.id === G.major).name} · Class of 2030 · ${hallName()}</p>
      ${bar('Energy', S.energy, '#f1c40f')}${bar('Food', S.hunger, '#e67e22')}${bar('Stress', S.stress, '#e74c3c')}${bar('Social', S.social, '#3498db')}${bar('Reputation', S.rep, '#9b59b6')}${bar('Fitness', S.fitness, '#2ecc71')}
      <h4>Academics: GPA ${gp != null ? gp.toFixed(2) : '—'}</h4>
      <table class="tbl"><tr><th>Course</th><th>Attend</th><th>Quiz</th><th>Grade</th></tr>
      ${activeCourses().map((k) => { const c = G.courses[k] || { att: 0, tot: 0, quiz: [] }; return `<tr><td>${COURSES[k].short}</td><td>${c.att}/${c.tot}</td><td>${c.quiz.length ? Math.round((c.quiz.reduce((a, b) => a + b, 0) / c.quiz.length) * 100) + '%' : '—'}</td><td>${(() => { const p = typeof courseScore === 'function' ? courseScore(k) : null; return p == null ? '—' : `<b>${gradeOf(p)[1]}</b> ${Math.round(p)}%`; })()}</td></tr>`; }).join('')}</table><p class="muted">A+ 85+ · A 80 · B+ 75 · B 70 · C+ 65 · C 60 · D+ 55 · D 50 · below 50 fails</p>
      ${G.exams.mid != null ? `<p>Midterm: ${Math.round(G.exams.mid * 100)}%${G.exams.fin != null ? ` · Final: ${Math.round(G.exams.fin * 100)}%` : ''}</p>` : ''}
      <p class="muted">Inventory: ${G.inventory.length ? G.inventory.join(', ') : 'empty'}</p>`;
  } else if (phoneTab === 'sched') {
    const nc = nextClass();
    el.innerHTML = `<h3>Weekly Schedule</h3><p class="muted">Classes last 75 minutes. Be in your seat on time: <b>more than 5 minutes late = marked absent</b>. You get a reminder 30 minutes before each class. Each class has a quick quiz.</p>
      <table class="tbl">${[1, 2, 3, 4, 5].map((d) => `<tr><th>${DAYS[d].slice(0, 3)}</th><td>${SCHEDULE[d].map(([h, k]) => { const ck = courseOf(k), C = COURSES[ck]; return `${U.pad2(Math.floor(h))}:${U.pad2(Math.round((h % 1) * 60))}–${clockStr(h * 60 + CLASS_LEN)} <b>${C.short}</b> <span class="code">${C.place}</span> <small>${C.room}</small>`; }).join('<br>')}</td></tr>`).join('')}</table>
      ${nc ? `<div class="objbox">Next: <b>${COURSES[nc.course].name}</b> · ${DAYS[nc.day % 7]} ${clockStr(nc.start)} in ${COURSES[nc.course].room} (${COURSES[nc.course].place}) <button class="small" onclick="setWaypointCode('${COURSES[nc.course].place}')">📍 Set waypoint</button></div>` : ''}`;
  } else if (phoneTab === 'msgs') {
    G.unread = 0;
    el.innerHTML = `<h3>Messages</h3>${G.messages.length ? G.messages.map((m) => `<div class="msg"><b>${m.from}</b><small>${DAYS[weekday(m.t)].slice(0, 3)} ${clockStr(m.t)}</small><p>${m.text}</p></div>`).join('') : '<p class="muted">No messages yet.</p>'}`;
    $('phoneTabs').querySelector('[data-t="msgs"]').innerHTML = '💬';
  } else if (phoneTab === 'startup') {
    const s = G.startup;
    if (!s) el.innerHTML = `<h3>Startup</h3><p class="muted">You don't have a business yet. Keep following the story. FDE and the EISC (C1) will help you launch one.</p>`;
    else {
      const STAGES = ['', 'Prototype', 'Pilot in Berekuso', 'Campus-wide', 'Accra launch', 'Seed round', 'Series A', 'West Africa expansion', 'Pan-African scale-up', 'Unicorn 🦄'];
      const cost = Math.round(1500 * Math.pow(s.level, 1.7));
      el.innerHTML = `<h3>🚀 ${s.name}</h3><p class="muted">Stage ${s.level}: ${STAGES[Math.min(9, s.level)]}</p>
        <div class="end-grid"><div><span>Valuation</span><b>${U.fmtMoney(valuation())}</b></div><div><span>Yesterday</span><b>${U.fmtMoney(s.last)}</b></div><div><span>Total profit</span><b>${U.fmtMoney(s.total)}</b></div><div><span>Daily (est.)</span><b>~${U.fmtMoney(s.level * 85)}</b></div></div>
        ${s.level < 9 ? `<button class="big" onclick="investStartup()">Invest ${U.fmtMoney(cost)} → Stage ${s.level + 1}: ${STAGES[s.level + 1]}</button>` : '<p>🏆 You built a unicorn. Legendary.</p>'}
        <p class="muted">Profit arrives every midnight. Higher reputation means more customers. Valuation passes GH₵ 1,000,000 around Stage 4.</p>`;
    }
  } else if (phoneTab === 'ride') {
    const late = hourNow() >= 23 || hourNow() < 5;
    el.innerHTML = `<h3>🚗 Ride App</h3><p class="muted">Faster than a trotro, but pricier.${late ? ' Late-night surge pricing!' : ''}</p>${RIDE_DEST.map(([n, id]) => { const q = rideQuote(id); return `<button class="ride" onclick="bookRide('${id}', '${n.replace(/'/g, "\\'")}')"><span>${n}</span><b>${U.fmtMoney(q.price * (late ? 1.5 : 1))}</b><small>${q.mins} min</small></button>`; }).join('')}`;
  } else if (phoneTab === 'settings') {
    el.innerHTML = `<h3>⚙️ Settings</h3>
      ${typeof paceSettingsHTML === 'function' ? paceSettingsHTML() : ''}
      ${typeof ideasSettingsHTML === 'function' ? ideasSettingsHTML() : ''}
      <button class="big" onclick="saveGame();toast('💾 Saved','good')">💾 Save game</button>
      <button class="big" onclick="if(confirm('Load your last save?')){loadGame();closePhone();}">📂 Load last save</button>
      <button class="big" onclick="closePhone();$('help').classList.add('show');openModal();">❓ Controls & help</button>
      <button class="big" onclick="if(confirm('Quit to title? Unsaved progress is lost.')){location.reload()}">🏠 Quit to title</button>
      <p class="muted">Zoom the game with the mouse wheel, a touchpad pinch, Ctrl and +/− or +/− alone, or two fingers on a touch screen.</p>`;
  }
}
function investStartup() {
  const s = G.startup; const cost = Math.round(1500 * Math.pow(s.level, 1.7));
  if (!spend(cost, 'the investment')) return;
  s.level++; toast(`📈 ${s.name} reached Stage ${s.level}! Valuation: ${U.fmtMoney(valuation())}`, 'good');
  if (s.level === 4) message('Mrs. Lamptey', `Congratulations on launching ${s.name} in Accra! The press is calling you "the hill's next big founder".`);
  if (valuation() >= 1e6 && !G.flags.millionaire) { G.flags.millionaire = true; setTimeout(() => banner('MULTI-MILLION CEDI COMPANY', `${s.name} is now worth ${U.fmtMoney(valuation())}`), 300); }
  renderPhone();
}
document.querySelectorAll('#phoneTabs button').forEach((b) => (b.onclick = () => { phoneTab = b.dataset.t; renderPhone(); }));
$('phoneClose').onclick = closePhone;

// ------------------------------------------------------------ MAP SCREEN
const mapS = { s: 0.12, cx: 3000, cy: 4500, drag: null };
function setWaypointCode(code) { const p = W.codeToPlace(code); if (p) { G.waypoint = { x: p.x, y: p.y, name: p.name }; toast(`📍 Waypoint set: ${p.name}`); } }
function openMap(focus) {
  $('mapScreen').classList.add('show'); openModal();
  buildLegend();
  if (focus === 'campus' || (!focus && U.inRect(G.player.x, G.player.y, W.CAMPUS_RECT))) mapFocus('campus');
  else { mapS.cx = G.player.x; mapS.cy = G.player.y; mapS.s = 0.14; }
  drawMapScreen();
}
function closeMap() { $('mapScreen').classList.remove('show'); closeModal(); }
function mapFocus(where) {
  const c = $('mapCanvas');
  const f = { campus: [CX(460), CY(590), 2900, 2700], berekuso: [1100, 1800, 2000, 1600], accra: [3000, 6200, 6200, 5200], world: [3000, 4500, 6200, 9200] }[where];
  mapS.cx = f[0]; mapS.cy = f[1]; mapS.s = Math.min(c.clientWidth / f[2], c.clientHeight / f[3]);
  drawMapScreen();
}
function buildLegend() {
  const el = $('legend');
  if (el.dataset.built) return;
  el.dataset.built = 1;
  el.innerHTML = '<h3>Ashesi Campus Buildings</h3><p class="muted">From the official campus map. Click a building to set a waypoint.</p>' + W.LEGEND.map(([cat, col, items]) => `<h4><i style="background:${col}"></i>${cat}</h4>${items.map(([code, name]) => `<button onclick="setWaypointCode('${code}');drawMapScreen()"><span class="code">${code}</span> ${name}</button>`).join('')}`).join('') +
    `<h3 style="margin-top:14px">Berekuso & Accra</h3>${W.places.filter((p) => ['palace', 'school', 'chopbar', 'church', 'st_berekuso', 'madina', 'legon', 'mall', 'office', 'st_circle', 'makola', 'theatre', 'square', 'nkrumah', 'lighthouse', 'osu', 'labadi'].includes(p.id)).map((p) => `<button onclick="G.waypoint={x:${p.x},y:${p.y},name:'${p.name.replace(/'/g, "\\'")}'};toast('📍 Waypoint: ${p.name.replace(/'/g, "\\'")}');drawMapScreen()">${p.name}</button>`).join('')}`;
}
function drawMapScreen() {
  const c = $('mapCanvas');
  const w = c.clientWidth, h = c.clientHeight;
  c.width = w * DPR; c.height = h * DPR;
  const g = c.getContext('2d');
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const s = mapS.s, ox = mapS.cx - w / 2 / s, oy = mapS.cy - h / 2 / s;
  const tmp = { canvas: { width: w, height: h } };
  g.save();
  ART.drawMap(Object.assign(g, {}), s, ox, oy);
  g.restore();
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const S = (x, y) => [(x - ox) * s, (y - oy) * s];
  // labels
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (s > 0.22) {
    for (const p of W.places) {
      if (!p.code) continue;
      const [x, y] = S(p.b ? p.b.x + (p.b.w2 || p.b.w) / 2 : p.x, p.b ? p.b.y + p.b.h / 2 : p.y);
      g.fillStyle = '#4a3328'; g.beginPath(); g.arc(x, y, s > 0.4 ? 13 : 10, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = `bold ${s > 0.4 ? 11 : 9}px sans-serif`; g.fillText(p.code, x, y + 0.5);
      if (s > 0.38) { g.font = '11px sans-serif'; g.fillStyle = '#222'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.strokeText(p.name, x, y + 22); g.fillText(p.name, x, y + 22); }
    }
  }
  const labelList = s > 0.22 ? W.places.filter((p) => !p.code && p.type !== 'hall') : [];
  g.font = 'bold 11px sans-serif';
  for (const p of labelList) { const [x, y] = S(p.x, p.y); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.strokeText(p.name, x, y); g.fillStyle = '#333'; g.fillText(p.name, x, y); }
  // zone names
  g.font = `bold ${s < 0.1 ? 13 : 18}px Georgia, serif`;
  for (const z of W.zones) { if (z.name === 'Accra' && s > 0.1) continue; if (s > 0.3 && z.name !== 'Ashesi University') continue; const [x, y] = S(z.x, z.y - (z.name === 'Ashesi University' ? 1350 : 0)); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.strokeText(z.name.toUpperCase(), x, y); g.fillStyle = '#7a1f2b'; g.fillText(z.name.toUpperCase(), x, y); }
  if (s < 0.2) { g.font = 'italic 13px Georgia, serif'; g.fillStyle = '#e8f4ff'; const [x, y] = S(3000, 8800); g.fillText('Gulf of Guinea (Atlantic Ocean)', x, y); }
  // target & player
  const tgt = currentTarget();
  if (tgt) { const [x, y] = S(tgt.x, tgt.y); g.fillStyle = '#ffd400'; g.strokeStyle = '#7a1f2b'; g.lineWidth = 2; ART.star(g, x, y, 12, 5, '#ffd400'); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? 5 : 12; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } g.closePath(); g.stroke(); }
  const [px, py] = S(G.player.x, G.player.y);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill();
  g.fillStyle = '#c0392b'; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill();
  g.fillStyle = '#222'; g.font = 'bold 11px sans-serif'; g.fillText('YOU', px, py - 16);
  $('mapInfo').textContent = tgt ? `★ ${tgt.name}` : 'No waypoint set';
}
(function mapInput() {
  const c = $('mapCanvas');
  c.addEventListener('wheel', (e) => { e.preventDefault(); const f = e.deltaY > 0 ? 0.85 : 1.18; const r = c.getBoundingClientRect(); const mx = e.clientX - r.left, my = e.clientY - r.top; const wx = mapS.cx + (mx - r.width / 2) / mapS.s, wy = mapS.cy + (my - r.height / 2) / mapS.s; mapS.s = U.clamp(mapS.s * f, 0.04, 1.2); mapS.cx = wx - (mx - r.width / 2) / mapS.s; mapS.cy = wy - (my - r.height / 2) / mapS.s; drawMapScreen(); }, { passive: false });
  c.addEventListener('mousedown', (e) => { mapS.drag = { x: e.clientX, y: e.clientY, cx: mapS.cx, cy: mapS.cy, moved: false }; });
  window.addEventListener('mousemove', (e) => { if (!mapS.drag) return; const dx = e.clientX - mapS.drag.x, dy = e.clientY - mapS.drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) mapS.drag.moved = true; mapS.cx = mapS.drag.cx - dx / mapS.s; mapS.cy = mapS.drag.cy - dy / mapS.s; drawMapScreen(); });
  window.addEventListener('mouseup', (e) => {
    if (!mapS.drag) return;
    if (!mapS.drag.moved && e.target === c) {
      const r = c.getBoundingClientRect(); const wx = mapS.cx + (e.clientX - r.left - r.width / 2) / mapS.s, wy = mapS.cy + (e.clientY - r.top - r.height / 2) / mapS.s;
      let best = null, bd = 30 / mapS.s;
      for (const p of W.places) { const d = U.dist(wx, wy, p.x, p.y); if (d < bd) { bd = d; best = p; } }
      G.waypoint = best ? { x: best.x, y: best.y, name: best.name } : { x: wx, y: wy, name: 'Custom waypoint' };
      drawMapScreen();
    }
    mapS.drag = null;
  });
  document.querySelectorAll('#mapBtns button[data-f]').forEach((b) => (b.onclick = () => mapFocus(b.dataset.f)));
  $('mapClear').onclick = () => { G.waypoint = null; drawMapScreen(); };
  $('mapClose').onclick = closeMap;
})();
// the yellow arrow points to a class (or Passport Event) only from 15 minutes before it starts;
// the rest of the time it points to the story goal
const ARROW_LEAD = 15;
function soonClass() {
  if (G.story.i < 5 || (G.inside && G.inside.kind === 'class')) return null;
  for (const c of classesOn(dayOf())) {
    if (G.classLog[c.key]) continue;
    const left = c.start - G.time;
    if (left <= ARROW_LEAD && left > -LATE_LIMIT) return c;
  }
  return null;
}
function currentTarget() {
  if (G.waypoint) return G.waypoint;
  const sc = soonClass();
  if (sc) {
    const C = COURSES[sc.course], p = W.placeById(C.place);
    if (p) return { x: p.x, y: p.y, name: `${C.short} class (${C.place})`, cls: true, text: `📚 Class soon: ${C.short} at ${clockStr(sc.start)} in ${C.room} (${C.place}). Follow the yellow arrow, and don't be more than ${LATE_LIMIT} min late!` };
  }
  const s = STORY[G.story.i];
  const id = s && targetId(s);
  if (!id) return null;
  const p = W.placeById(id) || W.codeToPlace(id);
  return p ? { x: p.x, y: p.y, name: p.name, story: true } : null;
}

// minimap cache
let miniCache = null;
function buildMiniCache() {
  const s = 0.125;
  const c = document.createElement('canvas'); c.width = W.width * s; c.height = W.height * s;
  const g = c.getContext('2d');
  ART.drawMap(g, s, 0, 0);
  miniCache = c;
}
function drawMinimap() {
  const size = mini.width;
  mctx.save();
  mctx.clearRect(0, 0, size, size);
  mctx.beginPath(); mctx.arc(size / 2, size / 2, size / 2 - 2, 0, 7); mctx.clip();
  const s = 0.125, zoom = 1.6;
  const view = size / zoom;
  const sx = G.player.x * s - view / 2, sy = G.player.y * s - view / 2;
  mctx.fillStyle = '#7fa65a'; mctx.fillRect(0, 0, size, size);
  mctx.imageSmoothingEnabled = true;
  mctx.drawImage(miniCache, sx, sy, view, view, 0, 0, size, size);
  const tgt = currentTarget();
  if (tgt) {
    let tx = (tgt.x * s - sx) * zoom, ty = (tgt.y * s - sy) * zoom;
    const dx = tx - size / 2, dy = ty - size / 2, d = Math.hypot(dx, dy), R = size / 2 - 12;
    if (d > R) { tx = size / 2 + (dx / d) * R; ty = size / 2 + (dy / d) * R; }
    ART.star(mctx, tx, ty, 9, 4, '#ffd400');
  }
  mctx.translate(size / 2, size / 2);
  mctx.rotate([Math.PI / 2, Math.PI, 0, -Math.PI / 2][G.player.dir]);
  mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(9, 0); mctx.lineTo(-6, 6); mctx.lineTo(-3, 0); mctx.lineTo(-6, -6); mctx.closePath(); mctx.fill();
  mctx.fillStyle = '#c0392b'; mctx.beginPath(); mctx.moveTo(7, 0); mctx.lineTo(-4, 4); mctx.lineTo(-2, 0); mctx.lineTo(-4, -4); mctx.closePath(); mctx.fill();
  mctx.restore();
  mctx.strokeStyle = '#7a1f2b'; mctx.lineWidth = 4; mctx.beginPath(); mctx.arc(size / 2, size / 2, size / 2 - 2, 0, 7); mctx.stroke();
  mctx.fillStyle = '#fff'; mctx.font = 'bold 11px sans-serif'; mctx.textAlign = 'center'; mctx.fillText('N', size / 2, 14);
}

// ------------------------------------------------------------ SAVE / LOAD
function saveGame(silent) {
  try {
    const data = { v: 1, time: G.time, player: { x: G.player.x, y: G.player.y, dir: G.player.dir }, name: G.name, gender: G.gender, major: G.major, track: G.track, look: G.look, stats: G.stats, know: G.know, courses: G.courses, classLog: G.classLog, seenQ: G.seenQ, exams: G.exams, counters: G.counters, story: G.story, flags: G.flags, inventory: G.inventory, messages: G.messages.slice(0, 40), unread: G.unread, hall: G.hall, startup: G.startup, lastDay: G.lastDay, classChecked: G.classChecked };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    if (!silent) sfx('good');
  } catch (e) { console.warn(e); }
}
function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
  const d = JSON.parse(raw);
  Object.assign(G, { time: d.time, name: d.name, gender: d.gender, major: d.major, track: d.track, look: d.look, stats: d.stats, know: d.know, courses: d.courses, classLog: d.classLog, seenQ: d.seenQ, exams: d.exams, counters: d.counters, story: d.story, flags: d.flags, inventory: d.inventory, messages: d.messages, unread: d.unread, hall: d.hall, startup: d.startup, lastDay: d.lastDay, classChecked: d.classChecked });
  G.player.x = d.player.x; G.player.y = d.player.y; G.player.dir = d.player.dir;
  G.flags = G.flags || {}; setPace(G.flags.pace);
  COMP = companions(G.gender);
  return true;
}

// ------------------------------------------------------------ START FLOW
function showScreen(id) { ['title', 'create', 'intro'].forEach((s) => $(s).classList.toggle('show', s === id)); }
$('btnNew').onclick = () => { G.mode = 'create'; G.look = defaultLook(G.gender); $('ccName').value = 'Kofi'; buildCreator(); showScreen('create'); };
$('btnContinue').onclick = () => { if (loadGame()) beginPlay(true); };
$('btnHow').onclick = () => { $('help').classList.add('show'); openModal(); };
$('btnCredits').onclick = () => $('credits').classList.add('show');
if (!localStorage.getItem(SAVE_KEY)) $('btnContinue').style.display = 'none';
$('ccStart').onclick = () => {
  G.name = ($('ccName').value || '').trim().slice(0, 16) || (G.gender === 'female' ? 'Ama' : 'Kofi');
  G.major = $('ccMajor').value;
  G.track = MAJORS.find((m) => m.id === G.major).track;
  COMP = companions(G.gender);
  showScreen('intro');
  $('introText').innerHTML = `<p>August 2026.</p><p>For months, ${G.name} checked their email every morning. Then it came: <b>"Congratulations! You have been admitted to Ashesi University, ${MAJORS.find((m) => m.id === G.major).name}."</b></p><p>Today, Mum and Dad are driving ${G.name} up from Accra, through Kwabenya and up the winding road past Berekuso village, the boot full of suitcases, a bucket and enough snacks (biscuits, cereal, noodles and chocolate) to last a whole semester. Then the hill comes into view: stone buildings, terracotta roofs, and all of Accra spread out below.</p><p>A new life starts now.</p>`;
};
$('introGo').onclick = () => beginPlay(false);
function beginPlay(loaded) {
  showScreen(null);
  G.mode = 'play';
  $('hud').classList.add('show');
  if (!loaded && typeof arrivalScene === 'function') arrivalScene();
  else if (!loaded) {
    G.time = 14 * 60 + 10; G.classChecked = G.time; G.lastDay = 0;
    setPlayerPos(...roadsideNear(CX(-34), CY(596)));
    G.player.dir = 2;
    setTimeout(async () => {
      banner('Chapter 1', 'Up the Hill');
      await wait(1600);
      G.busy = true;
      await say('officer', `Akwaaba! Welcome to Ashesi University. You're a fresher? ${G.name}… yes, you're on the list.`);
      await say('officer', "Go to the Porters' Lodge to get your room key. It's past the academic buildings, near the halls. Follow the golden arrow. Press M if you want the map.");
      G.busy = false;
      toast(`⭐ Objective: ${objText(STORY[0])}`, 'obj');
      saveGame(true);
    }, 300);
  } else {
    banner(W.zoneAt(G.player.x, G.player.y).name, 'Welcome back, ' + G.name);
  }
}

// ------------------------------------------------------------ RENDER
function render(dt) {
  const t = gameT;
  let cx, cy, z;
  if (G.mode === 'play') { if (window.FX) { cx = FX.cam.x; cy = FX.cam.y; z = FX.zoom; } else { cx = G.player.x; cy = G.player.y - 10; z = G.zoom; } }
  else { // title camera: slow tour over campus
    const k = (((t * 0.03) % 1) + 1) % 1;
    const path = [[CX(300), CY(700)], [CX(500), CY(800)], [CX(450), CY(400)], [CX(250), CY(600)], [CX(300), CY(700)]];
    const seg = k * (path.length - 1), i = Math.floor(seg), f = seg - i;
    cx = U.lerp(path[i][0], path[i + 1][0], f); cy = U.lerp(path[i][1], path[i + 1][1], f); z = 1.1;
  }
  const vw = VW / z, vh = VH / z;
  const view = { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh };
  const vpad = { x: view.x - 150, y: view.y - 150, w: view.w + 300, h: view.h + 350 };
  ctx.setTransform(DPR * z, 0, 0, DPR * z, -view.x * DPR * z, -view.y * DPR * z);
  ART.drawGround(ctx, view, t);
  ART.drawRoads(ctx, view);
  const h = hourNow();
  const night = h < 6 || h > 18.6;
  // collect drawables
  const list = [];
  for (const b of W.buildingsIn(vpad.x, vpad.y, vpad.w, vpad.h)) list.push({ y: b.y + b.h, f: () => ART.drawBuilding(ctx, b, night) });
  for (const tr of W.treesIn(vpad.x, vpad.y, vpad.w, vpad.h)) list.push({ y: tr.y, f: () => ART.drawTree(ctx, tr, t) });
  for (const d of W.decor) if (U.inRect(d.x, d.y, vpad)) list.push({ y: d.y, f: () => ART.drawDecor(ctx, d, t) });
  for (const n of NPCS) if (U.inRect(n.x, n.y, vpad)) list.push({ y: n.y, f: () => ART.drawPerson(ctx, n.x, n.y, n.look, n.dir, n.walk, { scale: n.scale || 1, moving: n.going || (n.mode !== 'stand' && !(n.idle > 0) && !(n.talkT > 0)) }) });
  for (const c of CARS) if (U.inRect(c.x, c.y, vpad)) list.push({ y: c.y + 8, f: () => { ART.drawCar(ctx, c); if (c.honkShow > 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BEEP!', c.x, c.y - 24); } } });
  for (const a of ACTORS) if (U.inRect(a.x, a.y, vpad)) list.push({ y: a.y, f: () => ART.drawPerson(ctx, a.x, a.y, a.look, a.dir, a.walk, { moving: a.moving }) });
  if (G.mode === 'play' && !G.hidePlayer) list.push({ y: G.player.y, f: () => ART.drawPerson(ctx, G.player.x, G.player.y, G.look, G.player.dir, G.player.walk, { moving: G.player.moving }) });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.f();
  for (const d of W.decor) if (U.inRect(d.x, d.y, vpad)) ART.drawDecorTop(ctx, d, t);
  if (window.FX) FX.drawWorld(ctx, view, t);
  if (G.speaker && G.speaker.ent) drawSpeakerTag(G.speaker.ent, G.speaker.name, t);
  // labels
  drawLabels(view, z);
  // target marker & arrow
  if (G.mode === 'play') drawTargetMarkers(view, t);
  // weather & night
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const w = weatherOf(dayOf());
  if (w === 'harmattan') { ctx.fillStyle = 'rgba(214,170,110,0.22)'; ctx.fillRect(0, 0, VW, VH); }
  if (w === 'rain' && h > 10 && h < 16) {
    ctx.fillStyle = 'rgba(40,60,90,0.18)'; ctx.fillRect(0, 0, VW, VH);
    ctx.strokeStyle = 'rgba(200,220,255,0.45)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 160; i++) { const x = (i * 97 + t * 600) % (VW + 100) - 50, y = (i * 53 + t * 900 * (1 + (i % 3) * 0.2)) % (VH + 40) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); }
    ctx.stroke();
  }
  let dark = 0;
  if (h < 5) dark = 0.62; else if (h < 7) dark = 0.62 * (1 - (h - 5) / 2); else if (h > 20) dark = 0.62; else if (h > 17.5) dark = 0.62 * ((h - 17.5) / 2.5);
  if (h > 17 && h < 19) { ctx.fillStyle = `rgba(255,120,40,${0.12 * (1 - Math.abs(h - 18))})`; ctx.fillRect(0, 0, VW, VH); }
  if (dark > 0.01) {
    ctx.fillStyle = `rgba(8,14,40,${dark})`; ctx.fillRect(0, 0, VW, VH);
    ctx.setTransform(DPR * z, 0, 0, DPR * z, -view.x * DPR * z, -view.y * DPR * z);
    ctx.globalCompositeOperation = 'lighter';
    for (const L of LAMPS) {
      if (!U.inRect(L.x, L.y, vpad)) continue;
      const r = L.door ? 70 : L.campus ? 80 : 110;
      const gr = ctx.createRadialGradient(L.x, L.y, 2, L.x, L.y, r);
      gr.addColorStop(0, `rgba(255,200,110,${0.42 * dark})`); gr.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = gr; ctx.fillRect(L.x - r, L.y - r, r * 2, r * 2);
    }
    for (const c of CARS) {
      if (!U.inRect(c.x, c.y, vpad) || c.spd < 5 && c.kind === 'okada') continue;
      const hx = c.x + Math.cos(c.a) * (c.L / 2 + 40), hy = c.y + Math.sin(c.a) * (c.L / 2 + 40);
      const gr = ctx.createRadialGradient(hx, hy, 2, hx, hy, 45);
      gr.addColorStop(0, `rgba(255,250,210,${0.5 * dark})`); gr.addColorStop(1, 'rgba(255,250,210,0)');
      ctx.fillStyle = gr; ctx.fillRect(hx - 45, hy - 45, 90, 90);
    }
    if (G.mode === 'play') { const gr = ctx.createRadialGradient(G.player.x, G.player.y - 10, 2, G.player.x, G.player.y - 10, 90); gr.addColorStop(0, `rgba(255,230,180,${0.25 * dark})`); gr.addColorStop(1, 'rgba(255,230,180,0)'); ctx.fillStyle = gr; ctx.fillRect(G.player.x - 90, G.player.y - 100, 180, 180); }
    if (window.FX) FX.drawGlow(ctx, view, t, dark);
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
}
function drawSpeakerTag(e, name, t) {
  const x = e.x, y = e.y - 46 + Math.sin(t * 5) * 2;
  ctx.font = 'bold 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(name).width + 34;
  ctx.fillStyle = 'rgba(122,31,43,0.95)'; rr(ctx, x - tw / 2, y - 12, tw, 22, 11); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y + 10); ctx.lineTo(x, y + 18); ctx.lineTo(x + 6, y + 10); ctx.closePath(); ctx.fillStyle = 'rgba(122,31,43,0.95)'; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText('💬 ' + name, x, y);
  ctx.textBaseline = 'alphabetic';
}
function drawLabels(view, z) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const px = G.player.x, py = G.player.y;
  for (const b of W.buildingsIn(view.x, view.y, view.w, view.h)) {
    if (b.nolabel || b.filler || !b.name) continue;
    const bx = b.x + (b.w2 || b.w) / 2, by = b.y - 8;
    const d = U.dist(px, py, bx, b.y + b.h);
    const a = G.mode !== 'play' ? 0.9 : d < 500 ? 1 : d < 900 ? 0.55 : 0.3;
    ctx.globalAlpha = a;
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    const text = b.name;
    const tw = b._tw || (b._tw = ctx.measureText(text).width);
    const hasCode = !!b.code;
    const total = tw + (hasCode ? 30 : 0);
    ctx.fillStyle = 'rgba(30,20,15,0.72)';
    rr(ctx, bx - total / 2 - 6, by - 11, total + 12, 22, 11); ctx.fill();
    if (hasCode) {
      ctx.fillStyle = ART.legendColor(b.code) || '#7a1f2b';
      ctx.beginPath(); ctx.arc(bx - total / 2 + 10, by, 10, 0, 7); ctx.fill();
      ctx.fillStyle = b.code[0] === 'A' || b.code[0] === 'C' ? '#3a2a1a' : '#fff'; ctx.font = 'bold 9px sans-serif';
      ctx.fillText(b.code, bx - total / 2 + 10, by + 0.5);
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
    }
    ctx.fillStyle = '#fff'; ctx.fillText(text, bx + (hasCode ? 15 : 0), by + 0.5);
  }
  // area labels
  for (const p of W.places) {
    if (p.b || !U.inRect(p.x, p.y, view)) continue;
    if (!['hangout', 'relax', 'field', 'court', 'station', 'food', 'info', 'osu', 'beach', 'square'].includes(p.type)) continue;
    if (p.type === 'food') { if (p._byBld == null) p._byBld = W.buildings.some((b) => !b.filler && U.dist(b.x + b.w / 2, b.y + b.h + 14, p.x, p.y) < 30); if (p._byBld) continue; }
    const d = U.dist(px, py, p.x, p.y);
    ctx.globalAlpha = G.mode !== 'play' ? 0.8 : d < 400 ? 0.95 : 0.4;
    ctx.font = 'italic bold 12px "Segoe UI", sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 3;
    const label = (p.code ? p.code + ' · ' : '') + p.name;
    ctx.strokeText(label, p.x, p.y - 30); ctx.fillStyle = '#fff8e0'; ctx.fillText(label, p.x, p.y - 30);
  }
  ctx.globalAlpha = 1;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawTargetMarkers(view, t) {
  if (G.hidePlayer) return; // cutscene
  const tgt = currentTarget();
  if (!tgt) return;
  const px = G.player.x, py = G.player.y - 14;
  const d = U.dist(px, py, tgt.x, tgt.y);
  if (U.inRect(tgt.x, tgt.y, view)) {
    const bob = Math.sin(t * 4) * 5;
    ctx.fillStyle = 'rgba(255,212,0,0.25)'; ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 26, 10, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, 26 + Math.sin(t * 4) * 3, 10, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd400'; ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tgt.x, tgt.y - 30 + bob); ctx.lineTo(tgt.x - 12, tgt.y - 50 + bob); ctx.lineTo(tgt.x + 12, tgt.y - 50 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (d > 80) {
    const a = Math.atan2(tgt.y - py, tgt.x - px);
    const R = 38;
    ctx.save(); ctx.translate(px + Math.cos(a) * R, py + Math.sin(a) * R); ctx.rotate(a);
    ctx.fillStyle = '#ffd400'; ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, 8); ctx.lineTo(-2, 0); ctx.lineTo(-6, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

// ------------------------------------------------------------ HUD
// write HUD text only when it changes: rewriting text every frame forces the browser to
// redo layout 60 times a second, which made slow phones stutter
const HUD_TXT = {};
function setT(id, v) { v = String(v); if (HUD_TXT[id] !== v) { HUD_TXT[id] = v; $(id).textContent = v; } }
function updateHUD() {
  const S = G.stats;
  setT('hClock', clockStr());
  setT('hDay', `${DAYS[weekday()]} · Week ${Math.floor(dayOf() / 7) + 1}`);
  setT('hMoney', U.fmtMoney(S.money));
  const gp = gpa(); setT('hGpa', gp != null ? gp.toFixed(2) : '—');
  const setBar = (id, v) => { const el = $(id); const wv = Math.round(v) + '%'; if (el.style.width !== wv) el.style.width = wv; el.parentElement.classList.toggle('low', id === 'bStress' ? v > 75 : v < 20); };
  setBar('bEnergy', S.energy); setBar('bHunger', S.hunger); setBar('bStress', S.stress);
  const s = STORY[G.story.i];
  const tgt0 = currentTarget(); setT('objText', tgt0 && tgt0.cls ? tgt0.text : objText(s));
  setT('objChap', `Chapter ${s.chap}: ${CH[s.chap]}`);
  const tgt = currentTarget();
  setT('objDist', tgt ? `${tgt.story ? '' : '📍 ' + tgt.name + ' · '}${Math.round(U.dist(G.player.x, G.player.y, tgt.x, tgt.y) / 4)} m` : '');
  setT('phoneBadge', G.unread || '');
  { const d = G.unread ? 'block' : 'none'; if ($('phoneBadge').style.display !== d) $('phoneBadge').style.display = d; }
  const z = W.zoneAt(G.player.x, G.player.y);
  if (G.zone !== z.name) { if (G.zone !== undefined && G.zone !== null) banner(z.name, z.sub); G.zone = z.name; }
  setT('hZone', z.name);
  if (G.waypoint && U.dist(G.player.x, G.player.y, G.waypoint.x, G.waypoint.y) < 60) { toast(`📍 Arrived: ${G.waypoint.name}`); G.waypoint = null; }
}
let warnT = 0;
function needsCheck(dt) {
  const S = G.stats;
  warnT -= dt;
  if (warnT <= 0) {
    if (S.hunger < 15) { toast('🍽️ You are very hungry. Find food!', 'warn'); warnT = 25; }
    else if (S.energy < 12) { toast('😴 You are exhausted. Sleep in your hall or grab coffee.', 'warn'); warnT = 25; }
    else if (S.stress > 85) { toast('😣 Stress is very high. Relax: hang out, exercise, or visit Natembea.', 'warn'); warnT = 30; }
  }
  if ((S.hunger <= 0 || S.energy <= 0) && !G.busy) faint();
}
async function faint() {
  G.busy = true;
  await fade('💫 Everything goes dark…', 2000);
  const inAccra = G.player.y > 3600;
  advanceTime(180, { sleep: true });
  G.stats.energy = 45; G.stats.hunger = Math.max(G.stats.hunger, 40); addStat('stress', 10);
  if (inAccra) { let best = null, bd = 1e9; for (const s of Object.values(W.stations)) { const p = W.placeById(s.place); const d = U.dist(p.x, p.y, G.player.x, G.player.y); if (d < bd) { bd = d; best = p; } } setPlayerPos(best.x, best.y + 30); await say(null, 'You collapsed from exhaustion. A kind market woman helped you to a bench and gave you water. Take care of yourself!'); }
  else { setPlayerPos(W.P.natembea.x, W.P.natembea.y + 20); await say('nurse', 'You fainted and some students brought you to Natembea. You must eat and sleep properly! Your health comes first.'); }
  G.busy = false;
}

// ------------------------------------------------------------ MAIN LOOP
let last = performance.now();
function frame(now) {
  const dt = U.clamp((now - last) / 1000, 0, 0.05); last = now;
  if (G.paused) { render(0); requestAnimationFrame(frame); return; }
  gameT += dt;
  if (G.mode === 'play') {
    if (!G.modal && !G.busy) {
      updatePlayer(dt);
      G.time += dt * TIME_SCALE;
      tickNeeds(dt * TIME_SCALE);
      dailyCheck(); checkClasses(); classReminders();
      needsCheck(dt);
      storyAuto();
    }
    updateNPCs(dt); updateCars(dt); updateActors(dt);
    if (window.FX) FX.update(dt);
    findNear();
    updateHUD();
    if (Math.floor(gameT * 10) % 2 === 0) drawMinimap();
  } else if (G.mode === 'title' || G.mode === 'create') {
    updateNPCs(dt); updateCars(dt);
    if (G.mode === 'create') drawCreatorPreview();
  }
  render(dt);
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ BOOT
spawnNPCs();
spawnCars();
buildMiniCache();
// title camera: put "player" in campus centre so NPCs near it update
G.player.x = CX(400); G.player.y = CY(700);
window.__G = G; // for debugging
requestAnimationFrame(frame);
// dev shortcut: ?dev=1 starts instantly, &x=&y= teleports, &h= sets hour
(function dev() {
  const q = new URLSearchParams(location.search);
  // only on your own computer: the published game ignores ?dev so players can't skip the story
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!q.get('dev') || !local) return;
  G.look = defaultLook(q.get('g') || 'male'); G.gender = q.get('g') || 'male'; COMP = companions(G.gender);
  beginPlay(false);
  if (q.get('x')) setPlayerPos(+q.get('x'), +q.get('y'));
  if (q.get('h')) G.time = +q.get('h') * 60;
  if (q.get('z')) G.zoom = +q.get('z');
  if (q.get('map')) setTimeout(() => openMap(q.get('map')), 500);
  if (q.get('step')) G.story.i = +q.get('step');
})();

// ------------------------------------------------------------ PAUSE
// Esc (or the ⏸ button) freezes everything: the clock, people, traffic, effects and sound.
function pauseGame(auto) {
  if (G.paused || G.mode !== 'play' || miniGame) return;
  G.paused = true;
  for (const k in keys) keys[k] = false; // no stuck movement keys on resume
  openModal();
  $('pauseSub').textContent = `${DAYS[weekday()]} · ${clockStr()} · ${W.zoneAt(G.player.x, G.player.y).name}${auto ? ' (paused while you were away)' : ''}`;
  $('pause').classList.add('show');
  try { if (AC && AC.state === 'running') AC.suspend(); } catch (e) { }
}
function resumeGame() {
  if (!G.paused) return;
  $('pause').classList.remove('show');
  if ($('phone').classList.contains('show')) closePhone();
  if ($('help').classList.contains('show')) { $('help').classList.remove('show'); closeModal(); }
  G.paused = false;
  closeModal();
  last = performance.now();
  try { if (AC && AC.state === 'suspended') AC.resume(); } catch (e) { }
}
$('pResume').onclick = resumeGame;
$('pSave').onclick = () => { saveGame(); toast('💾 Game saved', 'good'); };
$('pSettings').onclick = () => { $('pause').classList.remove('show'); openPhone('settings'); };
$('pHelp').onclick = () => { $('pause').classList.remove('show'); $('help').classList.add('show'); openModal(); };
$('pQuit').onclick = () => { if (confirm('Quit to the title screen? Unsaved progress will be lost.')) location.reload(); };
$('pauseBtn').onclick = () => { if (G.paused) resumeGame(); else if (!G.modal && !G.busy) pauseGame(); };
// coming back from Settings or Help returns to the pause menu
new MutationObserver(() => {
  // only touch the class when it changes, or the observer would keep re-triggering itself
  if (G.paused && !$('pause').classList.contains('show') && !$('phone').classList.contains('show') && !$('help').classList.contains('show')) $('pause').classList.add('show');
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
// pause automatically when you switch tabs or minimise the window
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play' && !G.modal && !G.busy) pauseGame(true); });
setInterval(() => { const on = G.mode === 'play'; if (document.body.classList.contains('playing') !== on) document.body.classList.toggle('playing', on); }, 500);
