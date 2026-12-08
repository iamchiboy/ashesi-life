// ===== ASHESI PASSPORT EVENTS =====
// Passport Events are academic and intellectual campus events (fireside chats, public lectures,
// talks, panels), usually in the Hive Banquet Hall on a Thursday or Friday afternoon, about three
// times a month. They are a graduation requirement: attendance is taken at the start time, so
// arrive on time. First-years need PASSPORT_REQUIRED events in their first year.
// (Ashesi's Passport Events page states 1 per term and 8 by graduation; this game uses the rule
// given by Ashesi students, 5 in first year. Change the number below if the rule changes.)
// State lives in G.flags.passport so it is saved with the game.

const PASSPORT_REQUIRED = 5;
const PP_LATE = 10; // minutes after the start that attendance is still taken
// titles in the style of real Passport Events; speakers are described, not named
const PP_EVENTS = [
  ['Fireside chat on Public Policy and National Development', 'Law with Public Policy department'],
  ['Accessing Mental Health Support: campus mental health in crises', 'Coaching, Counselling and Academic Advising'],
  ['The Integrity Talk', 'Office of the Provost'],
  ['Overcoming Unconscious Bias', 'Office of Diversity and Inclusion'],
  ['Connecting everything for good: an engineering approach to impact', 'Engineering department'],
  ['Schoolwide public lecture by a Pan-African bank CEO', 'Business Administration department'],
  ['Building a Ghanaian brand: a founder’s journey', 'Entrepreneurship, Innovation & Service Centre'],
  ['Artist talk: creativity and identity', 'Humanities and Social Sciences'],
  ['Real Talk: health, stigma and student life', 'Natembea Health Centre'],
  ['Ashesi Experiential Transcript: an introduction', 'Career Services'],
  ['The Provost meets the first-years on learning', 'Office of the Provost'],
  ['Fireside chat with an alum building in fintech', 'Computer Science department'],
];

function PP$() {
  if (!G.flags.passport) G.flags.passport = { att: [], missed: [], seen: {} };
  return G.flags.passport;
}
const ppCount = () => PP$().att.length;
const ppFirstYear = () => G.story.i < 27;

// about three a month: in three weeks out of every four, Thursday or Friday at 15:30 (90 min)
function passportOn(day) {
  const week = Math.floor(day / 7);
  if (week < 1 || week % 4 === 3) return null;
  if (day % 7 !== (week % 2 ? 5 : 4)) return null;
  const [title, host] = PP_EVENTS[week % PP_EVENTS.length];
  return { key: 'pp' + day, day, start: day * 1440 + 15.5 * 60, end: day * 1440 + 17 * 60, title, host };
}
// an event you can still go to right now (doors open 30 min early)
function passportNow() {
  if (G.story.i < 5) return null;
  const e = passportOn(dayOf());
  return e && G.time >= e.start - 30 && G.time <= e.end && !PP$().att.includes(e.key) ? e : null;
}
function nextPassport() {
  for (let d = dayOf(); d < dayOf() + 40; d++) { const e = passportOn(d); if (e && e.end > G.time && !PP$().att.includes(e.key)) return e; }
  return null;
}

async function passportAttend(e) {
  const pp = PP$();
  if (G.time > e.start + PP_LATE) {
    const ch = await choose(null, `🎟️ Attendance for "${e.title}" was taken at ${clockStr(e.start)}. You can still sit in, but it won't count towards your Passport.`, ['Sit in anyway', 'Leave']);
    if (ch === 0) { await rest('', Math.max(20, Math.round(e.end - G.time)), { stress: -4, social: 3 }, `🎟️ ${e.title}…`); G.know.lead = Math.min(100, (G.know.lead || 0) + 2); }
    return;
  }
  if (G.time < e.start) await rest('', Math.round(e.start - G.time), {}, '🎟️ Finding a seat in the Hive…');
  await say(null, `🎟️ Attendance is taken at the door. You're in for "${e.title}" (host: ${e.host}).`);
  await rest('', Math.round(e.end - G.time), { stress: -6, social: 6 }, `🎟️ ${e.title}…`);
  pp.att.push(e.key);
  G.know.lead = Math.min(100, (G.know.lead || 0) + 4);
  sfx('good');
  const n = ppCount();
  if (ppFirstYear() && n === PASSPORT_REQUIRED) banner('PASSPORT COMPLETE', `${PASSPORT_REQUIRED} Passport Events in your first year!`);
  else toast(`🎟️ Passport Event attended: ${n}${ppFirstYear() ? `/${PASSPORT_REQUIRED} this year` : ' in total'}`, 'good');
}

// announcements, reminders and missed events
const _pp_storyAuto = storyAuto;
storyAuto = async function () {
  if (G.story.i >= 5 && !G.busy && !G.modal) {
    const pp = PP$(), today = dayOf();
    const tomorrow = passportOn(today + 1);
    if (tomorrow && hourNow() >= 9 && !pp.seen['a' + tomorrow.key]) {
      pp.seen['a' + tomorrow.key] = 1;
      message('Ashesi Passport Events', `🎟️ Tomorrow (${DAYS[weekday(tomorrow.start)]}) at ${clockStr(tomorrow.start)}: "${tomorrow.title}". Host: ${tomorrow.host}. Hive Banquet Hall (R1). Attendance is taken at ${clockStr(tomorrow.start)}, so be on time!${ppFirstYear() ? ` You have ${ppCount()}/${PASSPORT_REQUIRED}.` : ''}`);
    }
    const e = passportOn(today);
    if (e && !pp.att.includes(e.key)) {
      if (G.time >= e.start - 30 && G.time < e.start - 10 && !pp.seen['r' + e.key]) { pp.seen['r' + e.key] = 1; sfx('blip'); toast(`🎟️ Passport Event at ${clockStr(e.start)} in the Hive (R1): "${e.title}". Attendance is taken at the start!`, 'obj'); }
      if (G.time > e.end && !pp.seen['m' + e.key]) {
        pp.seen['m' + e.key] = 1; pp.missed.push(e.key);
        if (ppFirstYear() && ppCount() < PASSPORT_REQUIRED) toast(`🎟️ You missed today's Passport Event. ${ppCount()}/${PASSPORT_REQUIRED} so far this year.`, 'warn');
      }
    }
    if (G.story.i >= 27 && !pp.yearDone) {
      pp.yearDone = 1;
      const n = ppCount();
      message('Registry', n >= PASSPORT_REQUIRED ? `🎟️ Passport Events: ${n}/${PASSPORT_REQUIRED} for your first year. Requirement met, well done!` : `🎟️ Passport Events: you attended ${n} of the ${PASSPORT_REQUIRED} required in first year. This is a graduation requirement, so please make them up next year.`);
    }
  }
  return _pp_storyAuto();
};

// the yellow arrow points to the Hive when an event starts soon (classes still come first)
const _pp_currentTarget = currentTarget;
currentTarget = function () {
  const t = _pp_currentTarget();
  if (G.waypoint || (t && t.cls) || (G.inside && G.inside.kind === 'hive')) return t;
  const e = passportNow();
  if (e && G.time >= e.start - ARROW_LEAD && G.time <= e.start + PP_LATE) {
    const p = W.placeById('R1');
    if (p) return { x: p.x, y: p.y, name: 'Passport Event, the Hive (R1)', cls: true, text: `🎟️ Passport Event at ${clockStr(e.start)} in the Hive (R1): "${e.title}". Attendance is taken at the start!` };
  }
  return t;
};

// Phone → 📋 Tasks
if (typeof workPlannerHTML === 'function') {
  const _pp_planner = workPlannerHTML;
  workPlannerHTML = function () {
    let html = _pp_planner();
    if (G.story.i < 5) return html;
    const n = ppCount(), e = nextPassport(), done = n >= PASSPORT_REQUIRED;
    html += `<h4>🎟️ Passport Events</h4><div class="wks"><span>${ppFirstYear() ? `First year: <b>${n}/${PASSPORT_REQUIRED}</b> attended${done ? ' ✅' : ''}` : `Attended: <b>${n}</b>`}</span><span>A graduation requirement</span></div>`;
    if (e) html += `<div class="wk" style="border-left-color:#d9a441"><div class="wkt">🎟️ ${e.title}</div><div class="wks"><span>${DAYS[weekday(e.start)].slice(0, 3)} ${clockStr(e.start)}–${clockStr(e.end)} · Hive Banquet Hall (R1) · ${e.host}</span><button class="small" onclick="setWaypointCode('R1');closePhone()">Go</button></div><div class="wks"><span>Attendance is taken at ${clockStr(e.start)}. Arrive on time!</span></div></div>`;
    return html;
  };
}

// ending screen: a title for completing the Passport requirement
new MutationObserver(() => {
  if (!$('ending').classList.contains('show') || !G.flags.passport) return;
  const t = document.querySelector('#endBody .titles');
  if (t && ppCount() >= PASSPORT_REQUIRED && !/Passport Complete/.test(t.textContent)) t.insertAdjacentHTML('beforeend', '<span>🎟️ Passport Complete</span>');
}).observe($('ending'), { attributes: true, attributeFilter: ['class'] });

(function () { const help = document.querySelector('#help table'); if (help) help.insertAdjacentHTML('beforeend', `<tr><td>🎟️ R1</td><td>Passport Events in the Hive, about 3 a month (Thu/Fri 15:30). Attendance is taken at the start. First-years need ${PASSPORT_REQUIRED}.</td></tr>`); })();
