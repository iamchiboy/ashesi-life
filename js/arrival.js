// ===== MOVE-IN DAY: Mum and Dad drive you up from Accra =====
// The new-game opening. Three short shots of the drive (Accra traffic on Achimota Road, the climb up the
// Kwabenya–Berekuso road, the last stretch to the campus gate), a word with the security officer, then through
// the gate and along Ring Road to the Students Car Park in front of Sisulu Hall. Student volunteers run a
// freshers' check-in desk under a "Welcome to Ashesi University" banner while other families unload.
// You step out, your parents give you advice and say goodbye (your reply has a small lasting effect),
// they drive away, and a volunteer checks you in and sends you to the Porters' Lodge.
// "Skip intro" jumps straight to the end of the scene.

const ARR = { skip: false, car: null, active: false };
// the drop-off bay and the check-in desk (world coordinates)
const ARR_BAY = { x: CX(487), y: CY(912) };
const ARR_DESK = { x: CX(541), y: CY(916) };

function parentLooks() {
  const skin = G.look.skin;
  const hijab = G.look.hair === 'hijab';
  return {
    dad: { name: 'Dad', role: 'Your father', look: { skin, hair: hijab ? 'cap' : 'short', hairColor: hijab ? '#f4f4f4' : '#3b3b3b', top: '#f4f4f4', bottom: '#2c3e50', bottomType: 'pants' } },
    mum: { name: 'Mum', role: 'Your mother', look: { skin, female: true, hair: hijab ? 'hijab' : 'duku', hairColor: hijab ? '#2c3e50' : '#d35400', top: '#e67e22', bottom: '#d35400', bottomType: 'skirt' } },
  };
}
const volunteer = { name: 'Esi Owusu-Ansah', role: 'Student Volunteer, Class of 2028', look: { skin: '#6b4429', female: true, hair: 'puff', hairColor: '#111', top: '#7a1f2b', bottom: '#2b3a55', bottomType: 'pants', lanyard: true } };

// park a few cars in the Students Car Park permanently (they survive spawnCars)
function parkedCars() {
  const cols = ['#ecf0f1', '#2c3e50', '#7f8c8d', '#c0392b', '#1f5f8b', '#bdc3c7'];
  const out = [];
  [-68, -42, 46, 72, 98, 124].forEach((dx, k) => {
    const x = ARR_BAY.x + dx;
    out.push({ static: true, kind: 'car', x, y: CY(912), a: -Math.PI / 2, L: 40, wid: 19, color: cols[k % cols.length], spd: 0, honk: 0 });
  });
  return out;
}
const _arr_spawnCars = spawnCars;
spawnCars = function () { _arr_spawnCars(); CARS.push(...parkedCars()); };
CARS.push(...parkedCars());

// ------------------------------------------------------------ helpers
function arrCheck() { if (ARR.skip) throw new Error('skip'); }
async function arrWait(ms) { const end = performance.now() + ms; while (performance.now() < end) { arrCheck(); await wait(30); } }
async function arrSay(who, text) { arrCheck(); await say(who, text); arrCheck(); }
async function arrFade(text, ms) { arrCheck(); await fade(text, ms); arrCheck(); }
function carOn(car, pts, d, lane) {
  const p = U.polyAt(pts, d);
  car.x = p.x - Math.sin(p.a) * lane; car.y = p.y + Math.cos(p.a) * lane;
  return p.a;
}
// drive along a polyline (world points), easing in and out; the camera follows unless follow === false
async function drive(car, pts, speed, o = {}) {
  const len = U.polyLen(pts), end = o.to != null ? o.to : len;
  let d = o.from || 0, last = performance.now(), v = o.v0 != null ? o.v0 : speed * 0.4;
  car.a = carOn(car, pts, d, o.lane || 0);
  while (d < end) {
    if (o.follow !== false) arrCheck(); else if (ARR.skip) return;
    await wait(16);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    const target = o.stop === false ? speed : Math.min(speed, Math.max(40, (end - d) * 1.6));
    v += (target - v) * Math.min(1, dt * 2.5);
    d = Math.min(end, d + v * dt);
    const fade = o.laneOut ? U.clamp((end - d) / o.laneOut, 0, 1) : 1;
    const h = carOn(car, pts, d, (o.lane || 0) * fade);
    if (o.reverse && d < o.reverse) { /* reversing out: keep facing the same way */ continue; }
    let da = h - car.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    car.a += da * Math.min(1, dt * 7);
    if (o.follow !== false) { G.player.x = car.x; G.player.y = car.y; G.player.dir = Math.abs(Math.cos(car.a)) > Math.abs(Math.sin(car.a)) ? (Math.cos(car.a) < 0 ? 1 : 2) : Math.sin(car.a) < 0 ? 3 : 0; }
  }
}
function arrActor(key, look, x, y, o = {}) { const a = Object.assign({ key, look, x, y, tx: x, ty: y, dir: 0, walk: 0, ttl: 9999, leaving: false, arrival: true }, o); ACTORS.push(a); return a; }
// During the scene, dialogue never conjures up a second Mum, Dad or volunteer: it uses the person already
// standing there, or nobody (Dad talks to the officer from the driver's seat).
const _arr_bringActor = bringActor;
bringActor = function (k, p) {
  if (!ARR.active || typeof k === 'string') return _arr_bringActor(k, p); // cast members such as the gate officer
  const a = p && ACTORS.find((x) => x.arrival && x.who === p.name);
  if (a) { G.speaker = { ent: a, name: p.name }; a.faceX = G.player.x; a.faceY = G.player.y; }
};
function setupMoveInDay() {
  // banner over the car park, the check-in desk, volunteers, and other families unloading
  W.decor.push({ kind: 'banner', x: CX(500), y: CY(894) - 6, text: 'WELCOME TO ASHESI UNIVERSITY · CLASS OF 2030', temp: true });
  W.decor.push({ kind: 'welcomeDesk', x: ARR_DESK.x, y: ARR_DESK.y, temp: true });
  W.decor.push({ kind: 'luggage', x: CX(470), y: CY(924), n: 3, bucket: true, temp: true });
  W.decor.push({ kind: 'luggage', x: CX(512), y: CY(925), n: 2, c: 1, temp: true });
  const r = U.rng(2030);
  arrActor('vol1', volunteer.look, ARR_DESK.x - 12, ARR_DESK.y - 22, { who: volunteer.name, faceX: ARR_DESK.x - 12, faceY: ARR_DESK.y + 40 });
  const v2 = randLook(r, 'student'); v2.top = '#7a1f2b'; v2.lanyard = true;
  arrActor('vol2', v2, ARR_DESK.x + 14, ARR_DESK.y - 22, { faceX: ARR_DESK.x + 14, faceY: ARR_DESK.y + 40 });
  // other freshers and parents
  [[CX(466), CY(923)], [CX(474), CY(925)], [CX(509), CY(924)], [CX(518), CY(926)], [ARR_DESK.x - 6, ARR_DESK.y + 14], [ARR_DESK.x + 10, ARR_DESK.y + 18]].forEach(([x, y], i) => {
    const L = randLook(r, i % 3 === 1 ? 'lecturer' : 'student'); if (i >= 4) L.lanyard = false;
    arrActor('fam' + i, L, x, y, { faceX: i >= 4 ? ARR_DESK.x : x + (i % 2 ? -20 : 20), faceY: i >= 4 ? ARR_DESK.y - 20 : y });
  });
}
function familyCar() {
  const car = { script: true, kind: 'car', x: 0, y: 0, a: 0, L: 46, wid: 22, color: '#c9ccd1', roofBags: true, spd: 0, honk: 0 };
  CARS.push(car); ARR.car = car; return car;
}
function removeFamilyCar() { const i = CARS.indexOf(ARR.car); if (i >= 0) CARS.splice(i, 1); ARR.car = null; }

// the route from the gate along Ring Road South to the drop-off bay
const ARR_CAMPUS = () => cp([[0, 601], [40, 603], [150, 640], [178, 700], [192, 770], [215, 830], [260, 880], [320, 912], [420, 932], [480, 937]]).concat([[ARR_BAY.x, ARR_BAY.y + 44], [ARR_BAY.x, ARR_BAY.y]]);

// ------------------------------------------------------------ the scene
async function arrivalScene() {
  G.busy = true; G.hidePlayer = true; ARR.skip = false; ARR.active = true; document.body.classList.add('cutscene');
  const P = parentLooks();
  const btn = document.createElement('button');
  btn.id = 'skipIntro'; btn.textContent = 'Skip intro ⏭';
  btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:120;padding:10px 16px;border-radius:12px;border:2px solid #d9a441;background:rgba(30,20,15,.85);color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer';
  btn.onclick = () => { ARR.skip = true; };
  document.body.appendChild(btn);
  const skipper = setInterval(() => { if (ARR.skip && dlgResolve) try { dlgResolve(0); } catch (e) {} }, 60);
  const onKey = (e) => { if (e.key === 'Escape') ARR.skip = true; };
  window.addEventListener('keydown', onKey);
  let parents = [];
  try {
    const car = familyCar();
    // 1. Accra
    G.time = 11 * 60 + 40;
    const accra = [[1580, 6150], [1300, 5200], [1420, 4400]];
    car.a = carOn(car, accra, 0, 18); G.player.x = car.x; G.player.y = car.y; if (window.FX) FX.snapCamera();
    await arrFade('<div style="font-size:15px;letter-spacing:3px;opacity:.75">SUNDAY, MOVE-IN DAY</div>Accra, 11:40', 1700);
    await drive(car, accra, 230, { from: 150, to: 1150, lane: 18, stop: false, v0: 200 });
    // 2. the climb to Berekuso
    G.time = 12 * 60 + 50;
    const climb = [[1320, 3500], [1150, 3100], [1350, 2700], [1060, 2300]];
    await arrFade('The road up to Berekuso, 12:50', 1400);
    car.a = carOn(car, climb, 0, 15); G.player.x = car.x; G.player.y = car.y; if (window.FX) FX.snapCamera();
    await drive(car, climb, 230, { from: 0, to: 950, lane: 15, stop: false, v0: 200 });
    // 3. the last stretch to the gate
    G.time = 13 * 60 + 30;
    const gateRun = [[1500, 1650], [1950, 1560], [CX(0), CY(601)], [CX(40), CY(603)]];
    await arrFade('Ashesi University, Berekuso hills, 13:30', 1400);
    car.a = carOn(car, gateRun, 0, 15); G.player.x = car.x; G.player.y = car.y; if (window.FX) FX.snapCamera();
    banner('Chapter 1', 'Up the Hill');
    await drive(car, gateRun, 210, { from: 0, to: U.polyLen(gateRun.slice(0, 3)) - 40, lane: 15, v0: 190 });
    await arrSay('officer', 'Akwaaba! Good afternoon, sir. Good afternoon, madam. Dropping off a fresher?');
    await arrSay(P.dad, `Yes, officer. ${G.name}, Class of 2030!`);
    await arrSay('officer', `Congratulations! Freshers' drop-off is at the Students Car Park, in front of Sisulu Hall. Straight along Ring Road. Welcome, ${G.name}!`);
    // 4. through the gate, along Ring Road to the car park
    const route = ARR_CAMPUS();
    await drive(car, route, 190, { from: 0, lane: 9, laneOut: 70, v0: 60 });
    car.a = -Math.PI / 2;
    G.time = 13 * 60 + 45;
    setupMoveInDay();
    await arrWait(500);
    // 5. step out
    const dad = arrActor('dad', P.dad.look, ARR_BAY.x - 18, ARR_BAY.y - 4, { who: P.dad.name, faceX: ARR_BAY.x + 22, faceY: ARR_BAY.y + 20 });
    const mum = arrActor('mum', P.mum.look, ARR_BAY.x + 18, ARR_BAY.y - 6, { who: P.mum.name, faceX: ARR_BAY.x + 22, faceY: ARR_BAY.y + 20 });
    parents = [dad, mum];
    setPlayerPos(ARR_BAY.x + 24, ARR_BAY.y + 24); G.hidePlayer = false; document.body.classList.remove('cutscene'); G.player.dir = 3;
    dad.tx = ARR_BAY.x + 2; dad.ty = ARR_BAY.y + 34; mum.tx = ARR_BAY.x + 44; mum.ty = ARR_BAY.y + 30;
    await arrWait(700);
    dad.faceX = mum.faceX = G.player.x; dad.faceY = mum.faceY = G.player.y;
    await arrSay(P.dad, 'Here we are. Ashesi University. When I was your age, I could only dream of a place like this.');
    await arrSay(P.mum, 'Look at that view, the whole of Accra down there! Have you got everything? Your bucket, your cereal, your biscuits, your noodles… I put extra snacks in the blue bag.');
    await arrSay(P.dad, 'Remember whose child you are. Work hard, be honest, and respect everyone, from the security man at the gate to the professors.');
    await arrSay(P.mum, "And eat properly! Don't skip meals because of books. If anything worries you, anything at all, call me. Any time.");
    const c = await choose(P.mum, 'Mum is trying very hard not to cry.', ['"I\'ll make you proud. I promise."', '"I\'ll call you every Sunday, Mum."', '"Mum, Dad… I\'m not a kid anymore 😅"']);
    arrCheck();
    G.flags.parentReply = ['proud', 'sunday', 'grown'][c];
    if (c === 0) { addStat('rep', 3); await arrSay(P.dad, 'You already have. Now go and show them what you can do.'); }
    else if (c === 1) { addStat('stress', -5); await arrSay(P.mum, 'Every Sunday! I will be waiting by the phone. 😊'); }
    else { addStat('social', 4); await arrSay(P.mum, 'Hmm! You will always be my baby. Even when you are the CEO of a big company.'); }
    await arrSay(null, 'Mum hugs you tight, much longer than usual. Dad squeezes your shoulder and quietly slips an envelope into your hand.');
    await arrSay(P.dad, "Small something for emergencies. Don't tell your mother. 😄");
    await arrSay(P.mum, 'I heard that!');
    earn(100, 'Dad\'s envelope');
    // 6. they leave
    dad.tx = ARR_BAY.x - 18; dad.ty = ARR_BAY.y - 4; mum.tx = ARR_BAY.x + 18; mum.ty = ARR_BAY.y - 6;
    await arrWait(900);
    for (const p of parents) { const i = ACTORS.indexOf(p); if (i >= 0) ACTORS.splice(i, 1); }
    parents = [];
    const away = [[ARR_BAY.x, ARR_BAY.y], [ARR_BAY.x, ARR_BAY.y + 44]].concat(cp([[480, 937], [420, 932], [320, 912], [260, 880], [215, 830]]));
    drive(car, away, 150, { follow: false, lane: 0, stop: false, v0: 20, reverse: 40 }).then(removeFamilyCar);
    await arrSay(null, "You wave until the car disappears down Ring Road. Then it's just you, two suitcases, and the hill.");
    await arrWait(600);
    // 7. check in
    await arrSay(volunteer, `Akwaaba! Welcome to Ashesi! I'm Esi, one of the student volunteers. You're a fresher? Name?`);
    await arrSay('me', G.name + '.');
    await arrSay(volunteer, `${G.name}… yes, you're on the list! Here's your welcome pack and your lanyard. 🎉`);
    G.look.lanyard = true;
    await arrSay(volunteer, "Your room key is at the Porters' Lodge, just up the road past Sisulu Hall. Follow the yellow arrow, or press M for the map. Orientation is at 16:00 in the Archer Cornfield Courtyard!");
  } catch (e) {
    if (e.message !== 'skip') console.error(e);
  } finally {
    ARR.active = false;
    clearInterval(skipper); window.removeEventListener('keydown', onKey); btn.remove();
    if (ARR.skip) {
      // skipped: tidy up and drop the player at the car park, checked in
      for (const p of parents) { const i = ACTORS.indexOf(p); if (i >= 0) ACTORS.splice(i, 1); }
      removeFamilyCar();
      if (!W.decor.some((d) => d.kind === 'welcomeDesk')) setupMoveInDay();
      G.look.lanyard = true;
      if (!G.flags.parentReply) { G.flags.parentReply = 'skipped'; earn(100, 'Dad\'s envelope'); }
      setPlayerPos(ARR_DESK.x - 10, ARR_DESK.y + 34); G.player.dir = 3;
      if (window.FX) FX.snapCamera();
    }
    G.hidePlayer = false; document.body.classList.remove('cutscene');
    G.time = 14 * 60 + 5; G.classChecked = G.time; G.lastDay = 0;
    G.busy = false; if (G.modal) closeModal();
    toast(`⭐ Objective: ${objText(STORY[0])}`, 'obj');
    saveGame(true);
  }
}

// Sunday-call promise: Mum calls every Sunday evening
const _arr_storyAuto = storyAuto;
storyAuto = async function () {
  if (G.flags.parentReply === 'sunday' && weekday() === 0 && hourNow() >= 19 && dayOf() > 0 && G.flags.sundayCall !== dayOf()) {
    G.flags.sundayCall = dayOf();
    message('Mum', U.pick(Math.random, ["It's Sunday! How was your week, my dear? Are you eating well? ❤️", 'Sunday call! Tell me everything. Your father says hello. 😊', 'You promised every Sunday, and here I am! How are classes?']));
  }
  return _arr_storyAuto();
};
