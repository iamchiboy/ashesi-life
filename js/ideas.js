// ===== FREE-TIME IDEAS =====
// When nothing is scheduled soon, a small line under the objective suggests something realistic
// to do right now, based on your needs, deadlines, events, clubs, the time and the day.
// It is only a suggestion: "Go" points the arrow there, "›" shows another idea. It hides while
// a class or Passport Event is about to start, and during the first evening (the story guides you).

const IDEA_HIDE_BEFORE = 30; // minutes before a class / Passport Event when ideas step aside

function ideaOpen(code) { // cafeteria and library opening hours, as used for their interiors
  const pl = W.codeToPlace(code);
  return !pl || typeof buildingOpen !== 'function' || buildingOpen(pl);
}
function ideasNow() {
  const out = [];
  const add = (pri, text, code) => out.push({ pri, text, code });
  const S = G.stats, h = hourNow(), wd = weekday(), weekend = wd === 0 || wd === 6;
  const inAccra = G.player.y > 3600 && !G.inside;
  if (inAccra) {
    add(h >= 17 ? 95 : 30, h >= 17 ? '🚌 It’s getting late. Take a trotro back up the hill from Circle' : '🚌 Trotros back to campus leave from Kwame Nkrumah Circle', 'st_circle');
    if (S.hunger < 50) add(80, '🍢 Hungry? Grab street food at Makola Market', 'makola');
    return out.sort((a, b) => b.pri - a.pri);
  }
  // body first
  if (h >= 22.5 || h < 5) add(90, `😴 It’s late. Sleep in your room${nextClass() && dayOf(nextClass().start) === dayOf() + (h >= 22.5 ? 1 : 0) ? `, class at ${clockStr(nextClass().start)}` : ''}`, G.hall);
  else if (S.energy < 30) add(85, '😴 Low energy. A nap in your room, or a coffee at Bliss Lounge', S.energy < 18 ? G.hall : 'R3');
  if (S.hunger < 45) {
    if (ideaOpen('R4')) add(88, '🍛 Getting hungry. Akorno (local dishes) or Hallmark Café (continental)', 'R4');
    else if (h >= 21 && h < 24) add(88, '🍗 The cafeterias are closed. The Grill (R2) is still open', 'R2');
    else add(70, '🥭 Cafeterias open at 07:00. Snacks at Bliss Lounge (R3) meanwhile', 'R3');
  }
  if (S.stress > 65) {
    const co = G.flags.coach;
    if (co && co.mh > 0 && co.oneToOne !== dayOf() && !weekend && h >= 9 && h < 16) add(84, '🌿 Stress is high. Book a one-on-one with Mr. Larbi at Natembea', 'S1');
    else { const gym = dayOf() % 2 === 0; add(78, gym ? '🏋️ Stress is high. A workout at the Sports Centre helps' : '🎲 Stress is high. Unwind with friends at Bliss Lounge', gym ? 'S2' : 'R3'); }
  }
  // academics
  const w = G.flags.work;
  if (w) {
    const due = w.tasks.filter((t) => (t.type === 'asg' || (t.type === 'group' && t.prog < t.hours)) && t.due - G.time < 48 * 60).sort((a, b) => a.due - b.due)[0];
    if (due) {
      const where = ideaOpen('A2') ? 'A2' : G.hall, spot = where === 'A2' ? 'library' : 'desk in your room';
      if (due.due < G.time) add(89, `📝 ${due.title} is overdue. Submit by ${dueStr(due.due + 24 * 60)} for 70% credit, at the ${spot}`, where);
      else add(due.due - G.time < 18 * 60 ? 87 : 72, `📝 ${due.title} is due ${dayOf(due.due) === dayOf() ? 'today at ' + clockStr(due.due) : dueStr(due.due)}. Work on it at the ${spot}`, where);
    }
  }
  if (G.story.i === 16 || G.story.i === 24) add(76, `📖 ${G.story.i === 16 ? 'Midsems' : 'Finals'} are coming. Revise at the library or an empty classroom`, ideaOpen('A2') ? 'A2' : G.hall);
  // events, clubs and coaching
  if (typeof nextPassport === 'function' && ppFirstYear() && ppCount() < PASSPORT_REQUIRED) {
    const e = nextPassport();
    if (e && e.start <= G.time) add(80, `🎟️ A Passport Event is on now in the Hive, until ${clockStr(e.end)} (${ppCount()}/${PASSPORT_REQUIRED} this year)`, 'R1');
    else if (e && e.start - G.time < 3 * 1440) add(66, `🎟️ Passport Event ${dayOf(e.start) === dayOf() ? 'today' : DAYS[weekday(e.start)]} at ${clockStr(e.start)} in the Hive (${ppCount()}/${PASSPORT_REQUIRED} this year)`, 'R1');
  }
  const sp = G.flags.sports;
  if (sp && typeof nextSession === 'function') for (const k of Object.keys(sp.clubs)) {
    const s = nextSession(k);
    if (s && dayOf(s.from) === dayOf() && s.from > G.time) add(68, `${SPORT_CLUBS[k].icon} ${s.match ? 'League match' : `${SPORT_CLUBS[k].short} practice`} today at ${clockStr(s.from)}`, SPORT_CLUBS[k].venue);
  }
  if (G.story.i >= 6 && (!sp || !Object.keys(sp.clubs).length) && h >= 15 && h < 19) add(45, '⚽ Free afternoon? Join a sports club at the Sports Centre', 'S2');
  if (wd === 0 && h >= 7 && h < 10.5) add(74, h < 8 ? '⛪ Sunday service at the Hive (KCF) starts at 08:00' : '⛪ Sunday service (KCF) is on now at the Hive', 'R1');
  // money
  if (G.flags.job && S.money < 150 && ideaOpen('A2') && h >= 8 && h < 20) add(64, '💼 Money is low. Take a work-study shift at the library desk', 'A2');
  else if (S.money < 80 && !G.flags.aid && !weekend && h >= 8 && h < 16) add(55, '💰 Money is tight. Ask Finance about financial aid in Radichel Hall', 'A1');
  // time of day
  if (weekend && h >= 8 && h < 15 && G.story.i >= 8) { const accra = dayOf() % 2 === 0; add(50, accra ? '🚌 Weekend! Take a trotro to Accra from the Ashesi gate' : '🥭 Weekend! Walk down to Berekuso Market for fresh fruit', accra ? 'st_ashesi' : 'bmarket'); }
  if (!weekend && h >= 17 && h < 22) add(40, h < 20 ? '🎭 Clubs and societies are meeting in Jackson Hall now' : '🎲 Unwind at Bliss Lounge: games, snacks and friends', h < 20 ? 'A4' : 'R3');
  if (h >= 17.5 && h < 19 && !weekend) add(35, '🌅 Watch the sunset over the hills at Founders Plaza', 'O2');
  // always something
  if (ideaOpen('A2')) add(20, '📖 Revise a course at the Warren Library: quizzes get easier', 'A2');
  else add(20, '📖 Read at the desk in your room', G.hall);
  return out.sort((a, b) => b.pri - a.pri);
}

function ideasVisible() {
  if (G.flags.noIdeas || G.mode !== 'play' || G.story.i < 5 || (G.inside && G.inside.kind === 'class')) return false;
  for (const c of classesOn(dayOf())) if (!G.classLog[c.key] && c.start - G.time <= IDEA_HIDE_BEFORE && c.start - G.time > -LATE_LIMIT) return false;
  const e = typeof passportNow === 'function' && passportNow();
  if (e && e.start - G.time <= IDEA_HIDE_BEFORE) return false;
  return true;
}

// ------------------------------------------------------------ UI (one line under the objective)
(function () {
  const st = document.createElement('style');
  st.textContent = `#idea{display:none;margin-top:7px;padding-top:6px;border-top:1px dashed rgba(217,164,65,.55);font-size:12px;line-height:1.3;color:#ffe9a8;align-items:center;gap:6px}
#idea.show{display:flex}#ideaText{flex:1}#idea button{border:1px solid #d9a441;background:rgba(122,31,43,.9);color:#fff;border-radius:6px;font-size:11px;padding:2px 7px;cursor:pointer;font-family:inherit;pointer-events:auto}
#ideaNext{padding:2px 6px!important;background:rgba(0,0,0,.35)!important}`;
  document.head.appendChild(st);
  $('objective').insertAdjacentHTML('beforeend', '<div id="idea"><span id="ideaText"></span><button id="ideaGo">Go</button><button id="ideaNext" title="Another idea">›</button></div>');
})();
// The suggestion on screen stays put while it still makes sense: it changes only when you press ›,
// when it no longer applies (time passed, need met), or after you have done it. "Go" always
// points at the suggestion you are reading.
let ideaList = [], ideaCur = null, ideaShown = '', ideaHere = null;
const ideaId = (it) => (it.code || '') + '|' + Array.from(it.text)[0];
function ideaPlace(it) { return it && it.code ? W.codeToPlace(it.code) : null; }
// the building you are in (inside), or the place you are standing next to (outside)
function ideaAt(it) {
  const p = ideaPlace(it); if (!p) return false;
  if (G.inside) return !!ideaHere && (ideaHere === p || ideaHere.id === p.id);
  return U.dist(G.player.x, G.player.y, p.x, p.y) <= 140;
}
if (typeof enterInterior === 'function') { const _id_ei = enterInterior; enterInterior = async function (pl) { ideaHere = pl; return _id_ei.apply(this, arguments); }; }
function ideaRender() {
  const box = $('idea');
  if (!ideasVisible()) { if (box.classList.contains('show')) box.classList.remove('show'); return; }
  const fresh = ideasNow();
  const cur = ideaCur && fresh.find((it) => ideaId(it) === ideaId(ideaCur)); // same suggestion, with up-to-date wording
  // other suggestions never send you to the place you are already at
  ideaList = fresh.filter((it) => (cur && ideaId(it) === ideaId(cur)) || !ideaAt(it)).slice(0, 4);
  if (cur && !ideaList.includes(cur)) ideaList.unshift(cur);
  ideaCur = cur || ideaList[0] || null;
  if (!ideaCur) { box.classList.remove('show'); ideaShown = ''; return; }
  const here = ideaAt(ideaCur);
  const txt = here ? `✓ You're here. ${ideaCur.text.replace(/^\S+\s/, '')}` : `💡 ${ideaCur.text}`;
  if (txt !== ideaShown) { ideaShown = txt; $('ideaText').textContent = txt; }
  $('ideaGo').style.display = here || !ideaCur.code ? 'none' : '';
  $('ideaNext').style.display = ideaList.length > 1 ? '' : 'none';
  if (!box.classList.contains('show')) box.classList.add('show');
}
$('ideaGo').onclick = (e) => { e.stopPropagation(); if (ideaCur && ideaCur.code) setWaypointCode(ideaCur.code); };
$('ideaNext').onclick = (e) => {
  e.stopPropagation();
  const i = ideaList.findIndex((it) => ideaCur && ideaId(it) === ideaId(ideaCur));
  ideaCur = ideaList[(i + 1) % ideaList.length] || null; ideaShown = ''; ideaRender();
};
// Settings: suggestions on/off
function ideasSettingsHTML() {
  return `<div class="seg" style="margin:10px 0 2px"><b style="display:block;margin-bottom:6px">💡 Suggestions under your goal</b>
    <button class="${G.flags.noIdeas ? '' : 'on'}" onclick="setIdeas(true)">On</button><button class="${G.flags.noIdeas ? 'on' : ''}" onclick="setIdeas(false)">Off</button></div>
    <p class="muted" style="margin-top:0">Ideas for what to do in your free time. Your story goal always shows.</p>`;
}
function setIdeas(on) { G.flags.noIdeas = !on; saveGame(true); ideaShown = ''; ideaRender(); renderPhone(); toast(on ? '💡 Suggestions on' : '💡 Suggestions off', 'good'); }
setInterval(() => { try { ideaRender(); } catch (err) { /* never let a suggestion break the game */ } }, 1500);
