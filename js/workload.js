// ===== ACADEMIC WORKLOAD =====
// Ashesi is demanding: every week brings assignments with deadlines, announced quizzes,
// group projects with meetings and presentations, plus the midsem and final exams.
// Work on tasks at the library, an empty classroom or your desk. Deadlines raise stress;
// late work loses marks; everything feeds your GPA. Phone → 📋 Tasks shows the planner.
// State lives in G.flags.work so it is saved with the game.

const WK = {
  // weekly assignment plan: [weekday it is set, course key or 'track', title, hours of work, days until due]
  plan: [
    [1, 'calc', 'Problem Set', 3, 3],
    [1, 'lead', 'Reading Reflection', 2, 2],
    [2, 'track', 'Lab Assignment', 3, 3],
    [2, 'comm', 'Essay Draft', 3, 6, 'even'],
    [5, 'fde', 'Design Journal', 2, 5, 'odd'],
  ],
  titles: {
    calc: ['Derivatives', 'Limits & Continuity', 'Integration', 'Optimisation', 'Related Rates'],
    lead: ['"What makes an ethical leader?"', 'Case: The Berekuso water project', 'The Honor Code and you', 'Leading without authority'],
    comm: ['Persuasive essay', 'Argument analysis', 'Op-ed for the Ashesi Ripple', 'Research summary'],
    fde: ['User interviews', 'Problem statement', 'Prototype sketches', 'Testing notes'],
    prog: ['Python loops', 'Lists & dictionaries', 'Functions', 'A trotro fare calculator'],
    eng: ['Circuit analysis', "Ohm's law lab report", 'Statics problems', 'Sensor build'],
    biz: ['Makola pricing study', 'Supply & demand', 'Break-even analysis', 'Market survey'],
  },
  groupCourses: ['comm', 'lead', 'fde', 'track'],
  groupTopics: {
    comm: 'Group presentation: Communication on campus',
    lead: 'Group case analysis: Leadership in Ghanaian business',
    fde: 'Group project: A product for Berekuso',
    prog: 'Group app: Campus food finder',
    eng: 'Group build: Solar phone charger',
    biz: 'Group business plan: A student venture',
  },
};
// fictional classmates; none share a name with the lecturers, staff or your friends
const TEAM_NAMES = ['Kwame Ansah', 'Nana Ama Sarpong', 'Tunde Adeyemi', 'Muthoni Njeri', 'Selorm Dzokoto', 'Adwoa Pokuaa', 'Kobby Antwi', 'Fatima Abdullahi', 'Elikem Agbeko', 'Zainab Ibrahim', 'Kwaku Darko', 'Efua Quansah'];

function W$() {
  if (!G.flags.work) G.flags.work = { tasks: [], done: [], lastDay: -1, seq: 0, grades: { asg: [], grp: [], bigQuiz: [] }, burnDay: -1 };
  return G.flags.work;
}
const courseKey = (k) => (k === 'track' ? G.track : k);
const dueStr = (t) => `${DAYS[weekday(t)].slice(0, 3)} ${clockStr(t)}`;
function timeLeftStr(t) {
  const m = t - G.time;
  if (m < 0) return `${Math.round(-m / 60)}h overdue`;
  if (m < 60) return `${Math.round(m)} min left`;
  if (m < 48 * 60) return `${Math.round(m / 60)}h left`;
  return `${Math.round(m / 1440)} days left`;
}
const workActive = () => G.story.i >= 5; // the workload starts with the first week of classes

// ------------------------------------------------------------ GENERATING WORK
function workNewDay(day) {
  const w = W$();
  const wd = day % 7, week = Math.floor(day / 7);
  for (const [setOn, ck, kind, hours, days, parity] of WK.plan) {
    if (wd !== setOn) continue;
    if (parity === 'even' && week % 2) continue;
    if (parity === 'odd' && !(week % 2)) continue;
    const k = courseKey(ck);
    const pool = WK.titles[k] || ['Assignment'];
    const id = 't' + ++w.seq;
    w.tasks.push({ id, type: 'asg', course: k, title: `${COURSES[k].short} ${kind}: ${pool[week % pool.length]}`, hours: Math.max(1, Math.round(hours * PACE.homework)), prog: 0, q: 0, due: (day + days) * 1440 + 23 * 60 + 59, set: day });
    if (G.story.i >= 5) message(CAST[COURSES[k].lecturer] ? CAST[COURSES[k].lecturer].name : COURSES[k].name, `New on Canvas: ${COURSES[k].short} ${kind}. Due ${dueStr((day + days) * 1440 + 23 * 60 + 59)}. Start early!`);
    if (G.story.i >= 5 && !w.howTold) { w.howTold = 1; setTimeout(() => toast('📝 How to do assignments and readings: go to the Warren Library (A2), an empty classroom, or the desk in your room, and press E to study. Phone → 📋 Tasks has buttons that point the way.', 'obj'), 2500); }
  }
  // announced quiz: Monday announces a bigger quiz in Wednesday's Calculus class
  if (wd === 1) {
    const qd = day + 2;
    const cls = classesOn(qd).find((c) => c.course === 'calc');
    if (cls) { w.tasks.push({ id: 't' + ++w.seq, type: 'quiz', course: 'calc', title: 'Announced quiz: Calculus (5 questions)', due: cls.start, classKey: cls.key }); message(CAST[COURSES.calc.lecturer].name, `Reminder: there is a quiz in Wednesday's class at ${clockStr(cls.start)}. Revise!`); }
  }
  // a new group project every two weeks, starting on Tuesday
  if (wd === 2 && week % 2 === 0) startGroupProject(day, week);
}
function startGroupProject(day, week) {
  const w = W$();
  const k = courseKey(WK.groupCourses[(week / 2) % WK.groupCourses.length]);
  const r = U.rng(day * 17 + 3);
  const names = [...TEAM_NAMES].sort(() => r() - 0.5).slice(0, 3);
  const team = names.map((n, i) => ({ name: n, rel: [0.95, 0.75, 0.35][i] + (r() - 0.5) * 0.15, look: randLook(r, 'student') }));
  const gid = 'g' + ++w.seq;
  const pres = classesOn(day + 9).find((c) => c.course === k) || classesOn(day + 8).find((c) => c.course === k) || classesOn(day + 10).find((c) => c.course === k);
  const presAt = pres ? pres.start : (day + 9) * 1440 + 14 * 60;
  const g = { id: gid, type: 'group', course: k, title: WK.groupTopics[k] || 'Group project', team, hours: 4, prog: 0, q: 0, meetings: 0, slack: false, due: presAt, presPlace: COURSES[k].place,
    steps: [
      { id: gid + 'm1', kind: 'meet', title: 'Kick-off meeting', place: 'A2', from: (day + 1) * 1440 + 16.75 * 60, to: (day + 1) * 1440 + 19 * 60 },
      { id: gid + 'm2', kind: 'meet', title: 'Check-in meeting', place: 'A4', from: (day + 6) * 1440 + 16.75 * 60, to: (day + 6) * 1440 + 19 * 60, checkin: true },
      { id: gid + 'p', kind: 'present', title: 'Final presentation', place: COURSES[k].place, from: presAt - 20, to: presAt + 60 },
    ] };
  w.tasks.push(g);
  message(team[0].name, `Hi! We're in the same ${COURSES[k].short} group: me, ${team[1].name.split(' ')[0]}, ${team[2].name.split(' ')[0]} and you. Kick-off at the Warren Library tomorrow 16:45–19:00. Don't miss it 🙏`);
}

// ------------------------------------------------------------ DEADLINES, STRESS, BURNOUT (runs every frame)
let wkLast = null;
function workUpdate() {
  if (G.mode !== 'play' || !workActive()) { wkLast = G.time; return; }
  const w = W$();
  if (w.lastDay < 0) w.lastDay = dayOf() - 1;
  while (w.lastDay < dayOf()) { w.lastDay++; workNewDay(w.lastDay); }
  const dtMin = wkLast == null ? 0 : U.clamp(G.time - wkLast, 0, 24 * 60);
  wkLast = G.time;
  // deadline pressure: tasks due within a day weigh on you, overdue ones even more
  let pressure = 0;
  for (const t of w.tasks) {
    const left = t.due - G.time;
    if (t.type === 'asg' || t.type === 'group') pressure += left < 0 ? 0.6 : left < 24 * 60 ? 0.3 : left < 48 * 60 ? 0.1 : 0;
  }
  if (dtMin > 0 && pressure > 0) addStatQuiet('stress', pressure * dtMin / 60);
  // missed deadlines
  for (const t of [...w.tasks]) {
    if (t.type === 'asg') {
      if (G.time > t.due + 24 * 60) closeTask(t, 0, 'missed');
      else if (G.time > t.due && !t.lateWarned) { t.lateWarned = true; toast(`⏰ ${t.title} is overdue! Submit within 24h for 70% credit.`, 'warn'); sfx('bad'); }
    } else if (t.type === 'quiz') {
      if (G.time > t.due + 90) closeTask(t, null, G.classLog[t.classKey] === 'attended' ? 'taken' : 'missed');
    } else if (t.type === 'group') {
      for (const s of t.steps) if (!s.done && !s.missed && G.time > s.to) {
        s.missed = true;
        if (s.kind === 'meet') { addStat('rep', -4); message(t.team[0].name, `We waited for you at the ${s.title.toLowerCase()} 😕 Please come next time.`); }
        else { finishGroup(t, true); break; }
      }
    }
  }
  // burnout: if stress hits 100 you crash for the afternoon (once a day)
  if (G.stats.stress >= 100 && w.burnDay !== dayOf() && !G.busy && !G.modal) { w.burnDay = dayOf(); burnout(); }
}
function addStatQuiet(k, v) { G.stats[k] = U.clamp(G.stats[k] + v, 0, 100); }
async function burnout() {
  G.busy = true;
  try {
    await say(null, 'Assignments, quizzes, group meetings, exams… Your head is pounding and you can\'t focus anymore. You need to stop.');
    await fade('😵 Burnout. You spend the afternoon in bed…', 2200);
    advanceTime(5 * 60, { sleep: true });
    G.stats.stress = 55; G.stats.energy = Math.max(G.stats.energy, 40);
    message('Natembea Health Centre', 'Reminder: counselling at Natembea is free and confidential. Rest, eat well, and plan your week. You are not alone.');
    toast('Burnout cost you 5 hours. Plan ahead, rest, and visit Natembea if it gets too much.', 'warn');
  } finally { G.busy = false; }
}
function closeTask(t, grade, how) {
  const w = W$();
  w.tasks.splice(w.tasks.indexOf(t), 1);
  w.done.unshift({ title: t.title, grade, how, at: G.time });
  if (w.done.length > 30) w.done.length = 30;
  if (t.type === 'asg') {
    w.grades.asg.push(grade || 0); gradesFor(t.course).asg.push(grade || 0);
    if (how === 'missed') { addStat('stress', 8); toast(`❌ Missed deadline: ${t.title}. 0%.`, 'warn'); message(CAST[COURSES[t.course].lecturer] ? CAST[COURSES[t.course].lecturer].name : 'Lecturer', `I did not receive your ${t.title}. Please come to office hours.`); }
  }
}

// ------------------------------------------------------------ DOING THE WORK
// replaces the study menu: work on a task, or revise a course for exams
const _wk_studySession = studySession;
studySession = async function (where, hours) {
  if (!workActive()) return _wk_studySession(where, hours);
  const w = W$();
  const tasks = w.tasks.filter((t) => t.type === 'asg' || (t.type === 'group' && t.prog < t.hours));
  const items = tasks.map((t) => ({ label: `📝 ${t.title}`, sub: `${t.type === 'group' ? 'Your part of the group project · ' : ''}${Math.round(t.prog * 10) / 10}/${t.hours}h done · due ${dueStr(t.due)} (${timeLeftStr(t.due)})`, star: t.due - G.time < 24 * 60, task: t }));
  items.push({ label: '📖 Revise a course for quizzes and exams', sub: 'Raises your knowledge, which makes quizzes and exams easier' });
  const pick = await menu(`📚 Work at ${where}`, tasks.length ? `You have ${tasks.length} task${tasks.length > 1 ? 's' : ''} on your plate. You choose 1 or 2 hours of focused work.` : 'No assignments right now. Revise for upcoming quizzes and exams.', items);
  if (pick < 0) return false;
  const it = items[pick];
  if (!it.task) return _wk_studySession(where, hours);
  if (!hours) { hours = await pickStudyHours(`Working on ${it.task.title}`, Math.ceil(it.task.hours - it.task.prog - 1e-6)); if (!hours) return false; }
  return workOnTask(it.task, hours);
};
async function workOnTask(t, hours) {
  if (G.stats.energy < 10) { toast('Too tired to work. Sleep, eat, or grab a coffee first.', 'warn'); return false; }
  const h = Math.min(hours, t.hours - t.prog);
  // quality of this session: knowledge of the course, energy and stress all matter
  const k = G.know[t.course] || 0;
  const f = U.clamp(0.45 + k / 200 + (G.stats.energy > 30 ? 0.12 : -0.05) + (G.stats.stress < 60 ? 0.08 : G.stats.stress > 85 ? -0.12 : 0), 0.3, 1);
  await fade(`📝 ${t.title}…`, 1100);
  t.q = (t.q * t.prog + f * h) / (t.prog + h);
  t.prog += h;
  advanceTime(h * 60, { work: 1.35 });
  addStat('stress', 3);
  G.know[t.course] = Math.min(100, k + Math.round(3 * h));
  G.counters.study++;
  if (t.prog >= t.hours - 1e-6) {
    if (t.type === 'asg') {
      const late = G.time > t.due;
      const grade = t.q * (late ? 0.7 : 1);
      closeTask(t, grade, late ? 'late' : 'on time');
      addStat('stress', Math.round(-10 * PACE.relief));
      sfx('good');
      toast(`✅ Submitted: ${t.title}. Grade ${Math.round(grade * 100)}%${late ? ' (late, −30%)' : ''}`, 'good');
    } else {
      toast(`✅ Your part of "${t.title}" is done. Now the presentation!`, 'good');
      addStat('stress', Math.round(-6 * PACE.relief));
    }
  } else toast(`📝 ${t.title}: ${Math.round(t.prog * 10) / 10}/${t.hours}h done (session quality ${Math.round(f * 100)}%)`);
  return true;
}

// announced quizzes: the class quiz becomes 5 questions and counts extra
const _wk_quiz = quiz;
quiz = async function (course, n, title, opts = {}) {
  const w = G.flags.work;
  const t = w && w.tasks.find((q) => q.type === 'quiz' && q.course === course && Math.abs(G.time - q.due) < 120);
  if (!t) return _wk_quiz(course, n, title, opts);
  const score = await _wk_quiz(course, 5, 'Announced quiz', opts);
  w.grades.bigQuiz.push(score); gradesFor(course).bq.push(score);
  closeTask(t, score, 'taken');
  toast(`📝 Announced quiz: ${Math.round(score * 100)}%`, score >= 0.6 ? 'good' : 'warn');
  return score;
};

// ------------------------------------------------------------ GROUP MEETINGS AND PRESENTATIONS (start when you arrive)
function groupStepHere() {
  const w = G.flags.work;
  if (!w || G.inside) return null;
  for (const g of w.tasks) {
    if (g.type !== 'group') continue;
    for (const s of g.steps) {
      if (s.done || s.missed || G.time < s.from || G.time > s.to) continue;
      const p = W.placeById(s.place) || W.codeToPlace(s.place);
      if (p && U.dist(G.player.x, G.player.y, p.x, p.y) < 120) return { g, s };
    }
  }
  return null;
}
async function runGroupStep(g, s) {
  G.busy = true;
  const [a, b, c] = g.team;
  const T = (m) => ({ name: m.name, role: `${COURSES[g.course].short} group`, look: m.look });
  try {
    if (s.kind === 'meet' && !s.checkin) {
      await say(T(a), `You came! Okay team, ${g.title}. Let's split the work: research, slides, script and the demo.`);
      await say(T(b), 'I can do the research. Who wants the slides?');
      await say(T(c), 'Eh… I have a lot this week. Put me on the easy part.');
      await choose(null, 'What do you take on?', ['The script and the presenting (4h of work)']);
      await say(T(a), 'Great. Check-in at Jackson Hall next week, 16:45–19:00. Let\'s finish early this time!');
      advanceTime(90, { work: 1.1 }); addStat('social', 6);
    } else if (s.kind === 'meet') {
      await say(T(a), `Check-in time. ${b.name.split(' ')[0]}, the research looks solid. My slides are almost done.`);
      if (c.rel < 0.55) {
        g.slack = true;
        await say(T(c), "Sorry guys… I haven't started my part. Assignments have been crazy.");
        const ch = await choose(null, `${c.name.split(' ')[0]} hasn't done their part. What do you do?`, ['Cover their part yourself (+2h of work for you)', `Encourage ${c.name.split(' ')[0]} and set a firm deadline`, 'Tell the lecturer about it']);
        if (ch === 0) { g.hours += 2; g.cover = true; addStat('stress', 8); addStat('rep', 4); await say(T(a), 'You are a lifesaver. Thank you!'); }
        else if (ch === 1) { c.rel += 0.35; addStat('rep', 3); await say(T(c), "You're right. I'll finish by Sunday, I promise."); }
        else { g.reported = true; addStat('rep', -2); await say(null, 'The lecturer thanks you and says each member will be graded on their own contribution.'); }
      } else await say(T(c), 'My part is done too. We are actually ahead of schedule!');
      await say(T(a), `Remember: presentation ${dueStr(g.due)} in ${COURSES[g.course].room}.`);
      advanceTime(60, { work: 1.1 });
    } else {
      await fade(`🎤 ${g.title}<br><small>${COURSES[g.course].room}</small>`, 1200);
      await say(CAST[COURSES[g.course].lecturer] ? COURSES[g.course].lecturer : null, `Next group: ${g.title}. You have ten minutes. Then questions.`);
      if (g.prog < g.hours) await say(null, `Your part isn't finished (${Math.round(g.prog * 10) / 10}/${g.hours}h). You improvise the rest…`);
      const qa = await quiz(g.course, 2, 'Questions from the class');
      s.done = true;
      finishGroup(g, false, qa);
      advanceTime(60, { work: 1.2 });
      G.busy = false;
      return;
    }
    s.done = true; g.meetings++;
    toast(`👥 ${s.title} done (${g.meetings}/2 meetings)`, 'good');
  } finally { G.busy = false; }
}
function finishGroup(g, noShow, qa = 0) {
  const w = W$();
  const mine = g.prog >= g.hours ? g.q : (g.prog / g.hours) * g.q * 0.8;
  const teamWork = g.team.reduce((s, m) => s + U.clamp(m.rel, 0, 1), 0) / g.team.length;
  const slackHit = g.slack && !g.cover && !g.reported ? 0.12 : 0;
  let grade = noShow ? mine * 0.3 : U.clamp(0.45 * mine + 0.25 * teamWork + 0.15 * (g.meetings / 2) + 0.15 * qa - slackHit, 0, 1);
  w.tasks.splice(w.tasks.indexOf(g), 1);
  w.grades.grp.push(grade); gradesFor(g.course).grp.push(grade);
  w.done.unshift({ title: g.title, grade, how: noShow ? 'no-show' : 'presented', at: G.time });
  if (noShow) { addStat('rep', -10); addStat('stress', 10); toast(`❌ You missed your group presentation! Group grade ${Math.round(grade * 100)}%`, 'warn'); message(g.team[0].name, 'Where were you?! We presented without you. Not cool.'); }
  else { addStat('stress', -12); addStat('social', 6); sfx('good'); toast(`🎉 Presentation done! Group grade ${Math.round(grade * 100)}%`, 'good'); }
}

// ------------------------------------------------------------ GPA: coursework, assignments, group work, quizzes, exams
// ------------------------------------------------------------ GPA: per-course grades on the Ghanaian 4.0 scale
// Each course gets a percentage from its own components; the percentage becomes grade points
// (A+ 85-100 and A 80-84 = 4.0, B+ 75-79 = 3.5, B 70-74 = 3.0, C+ 2.5, C 2.0, D+ 1.5, D 50-54 = 1.0,
// below 50 = 0), and the GPA is the average of the course grade points.
function gradesFor(k) {
  const w = W$();
  if (!w.grades.byCourse) w.grades.byCourse = {};
  return (w.grades.byCourse[k] = w.grades.byCourse[k] || { asg: [], grp: [], bq: [] });
}
const GRADE_BANDS = [[85, 'A+', 4.0], [80, 'A', 4.0], [75, 'B+', 3.5], [70, 'B', 3.0], [65, 'C+', 2.5], [60, 'C', 2.0], [55, 'D+', 1.5], [50, 'D', 1.0], [0, 'E', 0]];
function gradeOf(pct) { return GRADE_BANDS.find((b) => pct >= b[0]) || GRADE_BANDS[GRADE_BANDS.length - 1]; }
// weights: attendance 10, in-class quizzes 15, assignments 25, group project 10, announced quizzes 5, midsem 15, final 20
function courseScore(k) {
  const c = G.courses[k], w = G.flags.work, avg = (a) => (a && a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const bc = w && w.grades && w.grades.byCourse ? w.grades.byCourse[k] : null;
  const legacy = w && w.grades && !w.grades.byCourse; // saves from before per-course tracking
  const parts = [];
  if (c && c.tot > 0) parts.push([c.att / c.tot, 10]);
  if (c && c.quiz.length) parts.push([avg(c.quiz), 15]);
  const asg = bc ? avg(bc.asg) : legacy ? avg(w.grades.asg) : null; if (asg != null) parts.push([asg, 25]);
  const grp = bc ? avg(bc.grp) : legacy ? avg(w.grades.grp) : null; if (grp != null) parts.push([grp, 10]);
  const bq = bc ? avg(bc.bq) : null; if (bq != null) parts.push([bq, 5]);
  if (G.exams.mid != null) parts.push([G.exams.mid, 15]);
  if (G.exams.fin != null) parts.push([G.exams.fin, 20]);
  if (!parts.length) return null;
  let pct = (parts.reduce((s, p) => s + p[0] * p[1], 0) / parts.reduce((s, p) => s + p[1], 0)) * 100;
  if (G.flags.honorPenalty) pct -= 15;
  return U.clamp(pct, 0, 100);
}
gpa = function () {
  const pts = activeCourses().map(courseScore).filter((p) => p != null).map((p) => gradeOf(p)[2]);
  return pts.length ? pts.reduce((s, x) => s + x, 0) / pts.length : null;
};

// ------------------------------------------------------------ PLANNER (Phone → 📋 Tasks) & HUD
function workPlannerHTML() {
  const w = W$();
  if (!workActive()) return '<h3>📋 Tasks</h3><p class="muted">Your coursework starts with the first week of classes.</p>';
  const rows = [];
  const tasks = [...w.tasks].sort((a, b) => a.due - b.due);
  for (const t of tasks) {
    const urgent = t.due - G.time < 24 * 60, over = t.due < G.time;
    const col = over ? '#c0392b' : urgent ? '#d35400' : '#2e7d32';
    if (t.type === 'asg') rows.push(`<div class="wk"><div class="wkt">📝 ${t.title}</div><div class="wkb"><i style="width:${(t.prog / t.hours) * 100}%"></i></div><div class="wks"><span>${Math.round(t.prog * 10) / 10}/${t.hours}h</span><span style="color:${col};font-weight:700">Due ${dueStr(t.due)} · ${timeLeftStr(t.due)}</span></div><div class="wks"><span>Work on it at:</span><span><button class="small" onclick="setWaypointCode('A2');closePhone()">📚 Library</button> <button class="small" onclick="setWaypointCode('${G.hall}');closePhone()">🛏️ My desk</button></span></div></div>`);
    else if (t.type === 'quiz') rows.push(`<div class="wk"><div class="wkt">❗ ${t.title}</div><div class="wks"><span>In class, ${COURSES[t.course].room}</span><span style="color:${col};font-weight:700">${dueStr(t.due)} · ${timeLeftStr(t.due)}</span></div></div>`);
    else {
      const next = t.steps.find((s) => !s.done && !s.missed);
      rows.push(`<div class="wk"><div class="wkt">👥 ${t.title}</div><div class="wks"><span>Team: ${t.team.map((m) => m.name.split(' ')[0]).join(', ')} + you</span></div><div class="wkb"><i style="width:${(t.prog / t.hours) * 100}%"></i></div><div class="wks"><span>Your part ${Math.round(t.prog * 10) / 10}/${t.hours}h · meetings ${t.meetings}/2</span></div>${next ? `<div class="wks"><span style="color:${G.time >= next.from ? '#d35400' : '#555'};font-weight:700">Next: ${next.title}, ${dueStr(next.from)}–${clockStr(next.to)} at ${(W.placeById(next.place) || W.codeToPlace(next.place) || {}).name || next.place}</span><button class="small" onclick="setWaypointCode('${next.place}');closePhone()">Go</button></div>` : ''}</div>`);
    }
  }
  // exams from the story
  const si = G.story.i;
  if (si >= 16 && si <= 18) rows.push('<div class="wk exam"><div class="wkt">🎓 Mid-semester exam</div><div class="wks"><span>STEM Building (A11), weekdays 08:00–18:00 · revise first!</span></div></div>');
  if (si >= 23 && si <= 25) rows.push('<div class="wk exam"><div class="wkt">🎓 Final exam</div><div class="wks"><span>King Engineering Building (A7), weekdays · revise first!</span></div></div>');
  const grades = (a) => (a.length ? Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 100) + '%' : '—');
  return `<h3>📋 Tasks & Deadlines</h3>
    <p class="muted">Work on assignments at the Warren Library, an empty classroom or your desk. Late work gets 70%; more than a day late gets 0.</p>
    ${rows.length ? rows.join('') : '<div class="objbox">🎉 Nothing due right now. Revise, rest, or enjoy the weekend!</div>'}
    <h4>Grades so far</h4>
    <div class="wks"><span>Assignments ${grades(w.grades.asg)}</span><span>Group work ${grades(w.grades.grp)}</span><span>Announced quizzes ${grades(w.grades.bigQuiz)}</span></div>
    ${w.done.length ? `<h4>Recently finished</h4>${w.done.slice(0, 6).map((d) => `<div class="wks"><span>${d.title}</span><b>${d.grade == null ? d.how : Math.round(d.grade * 100) + '% · ' + d.how}</b></div>`).join('')}` : ''}`;
}
const _wk_renderPhone = renderPhone;
renderPhone = function () {
  if (phoneTab === 'tasks') {
    document.querySelectorAll('#phoneTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === 'tasks'));
    $('phoneBody').innerHTML = workPlannerHTML();
    return;
  }
  _wk_renderPhone();
};
(function () {
  const btn = document.querySelector('#phoneTabs [data-t="tasks"]');
  if (btn) btn.onclick = () => { phoneTab = 'tasks'; renderPhone(); };
  const st = document.createElement('style');
  st.textContent = `.wk{background:#fff;border:1px solid #e3d6bd;border-left:4px solid #7a1f2b;border-radius:8px;padding:8px 10px;margin:7px 0}.wk.exam{border-left-color:#d9a441;background:#fff8e6}.wkt{font-weight:700;font-size:14px;margin-bottom:4px}.wkb{height:7px;background:#eee;border-radius:4px;overflow:hidden;margin:4px 0}.wkb i{display:block;height:100%;background:#7a1f2b}.wks{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;margin:2px 0}
  #workBadge{position:fixed;left:14px;top:205px;background:rgba(122,31,43,.92);color:#fff;border:2px solid #d9a441;border-radius:10px;padding:5px 10px;font-size:13px;font-weight:700;cursor:pointer;display:none;z-index:20;box-shadow:0 3px 10px rgba(0,0,0,.35)}#workBadge.hot{animation:wkPulse 1.2s infinite}@keyframes wkPulse{50%{background:rgba(192,57,43,.95)}}`;
  document.head.appendChild(st);
  const b = document.createElement('div'); b.id = 'workBadge'; b.onclick = () => openPhone('tasks'); document.body.appendChild(b);
})();
function workBadge() {
  const b = $('workBadge');
  if (!b) return;
  const w = G.flags.work;
  if (G.mode !== 'play' || !w || !workActive() || !w.tasks.length) { b.style.display = 'none'; return; }
  const soon = w.tasks.filter((t) => t.due - G.time < 24 * 60).length;
  b.style.display = 'block';
  b.classList.toggle('hot', soon > 0);
  b.textContent = `📋 ${w.tasks.length} task${w.tasks.length > 1 ? 's' : ''}${soon ? ` · ${soon} due soon!` : ''}`;
}

// ------------------------------------------------------------ HOOK INTO THE LOOP
const _wk_storyAuto = storyAuto;
storyAuto = async function () {
  workUpdate();
  workBadge();
  if (!G.busy && !G.modal) { const h = groupStepHere(); if (h) return runGroupStep(h.g, h.s); }
  return _wk_storyAuto();
};
// help text
(function () {
  const help = document.querySelector('#help table');
  if (help) help.insertAdjacentHTML('beforeend', '<tr><td><kbd>P</kbd> → 📋</td><td>Tasks: assignments, announced quizzes, group projects and exams, with deadlines</td></tr>');
})();
