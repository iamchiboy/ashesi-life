// ===== MULTIPLE ENDINGS =====
// At the end of Year One every ending you earned plays as a short scene, problems first, then
// achievements, then a closing chat with your roommate that recaps the year. Some combinations
// add an extra title. A student found guilty by the Honor Council is suspended for one semester.

const SEMESTER_WEEKS = 13; // a semester is 3 months
const FOUNDER_TARGET = 500000; // startup valuation (GH₵) for "The Founder" ending

const ENDINGS = {
  honor: { icon: '🚫', title: 'The Honor Council Hearing', test: (x) => x.guilty },
  probation: { icon: '📉', title: 'Academic Probation', test: (x) => x.gpa < 2 },
  burnout: { icon: '😮‍💨', title: 'Running on Empty', test: (x) => x.burns >= 2 || x.stress >= 85 },
  dean: { icon: '🎓', title: "Dean's List", test: (x) => x.gpa >= 3.5 && !x.guilty },
  founder: { icon: '🚀', title: 'The Founder', test: (x) => x.val >= FOUNDER_TARGET },
  leader: { icon: '🦁', title: 'The Leader', test: (x) => x.rep >= 75 && x.social >= 70 },
  champion: { icon: '🏆', title: 'The Champion', test: (x) => x.trophies >= 1 },
};
const ENDING_ORDER = ['honor', 'probation', 'burnout', 'dean', 'founder', 'leader', 'champion'];

// fictional supporting characters for the ending scenes
const looks = (seed, role, o = {}) => Object.assign(randLook(U.rng(seed), role), o);
const EP = {
  council: { name: 'Honor Council Chair', role: 'Student Honor Council', look: looks(301, 'student', { top: '#7a1f2b', tee: false }) },
  advisor: { name: 'Dr. Esi Boateng', role: 'Faculty Advisor', look: looks(302, 'lecturer', { female: true, hair: 'bun', bottomType: 'skirt' }) },
  nurse: { name: 'Nurse Adjoa', role: 'Natembea Health Centre', look: looks(303, 'lecturer', { female: true, top: '#ffffff', bottomType: 'skirt', bottom: '#ffffff', hair: 'bun' }) },
  counsellor: { name: 'Mr. Kofi Larbi', role: 'Counsellor, Natembea', look: looks(304, 'lecturer', { top: '#2e6b8a' }) },
  dean: { name: 'The Dean', role: 'Academic Affairs', look: looks(305, 'lecturer', { top: '#2c3e50', tie: '#7a1f2b' }) },
  investor: { name: 'Mrs. Akosua Darko', role: 'Angel investor', look: looks(306, 'lecturer', { female: true, top: '#1f2a44', bottomType: 'pants', glasses: true }) },
  classmate: { name: 'Your classmates', role: 'Class of 2030', look: looks(307, 'student') },
};

function endingFacts() {
  const w = G.flags.work || {}, sp = G.flags.sports || {};
  return {
    gpa: gpa() ?? 0, rep: G.stats.rep, social: G.stats.social, val: valuation(),
    guilty: G.flags.honor === 'cheated' && !G.flags.confessed,
    burns: w.burnCount || 0, stress: G.flags.preEndStress ?? G.stats.stress, trophies: sp.trophies || 0,
  };
}
function earnedEndings(x = endingFacts()) { return ENDING_ORDER.filter((k) => ENDINGS[k].test(x)); }
function comboTitles(e, x) {
  const has = (...k) => k.every((q) => e.includes(q)), out = [];
  if (has('dean', 'founder')) out.push('🌟 The Complete Student');
  if (has('dean', 'burnout')) out.push('⚖️ Top Marks, High Cost');
  if (G.flags.confessed && e.includes('dean')) out.push('🌿 Comeback Scholar');
  if (has('leader', 'champion')) out.push('🦁 Captain Material');
  if (has('probation', 'founder')) out.push('⚠️ Hustle vs. Books');
  if (has('dean', 'founder', 'leader', 'champion') && !e.some((k) => ['honor', 'probation', 'burnout'].includes(k))) out.push('👑 Legend of the Hill');
  return out;
}

// move to a place for a scene (actors walk in around you there)
function sceneAt(id) {
  if (G.inside) exitInterior(true);
  const p = W.placeById(id); if (!p) return;
  setPlayerPos(...roadsideNear(p.x, p.y + 40));
  ACTORS.length = 0;
}
const cardOf = (k) => `${ENDINGS[k].icon} ${ENDINGS[k].title}`;

const SCENES = {
  async honor() {
    sceneAt('A1');
    await fade(`${cardOf('honor')}<br><small>Radichel Hall · a closed meeting room</small>`, 1800);
    await say(EP.council, `${G.name}, the Honor Council has reviewed the midterm case: the leaked answers, the identical scripts, and your denial to Dr. Owusu.`);
    if (G.flags.sharedLeak) await say(EP.council, 'We also found that you forwarded the answers to other students. Because of that, more people were involved.');
    await say('jerome', "I told them the truth. I'm sorry… I couldn't keep lying.");
    const c = await choose(EP.council, 'Before we decide, do you have anything to say?', ['"I took the answers, and I lied about it. I’m truly sorry."', '"I did nothing wrong. This is unfair."']);
    // the Council weighs the violation
    const w = G.flags.work, noShows = w ? w.done.filter((d) => d.how === 'no-show').length : 0;
    const weight = [
      ['Used leaked exam answers', 1],
      ['Denied it when first asked', 1],
      G.flags.sharedLeak && ['Spread the answers to other students', 2],
      c === 1 ? ['Kept denying at the hearing', 2] : ['Admitted the truth at the hearing', -1],
      noShows > 0 && ['Earlier record: missed a group presentation', 1],
    ].filter(Boolean);
    const total = weight.reduce((s, x) => s + x[1], 0);
    G.flags.verdict = total >= 5 ? 'expelled' : 'suspended';
    G.flags.verdictWhy = weight.map((x) => x[0]);
    await say(EP.council, 'The Council considered: ' + weight.map((x) => x[0].toLowerCase()).join('; ') + '.');
    if (G.flags.verdict === 'expelled') {
      await say(EP.council, 'Given the weight of these violations, the Council finds you responsible and you are expelled from Ashesi University.');
      await say('drOwusu', "I'm sorry it has come to this. I hope you carry this lesson wherever you go next.");
    } else {
      await say(EP.council, `The Council finds you responsible for violating the Honor Code. ${c === 0 ? 'Your honesty today was taken into account. ' : ''}The sanction is suspension for one semester.`);
      await say('drOwusu', 'This is serious, but it does not have to define you. Use the time well, and come back ready to earn back trust.');
    }
  },
  async probation() {
    sceneAt('A1');
    await fade(`${cardOf('probation')}<br><small>A letter from the Registry</small>`, 1800);
    await say(null, `"Dear ${G.name}, your cumulative GPA of ${gpa().toFixed(2)} is below 2.00. You are placed on academic probation for the next semester."`);
    await say(EP.advisor, "Sit down, please. This is not the end. It is a warning, and warnings are useful.");
    await say(EP.advisor, 'Here is the plan: tutoring at the library twice a week, attend every class, and see me every week. Raise your GPA to 2.0 and you come off probation.');
    G.flags.probation = true;
  },
  async burnout() {
    sceneAt(G.hall || 'H1');
    await fade(`${cardOf('burnout')}<br><small>Your hall room, late at night</small>`, 1800);
    await say('roommate', `${G.name}? ${G.name}! You're shaking. Come on, we're going to Natembea right now.`);
    await say(EP.nurse, 'Exhaustion, not enough sleep, too much stress. Your body is telling you something. Listen to it.');
    await say(EP.counsellor, 'Many students feel this, especially in first year. Asking for help is a strength. My door is open every weekday.');
    await say(null, 'You made it through, but at a cost. Year Two: learn to rest before you break.');
  },
  async dean() {
    sceneAt('A1');
    await fade(`${cardOf('dean')}<br><small>An email, then a reception in Radichel Hall</small>`, 1800);
    await say(EP.dean, `Congratulations, ${G.name}. With a GPA of ${gpa().toFixed(2)}, you have been named to the Dean's List.`);
    const best = activeCourses().map((k) => [k, typeof courseScore === 'function' ? courseScore(k) : null]).filter((c) => c[1] != null);
    if (best.length) await say(null, '📜 ' + best.map(([k, p]) => `${COURSES[k].short}: ${gradeOf(p)[1]}`).join(' · '));
    await say('drOwusu', G.flags.honor === 'reported' ? 'Brilliant and honest. That combination is rare. Well done.' : 'Well deserved. Keep that discipline next year.');
  },
  async founder() {
    sceneAt('C1');
    const s = G.startup;
    await fade(`${cardOf('founder')}<br><small>Demo Day at the Entrepreneurship & Innovation Centre</small>`, 1800);
    await say('me', `Good evening. This is ${s.name}. We started as a class project, and today we are worth ${U.fmtMoney(valuation())}.`);
    await say(EP.investor, `${U.fmtMoney(s.total)} in profit already, from a first-year student? I would like to meet next week to talk about investment.`);
    await say('mrAsare', 'From a classroom idea to a real business. Year Two: scale it.');
  },
  async leader() {
    sceneAt('O1');
    await fade(`${cardOf('leader')}<br><small>Archer Cornfield Courtyard</small>`, 1800);
    await say(EP.classmate, `We voted. ${G.name}, we want you as our class representative!`);
    await say('buddy', "People trust you. You treat everyone fairly, and you show up. That's what leadership looks like here.");
    await say('me', "Thank you. I'll do my best to deserve it.");
  },
  async champion() {
    sceneAt('field');
    const sp = G.flags.sports, club = Object.keys(sp.clubs)[0], c = club && typeof SPORT_CLUBS !== 'undefined' ? SPORT_CLUBS[club] : null;
    await fade(`${cardOf('champion')}<br><small>Trophy presentation at the Sports Field</small>`, 1800);
    await say('coach', `${sp.trophies} league trophy${sp.trophies > 1 ? 'ies' : ''} and a ${sp.wins}–${sp.losses} record! ${c ? `The ${c.short} team` : 'Your team'} could not have done it without you.`);
    if (c) await say({ name: c.captain, role: `Captain, ${c.name}`, look: captainLook(club) }, `${c.icon} Lift it up! You earned this.`);
    await say(null, 'Healthy body, healthy mind, and a trophy to prove it.');
  },
};
async function closingScene(e) {
  sceneAt(G.hall || 'H1');
  if (!e.length) {
    await fade('🌱 Survivor of First Year<br><small>A quiet evening on the hill</small>', 1800);
    await say('roommate', `Look, ${G.name}. You can see Accra's lights from here.`);
    await say('roommate', 'No big drama this year. We just showed up, did the work and figured it out.');
    await say(null, "You made it up the hill. That's no small thing.");
    return;
  }
  await fade('🌙 Back on the hill<br><small>Your hall, after everything</small>', 1500);
  const bits = { honor: 'that hearing was rough', probation: 'probation is a wake-up call', burnout: 'you scared me at Natembea', dean: 'Dean\'s List', founder: `a real startup`, leader: 'class rep', champion: 'a trophy' };
  const good = e.filter((k) => ['dean', 'founder', 'leader', 'champion'].includes(k)).map((k) => bits[k]);
  const bad = e.filter((k) => ['honor', 'probation', 'burnout'].includes(k)).map((k) => bits[k]);
  const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]);
  await say('roommate', good.length ? `${list(good).replace(/^./, (m) => m.toUpperCase())}? In first year? ${G.name}, that's crazy.` : `What a year, ${G.name}.`);
  if (bad.length) await say('roommate', `I won't lie, ${list(bad)}. But you're still here, and that counts.`);
  await say('roommate', 'Year Two, we go again. Together.');
}

// replace the results screen: endings first, then the summary with every title
const _en_showEnding = showEnding;
showEnding = async function () {
  const x = endingFacts(), e = earnedEndings(x);
  G.flags.endings = e;
  const back = { x: G.player.x, y: G.player.y };
  G.busy = true;
  try {
    for (const k of e) { await SCENES[k](); if (G.flags.verdict === 'expelled') break; }
    if (G.flags.verdict === 'expelled') await expelledFarewell(); else await closingScene(e);
  } finally { G.busy = false; }
  setPlayerPos(back.x, back.y); ACTORS.length = 0;
  const done = _en_showEnding();
  // add the endings and extra titles to the results screen
  const titles = document.querySelector('#endBody .titles');
  if (titles) {
    const extra = comboTitles(e, x);
    if (x.trophies >= 1) extra.unshift('🏆 League Champion');
    titles.insertAdjacentHTML('beforeend', extra.map((t) => `<span>${t}</span>`).join(''));
    titles.insertAdjacentHTML('beforebegin', `<p class="endings"><b>Your endings:</b> ${e.length ? e.map(cardOf).join(' · ') : '🌱 Survivor of First Year'}</p>`);
  }
  const last = document.querySelector('#endBody .muted:last-child');
  if (G.flags.verdict === 'expelled') {
    if (titles) titles.insertAdjacentHTML('afterbegin', '<span>⛔ Expelled</span>');
    const en = document.querySelector('#endBody .endings'); if (en) en.innerHTML = '<b>Your ending:</b> ⛔ Expelled by the Honor Council';
    if (last) last.textContent = 'This save has ended. Start a new game to climb the hill again, and choose differently.';
    $('endContinue').textContent = 'Start a new game';
    G.flags.expelled = true;
    try { localStorage.removeItem(SAVE_KEY); } catch (err) {}
    await done;
    location.reload();
    return new Promise(() => {}); // the page is reloading to the title screen
  }
  if (e.includes('honor') && last) last.textContent = 'Your suspension starts now. You will return to campus next semester.';
  await done;
  if (e.includes('honor')) await serveSuspension();
};

async function expelledFarewell() {
  sceneAt(G.hall || 'H1');
  await fade('⛔ Expelled<br><small>Packing up your hall room</small>', 1800);
  await say('roommate', `I can't believe you're leaving, ${G.name}. I'll help you carry your things to the gate.`);
  await say('buddy', 'One bad choice, then a lie to cover it. I wish you had told the truth from the start.');
  const gate = W.places.find((p) => p.type === 'gate');
  if (gate) setPlayerPos(...roadsideNear(gate.x - 120, gate.y - 100));
  ACTORS.length = 0;
  await say('officer', `Take care of yourself, ${G.name}. Learn from this.`);
  await say(null, 'You take one last look up the hill. Integrity, it turns out, was the real exam.');
}
// an expelled save is over: never write it again
const _en_saveGame = saveGame;
saveGame = function () { if (G.flags && G.flags.expelled) return; return _en_saveGame.apply(this, arguments); };

// one semester at home, then back up the hill
async function serveSuspension() {
  G.busy = true;
  try {
    await fade('🏠 Suspended for one semester<br><small>Three months at home…</small>', 2600);
    const start = dayOf();
    let day = start + SEMESTER_WEEKS * 7; while (day % 7 !== 1) day++; // back on a Monday, one semester (13 weeks) later
    G.time = day * 1440 + 8 * 60;
    // nothing piles up while you were away: no missed classes, deadlines or fitness loss
    G.lastDay = day; G.classChecked = G.time;
    const w = G.flags.work; if (w) { w.tasks = []; w.lastDay = day - 1; }
    const sp = G.flags.sports; if (sp) { sp.lastDecay = day; for (const k of Object.keys(sp.clubs)) sp.clubs[k].joined = day; }
    G.stats.stress = 30; G.stats.energy = 90; G.stats.hunger = 85;
    G.flags.suspended = { from: start, back: day };
    if (G.inside) exitInterior(true);
    const gate = W.places.find((p) => p.type === 'gate');
    if (gate) setPlayerPos(...roadsideNear(gate.x - 120, gate.y - 100));
    await fade(`📅 ${DAYS[day % 7]}, Week ${Math.floor(day / 7) + 1}<br><small>Back at the Ashesi gate</small>`, 1600);
    await say('officer', `${G.name}… welcome back. Everyone gets a second chance on this hill. Make it count.`);
    message('Dr. Owusu', 'Welcome back. My office hours are on Thursdays. I mean it: come and talk about how this semester will be different.');
    saveGame(true);
  } finally { G.busy = false; }
}

// ------------------------------------------------------------ hooks into the story and other systems
// remember stress before the party lowers it, for the burnout ending
(function () {
  const step = STORY.find((s) => typeof s.obj === 'string' && s.obj.includes('Bliss Lounge'));
  if (!step || !step.arrive) return;
  const arrive = step.arrive;
  step.arrive = async function () { G.flags.preEndStress = G.stats.stress; return arrive.apply(this, arguments); };
})();
// count burnouts
if (typeof burnout === 'function') {
  const _en_burnout = burnout;
  burnout = async function () { const w = G.flags.work; if (w) w.burnCount = (w.burnCount || 0) + 1; return _en_burnout(); };
}
// probation: weekly advisor reminder until the GPA is back to 2.0
const _en_storyAuto = storyAuto;
storyAuto = async function () {
  if (G.flags.probation && G.mode === 'play') {
    const gp = gpa();
    if (gp != null && gp >= 2) { G.flags.probation = false; message('Dr. Esi Boateng', `Your GPA is ${gp.toFixed(2)}. You are off academic probation. I'm proud of you!`); toast('✅ Off academic probation!', 'good'); }
    else if (weekday() === 1 && G.flags.probWeek !== dayOf()) { G.flags.probWeek = dayOf(); message('Dr. Esi Boateng', `Probation check-in: your GPA is ${gp != null ? gp.toFixed(2) : '—'}. Target 2.00. Go to tutoring at the library and don't miss classes.`); }
  }
  return _en_storyAuto();
};
if (typeof workPlannerHTML === 'function') {
  const _en_planner = workPlannerHTML;
  workPlannerHTML = function () {
    let top = '';
    if (G.flags.probation) top += `<div class="wk" style="border-left-color:#c0392b"><div class="wkt">📉 Academic probation</div><div class="wks"><span>GPA ${gpa() != null ? gpa().toFixed(2) : '—'} · target 2.00</span></div></div>`;
    if (G.flags.suspended) top += `<div class="wks"><span>🚫 Honor Code suspension served (one semester).</span></div>`;
    return top + _en_planner();
  };
}
