// ===== ORIENTATION MAKE-UP SESSION =====
// Miss orientation and the Office of Student Life emails you: a make-up session on the next Wednesday
// (at least two days later), 17:00 in Radichel Hall (A1), after the last class of the day.
// • Attend (16:45–17:20): a short session on the Honor Code, Passport Events and campus support.
//   Reputation +3 (it makes up for missing orientation); the pledge is offered if you haven't signed it.
// • Miss it too: a polite follow-up email (reputation −2) asking you to drop by the Student Life office
//   in Radichel Hall on a weekday, 09:00–16:00, for a quick one-on-one catch-up instead.
// Nothing blocks the story: the session is optional, it just has realistic consequences.

const ORI_MU = { start: 17 * 60, open: 16.75 * 60, lateBy: 17 * 60 + 20, len: 45 };
const studentLife = { name: 'Mrs. Efua Sackey', role: 'Office of Student Life', look: { skin: '#4a2f1d', hair: 'puff', hairColor: '#111', top: '#8e44ad', bottom: '#222', bottomType: 'skirt', female: true, glasses: true, lanyard: true } };
const OM$ = () => G.flags.oriMakeup || null;
const omWhen = (d) => d * 1440 + ORI_MU.start;
const omDayText = (d) => (d === dayOf() ? 'today' : d === dayOf() + 1 ? 'tomorrow' : `on ${DAYS[d % 7]}`);

// the first Wednesday at least two days after you missed orientation
function omSchedule() {
  let d = dayOf() + 2; while (d % 7 !== 3) d++;
  G.flags.oriMakeup = { day: d, state: 'invited', reminded: false };
  message('Office of Student Life', `📧 Dear ${G.name}, we noticed you were not at Freshers' Orientation on Sunday. Orientation is required for all first-year students, so we are holding a short make-up session on ${DAYS[d % 7]} at 17:00 in Radichel Hall (A1). It takes about 45 minutes. Kind regards, Mrs. Efua Sackey, Office of Student Life.`);
}

function omTick() {
  if (G.flags.missedOrientation && !OM$()) omSchedule();
  const m = OM$(); if (!m) return;
  if (m.state === 'invited') {
    if (!m.reminded && dayOf() === m.day && hourNow() >= 15.5 && G.time < omWhen(m.day)) {
      m.reminded = true;
      message('Office of Student Life', `📧 Reminder: your orientation make-up session is today at 17:00 in Radichel Hall (A1).`);
    }
    if (G.time > m.day * 1440 + ORI_MU.lateBy) {
      m.state = 'missed'; addStat('rep', -2);
      message('Office of Student Life', `📧 Dear ${G.name}, we missed you at the make-up session today. Please drop by the Student Life office in Radichel Hall (A1) any weekday between 09:00 and 16:00 for a quick catch-up. It only takes a few minutes.`);
    }
  }
}

// the item in Radichel Hall's menu during the session window
function oriMakeupItem() {
  const m = OM$();
  if (!m || m.state !== 'invited' || dayOf() !== m.day) return null;
  const t = G.time - m.day * 1440;
  if (t < ORI_MU.open - 120) return null;
  const early = t < ORI_MU.open;
  return {
    label: '🎓 Orientation make-up session', star: true,
    sub: early ? `Starts at 17:00 (doors open 16:45). Come back then` : t > ORI_MU.start ? `Started at 17:00. Slip in quietly` : 'Office of Student Life · about 45 minutes',
    disabled: early, why: 'The make-up session starts at 17:00. Doors open at 16:45.',
    act: oriMakeupSession,
  };
}

async function omPledge(rep) {
  const c = await choose(studentLife, 'Will you sign the Ashesi Honor Code pledge?', ['"I will not lie, cheat or steal, nor tolerate those who do." (Sign it)', 'Sign it, but quietly think rules are made to be bent']);
  if (c === 0) { addStat('rep', rep); G.flags.pledge = true; toast(`✍️ You signed the Honor Code. Reputation +${rep}`, 'good'); }
  else { addStat('rep', 2); G.flags.pledge = 'doubt'; }
}

async function oriMakeupSession() {
  const m = OM$();
  const late = G.time > omWhen(m.day) + 5;
  await fade('🎓 Orientation make-up, Radichel Hall', 1200);
  await say(null, `A small seminar room in Radichel Hall. Five other first-years who also missed Sunday sit around the table${late ? ', and they all look up as you slip in late' : ''}.`);
  await say(studentLife, `Good evening, everyone. I'm Mrs. Sackey from the Office of Student Life. Missing orientation happens: flights, family, illness. What matters is that you're here now.`);
  await say(studentLife, 'First, the Honor Code. At Ashesi, exams are written without invigilators. Students chose this system, and it only works if everyone keeps it.');
  if (!G.flags.pledge) await omPledge(8);
  else await say(studentLife, `${G.name}, I see you've already signed the pledge. Thank you.`);
  await say(studentLife, `Second, Passport Events in the Hive (R1). First-years need ${typeof PASSPORT_REQUIRED !== 'undefined' ? PASSPORT_REQUIRED : 5} this year, and attendance is taken at the start, so be on time.`);
  await say(studentLife, "Third, support. Natembea Health Centre (S1) for when you're unwell, and they can give you a medical note if illness makes you miss an exam. There's also free counselling there, so please use it.");
  await say(studentLife, "Career Services helps with CVs and internships, your peer mentor is a message away, and Security at the gate is open day and night. Questions? Any time, my door is open.");
  advanceTime(Math.max(0, omWhen(m.day) - G.time) + ORI_MU.len);
  m.state = 'done'; addStat('rep', 3); addStat('stress', -3);
  toast('✅ Orientation make-up complete. Reputation +3', 'good');
  saveGame(true);
}

// missed the make-up too: a quick one-on-one at the Student Life office (weekdays 09:00–16:00)
async function oriOfficeCatchup() {
  const m = OM$();
  if (!m || m.state !== 'missed') return false;
  const h = hourNow(), wd = weekday();
  if (wd === 0 || wd === 6 || h < 9 || h >= 16) { await say(studentLife, 'The Student Life office is open on weekdays from 09:00 to 16:00. Please come back then!'); return true; }
  await say(studentLife, `Ah, ${G.name}! Thank you for coming by. Let me give you the short version of orientation.`);
  if (!G.flags.pledge) await omPledge(6);
  await say(studentLife, `Be on time for Passport Events in the Hive. You need ${typeof PASSPORT_REQUIRED !== 'undefined' ? PASSPORT_REQUIRED : 5} this year. Natembea (S1) is there for your health and gives medical notes, counselling is free, and your peer mentor is always a message away.`);
  advanceTime(20);
  m.state = 'done'; addStat('rep', 1);
  toast('✅ Orientation caught up with Student Life', 'good');
  saveGame(true);
  return true;
}

// ------------------------------------------------------------ hooks
const _om_storyAuto = storyAuto;
storyAuto = async function () {
  if (!G.busy && !G.modal && G.mode === 'play') omTick();
  return _om_storyAuto();
};
const _om_ideasNow = ideasNow;
ideasNow = function () {
  const list = _om_ideasNow(), m = OM$();
  if (m && m.state === 'invited' && dayOf() === m.day && G.time >= m.day * 1440 + 12 * 60 && G.time <= m.day * 1440 + ORI_MU.lateBy) list.push({ pri: 86, text: '🎓 Orientation make-up today at 17:00 in Radichel Hall (A1)', code: 'A1' });
  if (m && m.state === 'missed' && weekday() >= 1 && weekday() <= 5 && hourNow() >= 9 && hourNow() < 15.5) list.push({ pri: 58, text: '🎓 Drop by Student Life in Radichel Hall (A1) to catch up on orientation', code: 'A1' });
  return list.sort((a, b) => b.pri - a.pri);
};
const _om_todayDigest = todayDigest;
todayDigest = function () {
  let html = _om_todayDigest();
  const m = OM$();
  if (m && m.state === 'invited' && m.day - dayOf() >= 0 && m.day - dayOf() <= 1) html += `<br>🎓 Orientation make-up ${omDayText(m.day)} at 17:00, Radichel Hall (A1)`;
  return html;
};
