// ===== BUILDING INTERIORS =====
// Press E at a classroom building, the Warren Library, The Hive (banquet hall) or your own hall to walk inside.
// Inside, the starred spot (your seat, the counter, your bed, the front desk) opens the usual
// menu or story action. Walk out through the door at the bottom, or press E on it.
const ROOM_OFF = { x: -8000, y: -8000 }; // rooms live far outside the map so nothing outdoors is "near"
const WALL_H = 96;

function hasInterior(pl) {
  if (!pl) return false;
  if (pl.type === 'class' || pl.type === 'library') return true;
  if (pl.id === 'R1' || pl.id === 'R4' || pl.id === 'R5') return true;
  if (pl.type === 'hall' && pl.id === G.hall) return true;
  return false;
}
// opening hours: academic buildings and the library close at night
const BUILDING_HOURS = { class: [6, 22, 'Academic buildings'], library: [7, 23, 'The Warren Library'], R4: [7, 21, 'The cafeterias'], R5: [7, 21, 'The cafeterias'] };
const hoursOf = (pl) => pl && (BUILDING_HOURS[pl.id] || BUILDING_HOURS[pl.type]);
function buildingOpen(pl) { const h = hoursOf(pl); if (!h) return true; const hr = hourNow(); return hr >= h[0] && hr < h[1]; }
function storyTargetIs(id) { const s = STORY[G.story.i]; return s && targetId(s) === id; }

// ------------------------------------------------------------ ROOM BUILDERS
function buildRoom(pl) {
  if (pl.type === 'class') return buildClassroom(pl);
  if (pl.type === 'library') return buildLibrary(pl);
  if (pl.id === 'R1') return buildHive(pl);
  if (pl.id === 'R4' || pl.id === 'R5') return buildCafeteria(pl);
  return buildHallRoom(pl);
}
function person(x, y, look, dir, o = {}) { return Object.assign({ x, y, look, dir, walk: 0, talk: null }, o); }
function roomRng(pl) { return U.rng(pl.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + dayOf() * 101 + Math.floor(hourNow())); }

function buildClassroom(pl) {
  const r = roomRng(pl);
  const c = activeClassAt(pl.id);
  // the exam room is only set up while the exam hall is open (weekdays 08:00–18:00)
  const exam = storyTargetIs(pl.id) && /exam/i.test(objText(STORY[G.story.i])) && isWeekday() && hourNow() >= 8 && hourNow() <= 18;
  const full = !!c || exam;
  const room = { kind: 'class', pl, w: 820, h: 560, floor: 'tiles', title: pl.name, furn: [], people: [], spots: [] };
  const roomName = c ? COURSES[c.course].room : exam ? `${pl.name}, exam room` : `${pl.name}, lecture room`;
  room.sub = roomName;
  // whiteboard, screen and windows on the back wall
  room.wallDeco = [{ t: 'board', x: 250, w: 320, text: c ? COURSES[c.course].name : exam ? 'EXAM: NO TALKING' : 'Ashesi: Scholarship · Leadership · Citizenship' }, { t: 'window', x: 50, w: 140 }, { t: 'window', x: 630, w: 140 }];
  // lectern
  room.furn.push({ t: 'lectern', x: 600, y: 150, w: 50, h: 30, solid: true });
  // desks in rows: 4 rows × 4 desks
  const seats = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const x = 120 + col * 170, y = 230 + row * 75;
    room.furn.push({ t: 'desk', x, y, w: 110, h: 26, solid: true });
    seats.push([x + 30, y + 46], [x + 80, y + 46]);
  }
  // your seat: second row, near the aisle
  const mine = seats[10];
  seats.splice(10, 1);
  const lecturerKey = c ? COURSES[c.course].lecturer : exam ? 'drOwusu' : null;
  if (lecturerKey) room.people.push(person(470, 175, CAST[lecturerKey].look, 0, { key: lecturerKey, name: CAST[lecturerKey].name }));
  const n = full ? 24 : 3 + Math.floor(r() * 3);
  for (let i = 0; i < n && seats.length; i++) {
    const k = Math.floor(r() * seats.length), [x, y] = seats.splice(k, 1)[0];
    const look = randLook(r, 'student');
    room.people.push(person(x, y, look, 3, { seated: true, pool: full ? 'classmate' : 'studier' }));
  }
  room.spots.push({ x: mine[0], y: mine[1], label: c ? `Your seat: ${COURSES[c.course].short}` : exam ? 'Your exam seat' : (() => { const n = nextClass(); return n && COURSES[n.course].place === pl.id && dayOf(n.start) === dayOf() && n.start - G.time <= 150 ? `⏳ Wait for ${COURSES[n.course].short} (starts ${clockStr(n.start)})` : 'Take a seat'; })(), main: true });
  room.spots.push({ x: 410, y: 130, label: 'Read the whiteboard', act: () => say(null, c ? `${COURSES[c.course].name} in ${COURSES[c.course].room}, with ${CAST[COURSES[c.course].lecturer].name}. Class started at ${clockStr(c.start)}.` : (pl.b && pl.b.desc) || pl.name) });
  return room;
}
function buildLibrary(pl) {
  const r = roomRng(pl);
  const room = { kind: 'library', pl, w: 900, h: 600, floor: 'wood', title: 'Warren Library', sub: 'Quiet study, books and computers', furn: [], people: [], spots: [] };
  room.wallDeco = [{ t: 'window', x: 60, w: 160 }, { t: 'sign', x: 330, w: 240, text: 'WARREN LIBRARY · QUIET PLEASE' }, { t: 'window', x: 680, w: 160 }];
  room.furn.push({ t: 'counter', x: 330, y: 140, w: 240, h: 34, solid: true, col: '#7d4a37' });
  room.people.push(person(450, 128, CAST.librarian.look, 0, { key: 'librarian', name: CAST.librarian.name }));
  for (let i = 0; i < 4; i++) room.furn.push({ t: 'shelf', x: 60 + (i % 2) * 640, y: 230 + Math.floor(i / 2) * 150, w: 160, h: 40, solid: true });
  const seats = [];
  for (let i = 0; i < 4; i++) { const x = 300 + (i % 2) * 180, y = 270 + Math.floor(i / 2) * 150; room.furn.push({ t: 'table', x, y, w: 120, h: 50, solid: true }); seats.push([x + 30, y - 6, 0], [x + 90, y - 6, 0], [x + 30, y + 84, 3], [x + 90, y + 84, 3]); }
  const n = 4 + Math.floor(r() * 6);
  for (let i = 0; i < n; i++) { const k = Math.floor(r() * seats.length), [x, y, d] = seats.splice(k, 1)[0]; room.people.push(person(x, y, randLook(r, 'student'), d, { seated: true, pool: 'studier', laptop: r() < 0.6 })); }
  room.furn.push({ t: 'plant', x: 860, y: 560, w: 20, h: 10 }, { t: 'plant', x: 40, y: 560, w: 20, h: 10 });
  room.spots.push({ x: 450, y: 196, label: 'Front desk: study, readings and books', main: true });
  return room;
}
function buildHive(pl) {
  // The Hive Banquet Hall: a stage, rows of seats, and whatever event is on right now
  const r = roomRng(pl);
  const ev = hiveEvent();
  const room = { kind: 'hive', pl, w: 1000, h: 620, floor: 'wood', title: 'The Hive Banquet Hall', sub: ev ? (ev.kind === 'church' ? 'Sunday church service (KCF)' : `Passport Event: ${ev.pe.title}`) : 'Meetings, Passport Events and talks', furn: [], people: [], spots: [] };
  room.wallDeco = [{ t: 'window', x: 40, w: 120 }, { t: 'board', x: 330, w: 340, text: ev ? (ev.kind === 'church' ? 'WELCOME TO SUNDAY SERVICE' : 'ASHESI PASSPORT EVENT') : 'THE HIVE · ASHESI UNIVERSITY' }, { t: 'window', x: 840, w: 120 }];
  room.furn.push({ t: 'rug', x: 300, y: 112, w: 400, h: 90, flat: true });
  room.furn.push({ t: 'lectern', x: 470, y: 130, w: 50, h: 30, solid: true });
  // speakers / choir on the stage
  if (ev && ev.kind === 'passport') { room.people.push(person(420, 170, randLook(r, 'lecturer'), 0, { seated: true, pool: 'speaker' })); room.people.push(person(580, 170, randLook(r, 'lecturer'), 0, { seated: true, pool: 'speaker' })); }
  if (ev && ev.kind === 'church') for (let k = 0; k < 6; k++) room.people.push(person(340 + k * 64, 150, randLook(r, 'student'), 3, { pool: 'choir' }));
  // rows of chairs facing the stage (benches drawn as long low tables)
  const seats = [];
  for (let row = 0; row < 4; row++) for (const side of [0, 1]) {
    const x = side ? 560 : 110, y = 270 + row * 80;
    room.furn.push({ t: 'desk', x, y, w: 330, h: 18, solid: true });
    for (let k = 0; k < 6; k++) seats.push([x + 30 + k * 55, y + 38, 0]);
  }
  const n = ev ? 34 : 4;
  for (let i = 0; i < n && seats.length; i++) { const k = Math.floor(r() * seats.length), [x, y, d] = seats.splice(k, 1)[0]; room.people.push(person(x, y, randLook(r, 'student'), d, { seated: true, pool: ev ? (ev.kind === 'church' ? 'church' : 'audience') : 'hiveidle' })); }
  room.spots.push({ x: 500, y: 236, label: ev ? ev.label.replace(/^\S+\s/, '') : 'The Hive: events and seating', main: true });
  room.spots.push({ x: 940, y: 250, label: 'Notice board', act: () => say(null, U.pick(Math.random, [`📌 Passport Events: about 3 a month, Thu/Fri at 15:30 here in the Hive. Attendance is taken at the start. First-years need ${PASSPORT_REQUIRED}!`, '📌 KCF Sunday service: 08:00 in the Hive. Come as you are.', '📌 Hungry? Akorno (R4) and Hallmark Café (R5) are right next door.', '📌 Ashesi Debate Society: auditions in Jackson Hall, Wednesday 18:00.'])) });
  room.furn.push({ t: 'board', x: 960, y: 230, w: 14, h: 60 });
  return room;
}
// Akorno and Hallmark Café: a food counter with staff, a queue at mealtimes, tables and chairs
function buildCafeteria(pl) {
  const r = roomRng(pl), hm = pl.id === 'R5';
  const h = hourNow(), meal = (h >= 7 && h < 9.5) || (h >= 11.5 && h < 14.5) || (h >= 17.5 && h < 20.5);
  const room = { kind: 'cafe', pl, w: 940, h: 620, floor: hm ? 'tiles' : 'tiles2', title: hm ? 'Hallmark Café' : 'Akorno', sub: (hm ? 'Continental dishes and grill' : 'Local Ghanaian dishes') + (meal ? ' · busy at mealtime' : ''), furn: [], people: [], spots: [] };
  room.wallDeco = [{ t: 'window', x: 30, w: 110 }, { t: 'menu', x: 190, w: 560, text: hm ? 'HALLMARK CAFÉ · GRILL · PASTA · CREPES · SALADS · SMOOTHIES' : 'AKORNO · TODAY: JOLLOF · WAAKYE · BANKU & OKRO · RED-RED' }, { t: 'window', x: 800, w: 110 }];
  room.furn.push({ t: 'counter', x: 190, y: 130, w: 560, h: 40, solid: true, col: hm ? '#2c3e50' : '#c0392b', food: true });
  const staff = { skin: '#5a3a24', top: hm ? '#2c3e50' : '#ffffff', bottom: '#222222', bottomType: 'pants', hair: 'cap', hairColor: hm ? '#2c3e50' : '#ffffff' };
  for (let i = 0; i < 3; i++) room.people.push(person(290 + i * 180, 120, Object.assign({}, staff, { skin: U.pick(r, ['#4a2f1d', '#5a3a24', '#6b4429']), female: i !== 1 }), 0, { pool: hm ? 'hmServer' : 'akServer' }));
  // queue at the counter
  for (let i = 0, q = meal ? 5 : 1; i < q; i++) room.people.push(person(560 + i * 34, 215 + (i % 2) * 6, randLook(r, 'student'), 3, { pool: 'queue' }));
  // tables with chairs: long shared tables at Akorno, small café tables at Hallmark
  const seats = [];
  const addTable = (x, y, w, perSide) => {
    room.furn.push({ t: 'table', x, y, w, h: 44, solid: true, dishes: true });
    for (let k = 0; k < perSide; k++) {
      const cx = x + (w / perSide) * (k + 0.5);
      room.furn.push({ t: 'chair', x: cx - 12, y: y - 24, w: 24, h: 18, flat: true, back: 'up', col: hm ? '#34495e' : '#a04030' });
      room.furn.push({ t: 'chair', x: cx - 12, y: y + 52, w: 24, h: 18, flat: true, back: 'down', col: hm ? '#34495e' : '#a04030' });
      seats.push([cx, y - 6, 0], [cx, y + 72, 3]);
    }
  };
  if (hm) { for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) addTable(80 + col * 215, 290 + row * 110, 100, 2); }
  else { for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) addTable(70 + col * 290, 290 + row * 110, 180, 3); }
  const n = Math.round(seats.length * (meal ? 0.7 : 0.25));
  for (let i = 0; i < n && seats.length; i++) { const k = Math.floor(r() * seats.length), [x, y, d] = seats.splice(k, 1)[0]; room.people.push(person(x, y, randLook(r, i % 11 === 0 ? 'lecturer' : 'student'), d, { seated: true, pool: 'diner' })); }
  room.spots.push({ x: 470, y: 200, label: hm ? 'Order at the counter: Hallmark Café menu' : 'Order at the counter: Akorno menu', main: true });
  room.spots.push({ x: 900, y: 250, label: 'Notice board', act: () => say(null, U.pick(Math.random, ['📌 Passport Event this week in the Hive. Attendance is taken at the start!', hm ? '📌 Try Akorno next door for local dishes.' : '📌 Fancy pasta or crepes? Hallmark Café is next door.', '📌 Please return your tray. Thank you!', '📌 Lost: blue water bottle with an Ashesi sticker. Please return to the Porters’ Lodge.'])) });
  room.furn.push({ t: 'board', x: 920, y: 230, w: 14, h: 60 });
  return room;
}
function buildHallRoom(pl) {
  const room = { kind: 'hall', pl, w: 620, h: 470, floor: 'wood', title: `Your room, ${pl.name}`, sub: `Shared with ${COMP.roommate.name}`, furn: [], people: [], spots: [] };
  room.wallDeco = [{ t: 'window', x: 230, w: 160 }, { t: 'poster', x: 70, w: 70, col: '#7a1f2b' }, { t: 'poster', x: 480, w: 60, col: '#2980b9' }];
  room.furn.push({ t: 'bed', x: 30, y: 170, w: 90, h: 180, solid: true, col: '#7a1f2b' });
  room.furn.push({ t: 'bed', x: 500, y: 170, w: 90, h: 180, solid: true, col: '#2980b9' });
  room.furn.push({ t: 'desk', x: 170, y: 118, w: 110, h: 30, solid: true, laptop: true });
  room.furn.push({ t: 'desk', x: 340, y: 118, w: 110, h: 30, solid: true, books: true });
  room.furn.push({ t: 'wardrobe', x: 30, y: 410, w: 90, h: 34, solid: true });
  room.furn.push({ t: 'rug', x: 200, y: 240, w: 220, h: 120 });
  room.furn.push({ t: 'bucket', x: 470, y: 400, w: 24, h: 20 });
  const rm = COMP.roommate;
  if (hourNow() > 6 && hourNow() < 23.5) room.people.push(person(395, 178, rm.look, 3, { key: 'roommate', name: rm.name, seated: true, pool: 'roommate' }));
  else room.people.push(person(545, 230, rm.look, 0, { key: 'roommate', name: rm.name, asleep: true }));
  room.spots.push({ x: 150, y: 260, label: 'Your bed', main: true });
  room.spots.push({ x: 225, y: 178, label: 'Study at your desk (2h)', act: () => studySession('your room') });
  return room;
}

// ------------------------------------------------------------ ENTER / EXIT
// where should the player go in this room? { s: spot, text, strong }
function roomGuide(room) {
  const s = room.spots.find((q) => q.main); if (!s) return null;
  const story = storyTargetIs(room.pl.id);
  if (room.kind === 'class') {
    if (/Your seat|exam seat/.test(s.label)) return { s, text: '🪑 Your seat', strong: true };
    if (/Wait for/.test(s.label)) return { s, text: '🪑 Sit here and wait', strong: true };
    return story ? { s, text: '🪑 Take a seat', strong: true } : { s, text: '🪑 Seat', strong: false };
  }
  if (room.kind === 'cafe') return { s, text: '🍽️ Order here', strong: true };
  if (room.kind === 'hive') return /^The Hive/.test(s.label) ? { s, text: 'Seats', strong: story } : { s, text: '🎟️ Sit here', strong: true };
  if (room.kind === 'library') return { s, text: '📚 Study & borrow here', strong: true };
  if (room.kind === 'hall') return { s, text: '🛏️ Your bed', strong: story };
  if (room.kind === 'gym') {
    const open = hourNow() >= 6 && hourNow() < 21;
    const sp = G.flags.sports, club = sp && sp.clubs && sp.clubs.tabletennis && typeof currentSession === 'function' && currentSession('tabletennis');
    if (club && open) return { s, text: '🏓 Club practice: front desk', strong: true };
    return { s, text: open ? '🏋️ Front desk' : '🔒 Closed (opens 06:00)', strong: story && open };
  }
  // any other room: mark its main spot softly (strongly when it is the story goal)
  return { s, text: '★ ' + s.label.split(':')[0], strong: story };
}
// the other things you can use in a room (treadmill, yoga mat, notice board, desk…): a faint ring,
// and a small label when you are close. In the gym every station is always labelled.
function drawRoomSpots(room, lx, ly) {
  ctx.save();
  ctx.font = 'bold 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const sp of room.spots) {
    if (sp.main) continue;
    const d = U.dist(lx, ly, sp.x, sp.y);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 16, 6, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (room.kind !== 'gym' && d > 120) continue;
    const text = sp.label.split(':')[0].replace(/\s*\(.*\)$/, ''), tw = ctx.measureText(text).width + 10, ty = sp.y - 16;
    ctx.fillStyle = 'rgba(20,14,10,0.72)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sp.x - tw / 2, ty - 7, tw, 14, 7) : ctx.rect(sp.x - tw / 2, ty - 7, tw, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(text, sp.x, ty + 0.5);
  }
  ctx.restore();
}
function drawRoomGuide(gd, lx, ly, t) {
  const { s, text, strong } = gd, bob = Math.sin(t * 4) * 4, pulse = (t * 1.2) % 1;
  const near = U.dist(lx, ly, s.x, s.y) < 48;
  ctx.save();
  // glowing floor ring
  ctx.fillStyle = strong ? 'rgba(255,212,0,0.30)' : 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 24, 9, 0, 0, 7); ctx.fill();
  if (strong) { ctx.strokeStyle = `rgba(255,212,0,${0.9 - pulse * 0.9})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, 16 + pulse * 22, 6 + pulse * 8, 0, 0, 7); ctx.stroke(); }
  if (!strong && !near) { ctx.restore(); return; }
  // bobbing arrow pointing down at the spot
  ctx.fillStyle = strong ? '#ffd400' : '#fff'; ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(s.x, s.y - 40 + bob); ctx.lineTo(s.x - 11, s.y - 58 + bob); ctx.lineTo(s.x + 11, s.y - 58 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  // label pill
  ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width + 12, ty = s.y - 70 + bob;
  ctx.fillStyle = 'rgba(90,21,32,0.92)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(s.x - tw / 2, ty - 8, tw, 16, 8) : ctx.rect(s.x - tw / 2, ty - 8, tw, 16); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(text, s.x, ty + 0.5);
  // arrow beside the player pointing to the spot when it is not close
  const d = U.dist(lx, ly, s.x, s.y);
  if (strong && d > 70) {
    const a = Math.atan2(s.y - ly, s.x - lx), r = 30, ax = lx + Math.cos(a) * r, ay = ly - 14 + Math.sin(a) * r;
    ctx.translate(ax, ay); ctx.rotate(a); ctx.scale(1.6, 1.6); ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.75 + Math.sin(t * 6) * 0.25;
    ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -7); ctx.lineTo(-2, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
async function enterInterior(pl) {
  const room = buildRoom(pl);
  room.ret = { x: G.player.x, y: G.player.y, dir: G.player.dir };
  await fade(`🚪 ${room.title}`, 700);
  G.inside = room;
  ACTORS.length = 0;
  G.player.x = ROOM_OFF.x + room.w / 2; G.player.y = ROOM_OFF.y + room.h - 30; G.player.dir = 3;
  if (window.FX) FX.snapCamera();
  banner(room.title, room.sub);
  const gd = roomGuide(room);
  if (gd && gd.strong) setTimeout(() => { if (G.inside === room) toast(`Follow the yellow arrow to <b>${gd.text.replace(/^\S+\s/, '')}</b>, then press E there.`, 'obj'); }, 900);
}
async function exitInterior(quick) {
  const room = G.inside;
  if (!room) return;
  if (!quick) await fade('', 450);
  G.inside = null;
  ACTORS.length = 0;
  G.player.x = room.ret.x; G.player.y = room.ret.y + 6; G.player.dir = 0;
  if (window.FX) FX.snapCamera();
}

// ------------------------------------------------------------ HOOKS INTO THE GAME
const _io_updatePlayer = updatePlayer;
updatePlayer = function (dt) {
  const room = G.inside;
  if (!room) return _io_updatePlayer(dt);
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
  const spd = keys['shift'] ? 190 : 130;
  const lx = p.x - ROOM_OFF.x, ly = p.y - ROOM_OFF.y;
  const blocked = (x, y) => {
    if (x < 22 || x > room.w - 22 || y < WALL_H + 14) return true;
    const door = Math.abs(x - room.w / 2) < 46;
    if (y > room.h - 6 && !door) return true;
    for (const f of room.furn) if (f.solid && x > f.x - 6 && x < f.x + f.w + 6 && y > f.y - 2 && y < f.y + f.h + 8) return true;
    for (const n of room.people) if (Math.abs(n.x - x) < 10 && Math.abs(n.y - y) < 6) return true;
    return false;
  };
  const nx = lx + mx * spd * dt, ny = ly + my * spd * dt;
  if (!blocked(nx, ly)) p.x = ROOM_OFF.x + nx;
  if (!blocked(p.x - ROOM_OFF.x, ny)) p.y = ROOM_OFF.y + ny;
  p.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 1 : 2) : my < 0 ? 3 : 0;
  p.walk += dt * 10;
  if (p.y - ROOM_OFF.y > room.h + 4 && !G.busy) { G.busy = true; exitInterior().finally(() => { G.busy = false; }); }
};

const _io_findNear = findNear;
findNear = function () {
  const room = G.inside;
  if (!room) return _io_findNear();
  const lx = G.player.x - ROOM_OFF.x, ly = G.player.y - ROOM_OFF.y;
  let best = null, bd = 1e9;
  const story = storyTargetIs(room.pl.id);
  for (const s of room.spots) { const d = U.dist(lx, ly, s.x, s.y); if (d < 48 && d < bd) { bd = d; best = { kind: 'spot', o: s, star: s.main && story }; } }
  for (const n of room.people) { if (n.asleep) continue; const d = U.dist(lx, ly, n.x, n.y); if (d < 40 && d < bd - 6) { bd = d; best = { kind: 'rperson', o: n }; } }
  if (ly > room.h - 50 && Math.abs(lx - room.w / 2) < 60 && !best) best = { kind: 'door' };
  near = best;
  const pr = $('prompt');
  if (best && !G.modal) {
    pr.classList.add('show');
    if (best.kind === 'spot') pr.innerHTML = `<span class="key">E</span> ${best.o.label}${best.star ? ' <span class="starm">★ STORY</span>' : ''}`;
    else if (best.kind === 'door') pr.innerHTML = '<span class="key">E</span> Leave the building';
    else pr.innerHTML = `<span class="key">E</span> Talk${best.o.name ? ' to ' + best.o.name : ''}`;
  } else pr.classList.remove('show');
};

const ROOM_LINES = {
  classmate: ['Shh, the lecture is starting.', 'Did you do the reading? I skimmed it.', 'Can I borrow a pen? Mine just died.', 'This lecturer cold-calls. Stay awake!'],
  studier: ['Midterms are coming, I live here now.', 'The Wi-Fi in this room is the best on campus.', 'Group project meeting at 4. Ugh.', 'Want to study together later?'],
  diner: ['The food today is sweet, try it!', 'Akorno or Hallmark tomorrow? We always argue about this.', 'Sit with us! We are talking about the football final.', 'I came for food, stayed for gist.'],
  queue: ['This queue is long, but the red-red is worth it.', 'They say the kelewele finishes fast. Hurry!'],
  server: ['Next! What will you take today?', 'Jollof or waakye, my dear?', 'Fresh kelewele just came out.'],
  akServer: ['Next! Jollof, waakye or banku today?', 'The okro stew is fresh, my dear.', 'Take some shito with it!'],
  hmServer: ['Welcome to Hallmark! What can I get you?', 'The grilled chicken just came off the grill.', 'Crepes or a smoothie with that?'],
  speaker: ['Thank you for coming! Ask me anything.', 'When I sat where you are sitting, I had no idea what I wanted to build.', 'Ethics is not a class you pass. It is how you live.'],
  audience: ['This speaker is so inspiring.', 'I have a question for the Q&A. Should I ask it?', 'One more Passport Event and I have my five for the year!'],
  church: ['Good morning! Welcome to service.', 'The choir is on fire today!', 'After service we go to Akorno for brunch?'],
  choir: ['We practise every Friday evening. Join us!', 'Sing along, the words are on the screen!'],
  hiveidle: ['The Hive is quiet now. Check your phone for the next Passport Event.', 'I like to sit here between meetings.', 'Hungry? Akorno and Hallmark Café are just next door.'],
  roommate: ['Welcome back! How was your day?', 'Please, the fan is on 3, do not touch it.', 'I am cooking indomie later, you want some?', 'Mum called. She says you should eat well.'],
};
const _io_interact = interact;
interact = async function () {
  if (G.busy || !near) return;
  if (G.inside) {
    const room = G.inside;
    if (near.kind === 'door') { G.busy = true; try { await exitInterior(); } finally { G.busy = false; } return; }
    if (near.kind === 'rperson') {
      const n = near.o;
      G.busy = true;
      try {
        const lx = G.player.x - ROOM_OFF.x;
        if (!n.seated && !n.asleep) n.dir = lx < n.x ? 1 : 2;
        const lines = ROOM_LINES[n.pool] || ROOM_LINES.studier;
        if (n.key && (CAST[n.key] || n.key === 'roommate')) await say(n.key, n.key === 'roommate' ? U.pick(Math.random, lines) : U.pick(Math.random, ['Good to see you. Keep up with the readings.', 'Questions are always welcome. Come to office hours.', 'Ethics and excellence, always.']));
        else await say({ name: n.name || 'Student', role: room.title, look: n.look }, U.pick(Math.random, lines));
      } finally { G.busy = false; }
      return;
    }
    if (near.kind === 'spot') {
      const s = near.o;
      if (s.main) { near = { kind: 'place', o: room.pl }; return _io_interact(); }
      G.busy = true; try { await s.act(); } finally { G.busy = false; }
      return;
    }
    return;
  }
  if (near.kind === 'place' && hasInterior(near.o)) {
    if (!buildingOpen(near.o)) { const h = hoursOf(near.o), food = near.o.type === 'food'; G.busy = true; try { await say(null, food ? `🔒 ${near.o.name} is closed now. The cafeterias are open ${U.pad2(h[0])}:00–${U.pad2(h[1])}:00. The Grill (R2) and Bliss Lounge (R3) stay open later, or buy snacks in Berekuso.` : `🔒 ${near.o.name} is locked for the night. ${h[2]} ${h[2].startsWith('The') ? 'is' : 'are'} open ${U.pad2(h[0])}:00–${U.pad2(h[1])}:00. You can study in your hall room.`); } finally { G.busy = false; } return; }
    G.busy = true;
    try { await enterInterior(near.o); } finally { G.busy = false; }
    return;
  }
  return _io_interact();
};

// people who join a conversation inside stand next to you instead of walking in from the street
const _io_bringActor = bringActor;
bringActor = function (k, p) {
  const room = G.inside;
  if (!room) return _io_bringActor(k, p);
  if (!k || k === 'me' || !p || !p.look || p.role === 'On the phone') return;
  let n = room.people.find((q) => (typeof k === 'string' && q.key === k) || q.look === p.look);
  if (!n) {
    const lx = G.player.x - ROOM_OFF.x, ly = G.player.y - ROOM_OFF.y;
    const side = lx > room.w / 2 ? -1 : 1;
    n = person(U.clamp(lx + side * 46, 40, room.w - 40), U.clamp(ly, WALL_H + 30, room.h - 30), p.look, side > 0 ? 1 : 2, { key: typeof k === 'string' ? k : p.name, name: p.name, guest: true });
    room.people.push(n);
  }
  G.speaker = { ent: { x: ROOM_OFF.x + n.x, y: ROOM_OFF.y + n.y - (n.seated ? 0 : 0) }, name: p.name };
};
// orientation crowd only exists outdoors
const _io_orientationCrowd = orientationCrowd;
orientationCrowd = function () { if (G.inside) exitInterior(true); return _io_orientationCrowd(); };

// teleports (taxis, trotros, fainting, loading) always put you back outdoors first
const _io_setPlayerPos = setPlayerPos;
setPlayerPos = function (x, y) { if (G.inside) { G.inside = null; ACTORS.length = 0; } _io_setPlayerPos(x, y); if (window.FX) FX.snapCamera(); };
const _io_save = saveGame;
saveGame = function (silent) {
  const room = G.inside;
  if (!room) return _io_save(silent);
  const px = G.player.x, py = G.player.y;
  G.player.x = room.ret.x; G.player.y = room.ret.y + 6;
  try { _io_save(silent); } finally { G.player.x = px; G.player.y = py; }
};
const _io_minimap = drawMinimap;
drawMinimap = function () {
  if (!G.inside) return _io_minimap();
  const px = G.player.x, py = G.player.y;
  G.player.x = G.inside.ret.x; G.player.y = G.inside.ret.y;
  try { _io_minimap(); } finally { G.player.x = px; G.player.y = py; }
};
const _io_hud = updateHUD;
updateHUD = function () {
  if (!G.inside) return _io_hud();
  const px = G.player.x, py = G.player.y;
  G.player.x = G.inside.ret.x; G.player.y = G.inside.ret.y;
  try { _io_hud(); } finally { G.player.x = px; G.player.y = py; }
  setT('hZone', G.inside.title);
  if (storyTargetIs(G.inside.pl.id)) setT('objDist', '★ Press E at the starred spot');
};

// ------------------------------------------------------------ DRAWING
const _io_render = render;
render = function (dt) {
  if (!G.inside || G.mode !== 'play') return _io_render(dt);
  const room = G.inside, t = gameT;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1b1410'; ctx.fillRect(0, 0, VW, VH);
  const z = U.clamp(Math.min(VW / (room.w + 80), VH / (room.h + 150)), 1.6, 2.2);
  const cam = window.FX ? FX.cam : { x: G.player.x, y: G.player.y };
  // centre the room, but follow the player if the room is bigger than the screen
  const vw = VW / z, vh = VH / z;
  const cx = room.w + 80 < vw ? room.w / 2 : U.clamp(cam.x - ROOM_OFF.x, vw / 2 - 40, room.w - vw / 2 + 40);
  const cy = room.h + 150 < vh ? room.h / 2 + 10 : U.clamp(cam.y - ROOM_OFF.y, vh / 2 - 60, room.h - vh / 2 + 60);
  ctx.setTransform(DPR * z, 0, 0, DPR * z, (VW / 2 - cx * z) * DPR, (VH / 2 - cy * z) * DPR);
  drawRoomShell(room, t);
  const list = [];
  for (const f of room.furn) list.push({ y: f.flat ? -1 : f.y + f.h, f: () => drawFurniture(f, room, t), flat: f.t === 'rug' });
  for (const n of room.people) list.push({ y: n.y + (n.seated ? 2 : 0), f: () => drawRoomPerson(n, t) });
  for (const a of ACTORS) list.push({ y: a.y - ROOM_OFF.y, f: () => ART.drawPerson(ctx, a.x - ROOM_OFF.x, a.y - ROOM_OFF.y, a.look, a.dir, a.walk, { moving: a.moving }) });
  const lx = G.player.x - ROOM_OFF.x, ly = G.player.y - ROOM_OFF.y;
  list.push({ y: ly, f: () => ART.drawPerson(ctx, lx, ly, G.look, G.player.dir, G.player.walk, { moving: G.player.moving }) });
  list.sort((a, b) => (a.flat ? -1e9 : a.y) - (b.flat ? -1e9 : b.y));
  for (const d of list) d.f();
  // story star over the main spot
  // guide marker over where to go (your seat, the counter, the event seats…) plus an arrow beside you
  const gd = roomGuide(room);
  drawRoomSpots(room, lx, ly);
  if (gd) drawRoomGuide(gd, lx, ly, t);
  // ceiling fans (slow spinning blades with soft shadow)
  for (let k = 0; k < Math.max(1, Math.floor(room.w / 420)); k++) drawFan((room.w / (Math.max(1, Math.floor(room.w / 420)) + 1)) * (k + 1), WALL_H + (room.h - WALL_H) * 0.45, t * 6 + k);
  if (G.speaker && G.speaker.ent) { const e = G.speaker.ent; drawSpeakerTag({ x: e.x - ROOM_OFF.x, y: e.y - ROOM_OFF.y }, G.speaker.name, t); }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // when the place to go is off-screen, a labelled pointer at the screen edge shows the way
  if (gd && gd.strong) {
    const sx = VW / 2 + (gd.s.x - cx) * z, sy = VH / 2 + (gd.s.y - 40 - cy) * z, m = 70;
    if (sx < 10 || sx > VW - 10 || sy < 60 || sy > VH - 20) { // only when the marker really is out of view
      const px = U.clamp(sx, m + 40, VW - m - 40), py = U.clamp(sy, 165, VH - m - 40); // stay below the pop-ups at the top
      const a = Math.atan2(sy - py, sx - px), pulse = 0.8 + Math.sin(t * 5) * 0.2;
      ctx.save(); ctx.translate(px, py);
      ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(gd.text).width + 20;
      ctx.fillStyle = 'rgba(90,21,32,0.93)'; ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-tw / 2, -13, tw, 26, 13) : ctx.rect(-tw / 2, -13, tw, 26); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillText(gd.text, 0, 1);
      ctx.rotate(a); ctx.translate(Math.max(tw / 2, 13) * Math.abs(Math.cos(a)) + 13 * Math.abs(Math.sin(a)) + 10, 0); ctx.scale(pulse * 1.3, pulse * 1.3);
      ctx.fillStyle = '#ffd400'; ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -8); ctx.lineTo(-5, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  // warm indoor light at night, cool daylight by day
  const h = hourNow(), night = h < 6 || h > 18.6;
  ctx.fillStyle = night ? 'rgba(255,190,110,0.07)' : 'rgba(255,255,255,0.02)'; ctx.fillRect(0, 0, VW, VH);
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.7);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
};
function drawRoomShell(room, t) {
  const { w, h } = room;
  // floor
  if (room.floor === 'wood') { ctx.fillStyle = '#b9895a'; ctx.fillRect(0, WALL_H, w, h - WALL_H); ctx.fillStyle = 'rgba(90,50,20,0.18)'; for (let y = WALL_H; y < h; y += 18) { ctx.fillRect(0, y, w, 1.5); for (let x = ((y / 18) % 2) * 60; x < w; x += 120) ctx.fillRect(x, y, 1.5, 18); } }
  else if (room.floor === 'tiles2') { for (let y = WALL_H; y < h; y += 40) for (let x = 0; x < w; x += 40) { ctx.fillStyle = ((x + y) / 40) % 2 ? '#e8e0d0' : '#d8cdb8'; ctx.fillRect(x, y, 40, 40); } }
  else if (room.floor === 'gym') { ctx.fillStyle = '#3d4f63'; ctx.fillRect(0, WALL_H, w, h - WALL_H); ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = WALL_H; y < h; y += 60) for (let x = 0; x < w; x += 60) if (((x + y - WALL_H) / 60) % 2 === 0) ctx.fillRect(x, y, 60, 60); ctx.strokeStyle = 'rgba(241,196,15,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(30, WALL_H + 230, 440, 130); }
  else { ctx.fillStyle = '#ddd5c4'; ctx.fillRect(0, WALL_H, w, h - WALL_H); ctx.strokeStyle = 'rgba(120,100,80,0.18)'; ctx.lineWidth = 1; for (let x = 0; x < w; x += 44) { ctx.beginPath(); ctx.moveTo(x, WALL_H); ctx.lineTo(x, h); ctx.stroke(); } for (let y = WALL_H; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); } }
  // sunlight patches from the windows
  const hr = hourNow(), day = hr > 6.5 && hr < 18;
  if (day) for (const d of room.wallDeco) if (d.t === 'window') { ctx.fillStyle = 'rgba(255,240,190,0.22)'; ctx.beginPath(); ctx.moveTo(d.x, WALL_H); ctx.lineTo(d.x + d.w, WALL_H); ctx.lineTo(d.x + d.w + 60, WALL_H + 140); ctx.lineTo(d.x + 60, WALL_H + 140); ctx.closePath(); ctx.fill(); }
  // back wall: cream plaster above a stone dado, like Ashesi's buildings
  ctx.fillStyle = '#eadfc8'; ctx.fillRect(0, 0, w, WALL_H);
  ctx.fillStyle = '#b9a586'; ctx.fillRect(0, WALL_H - 26, w, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < w; x += 34) ctx.fillRect(x + ((x / 34) % 2) * 17, WALL_H - 26, 1.5, 26); ctx.fillRect(0, WALL_H - 13, w, 1.5);
  ctx.fillStyle = '#7a1f2b'; ctx.fillRect(0, WALL_H - 30, w, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, WALL_H, w, 6);
  for (const d of room.wallDeco) drawWallDeco(d, t);
  // side walls and front wall with the door
  ctx.fillStyle = '#5c3a2b'; ctx.fillRect(-14, 0, 14, h + 14); ctx.fillRect(w, 0, 14, h + 14);
  ctx.fillRect(-14, h, w / 2 - 46 + 14, 14); ctx.fillRect(w / 2 + 46, h, w / 2 - 46 + 14, 14);
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(w / 2 - 46, h - 4, 92, 18);
  ctx.fillStyle = '#8b5a2b'; ctx.fillRect(w / 2 - 34, h - 30, 68, 22);
  ctx.fillStyle = '#f4e6c4'; ctx.font = 'bold 11px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('EXIT ▼', w / 2, h - 15);
  // room title plate on the wall
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  const tw = ctx.measureText(room.title).width + 30;
  ctx.fillStyle = '#7a1f2b'; rr(ctx, w / 2 - tw / 2, 6, tw, 22, 4); ctx.fill(); ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText(room.title, w / 2, 22);
}
function drawWallDeco(d, t) {
  const hr = hourNow();
  if (d.t === 'window') {
    const sky = hr < 5.5 || hr > 19.2 ? '#14204a' : hr < 7 ? '#f0a868' : hr > 17.8 ? '#e8865a' : '#8fc4ea';
    ctx.fillStyle = '#3e3026'; ctx.fillRect(d.x - 4, 22, d.w + 8, 50);
    ctx.fillStyle = sky; ctx.fillRect(d.x, 26, d.w, 42);
    // the view: green hills and, at night, Accra's lights far below
    ctx.fillStyle = hr < 5.5 || hr > 19.2 ? '#1c2a1c' : '#6f9a5a'; ctx.beginPath(); ctx.moveTo(d.x, 68); for (let x = 0; x <= d.w; x += 10) ctx.lineTo(d.x + x, 56 + Math.sin((d.x + x) * 0.05) * 4); ctx.lineTo(d.x + d.w, 68); ctx.fill();
    if (hr < 5.5 || hr > 19.2) { ctx.fillStyle = '#ffd877'; for (let x = 6; x < d.w; x += 13) ctx.fillRect(d.x + x, 62 + (x % 3), 2, 2); }
    ctx.fillStyle = 'rgba(79,133,128,0.35)'; ctx.fillRect(d.x, 26, d.w, 42);
    ctx.fillStyle = '#3e3026'; ctx.fillRect(d.x + d.w / 2 - 1.5, 26, 3, 42); ctx.fillRect(d.x, 45, d.w, 2);
  } else if (d.t === 'board') {
    ctx.fillStyle = '#9aa0a6'; ctx.fillRect(d.x - 5, 14, d.w + 10, 62); ctx.fillStyle = '#fbfbf7'; ctx.fillRect(d.x, 18, d.w, 54);
    ctx.fillStyle = '#1f4f8a'; ctx.font = 'bold 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d.text, d.x + d.w / 2, 38, d.w - 16);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(d.x + 30, 50); ctx.lineTo(d.x + d.w - 30, 50); ctx.stroke();
    ctx.fillStyle = '#555'; ctx.font = '10px "Segoe UI", sans-serif'; ctx.fillText('y = mx + c   ·   Ethics · Teamwork', d.x + d.w / 2, 64, d.w - 16);
  } else if (d.t === 'menu') {
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(d.x, 16, d.w, 36); ctx.fillStyle = '#ffd36b'; ctx.font = 'bold 13px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d.text, d.x + d.w / 2, 39, d.w - 20);
  } else if (d.t === 'sign') {
    ctx.fillStyle = '#7a1f2b'; ctx.fillRect(d.x, 34, d.w, 26); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d.text, d.x + d.w / 2, 52, d.w - 10);
  } else if (d.t === 'mirror') {
    ctx.fillStyle = '#6b7a86'; ctx.fillRect(d.x - 3, 15, d.w + 6, 60); ctx.fillStyle = '#a9c0d1'; ctx.fillRect(d.x, 18, d.w, 54); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(d.x + 20, 18); ctx.lineTo(d.x + 60, 18); ctx.lineTo(d.x + 30, 72); ctx.lineTo(d.x - 10 + 10, 72); ctx.fill();
  } else if (d.t === 'poster') {
    ctx.fillStyle = d.col; ctx.fillRect(d.x, 20, d.w, 44); ctx.fillStyle = '#fff'; ctx.fillRect(d.x + 6, 26, d.w - 12, 16); ctx.fillStyle = '#d9a441'; ctx.fillRect(d.x + 6, 48, d.w - 12, 4);
  }
}
function drawFurniture(f, room, t) {
  const { x, y, w, h } = f;
  const shadow = () => { ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x + 4, y + h - 2, w, 10); };
  switch (f.t) {
    case 'desk': case 'lectern': {
      shadow();
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(x + 4, y + h, 5, 14); ctx.fillRect(x + w - 9, y + h, 5, 14);
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, y + h - 6, w, 8);
      ctx.fillStyle = f.t === 'lectern' ? '#6b4a2a' : '#b07a48'; ctx.fillRect(x, y, w, h - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y, w, 3);
      if (f.laptop) { ctx.fillStyle = '#2c3e50'; ctx.fillRect(x + 20, y + 4, 34, 18); ctx.fillStyle = '#5fb3d6'; ctx.fillRect(x + 23, y + 6, 28, 12); }
      if (f.books) { ['#c0392b', '#27ae60', '#2980b9'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + 20 + i * 12, y + 5, 10, 16); }); }
      if (room.kind === 'class' && f.t === 'desk') { ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x + 20, y + 6, 16, 11); ctx.fillRect(x + 70, y + 6, 16, 11); }
      break;
    }
    case 'chair': {
      ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(x + 3, y + 3, w, h);
      ctx.fillStyle = f.col || '#8b5a2b'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x + 2, y + 2, w - 4, 3);
      ctx.fillStyle = U.shade(f.col || '#8b5a2b', -0.3); if (f.back === 'up') ctx.fillRect(x - 1, y - 5, w + 2, 6); else ctx.fillRect(x - 1, y + h - 1, w + 2, 6);
      break;
    }
    case 'table': {
      shadow();
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x + 8, y + h, 6, 10); ctx.fillRect(x + w - 14, y + h, 6, 10);
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, y + h - 6, w, 8);
      ctx.fillStyle = room.kind === 'cafe' ? (room.pl.id === 'R5' ? '#e8e2d6' : '#c98a52') : '#b07a48'; ctx.fillRect(x, y, w, h - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y, w, 3);
      if (f.dishes) { const r = U.rng(Math.floor(x + y)); for (let k = 0; k < 4; k++) { if (r() < 0.35) continue; const px = x + 25 + k * 40, py = y + 10 + (k % 2) * 14; if (px > x + w - 14) continue; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px, py, 11, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = U.pick(r, ['#d35400', '#8b4a1f', '#c0392b', '#e8c547']); ctx.beginPath(); ctx.ellipse(px, py - 1, 7, 3.5, 0, 0, 7); ctx.fill(); } }
      else { ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x + 14, y + 8, 18, 12); ctx.fillStyle = '#2c3e50'; ctx.fillRect(x + w - 40, y + 6, 26, 16); }
      break;
    }
    case 'counter': {
      shadow();
      ctx.fillStyle = U.shade(f.col || '#7d4a37', -0.25); ctx.fillRect(x, y + h - 16, w, 24);
      ctx.fillStyle = f.col || '#7d4a37'; ctx.fillRect(x, y, w, h - 14);
      ctx.fillStyle = '#d9cdb5'; ctx.fillRect(x, y, w, 8);
      if (f.food) { const foods = [['JOLLOF', '#d35400'], ['WAAKYE', '#6b3a2a'], ['RED-RED', '#c0392b'], ['FRIED RICE', '#e8c547'], ['KELEWELE', '#e67e22'], ['SALAD', '#27ae60']]; foods.forEach(([n, c], i) => { const px = x + 30 + i * ((w - 60) / 5); ctx.fillStyle = '#9aa0a6'; ctx.fillRect(px - 24, y + 2, 48, 18); ctx.fillStyle = c; ctx.fillRect(px - 21, y + 5, 42, 12); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(px - 21, y + 5, 42, 2); if (Math.sin(t * 2 + i) > 0.3) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(px - 6 + Math.sin(t * 3 + i) * 4, y - 6 - ((t * 10 + i * 7) % 14), 4, 0, 7); ctx.fill(); } ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n, px, y + 32); }); }
      else { ctx.fillStyle = '#2c3e50'; ctx.fillRect(x + 30, y + 4, 34, 16); ctx.fillStyle = '#5fb3d6'; ctx.fillRect(x + 33, y + 6, 28, 11); ctx.fillStyle = '#ecf0f1'; ctx.fillRect(x + w - 70, y + 6, 40, 10); }
      break;
    }
    case 'shelf': {
      shadow();
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(x, y - 60, w, h + 60);
      const r = U.rng(Math.floor(x * 3 + y));
      for (let row = 0; row < 4; row++) { const yy = y - 54 + row * 24; ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + 4, yy + 20, w - 8, 3); for (let bx = x + 6; bx < x + w - 10;) { const bw = 5 + r() * 6; ctx.fillStyle = U.pick(r, ['#c0392b', '#27ae60', '#2980b9', '#d9a441', '#8e44ad', '#ecf0f1', '#7a1f2b', '#16a085']); ctx.fillRect(bx, yy + 4 + r() * 3, bw, 16); bx += bw + 1; } }
      break;
    }
    case 'bed': {
      shadow();
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 4, y - 8, w + 8, 14);
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = '#ffffff'; rr(ctx, x + 12, y + 8, w - 24, 26, 6); ctx.fill();
      ctx.fillStyle = f.col; ctx.fillRect(x + 4, y + 50, w - 8, h - 54);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = y + 58; k < y + h - 8; k += 16) ctx.fillRect(x + 4, k, w - 8, 4);
      break;
    }
    case 'wardrobe': { shadow(); ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x, y - 50, w, h + 50); ctx.fillStyle = '#7d5a35'; ctx.fillRect(x + 4, y - 46, w / 2 - 6, h + 42); ctx.fillRect(x + w / 2 + 2, y - 46, w / 2 - 6, h + 42); ctx.fillStyle = '#d9a441'; ctx.fillRect(x + w / 2 - 5, y - 10, 3, 8); ctx.fillRect(x + w / 2 + 2, y - 10, 3, 8); break; }
    case 'rug': { ctx.fillStyle = '#c0392b'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#d9a441'; ctx.fillRect(x + 8, y + 8, w - 16, h - 16); ctx.fillStyle = '#1e7a3a'; ctx.fillRect(x + 16, y + 16, w - 32, h - 32); ctx.fillStyle = '#d9a441'; for (let k = x + 26; k < x + w - 26; k += 24) ctx.fillRect(k, y + h / 2 - 4, 12, 8); break; }
    case 'bucket': { ctx.fillStyle = '#2980b9'; ctx.beginPath(); ctx.ellipse(x + 12, y + 4, 12, 5, 0, 0, 7); ctx.fill(); ctx.fillRect(x, y + 4, 24, 16); ctx.fillStyle = '#5fb3d6'; ctx.beginPath(); ctx.ellipse(x + 12, y + 4, 9, 3.5, 0, 0, 7); ctx.fill(); break; }
    case 'plant': { ctx.fillStyle = '#b4553a'; ctx.fillRect(x - 10, y - 14, 20, 18); ctx.fillStyle = '#3f8a3a'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(x + Math.cos(k) * 9, y - 26 + Math.sin(k * 2) * 5, 9, 4, k, 0, 7); ctx.fill(); } break; }
    case 'board': { ctx.fillStyle = '#8b6a45'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x + 2, y + 6, w - 4, 10); ctx.fillStyle = '#f1c40f'; ctx.fillRect(x + 2, y + 22, w - 4, 10); ctx.fillStyle = '#5fb3d6'; ctx.fillRect(x + 2, y + 38, w - 4, 10); break; }
  }
}
function drawRoomPerson(n, t) {
  if (n.asleep) {
    // lying in bed under the sheet
    ctx.fillStyle = n.look.skin; ctx.beginPath(); ctx.arc(n.x, n.y - 40, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(n.x, n.y - 43, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('z', n.x + 12, n.y - 52 - Math.sin(t * 2) * 3); ctx.fillText('Z', n.x + 20, n.y - 64 - Math.sin(t * 2 + 1) * 3);
    return;
  }
  // small idle motions so the room feels alive
  const bob = n.seated ? Math.sin(t * 1.5 + n.x) * 0.6 : 0;
  ART.drawPerson(ctx, n.x, n.y + bob, n.look, n.dir, n.walk, { moving: false });
  if (n.laptop && n.dir === 3) { ctx.fillStyle = '#5fb3d6'; ctx.globalAlpha = 0.5 + Math.sin(t * 3 + n.x) * 0.1; ctx.fillRect(n.x - 6, n.y - 44, 12, 4); ctx.globalAlpha = 1; }
}
function drawFan(x, y, a) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate(a + (k * Math.PI * 2) / 3); ctx.beginPath(); ctx.ellipse(36, 18, 34, 8, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.translate(0, -80);
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate(a + (k * Math.PI * 2) / 3); ctx.fillStyle = 'rgba(245,240,230,0.85)'; ctx.beginPath(); ctx.ellipse(30, 0, 30, 6, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#d9cdb5'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
  ctx.restore();
}

// closing time: anyone still inside an academic building or the library is asked to leave
let closingWarned = null;
setInterval(() => {
  const room = G.inside;
  if (!room || G.mode !== 'play' || G.busy || G.modal || G.paused || buildingOpen(room.pl)) return;
  if (closingWarned === room) return;
  closingWarned = room;
  toast(room.pl.type === 'food' ? `🔒 ${room.pl.name} is closing. See you tomorrow!` : `🔒 ${room.pl.name} is closing for the night. Time to head home.`, 'warn');
  exitInterior();
}, 1000);
