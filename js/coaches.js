// ===== YEAR-GROUP COACHES =====
// Every year group has a Career Coach and a Mental Health Coach. Each meets the year group twice a
// semester at Jackson Hall (A4), after classes. Sessions are announced the day before, with a
// reminder 30 minutes before. Attending has lasting benefits: a CV and interview practice make the
// internship easier to get; the wellbeing sessions lower stress and unlock one-on-one check-ins.
// A semester is 3 months (13 weeks). State lives in G.flags.coach.

const COACHES = {
  career: { name: 'Ms. Dzifa Agbeko', role: 'Career Coach, Class of 2030', icon: '💼', look: Object.assign(randLook(U.rng(811), 'lecturer'), { female: true, hair: 'braids', top: '#1f4f8a', bottomType: 'skirt', bottom: '#222222', glasses: true }) },
  mental: { name: 'Mr. Kofi Larbi', role: 'Mental Health Coach, Class of 2030', icon: '🧠', look: Object.assign(randLook(U.rng(304), 'lecturer'), { top: '#2e6b8a' }) },
};
const SEM_DAYS = 91; // a semester is 3 months (13 weeks)
// [coach, week of semester, weekday, hour]: twice a semester each, after the last class
// first meetings at the start of the semester, second ones around midsems (weeks 7-8)
const COACH_PLAN = [['career', 1, 4, 16.75], ['mental', 2, 3, 16.75], ['career', 7, 4, 16.75], ['mental', 8, 3, 16.75]];
const COACH_VENUE = 'A4';

function CO$() { if (!G.flags.coach) G.flags.coach = { seen: {}, cv: false, interview: false, mh: 0, oneToOne: -1 }; return G.flags.coach; }
function semesterOf(day) { return Math.floor(Math.max(0, day - 1) / SEM_DAYS); }
function coachSessionsFrom(day, days) {
  const out = [];
  for (let d = day; d < day + days; d++) {
    if (d < 1) continue;
    const sem = semesterOf(d), wk = Math.floor(((d - 1) % SEM_DAYS) / 7) + 1;
    COACH_PLAN.forEach(([who, week, wd, h], i) => {
      if (week === wk && d % 7 === wd) out.push({ who, n: i < 2 ? 1 : 2, key: `${who}-${sem}-${i}`, from: d * 1440 + h * 60, to: d * 1440 + h * 60 + 60, day: d });
    });
  }
  return out;
}
const coachNow = () => coachSessionsFrom(dayOf(), 1).find((s) => G.time >= s.from - 15 && G.time <= s.to - 30 && !CO$().seen[s.key]) || null;
const coachNext = () => coachSessionsFrom(dayOf(), 60).find((s) => s.to > G.time && !CO$().seen[s.key]) || null;

// ------------------------------------------------------------ the sessions
async function careerSession(n) {
  const C = COACHES.career, co = CO$();
  await fade(`${C.icon} Career Coaching · Class of 2030<br><small>Jackson Hall</small>`, 1500);
  if (n === 1) {
    await say(C, `Good evening, Class of 2030! I'm ${C.name}, your career coach for the next four years. Tonight: your CV, and how internships work.`);
    await say(C, 'Employers read a CV in about ten seconds. Lead with what you did and what changed because of it, not just a list of duties.');
    const ch = await choose(C, `${G.name}, do you have a CV yet?`, ['"No. Can you help me start one?"', '"I have one, but it needs work."', '"Not really interested yet."']);
    if (ch < 2) {
      co.cv = true;
      const lines = [];
      if (G.flags.job) lines.push('library work-study assistant');
      if (G.startup) lines.push(`co-founder of ${G.startup.name}`);
      if (G.flags.sports && Object.keys(G.flags.sports.clubs).length) lines.push(`member of the ${Object.keys(G.flags.sports.clubs).map((k) => SPORT_CLUBS[k].short).join(' and ')} club`);
      await say(C, `Let's write it together. ${lines.length ? `You can already list: ${lines.join(', ')}.` : 'Start with your education, projects from FDE, and any volunteering, like helping at the Berekuso school.'} I'll email you a template.`);
      message(C.name, '📎 Your CV template and tonight\'s slides. Keep it to one page. Update it every semester!');
      toast('📄 You now have a CV: internship interviews are easier.', 'good');
    } else await say(C, "That's okay. But the students who start early get the best internships. My door is open.");
  } else {
    await say(C, 'Welcome back! Tonight: internships. How to find them, how to apply, and a quick mock interview.');
    await say(C, 'Most summer internships open applications months before. Use the career portal, ask alumni, and tailor your CV to each role.');
    const a = await choose(C, 'Mock interview: "Tell me about yourself."', ['Give a clear story: who you are, a project you built, what you want to learn', 'List every course you are taking', '"Umm… I\'m a student at Ashesi."']);
    if (a === 0) { co.interview = true; await say(C, 'Excellent! Short, specific, and confident. Interviewers remember stories.'); toast('🎤 Interview practice done: internship interviews are easier.', 'good'); }
    else { co.interview = a === 1; await say(C, a === 1 ? 'Good content, but too long. Pick one project and tell its story.' : "Everyone freezes the first time. Let's practise again: book a slot with me any week."); }
    if (!co.cv) { co.cv = true; await say(C, "And here's a CV template since you don't have one yet."); }
  }
  addStat('social', 3);
}
async function mentalSession(n) {
  const C = COACHES.mental, co = CO$(), S = G.stats;
  const w = G.flags.work || {}, burns = w.burnCount || 0, open = w.tasks ? w.tasks.length : 0;
  await fade(`${C.icon} Wellbeing Session · Class of 2030<br><small>Jackson Hall</small>`, 1500);
  if (n === 1) {
    await say(C, `Hello everyone. I'm ${C.name}, your mental health coach. First year is exciting, and it is also a lot: new people, deadlines, being far from home.`);
    await say(C, 'Stress is normal. What matters is noticing it early and having a plan. Tonight we will talk about that, and everything you share here stays here.');
  } else {
    await say(C, `Good to see you again. Midsems have happened${burns ? ', and I know some of you have had really hard weeks' : ''}. Let's check in.`);
  }
  const topic = await choose(C, `${G.name}, what has been weighing on you most?${S.stress > 60 ? ' You look tired.' : ''}`, ['Academic pressure and deadlines', 'Homesickness and missing family', 'Friendships and fitting in', "Honestly, I'm doing okay"]);
  const advice = [
    `${open ? `You have ${open} open task${open > 1 ? 's' : ''} right now. ` : ''}Break big work into 2-hour blocks, start the hardest one first, and protect your sleep. A tired brain takes twice as long.`,
    'Missing home is a sign you come from love. Call home this week, eat together with friends at Akorno or Hallmark Café, and find people from your region on campus.',
    'Everyone is trying to fit in, even the confident ones. Join one club, sit with someone new at lunch, and be patient: real friendships take a semester.',
    "That's great to hear. Keep doing what works, and check on your friends. Sometimes the people who seem fine are not.",
  ][topic];
  await say(C, advice);
  if (burns && n === 2) await say(C, `You burned out ${burns} time${burns > 1 ? 's' : ''} this semester. That's a signal, not a failure. Let's make a plan: one rest evening a week, no exceptions.`);
  await say(C, 'From today you can also book a one-on-one check-in with me at Natembea, weekdays 09:00 to 16:00. It is free and confidential.');
  co.mh++;
  addStat('stress', -22); addStat('social', 2);
  if (topic === 1) message('Mum', 'Your coach is right, call me anytime! ❤️ We miss you.');
}

// ------------------------------------------------------------ running the schedule
let coachPrompted = null;
function coachUpdate() {
  if (G.mode !== 'play' || dayOf() < 1 || (G.flags.suspended && dayOf() < G.flags.suspended.back)) return;
  const co = CO$();
  const ns = coachNext();
  if (ns) {
    const C = COACHES[ns.who], left = ns.from - G.time;
    if (left < 24 * 60 && left > 4 * 60 && !co.seen['a-' + ns.key]) { co.seen['a-' + ns.key] = 1; message(C.name, `${C.icon} Class of 2030: ${ns.who === 'career' ? 'career coaching' : 'wellbeing'} session ${DAYS[ns.day % 7]} ${clockStr(ns.from)} at Jackson Hall (A4). ${ns.who === 'career' ? (ns.n === 1 ? 'Topic: your CV and internships.' : 'Topic: internships and a mock interview.') : 'Topic: stress, pressure and looking after yourself.'} See you there!`); }
    if (left <= 30 && left > 5 && !co.seen['r-' + ns.key]) { co.seen['r-' + ns.key] = 1; toast(`${C.icon} ${ns.who === 'career' ? 'Career coach' : 'Mental health coach'} session at ${clockStr(ns.from)}, Jackson Hall (A4).`, 'obj'); sfx('blip'); }
  }
  // sessions that ended without you
  for (const s of coachSessionsFrom(dayOf() - 1, 2)) if (G.time > s.to && !co.seen[s.key]) {
    co.seen[s.key] = 'missed';
    message(COACHES[s.who].name, s.who === 'career' ? 'We missed you at the career session. The slides are on the portal, and you can book a slot with me.' : "We missed you at the wellbeing session. No pressure, but my door at Natembea is always open.");
  }
}
function coachHere() {
  const s = coachNow(); if (!s || coachPrompted === s.key) return null;
  const p = W.placeById(COACH_VENUE);
  const inside = G.inside && G.inside.pl && G.inside.pl.id === COACH_VENUE;
  return inside || (p && U.dist(G.player.x, G.player.y, p.x, p.y) < 130) ? s : null;
}
async function runCoachSession(s) {
  coachPrompted = s.key;
  G.busy = true;
  try {
    const C = COACHES[s.who];
    const ch = await choose(C, `${C.icon} Class of 2030, we're starting ${s.who === 'career' ? 'the career session' : 'the wellbeing session'} now. Joining us?`, ['Join the session (1h)', 'Not now']);
    if (ch !== 0) return;
    CO$().seen[s.key] = 'attended';
    if (s.who === 'career') await careerSession(s.n); else await mentalSession(s.n);
    advanceTime(Math.max(30, s.to - G.time));
  } finally { G.busy = false; }
}
const _co2_storyAuto = storyAuto;
storyAuto = async function () {
  coachUpdate();
  if (!G.busy && !G.modal) { const s = coachHere(); if (s) return runCoachSession(s); }
  return _co2_storyAuto();
};

// one-on-one check-ins with the mental health coach at Natembea (after the first session)
const _co2_placeMenu = placeMenu;
placeMenu = async function (pl) {
  if (pl.id === 'S1' && CO$().mh > 0) {
    const h = hourNow(), open = isWeekday() && h >= 9 && h < 16, used = CO$().oneToOne === dayOf();
    const pick = await menu('🏥 Natembea Health Centre', 'Nurses, check-ups, counselling, and your mental health coach.', [
      { label: `${COACHES.mental.icon} One-on-one with ${COACHES.mental.name} (45 min)`, sub: used ? 'You already had a check-in today' : 'Free and confidential · weekdays 09:00–16:00', disabled: !open || used, why: used ? 'One check-in a day. Come back tomorrow.' : 'One-on-ones are on weekdays, 09:00–16:00.' },
      { label: 'Other services (nurse, counselling)' },
    ]);
    if (pick === 0) {
      CO$().oneToOne = dayOf();
      const S = G.stats;
      await say(COACHES.mental, S.stress > 70 ? "Sit down, take a breath. Let's look at your week together and decide what can wait." : S.stress > 40 ? 'Good to see you. What is one thing that would make this week lighter?' : "You seem steady. Let's talk about how to keep it that way.");
      await rest('', 45, { stress: -18 }, '💬 Talking it through…');
      return;
    }
    if (pick !== 1) return;
  }
  return _co2_placeMenu(pl);
};

// sessions in the Tasks planner
if (typeof workPlannerHTML === 'function') {
  const _co2_planner = workPlannerHTML;
  workPlannerHTML = function () {
    const ns = coachNext(), co = CO$();
    let html = `<h4>🧭 Coaches</h4>`;
    if (ns) { const C = COACHES[ns.who]; html += `<div class="wk" style="border-left-color:${ns.who === 'career' ? '#1f4f8a' : '#2e8b6a'}"><div class="wkt">${C.icon} ${ns.who === 'career' ? 'Career coaching' : 'Wellbeing session'} (${ns.n} of 2 this semester)</div><div class="wks"><span>${DAYS[ns.day % 7]} ${clockStr(ns.from)} · Jackson Hall (A4) · ${C.name}</span><button class="small" onclick="setWaypointCode('${COACH_VENUE}');closePhone()">Go</button></div></div>`; }
    html += `<div class="wks"><span>📄 CV: ${co.cv ? 'done' : 'not yet'} · 🎤 Interview practice: ${co.interview ? 'done' : 'not yet'} · 🧠 Wellbeing sessions: ${co.mh}</span></div>`;
    return _co2_planner() + html;
  };
}
