// ===== GYM, SPORTS SPORT_CLUBS & MATCHES =====
// Free time? Hit the gym in the Sports Centre (walk inside), play pickup games, or join a club:
// football, basketball, volleyball, table tennis or athletics. Clubs practise at set times each
// week at their venue (practice starts when you turn up), and play inter-class league matches on
// Saturdays. Fitness now matters: fitter students tire more slowly and handle stress better.
// State lives in G.flags.sports so it is saved with the game.

const SPORT_CLUBS = {
  football: { name: 'Ashesi Football Club', short: 'Football', icon: '⚽', venue: 'field', days: [2, 4], from: 16.75, to: 18.75, captain: 'Kwabena Ofori', drill: ['Passing drills in triangles', 'Small-sided game, 5 vs 5', 'Shooting practice at both goals'], game: 'Penalty shootout', color: '#2f8f3f' },
  basketball: { name: 'Ashesi Basketball Club', short: 'Basketball', icon: '🏀', venue: 'S3a', days: [1, 3], from: 17, to: 19, captain: 'Malik Bello', drill: ['Lay-up lines', 'Pick-and-roll practice', 'Full-court scrimmage'], game: 'Free throws', color: '#d35400' },
  volleyball: { name: 'Ashesi Volleyball Club', short: 'Volleyball', icon: '🏐', venue: 'S3b', days: [2, 5], from: 17, to: 19, captain: 'Esinam Agbo', drill: ['Serving and receiving', 'Setting and spiking', 'Six-a-side match'], game: 'Serves', color: '#2980b9' },
  tabletennis: { name: 'Ashesi Table Tennis Club', short: 'Table tennis', icon: '🏓', venue: 'S2', days: [3, 6], from: 17, to: 19, captain: 'Chen Wei Mensah', drill: ['Forehand and backhand rallies', 'Serve practice', 'Club ladder matches'], game: 'Rally returns', color: '#c0392b' },
  athletics: { name: 'Ashesi Athletics Club', short: 'Athletics', icon: '🏃', venue: 'field', days: [1, 4], from: 6, to: 7.5, captain: 'Ruth Achieng', drill: ['400 m repeats on the track', 'Sprint starts', 'Long easy run around campus'], game: 'Sprint race', color: '#8e44ad' },
};
const OPPONENTS = ['Class of 2027', 'Class of 2028', 'Class of 2029', 'The Faculty & Staff team', 'Class of 2027 Engineers', 'The Business Bulls'];
// Real Ashesi campus league teams. Football: the Ashesi Premier League; basketball: the
// Ashesi Basketball Association (ABA) league. Players pick a team when they join.
const TEAMS = {
  football: { league: 'Ashesi Premier League', male: ['Red Army', 'Highlanders FC', 'Northside FC', 'Elite FC', 'Kasanoma', 'Legends United FC'], female: ['Highlite'] },
  basketball: { league: 'ABA League', male: ['Berekuso Warriors', 'Longshots', 'Hillblazers', 'Los Ashtros', 'AshKnights'], female: ['Celestial Storm', 'Rising Phoenix'] },
};
const teamList = (k) => TEAMS[k] && (TEAMS[k][G.gender === 'female' ? 'female' : 'male']);
function myTeam(k) { const m = SP$().clubs[k]; if (!m || !TEAMS[k]) return null; if (!m.team) m.team = teamList(k)[0]; return m.team; }
const sideName = (k) => myTeam(k) || 'Your class';
const leagueName = (k) => (TEAMS[k] ? TEAMS[k].league : 'Inter-class league');
function opponentFor(k, day) {
  const mine = myTeam(k), pool = mine ? teamList(k).filter((t) => t !== mine) : [];
  const list = pool.length ? pool : OPPONENTS;
  return list[(Math.floor(day / 7) + k.length) % list.length];
}
async function pickTeam(k) {
  const list = teamList(k);
  const ch = await choose({ name: SPORT_CLUBS[k].captain, role: `${leagueName(k)} rep`, look: captainLook(k) }, `${SPORT_CLUBS[k].icon} Which ${leagueName(k)} team do you want to play for?`, list);
  return list[Math.max(0, ch)];
}

function SP$() {
  if (!G.flags.sports) G.flags.sports = { clubs: {}, seen: {}, trophies: 0, wins: 0, losses: 0, lastDecay: dayOf(), history: [] };
  return G.flags.sports;
}
const hrStr = (h) => `${U.pad2(Math.floor(h))}:${h % 1 ? U.pad2(Math.round((h % 1) * 60)) : '00'}`;
const clubDays = (c) => c.days.map((d) => DAYS[d].slice(0, 3)).join(' & ');
function venueName(id) { const p = W.placeById(id); return p ? p.name : id; }

// ------------------------------------------------------------ FITNESS MATTERS
const _sp_tickNeeds = tickNeeds;
tickNeeds = function (min, o = {}) {
  const S = G.stats, e0 = S.energy, s0 = S.stress;
  _sp_tickNeeds(min, o);
  if (!o.sleep) {
    const fit = (S.fitness || 0) / 100;
    // fitter students lose energy more slowly and build up less stress
    if (S.energy < e0) S.energy = U.clamp(e0 - (e0 - S.energy) * (1 - fit * 0.35), 0, 100);
    if (S.stress > s0) S.stress = U.clamp(s0 + (S.stress - s0) * (1 - fit * 0.25), 0, 100);
  }
};
function exercise(min, eff, text) {
  return rest('', min, eff, text).then(() => {
    const sp = SP$(); sp.lastExercise = G.time;
    toast(`💪 Fitness ${Math.round(G.stats.fitness)}/100 · Stress ${Math.round(G.stats.stress)}`, 'good');
  });
}

// ------------------------------------------------------------ PLACE MENUS: gym, field, courts
const _sp_placeMenu = placeMenu;
placeMenu = async function (pl) {
  if (!['sports', 'field', 'court'].includes(pl.type)) return _sp_placeMenu(pl);
  const sp = SP$(), S = G.stats, h = hourNow();
  const items = [];
  const tired = () => { if (S.energy < 15) { toast('Too tired to train. Eat or sleep first.', 'warn'); return true; } return false; };
  const gymOpen = h >= 6 && h < 21;
  if (pl.type === 'sports') {
    items.push({ label: '🏃 Cardio: treadmill & bikes (1h)', sub: 'Big stress relief, builds stamina', disabled: !gymOpen, why: 'The gym is open 06:00–21:00.', act: () => !tired() && exercise(60, { energy: -12, stress: -22, fitness: 5 }, '🏃 Running on the treadmill, music in your ears…') });
    items.push({ label: '🏋️ Weights & strength (1h)', sub: 'Builds the most fitness', disabled: !gymOpen, why: 'The gym is open 06:00–21:00.', act: () => !tired() && exercise(60, { energy: -16, stress: -15, fitness: 7 }, '🏋️ Squats, push-ups and dumbbells…') });
    items.push({ label: '🧘 Stretching & yoga (45 min)', sub: 'Gentle: the best stress relief when you are tired', disabled: !gymOpen, why: 'The gym is open 06:00–21:00.', act: () => exercise(45, { energy: -4, stress: -26, fitness: 2 }, '🧘 Breathing slowly, stretching it all out…') });
    items.push({ label: '🏓 Casual table tennis (45 min)', sub: 'Play whoever is waiting at the table', act: () => !tired() && exercise(45, { energy: -8, stress: -15, social: 6, fitness: 3 }, '🏓 Ping… pong… ping… pong…') });
    items.push({ label: '🏅 Sports clubs: join, leave or check practice times', sub: `${Object.keys(sp.clubs).length ? 'You are in: ' + Object.keys(sp.clubs).map((k) => SPORT_CLUBS[k].short).join(', ') : 'You have not joined a club yet'}`, star: !Object.keys(sp.clubs).length, act: () => clubDesk() });
  } else {
    const isField = pl.type === 'field';
    if (isField) {
      items.push({ label: '⚽ Pickup football (1h)', act: () => !tired() && exercise(60, { energy: -15, stress: -18, social: 8, fitness: 5 }, '⚽ Playing football with whoever turned up…') });
      items.push({ label: '🏃 Run laps on the track (40 min)', sub: 'Quick fitness boost', act: () => !tired() && exercise(40, { energy: -12, stress: -16, fitness: 5 }, '🏃 Lap after lap around the track…') });
    } else {
      items.push({ label: '🏀 Pickup basketball (1h)', act: () => !tired() && exercise(60, { energy: -15, stress: -18, social: 8, fitness: 5 }, '🏀 Shooting hoops and running full court…') });
      items.push({ label: '🏐 Pickup volleyball (1h)', act: () => !tired() && exercise(60, { energy: -13, stress: -18, social: 9, fitness: 4 }, '🏐 Bump, set, spike!') });
    }
    // club sessions held here
    for (const [k, c] of Object.entries(SPORT_CLUBS)) if (c.venue === pl.id || (c.venue === 'S3a' && pl.id === 'S3b') || (c.venue === 'S3b' && pl.id === 'S3a')) {
      const s = currentSession(k);
      if (sp.clubs[k] && s) items.unshift({ label: `${c.icon} ${s.match ? 'Play the league match' : 'Join club practice'} now`, sub: s.match ? `vs ${s.opp}` : `${c.name}, until ${hrStr(c.to)}`, star: true, act: () => (s.match ? playMatch(k, s) : practice(k, s)) });
      else if (!sp.clubs[k]) items.push({ label: `${c.icon} Ask about the ${c.short} club`, sub: `Practice ${clubDays(c)} ${hrStr(c.from)}–${hrStr(c.to)}`, act: () => clubInfo(k) });
    }
  }
  const pick = await menu(`${pl.type === 'sports' ? '🏟️' : pl.type === 'field' ? '⚽' : '🏀'} ${pl.name}${pl.code ? ` <span class="code">${pl.code}</span>` : ''}`, pl.type === 'sports' ? 'Gym · table tennis · changing rooms · club office. Students train here in their free time.' : 'Free to use whenever there is no club session.', items);
  if (pick >= 0) await items[pick].act();
};
async function clubInfo(k) {
  const c = SPORT_CLUBS[k], sp = SP$();
  const n = Object.keys(sp.clubs).length;
  const ch = await choose({ name: c.captain, role: `Captain, ${c.name}`, look: captainLook(k) }, `${c.icon} We train ${clubDays(c)}, ${hrStr(c.from)}–${hrStr(c.to)} at the ${venueName(c.venue)}, and play ${TEAMS[k] ? leagueName(k) : 'inter-class league'} matches on Saturday mornings. Want to join?`, n >= 2 ? ['Maybe later (you are already in 2 clubs)'] : ['Yes, sign me up!', 'Maybe later']);
  if (n < 2 && ch === 0) await joinClub(k);
}
async function clubDesk() {
  const sp = SP$();
  const items = Object.entries(SPORT_CLUBS).map(([k, c]) => ({ label: `${c.icon} ${c.name}`, sub: `${clubDays(c)} ${hrStr(c.from)}–${hrStr(c.to)} · ${venueName(c.venue)}${sp.clubs[k] ? ` · Member · skill ${Math.round(sp.clubs[k].skill)}` : ''}`, right: sp.clubs[k] ? 'Leave' : 'Join', k }));
  const pick = await menu('🏅 Sports Clubs', 'You can be in up to two clubs. Practices clash with study time, so plan your week. Matches are on Saturday mornings.', items);
  if (pick < 0) return;
  const k = items[pick].k;
  if (sp.clubs[k]) { if ((await choose('coach', `Leave the ${SPORT_CLUBS[k].short} club?`, ['Yes, I need more time for school', 'No, stay'])) === 0) { delete sp.clubs[k]; toast(`You left the ${SPORT_CLUBS[k].name}.`); } }
  else if (Object.keys(sp.clubs).length >= 2) await say('coach', 'Two clubs is the limit. Your grades come first!');
  else { await say('coach', `${SPORT_CLUBS[k].name}! Good choice. Practice is ${clubDays(SPORT_CLUBS[k])}, ${hrStr(SPORT_CLUBS[k].from)} at the ${venueName(SPORT_CLUBS[k].venue)}. Don't be late.`); await joinClub(k); }
}
async function joinClub(k) {
  const sp = SP$(), c = SPORT_CLUBS[k];
  const team = TEAMS[k] ? await pickTeam(k) : null;
  sp.clubs[k] = { joined: dayOf(), skill: 10 + (G.stats.fitness || 0) / 5, att: 0, missed: 0, team };
  addStat('social', 6); sfx('good');
  toast(`${c.icon} You joined ${team ? team + ' (' + leagueName(k) + ')' : 'the ' + c.name}! Practice ${clubDays(c)} ${hrStr(c.from)}–${hrStr(c.to)}.`, 'good');
  message(c.captain, `Welcome to ${team ? team : 'the ' + c.short + ' family'}! ${c.icon} See you ${clubDays(c)} at ${hrStr(c.from)}, ${venueName(c.venue)}.`);
}
const CAPT_LOOKS = {};
function captainLook(k) { if (CAPT_LOOKS[k]) return CAPT_LOOKS[k]; const r = U.rng(k.length * 97 + k.charCodeAt(0)); const L = randLook(r, 'student'); L.top = SPORT_CLUBS[k].color; L.bottomType = 'shorts'; L.bottom = '#111111'; L.tee = false; L.bag = false; return (CAPT_LOOKS[k] = L); }

// ------------------------------------------------------------ SESSIONS: practice & Saturday matches
function sessionsOn(k, day) {
  const c = SPORT_CLUBS[k], out = [], wd = day % 7;
  if (c.days.includes(wd)) out.push({ key: `${k}-p-${day}`, from: day * 1440 + c.from * 60, to: day * 1440 + c.to * 60, match: false });
  if (wd === 6) out.push({ key: `${k}-m-${day}`, from: day * 1440 + 9.5 * 60, to: day * 1440 + 12 * 60, match: true, opp: opponentFor(k, day) });
  return out;
}
function currentSession(k) { return sessionsOn(k, dayOf()).find((s) => G.time >= s.from && G.time <= s.to && !SP$().seen[s.key]) || null; }
function nextSession(k) { for (let d = dayOf(); d < dayOf() + 8; d++) for (const s of sessionsOn(k, d)) if (s.to > G.time && !SP$().seen[s.key]) return s; return null; }
async function practice(k, s) {
  const c = SPORT_CLUBS[k], sp = SP$(), m = sp.clubs[k];
  sp.seen[s.key] = 'attended';
  const cap = { name: c.captain, role: `Captain, ${c.name}`, look: captainLook(k) };
  const late = G.time > s.from + 20;
  await say(cap, late ? `You're late! Warm up quickly, we're doing: ${U.pick(Math.random, c.drill).toLowerCase()}.` : `Alright team! Today: ${U.pick(Math.random, c.drill).toLowerCase()}. Let's go!`);
  const mins = Math.max(45, Math.round(s.to - Math.max(G.time, s.from)));
  await rest('', mins, { energy: -18, stress: -20, social: 8, fitness: 6 }, `${c.icon} ${c.short} practice…`);
  m.att++; m.skill = Math.min(100, m.skill + 5 + (G.stats.fitness || 0) / 40);
  sp.lastExercise = G.time;
  toast(`${c.icon} Practice done! ${c.short} skill ${Math.round(m.skill)}/100 · Fitness ${Math.round(G.stats.fitness)}`, 'good');
}
async function playMatch(k, s) {
  const c = SPORT_CLUBS[k], sp = SP$(), m = sp.clubs[k];
  sp.seen[s.key] = 'played';
  await fade(`${c.icon} ${leagueName(k)}<br><small>${sideName(k)} vs ${s.opp}</small>`, 1500);
  await say('coach', `Big game today against ${s.opp}. ${m.att < 2 ? 'You have barely trained, but we need you.' : 'You have trained hard. Trust it.'} Give everything!`);
  const score = await sportMinigame(k, m.skill);
  // the team result mixes your performance with your teammates' (and a bit of luck)
  const team = U.clamp(0.25 + score / 5 * 0.45 + m.skill / 400 + (Math.random() - 0.5) * 0.25, 0, 1);
  const win = team > 0.5;
  m.skill = Math.min(100, m.skill + 4);
  await rest('', 90, { energy: -20, stress: win ? -25 : -8, social: 12, fitness: 6 }, `${c.icon} The final whistle…`);
  if (win) { sp.wins++; addStat('rep', 6); sfx('good'); banner(`${c.short.toUpperCase()}: WIN!`, `${sideName(k)} beat ${s.opp}. You scored ${score}/5.`); }
  else { sp.losses++; addStat('rep', 1); toast(`${c.icon} Lost to ${s.opp}. You scored ${score}/5. Next time!`, 'warn'); }
  if (sp.wins > 0 && sp.wins % 3 === 0 && win) { sp.trophies++; message('Coach Amankwah', `🏆 Three league wins! ${myTeam(k) || 'Your ' + c.short + ' team'} takes the monthly trophy. Proud of you!`); }
  sp.history.unshift(`${c.icon} ${win ? 'W' : 'L'} vs ${s.opp} (${score}/5)`); sp.history.length = Math.min(sp.history.length, 8);
}

// generic skill minigame: stop the moving marker inside the green zone, 5 tries
function sportMinigame(k, skill) {
  const c = SPORT_CLUBS[k];
  if (k === 'football' && typeof penaltyGame === 'function') return penaltyGame();
  return new Promise((res) => {
    openModal();
    const el = $('mini'); el.classList.add('show');
    const cv = $('miniCanvas'), g = cv.getContext('2d');
    let tries = 0, hits = 0, t = 0, phase = 'aim', resultT = 0, result = '', last = performance.now(), pos = 0;
    const zone = U.clamp(0.1 + skill / 600 + (G.stats.fitness || 0) / 900, 0.1, 0.32);
    let center = 0.5;
    const loop = (now = performance.now()) => {
      if (!miniGame) return;
      const dt = U.clamp((now - last) / 1000, 0, 0.1); last = now; t += dt;
      const speed = 1.1 + tries * 0.18;
      if (phase === 'aim') pos = 0.5 + 0.5 * Math.sin(t * speed * Math.PI);
      g.fillStyle = '#16351f'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = c.color; g.fillRect(0, 0, cv.width, 54);
      g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center';
      g.fillText(`${c.icon} ${c.game}: ${tries < 5 ? `${tries + 1}/5` : 'done'} · scored ${hits}`, cv.width / 2, 36);
      // the bar
      const bx = 60, bw = cv.width - 120, by = 170;
      g.fillStyle = '#333'; g.fillRect(bx, by, bw, 34);
      g.fillStyle = '#2ecc71'; g.fillRect(bx + (center - zone / 2) * bw, by, zone * bw, 34);
      g.fillStyle = '#f1c40f'; g.fillRect(bx + (center - zone / 6) * bw, by, (zone / 3) * bw, 34);
      g.fillStyle = '#fff'; g.fillRect(bx + pos * bw - 3, by - 12, 6, 58);
      g.font = '16px sans-serif'; g.fillStyle = '#ddd';
      g.fillText('Press SPACE (or tap) when the white marker is in the green zone', cv.width / 2, 260);
      g.fillText(`Bigger zone with more ${c.short.toLowerCase()} skill and fitness`, cv.width / 2, 286);
      if (result) { g.font = 'bold 42px sans-serif'; g.fillStyle = result.startsWith('✔') ? '#2ecc71' : '#e74c3c'; g.fillText(result, cv.width / 2, 130); resultT -= dt; if (resultT <= 0) { result = ''; phase = 'aim'; tries++; center = 0.25 + Math.random() * 0.5; if (tries >= 5) { finish(); return; } } }
      requestAnimationFrame(loop);
    };
    const hit = () => {
      if (phase !== 'aim') return;
      phase = 'shown';
      const ok = Math.abs(pos - center) <= zone / 2;
      if (ok) { hits++; sfx('good'); } else sfx('bad');
      result = ok ? { basketball: '✔ SWISH!', volleyball: '✔ ACE!', tabletennis: '✔ WINNER!', athletics: '✔ GREAT PACE!' }[k] || '✔ YES!' : { basketball: '✘ Off the rim', volleyball: '✘ Into the net', tabletennis: '✘ Long!', athletics: '✘ Lost pace' }[k] || '✘ Miss';
      resultT = 1.0;
    };
    const finish = () => { miniGame = null; el.classList.remove('show'); closeModal(); res(hits); };
    miniGame = { onKey: (key) => { if (key === ' ' || key === 'e' || key === 'enter') hit(); } };
    cv.onclick = hit;
    requestAnimationFrame(loop);
  });
}

// ------------------------------------------------------------ AUTO-START, MISSED SESSIONS, REMINDERS, FITNESS DECAY
let spPromptKey = null;
function sportsUpdate() {
  if (G.mode !== 'play') return;
  const sp = SP$();
  // fitness slowly drops if you stop exercising (1 point per day after two lazy days)
  while (sp.lastDecay < dayOf()) { sp.lastDecay++; if (!sp.lastExercise || G.time - sp.lastExercise > 2 * 1440) G.stats.fitness = Math.max(5, (G.stats.fitness || 0) - 1); }
  for (const k of Object.keys(sp.clubs)) {
    const c = SPORT_CLUBS[k], m = sp.clubs[k];
    // reminders the evening before
    const ns = nextSession(k);
    if (ns && ns.from - G.time < 18 * 60 && ns.from - G.time > 0 && !sp.seen['r-' + ns.key]) { sp.seen['r-' + ns.key] = 1; message(c.captain, ns.match ? `${c.icon} Match tomorrow vs ${ns.opp}, ${hrStr(9.5)} at the ${venueName(c.venue)}. Be there!` : `${c.icon} Practice ${DAYS[weekday(ns.from)]} ${clockStr(ns.from)} at the ${venueName(c.venue)}.`); }
    // sessions that ended without you
    for (let d = Math.max(m.joined, dayOf() - 1); d <= dayOf(); d++) for (const s of sessionsOn(k, d)) {
      if (G.time > s.to && !sp.seen[s.key] && s.from > m.joined * 1440) {
        sp.seen[s.key] = 'missed'; m.missed++;
        if (s.match) { addStat('rep', -3); message(c.captain, `We played ${s.opp} without you today 😔`); }
        else if (m.missed % 2 === 0) message('Coach Amankwah', `You've missed ${m.missed} ${c.short} sessions. Everything okay? Balance is hard, but let the team know.`);
      }
    }
  }
}
function sportsHere() {
  const sp = G.flags.sports;
  if (!sp || G.inside) return null;
  for (const k of Object.keys(sp.clubs)) {
    const s = currentSession(k);
    if (!s || spPromptKey === s.key) continue;
    const venues = SPORT_CLUBS[k].venue.startsWith('S3') ? ['S3a', 'S3b'] : [SPORT_CLUBS[k].venue];
    for (const v of venues) { const p = W.placeById(v); if (p && U.dist(G.player.x, G.player.y, p.x, p.y) < 130) return { k, s }; }
  }
  return null;
}
async function offerSession(k, s) {
  spPromptKey = s.key;
  G.busy = true;
  try {
    const c = SPORT_CLUBS[k];
    const ch = await choose({ name: c.captain, role: `Captain, ${c.name}`, look: captainLook(k) }, s.match ? `${c.icon} You made it! We're about to play ${s.opp}. You in?` : `${c.icon} Hey, practice is on! Joining us?`, s.match ? ['Let\'s play!', 'Not today'] : ['Yes, let\'s train', 'Not today, I have work']);
    if (ch === 0) { if (s.match) await playMatch(k, s); else await practice(k, s); }
  } finally { G.busy = false; }
}
const _sp_storyAuto = storyAuto;
storyAuto = async function () {
  sportsUpdate();
  if (!G.busy && !G.modal) { const h = sportsHere(); if (h) return offerSession(h.k, h.s); }
  return _sp_storyAuto();
};

// ------------------------------------------------------------ WALK-IN GYM (Sports Centre interior)
const _sp_hasInterior = hasInterior;
hasInterior = function (pl) { return (pl && pl.id === 'S2') || _sp_hasInterior(pl); };
const _sp_buildRoom = buildRoom;
buildRoom = function (pl) {
  if (pl.id !== 'S2') return _sp_buildRoom(pl);
  const r = U.rng(dayOf() * 13 + Math.floor(hourNow()));
  const busy = hourNow() >= 16 && hourNow() < 20 ? 1 : hourNow() >= 6 && hourNow() < 9 ? 0.7 : 0.35;
  const room = { kind: 'gym', pl, w: 940, h: 600, floor: 'gym', title: 'Sports Centre Gym', sub: hourNow() >= 6 && hourNow() < 21 ? 'Open 06:00–21:00' : 'Closed now: come back from 06:00', furn: [], people: [], spots: [] };
  room.wallDeco = [{ t: 'window', x: 40, w: 140 }, { t: 'sign', x: 300, w: 340, text: 'ASHESI SPORTS CENTRE · STRONGER TOGETHER' }, { t: 'mirror', x: 680, w: 220 }];
  for (let i = 0; i < 4; i++) room.furn.push({ t: 'treadmill', x: 60 + i * 110, y: 150, w: 80, h: 70, solid: true });
  room.furn.push({ t: 'rack', x: 700, y: 140, w: 200, h: 30, solid: true });
  room.furn.push({ t: 'bench', x: 700, y: 260, w: 90, h: 30, solid: true }, { t: 'bench', x: 820, y: 260, w: 90, h: 30, solid: true });
  for (let i = 0; i < 3; i++) room.furn.push({ t: 'mat', x: 80 + i * 120, y: 380, w: 90, h: 46 });
  room.furn.push({ t: 'pingpong', x: 560, y: 420, w: 160, h: 80, solid: true });
  room.furn.push({ t: 'counter', x: 840, y: 470, w: 80, h: 34, solid: true, col: '#1f6fb5' });
  // people working out
  const pick = (n) => { for (let i = 0; i < n; i++) { const L = randLook(r, 'student'); L.top = U.pick(r, ['#1f6fb5', '#111111', '#c0392b', '#ecf0f1', '#27ae60']); L.bottomType = 'shorts'; L.bottom = '#222222'; L.bag = false; L.tee = r() < 0.3; return L; } };
  for (let i = 0; i < 4; i++) if (r() < busy) room.people.push(person(100 + i * 110, 200, pick(1), 3, { anim: 'run', pool: 'gym' }));
  if (r() < busy) room.people.push(person(745, 255, pick(1), 0, { anim: 'lift', pool: 'gym' }));
  if (r() < busy) room.people.push(person(865, 255, pick(1), 0, { anim: 'lift', pool: 'gym' }));
  for (let i = 0; i < 3; i++) if (r() < busy * 0.7) room.people.push(person(125 + i * 120, 420, pick(1), 0, { anim: 'stretch', pool: 'gym' }));
  if (r() < busy) { room.people.push(person(545, 462, pick(1), 2, { anim: 'pong', pool: 'gym' })); room.people.push(person(735, 462, pick(1), 1, { anim: 'pong', pool: 'gym' })); }
  room.people.push(person(880, 460, CAST.coach.look, 0, { key: 'coach', name: CAST.coach.name, pool: 'coachp' }));
  room.spots.push({ x: 880, y: 520, label: 'Front desk: gym, table tennis & sports clubs', main: true });
  room.spots.push({ x: 210, y: 245, label: 'Treadmill: cardio (1h)', act: () => placeMenuDirect('cardio') });
  room.spots.push({ x: 800, y: 315, label: 'Weights bench: strength (1h)', act: () => placeMenuDirect('weights') });
  room.spots.push({ x: 245, y: 445, label: 'Yoga mat: stretch (45 min)', act: () => placeMenuDirect('yoga') });
  room.spots.push({ x: 640, y: 525, label: 'Table tennis (45 min)', act: () => placeMenuDirect('pong') });
  return room;
};
async function placeMenuDirect(kind) {
  const h = hourNow();
  if (h < 6 || h >= 21) return say('coach', 'The gym is closed now. Open 06:00 to 21:00.');
  if (G.stats.energy < (kind === 'yoga' ? 5 : 15)) return toast('Too tired to train. Eat or sleep first.', 'warn');
  if (kind === 'cardio') return exercise(60, { energy: -12, stress: -22, fitness: 5 }, '🏃 Running on the treadmill, music in your ears…');
  if (kind === 'weights') return exercise(60, { energy: -16, stress: -15, fitness: 7 }, '🏋️ Squats, bench press and dumbbells…');
  if (kind === 'yoga') return exercise(45, { energy: -4, stress: -26, fitness: 2 }, '🧘 Breathing slowly, stretching it all out…');
  return exercise(45, { energy: -8, stress: -15, social: 6, fitness: 3 }, '🏓 Ping… pong… ping… pong…');
}
if (typeof ROOM_LINES !== 'undefined') {
  ROOM_LINES.gym = ['One more set! Then I go and eat.', 'The gym is the only place my stress goes away.', 'Midsems are coming, so I run every morning to stay sane.', 'Spot me? Thanks!', 'You should join the club, we need people.'];
  ROOM_LINES.coachp = ['Healthy body, healthy mind. Even 30 minutes helps.', 'Which club will you join? We have football, basketball, volleyball, table tennis and athletics.', 'Balance, my friend. Train, study, rest.'];
}
// draw the gym furniture and animate people exercising
const _sp_drawFurniture = drawFurniture;
drawFurniture = function (f, room, t) {
  const { x, y, w, h } = f;
  const sh = () => { ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x + 4, y + h - 2, w, 10); };
  switch (f.t) {
    case 'treadmill': sh(); ctx.fillStyle = '#333'; ctx.fillRect(x, y + 10, w, h - 10); ctx.fillStyle = '#555'; for (let k = 0; k < 6; k++) ctx.fillRect(x + 6, y + 16 + ((k * 10 + t * 60) % 50), w - 12, 3); ctx.fillStyle = '#222'; ctx.fillRect(x + 6, y - 20, 6, 32); ctx.fillRect(x + w - 12, y - 20, 6, 32); ctx.fillStyle = '#1f6fb5'; ctx.fillRect(x + 10, y - 26, w - 20, 14); ctx.fillStyle = '#7fd3ff'; ctx.fillRect(x + w / 2 - 10, y - 23, 20, 8); return;
    case 'rack': sh(); ctx.fillStyle = '#444'; ctx.fillRect(x, y, w, h); for (let k = 0; k < 8; k++) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + 14 + k * 24, y + 10, 7 + (k % 3), 0, 7); ctx.fill(); } return;
    case 'bench': sh(); ctx.fillStyle = '#222'; ctx.fillRect(x, y + 8, w, 14); ctx.fillStyle = '#c0392b'; ctx.fillRect(x + 4, y + 6, w - 8, 10); ctx.fillStyle = '#888'; ctx.fillRect(x - 10, y - 14, w + 20, 4); ctx.fillStyle = '#111'; ctx.fillRect(x - 16, y - 22, 8, 20); ctx.fillRect(x + w + 8, y - 22, 8, 20); return;
    case 'mat': ctx.fillStyle = ['#8e44ad', '#16a085', '#e67e22'][Math.floor(x / 120) % 3]; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x, y, w, 4); return;
    case 'pingpong': sh(); ctx.fillStyle = '#5a3a22'; ctx.fillRect(x + 8, y + h, 6, 10); ctx.fillRect(x + w - 14, y + h, 6, 10); ctx.fillStyle = '#1f4f8a'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4); ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke(); ctx.fillStyle = '#ddd'; ctx.fillRect(x + w / 2 - 1.5, y - 8, 3, h + 8); const bx = x + w / 2 + Math.sin(t * 5) * (w / 2 - 10), by = y + h / 2 - 12 - Math.abs(Math.cos(t * 5)) * 16; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 3, 0, 7); ctx.fill(); return;
  }
  return _sp_drawFurniture(f, room, t);
};
const _sp_drawRoomPerson = drawRoomPerson;
drawRoomPerson = function (n, t) {
  if (n.anim === 'run') { ART.drawPerson(ctx, n.x, n.y, n.look, n.dir, t * 14 + n.x, { moving: true }); return; }
  if (n.anim === 'lift') { const up = Math.max(0, Math.sin(t * 2.5 + n.x)) * 10; ART.drawPerson(ctx, n.x, n.y, n.look, n.dir, 0, { moving: false }); ctx.fillStyle = '#111'; ctx.fillRect(n.x - 16, n.y - 40 - up, 32, 3); ctx.beginPath(); ctx.arc(n.x - 17, n.y - 38.5 - up, 5, 0, 7); ctx.arc(n.x + 17, n.y - 38.5 - up, 5, 0, 7); ctx.fill(); return; }
  if (n.anim === 'stretch') { ART.drawPerson(ctx, n.x, n.y + Math.sin(t * 1.2 + n.x) * 2, n.look, n.dir, 0, { moving: false }); return; }
  if (n.anim === 'pong') { ART.drawPerson(ctx, n.x, n.y, n.look, n.dir, Math.sin(t * 5) > 0 ? 1.5 : 0, { moving: true }); return; }
  return _sp_drawRoomPerson(n, t);
};
// ------------------------------------------------------------ SPORTS IN THE PLANNER (Phone → 📋 Tasks)
if (typeof workPlannerHTML === 'function') {
  const _sp_planner = workPlannerHTML;
  workPlannerHTML = function () {
    const sp = SP$();
    const clubs = Object.keys(sp.clubs);
    let html = `<h4>🏅 Sports & fitness</h4><div class="wks"><span>Fitness ${Math.round(G.stats.fitness || 0)}/100</span><span>League: ${sp.wins}W ${sp.losses}L · 🏆 ${sp.trophies}</span></div>`;
    if (!clubs.length) html += '<div class="wks"><span>Not in a club yet. Join one at the Sports Centre (S2): football, basketball, volleyball, table tennis or athletics.</span><button class="small" onclick="setWaypointCode(\'S2\');closePhone()">Go</button></div>';
    for (const k of clubs) {
      const c = SPORT_CLUBS[k], m = sp.clubs[k], ns = nextSession(k), now = currentSession(k);
      html += `<div class="wk" style="border-left-color:${c.color}"><div class="wkt">${c.icon} ${myTeam(k) ? myTeam(k) + ' · ' + leagueName(k) : c.name}</div><div class="wks"><span>${clubDays(c)} ${hrStr(c.from)}–${hrStr(c.to)} · ${venueName(c.venue)}</span><span>skill ${Math.round(m.skill)}</span></div><div class="wks"><span style="font-weight:700;color:${now ? '#d35400' : '#555'}">${now ? (now.match ? `MATCH NOW vs ${now.opp}!` : 'PRACTICE IS ON NOW!') : ns ? `Next: ${ns.match ? 'match vs ' + ns.opp : 'practice'}, ${DAYS[weekday(ns.from)].slice(0, 3)} ${clockStr(ns.from)}` : ''}</span><button class="small" onclick="setWaypointCode('${c.venue}');closePhone()">Go</button></div><div class="wks"><span>Attended ${m.att} · missed ${m.missed}</span></div></div>`;
    }
    if (sp.history.length) html += `<div class="wks"><span>${sp.history.slice(0, 4).join(' · ')}</span></div>`;
    return _sp_planner() + html;
  };
}
// help text
(function () { const help = document.querySelector('#help table'); if (help) help.insertAdjacentHTML('beforeend', '<tr><td>🏟️ S2</td><td>Sports Centre: walk in to use the gym, play table tennis, or join a sports club (practice and Saturday league matches)</td></tr>'); })();
