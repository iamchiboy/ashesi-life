// ===== DEADLINES & FOLLOW-UPS: what happens when the player ignores a time-bound story goal =====
// • Chapter 1: orientation (Sunday 16:00–18:30), dinner with the peer mentor (until the cafeterias close at
//   21:00) and the first night's sleep. If the player lets them pass, the story moves on: the mentor texts,
//   catches them up (and offers the Honor Code pledge) at dinner, so nobody is stuck in chapter 1 when classes start.
// • Exams (midterm, final): a fixed window of about a week, weekdays 08:00–18:00, with reminders. Miss it and,
//   as at Ashesi, a medical note from Natembea earns a make-up; without one the exam counts as 0% and the story
//   continues. On Chill pace a missed window is rescheduled once.
// • The inter-class football final has to be played that week, or the team plays without you.
// • Any other story goal left untouched gets friendly follow-ups (day 2, 4 and 7) and comes back as the top
//   free-time idea. No penalties.
// State lives in G.flags.dl.

const SI = (() => {
  const str = (s) => (typeof s.obj === 'string' ? s.obj : '');
  const f = (p) => STORY.findIndex(p);
  const o = { ori: f((s) => s.target === 'O1'), din: f((s) => s.alt && s.target === 'R4'), mid: f((s) => /midterm exam/i.test(str(s))), fin: f((s) => /final exam/i.test(str(s))), foot: f((s) => s.target === 'field') };
  o.sleep = o.din + 1;
  return o;
})();
const EXAMS = {
  [SI.mid]: { key: 'mid', name: 'midterm exam', place: 'the STEM Building (A11)' },
  [SI.fin]: { key: 'fin', name: 'final exam', place: 'the King Engineering Building (A7)' },
};
function DL$() { return (G.flags.dl = G.flags.dl || { exam: {}, stall: null }); }
const mentorFirst = () => COMP.buddy.name.split(' ')[0];
// the last weekday on or before fromDay + days, at 18:00
function weekdayDeadline(fromDay, days) { let d = fromDay + days; while (d % 7 === 0 || d % 7 === 6) d--; return d * 1440 + 18 * 60; }
const dayLabel = (t) => `${DAYS[weekday(t)]} (Week ${Math.floor(dayOf(t) / 7) + 1})`;

// remember when the player was genuinely unwell (fainted or burned out): Natembea can confirm it
const _dl_faint = faint;
faint = async function () { DL$().unwellAt = G.time; return _dl_faint(); };
const _dl_burnout = burnout;
burnout = async function () { DL$().unwellAt = G.time; return _dl_burnout(); };
function wasUnwell() { const dl = DL$(); return G.stats.stress >= 60 || G.stats.energy <= 30 || (dl.unwellAt != null && G.time - dl.unwellAt < 8 * 1440); }

// ------------------------------------------------------------ EXAMS
function examFail(k, why) {
  const ex = EXAMS[k], e = DL$().exam[k];
  e.stage = 'failed';
  G.exams[ex.key] = 0;
  addStat('stress', 6);
  toast(`❌ ${ex.name[0].toUpperCase() + ex.name.slice(1)}: 0%. ${why}`, 'warn');
  if (G.story.i === k) advanceStory();
}
function examTick(k) {
  const ex = EXAMS[k], dl = DL$(), h = hourNow();
  let e = dl.exam[k];
  if (!e) {
    e = dl.exam[k] = { stage: 'open', end: weekdayDeadline(dayOf(), 7) };
    message('Dr. Abena Owusu', `Your ${ex.name} is open: write it in ${ex.place} on any weekday, 08:00–18:00, by ${dayLabel(e.end)} at 18:00. Prepare well!`);
    return;
  }
  const endDay = dayOf(e.end);
  if (e.stage === 'open' || e.stage === 'makeup') {
    if (dayOf() === endDay - 1 && h >= 7 && e.r1 !== e.end) { e.r1 = e.end; message('Registry', `Reminder: your ${e.stage === 'makeup' ? 'make-up ' : ''}${ex.name} must be written by tomorrow, ${dayLabel(e.end)}, 18:00, in ${ex.place}.`); }
    if (dayOf() === endDay && h >= 7 && e.r2 !== e.end) { e.r2 = e.end; message('Registry', `Last day: write your ${e.stage === 'makeup' ? 'make-up ' : ''}${ex.name} in ${ex.place} before 18:00 today.`); }
    if (G.time <= e.end) return;
    if (e.stage === 'makeup') return examFail(k, 'You missed the make-up as well.');
    if (PACE.forgiveMiss && !e.resched) {
      e.resched = true; e.end = weekdayDeadline(dayOf(), 7);
      message('Dr. Abena Owusu', `You missed your ${ex.name} window. On Chill pace it has been rescheduled once: write it by ${dayLabel(e.end)}, 18:00.`);
      return;
    }
    e.stage = 'note'; e.noteBy = weekdayDeadline(dayOf(), 2);
    message('Dr. Abena Owusu', `You did not write the ${ex.name}. If you were unwell, get a medical note from Natembea Health Centre (S1) by ${dayLabel(e.noteBy)}, 18:00, and you can write a make-up. Otherwise it counts as 0%.`);
    sfx('bad');
    return;
  }
  if (e.stage === 'note' && G.time > e.noteBy) examFail(k, 'No medical note was handed in.');
}
// Natembea: ask for a medical note after a missed exam (honesty matters)
function examNoteMenu(add) {
  const k = Object.keys(DL$().exam).map(Number).find((x) => DL$().exam[x].stage === 'note' && G.story.i === x);
  if (k == null) return;
  add('📝 Ask for a medical note (missed exam)', async () => {
    const e = DL$().exam[k], ex = EXAMS[k];
    const c = await choose('nurse', `You need a medical note for the ${ex.name}? Tell me what happened.`, ['"I was genuinely unwell that week."', '"Honestly, I forgot, or I wasn\'t ready."']);
    if (c === 0 && wasUnwell()) {
      await say('nurse', 'Yes, your records show you were not well. Here is your note. Rest, and look after yourself.');
      e.stage = 'makeup'; e.end = weekdayDeadline(dayOf(), 3);
      message('Dr. Abena Owusu', `Medical note received. Write your make-up ${ex.name} in ${ex.place} by ${dayLabel(e.end)}, 18:00.`);
      toast('📝 Medical note accepted: make-up exam scheduled', 'good');
    } else if (c === 0) {
      addStat('rep', -3);
      await say('nurse', 'I checked your records and I see no sign you were unwell. I can only sign a note if it is true. Please be honest with Dr. Owusu.');
      examFail(k, 'The nurse could not sign a note.');
    } else {
      addStat('rep', 2);
      await say('nurse', 'Thank you for being honest. That matters here. Talk to Dr. Owusu, and plan ahead for the next one. You can still do well with your coursework.');
      examFail(k, 'You were honest about it, which counts for something.');
    }
  });
}
// while waiting for a note, the exam hall is closed and the arrow points to Natembea
for (const k of [SI.mid, SI.fin]) {
  const st = STORY[k], _avail = st.avail;
  st.avail = () => {
    const e = DL$().exam[k];
    if (e && e.stage === 'note') return `You missed the ${EXAMS[k].name}. Get a medical note from Natembea (S1) first, or it counts as 0%.`;
    return _avail ? _avail() : null;
  };
}
const _dl_objText = objText;
objText = function (step) {
  const k = STORY.indexOf(step), e = EXAMS[k] && DL$().exam[k];
  if (e && e.stage === 'note') return `Missed ${EXAMS[k].name}: get a medical note at Natembea (S1) by ${dayLabel(e.noteBy)}, or take 0%`;
  if (e && e.stage === 'makeup') return `Write your make-up ${EXAMS[k].name} in ${EXAMS[k].place} by ${dayLabel(e.end)}, 18:00`;
  if (e && e.stage === 'open') return `${_dl_objText(step)} (by ${dayLabel(e.end)})`;
  return _dl_objText(step);
};
const _dl_currentTarget = currentTarget;
currentTarget = function () {
  const k = G.story.i, e = EXAMS[k] && DL$().exam[k];
  if (!G.waypoint && e && e.stage === 'note' && !G.inside) {
    const p = W.placeById('S1');
    if (p) return { x: p.x, y: p.y, name: 'Natembea Health Centre (S1)', cls: true, text: `🩺 ${objText(STORY[k])}` };
  }
  return _dl_currentTarget();
};

// ------------------------------------------------------------ FOOTBALL FINAL (that week)
function footTick() {
  const dl = DL$();
  if (!dl.foot || dl.foot.i !== SI.foot) { dl.foot = { i: SI.foot, end: (dayOf() + 6) * 1440 + 19 * 60 }; return; }
  const f = dl.foot;
  if (dayOf() === dayOf(f.end) && hourNow() >= 8 && !f.r) { f.r = 1; message('Coach Amankwah', 'Last chance: the inter-class final is TODAY at the Sports Field, 15:00–19:00. We need you!'); }
  if (G.time > f.end) {
    G.flags.missedFinal = true; addStat('social', -4);
    message('Coach Amankwah', 'We played the final without you and lost on penalties. The team missed you. There is always next year.');
    advanceStory();
  }
}

// ------------------------------------------------------------ CHAPTER 1 (first Sunday)
function chapterOneTick() {
  const i = G.story.i, h = hourNow(), d = dayOf();
  if (i === SI.ori && (d > 0 || h >= 18.5)) {
    G.flags.missedOrientation = true; addStat('rep', -3);
    message(COMP.buddy.name, `Hi ${G.name}! I'm ${mentorFirst()}, your peer mentor. We missed you at orientation! No stress, I'll catch you up over dinner at Akorno (R4) or Hallmark Café (R5), next to the Hive.`);
    advanceStory();
  } else if (i === SI.din && (d > 0 || h >= 21)) {
    G.flags.missedDinner = true;
    message(COMP.buddy.name, `You didn't make it to dinner. Hope you're okay! Quick survival guide: your class schedule is on your phone (P), and classes start Monday at 8:00 with Leadership in STEM Building 204 (A11). Akorno and Hallmark Café are open 07:00–21:00. Message me anytime!`);
    advanceStory();
  } else if (i === SI.sleep && d >= 1 && h >= 6) {
    message(COMP.buddy.name, "Good morning! First class: Leadership at 8:00 in STEM Building 204 (A11). Don't be late! 🙌");
    advanceStory();
  }
}
// missed orientation? the mentor introduces themselves and offers the Honor Code pledge at dinner
{
  const st = STORY[SI.din], _arrive = st.arrive;
  st.arrive = async function (pl) {
    if (G.flags.missedOrientation && !G.flags.oriCaughtUp) {
      G.flags.oriCaughtUp = true;
      await say('buddy', `There you are, ${G.name}! I'm ${mentorFirst()}, your peer mentor. You missed orientation, so here's the important part.`);
      await say('buddy', 'At Ashesi, exams are written under the Honor Code, with no invigilators. Everyone in your class signed the pledge today.');
      const c = await choose('buddy', 'Will you sign the Ashesi Honor Code pledge too?', ['"I will not lie, cheat or steal, nor tolerate those who do." (Sign it)', 'Sign it, but quietly think rules are made to be bent']);
      if (c === 0) { addStat('rep', 8); G.flags.pledge = true; toast('✍️ You signed the Honor Code. Reputation +8', 'good'); }
      else { addStat('rep', 2); G.flags.pledge = 'doubt'; }
      await say('buddy', `Also: the Hive (R1) hosts Passport Events, about three a month. You need ${typeof PASSPORT_REQUIRED !== 'undefined' ? PASSPORT_REQUIRED : 5} this year, and attendance is taken at the start.`);
    }
    return _arrive.call(this, pl);
  };
}

// ------------------------------------------------------------ FRIENDLY FOLLOW-UPS FOR STALLED GOALS
const MANAGED = new Set([SI.ori, SI.din, SI.sleep, SI.mid, SI.fin, SI.foot]);
function stallTick() {
  const i = G.story.i, dl = DL$();
  if (!dl.stall || dl.stall.i !== i) { dl.stall = { i, since: G.time, n: 0 }; return; }
  if (i < 5 || i >= STORY.length - 1 || MANAGED.has(i)) return;
  const s = STORY[i], st = dl.stall, days = (G.time - st.since) / 1440;
  const due = [2, 4, 7][st.n];
  if (due == null || days < due || hourNow() < 8 || hourNow() > 21) return;
  st.n++;
  const id = targetId(s), p = id && W.placeById(id);
  const how = p ? `Follow the yellow arrow, or open the map (M), to get to ${p.name}.` : s.interview ? 'Just walk up to anyone on campus and press E to talk.' : 'Your phone (P) shows how far you are.';
  const lines = [
    `Hey ${G.name}! How's it going? Your next goal: ${objText(s)}. ${how}`,
    `Checking in again 🙂 Still on: ${objText(s)}. No pressure, it's whenever you're ready. ${how}`,
    `Whenever you're free: ${objText(s)}. I've put it at the top of your free-time ideas.`,
  ];
  message(COMP.buddy.name, lines[st.n - 1]);
}
const _dl_ideasNow = ideasNow;
ideasNow = function () {
  const list = _dl_ideasNow(), dl = DL$(), s = STORY[G.story.i];
  if (dl.stall && dl.stall.i === G.story.i && dl.stall.n >= 2 && s && !MANAGED.has(G.story.i)) {
    const id = targetId(s);
    if (id && W.placeById(id) && !list.some((x) => x.code === id && x.pri >= 99)) { list.push({ pri: 99, text: `⭐ Story: ${objText(s)}`, code: id }); list.sort((a, b) => b.pri - a.pri); }
  }
  return list;
};

// exam / football windows in the morning "Today" summary
const _dl_todayDigest = todayDigest;
todayDigest = function () {
  let html = _dl_todayDigest();
  const k = G.story.i, e = EXAMS[k] && DL$().exam[k];
  if (e && (e.stage === 'open' || e.stage === 'makeup')) html += `<br>🎓 ${e.stage === 'makeup' ? 'Make-up ' : ''}${EXAMS[k].name[0].toUpperCase() + EXAMS[k].name.slice(1)}: by ${dayLabel(e.end)}, 18:00`;
  if (e && e.stage === 'note') html += `<br>🩺 Medical note at Natembea by ${dayLabel(e.noteBy)}`;
  if (k === SI.foot && DL$().foot) html += `<br>⚽ Football final: by ${dayLabel(DL$().foot.end)}, 15:00–19:00`;
  return html;
};

const _dl_storyAuto = storyAuto;
storyAuto = async function () {
  if (!G.busy && !G.modal && G.mode === 'play') {
    const i = G.story.i;
    if (i <= SI.sleep) chapterOneTick();
    else if (EXAMS[i]) examTick(i);
    else if (i === SI.foot) footTick();
    stallTick();
  }
  return _dl_storyAuto();
};
