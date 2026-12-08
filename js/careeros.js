// ===== CareerOS (in-game version) =====
// Ashesi's Career Services team asks students to use CareerOS. Your career coach introduces it at
// the first career session, and it appears on your HillPhone (💼 tab). This is a simplified,
// fictional mock-up of a few features CareerOS advertises: a resume score with AI bullet rewrites,
// internship matches, an application pipeline (Saved → Applied → Interviewing → Offer) and an AI
// career coach chat. Companies are fictional. CareerOS is a product of its owners; this fan game is
// not affiliated with or endorsed by them. State lives in G.flags.cos.

const COS_ROLES = [
  { id: 'r1', co: 'TechHub Africa', role: 'Software Engineering Intern', place: 'Accra', tags: ['prog', 'calc'], min: 45 },
  { id: 'r2', co: 'Volta Energy Labs', role: 'Engineering Intern (solar mini-grids)', place: 'Tema', tags: ['eng', 'calc'], min: 55 },
  { id: 'r3', co: 'Makola Pay', role: 'Business Analyst Intern', place: 'Accra', tags: ['biz', 'comm'], min: 40 },
  { id: 'r4', co: 'Berekuso Rural Health Trust', role: 'Community Programs Intern', place: 'Berekuso', tags: ['lead', 'comm'], min: 30 },
  { id: 'r5', co: 'Kumasi AgriTech', role: 'Product Design Intern', place: 'Kumasi', tags: ['fde', 'prog'], min: 50 },
  { id: 'r6', co: 'Coastline Media', role: 'Communications Intern', place: 'Osu', tags: ['comm', 'lead'], min: 35 },
];
const COS_STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];

function COS$() { if (!G.flags.cos) G.flags.cos = { on: false, apps: {}, rewrites: 0, lastRewrite: -1, chat: 0 }; return G.flags.cos; }
const cosOn = () => !!(G.flags.cos && G.flags.cos.on);

// resume score: what a recruiter would see on your CV
function resumeParts() {
  const co = G.flags.coach || {}, sp = G.flags.sports, gp = gpa();
  const parts = [
    ['CV written with your career coach', co.cv ? 20 : 0, 20],
    ['Interview practice', co.interview ? 8 : 0, 8],
    ['GPA', gp == null ? 6 : Math.round(gp / 4 * 20), 20],
    ['Work-study at the Warren Library', G.flags.job ? 8 : 0, 8],
    ['Weekend internship at TechHub Africa', G.flags.internship ? 12 : 0, 12],
    ['Startup founder', G.startup ? Math.min(12, 6 + G.startup.level * 2) : 0, 12],
    ['Volunteering in Berekuso', G.story.i > 9 ? 5 : 0, 5],
    ['Sports club', sp && Object.keys(sp.clubs).length ? 4 : 0, 4],
    ['Leadership and reputation', Math.round(Math.min(1, G.stats.rep / 100) * 6), 6],
    ['AI bullet rewrites', Math.min(5, COS$().rewrites), 5],
  ];
  return parts;
}
const resumeScore = () => Math.min(100, resumeParts().reduce((s, p) => s + p[1], 0));
function matchOf(r) {
  const fit = r.tags.reduce((s, t) => s + (G.know[t] || 0), 0) / r.tags.length; // course knowledge 0-100
  const trackBonus = r.tags.includes(G.track) ? 8 : 0;
  return Math.round(U.clamp(resumeScore() * 0.6 + fit * 0.3 + trackBonus + 10, 5, 99));
}

// ------------------------------------------------------------ the app
function careerOSHTML() {
  if (!cosOn()) return `<h3>💼 CareerOS</h3><p class="muted">Ashesi's Career Services team asks students to use CareerOS for internships, CV feedback and career planning. Your career coach will set you up at the first career session (Jackson Hall, A4).</p>`;
  const c = COS$(), score = resumeScore(), apps = c.apps;
  const bar = (v) => `<div class="cbar" style="margin:4px 0"><i style="width:${v}%"></i></div>`;
  const stageName = { saved: '🔖 Saved', applied: '📨 Applied', interview: '🎤 Interviewing', offer: '🎉 Offer', rejected: '✖ Not this time' };
  const roles = COS_ROLES.map((r) => ({ r, m: matchOf(r), a: apps[r.id] })).sort((x, y) => y.m - x.m);
  const canRewrite = c.lastRewrite !== dayOf() && c.rewrites < 5;
  return `<h3>💼 CareerOS</h3>
    <div class="wk" style="border-left-color:#1f4f8a"><div class="wkt">📄 Resume score: ${score}/100</div>${bar(score)}
      <div class="wks"><span>${resumeParts().filter((p) => p[1] < p[2]).slice(0, 2).map((p) => `Improve: ${p[0]}`).join(' · ') || 'Excellent resume!'}</span></div>
      <div class="wks"><span>AI bullet rewrite: turn duties into results (${c.rewrites}/5)</span><button class="small" onclick="cosRewrite()" ${canRewrite ? '' : 'disabled'}>${canRewrite ? 'Rewrite' : 'Tomorrow'}</button></div></div>
    <h4>⭐ Top matches</h4>
    ${roles.map(({ r, m, a }) => `<div class="wks"><span><b>${r.role}</b><br><small>${r.co} · ${r.place} · ${m}% match</small></span>${a ? `<b>${stageName[a.stage]}</b>` : `<span><button class="small" onclick="cosSave('${r.id}')">Save</button> <button class="small" onclick="cosApply('${r.id}')">Apply</button></span>`}</div>`).join('')}
    <h4>📋 Pipeline</h4>
    <div class="wks"><span>${['saved', 'applied', 'interview', 'offer'].map((s) => `${stageName[s]}: ${Object.values(apps).filter((a) => a.stage === s).length}`).join(' · ')}</span></div>
    ${Object.entries(apps).filter(([, a]) => a.stage === 'saved' || a.stage === 'interview').map(([id, a]) => { const r = COS_ROLES.find((x) => x.id === id); return a.stage === 'interview' ? `<div class="wks"><span>🎤 Interview: ${r.co}</span><button class="small" onclick="cosInterview('${id}')">Join video interview</button></div>` : `<div class="wks"><span>🔖 ${r.co}: ${r.role}</span><button class="small" onclick="cosApply('${id}')">Apply</button></div>`; }).join('')}
    <h4>🤖 Career Coach (AI)</h4>
    <div class="wks"><span><button class="small" onclick="cosChat(0)">What should I do this semester?</button> <button class="small" onclick="cosChat(1)">How do I improve my resume?</button> <button class="small" onclick="cosChat(2)">Which roles fit me?</button></span></div>
    <p class="muted" style="font-size:11px">Simplified in-game version. In real life, ask Ashesi Career Services about CareerOS. Companies here are fictional.</p>`;
}
function cosRefresh() { if (phoneTab === 'careeros') renderPhone(); }
function cosRewrite() {
  const c = COS$(); if (c.lastRewrite === dayOf() || c.rewrites >= 5) return;
  c.lastRewrite = dayOf(); c.rewrites++;
  const ex = ['"Helped at the library" → "Assisted 40+ students a week with research at the Warren Library"', '"Did a startup" → "Co-founded a campus startup and reached paying customers in 6 weeks"', '"Taught children" → "Ran weekly maths sessions for 30 pupils at Berekuso Basic School"', '"Played football" → "Trained twice weekly and competed in the inter-class league"', '"Group project" → "Led a 4-person team to deliver a final presentation on time"'];
  toast(`🤖 ${ex[(c.rewrites - 1) % ex.length]}`, 'good');
  cosRefresh();
}
function cosSave(id) { const c = COS$(); if (!c.apps[id]) c.apps[id] = { stage: 'saved', at: G.time }; cosRefresh(); }
function cosApply(id) {
  const c = COS$(), r = COS_ROLES.find((x) => x.id === id);
  if (!(G.flags.coach && G.flags.coach.cv)) { toast('You need a CV first. Your career coach can help at the next career session.', 'warn'); return; }
  if (Object.values(c.apps).filter((a) => a.stage === 'applied' || a.stage === 'interview').length >= 3) { toast('Focus: you already have 3 applications in progress.', 'warn'); return; }
  c.apps[id] = { stage: 'applied', at: G.time, replyAt: G.time + (2 + Math.floor(Math.random() * 3)) * 1440, match: matchOf(r) };
  toast(`📨 Applied: ${r.role} at ${r.co}. Replies usually take 2–4 days.`, 'good'); sfx('coin');
  cosRefresh();
}
async function cosInterview(id) {
  const c = COS$(), a = c.apps[id], r = COS_ROLES.find((x) => x.id === id);
  if (!a || a.stage !== 'interview' || G.busy) return;
  closePhone();
  G.busy = true;
  try {
    const iv = { name: 'Hiring Manager', role: r.co, look: Object.assign(randLook(U.rng(id.charCodeAt(1) * 31), 'lecturer'), { top: '#2c3e50' }) };
    await fade(`🎤 Video interview<br><small>${r.role} · ${r.co}</small>`, 1300);
    await say(iv, `Hello ${G.name}, thanks for joining. Your CareerOS profile caught our eye. Let's see how you think.`);
    const s = await quiz('mixed', 3, `Interview: ${r.co}`);
    const co = G.flags.coach || {};
    const chance = U.clamp(0.25 + s * 0.4 + (a.match - 50) / 200 + (co.interview ? 0.15 : 0), 0.05, 0.95);
    if (Math.random() < chance) {
      a.stage = 'offer'; addStat('rep', 5); addStat('stress', -10); sfx('good');
      await say(iv, `We'd love to have you for our summer internship in ${r.place}. Congratulations!`);
      banner('INTERNSHIP OFFER', `${r.role} · ${r.co}`);
      message('Ms. Dzifa Agbeko', `I saw on CareerOS that you got an offer from ${r.co}! 🎉 Well done. Come and see me so we can prepare for your first day.`);
    } else {
      a.stage = 'rejected'; addStat('stress', 6);
      await say(iv, 'Thank you for your time. We have chosen another candidate, but please apply again next cycle.');
      message('Ms. Dzifa Agbeko', 'Rejections are part of the process. Every interview is practice. Shall we do a mock interview at the next session?');
    }
  } finally { G.busy = false; }
}
const COS_CHAT = [
  () => { const p = resumeParts().filter((x) => x[1] < x[2]).sort((a, b) => (b[2] - b[1]) - (a[2] - a[1]))[0]; return `Focus on three things: keep your GPA up, attend both career sessions, and build one thing you can talk about in an interview. Your biggest gap right now: ${p ? p[0].toLowerCase() : 'nothing, keep going'}.`; },
  () => 'Use numbers and results: "led", "built", "grew", "taught 30 pupils". One page, newest first. Tailor the top three bullets to each role you apply for.',
  () => { const best = COS_ROLES.map((r) => [r, matchOf(r)]).sort((a, b) => b[1] - a[1]).slice(0, 2); return `Based on your courses and experience: ${best.map(([r, m]) => `${r.role} at ${r.co} (${m}%)`).join(' and ')}. Strengthen ${MAJORS.find((m) => m.id === G.major).name} projects to raise your match.`; },
];
async function cosChat(i) { closePhone(); G.busy = true; try { COS$().chat++; await say({ name: 'CareerOS Career Coach', role: 'AI assistant', look: null }, COS_CHAT[i]()); } finally { G.busy = false; } }

// ------------------------------------------------------------ unlock at the first career session, replies over time
if (typeof careerSession === 'function') {
  const _cos_session = careerSession;
  careerSession = async function (n) {
    await _cos_session(n);
    if (!cosOn()) {
      COS$().on = true;
      await say(COACHES.career, 'One more thing: download CareerOS. Our Career Services team uses it for internships, resume feedback and career planning. I can see your progress there and help you.');
      toast('💼 CareerOS installed on your HillPhone (💼 tab).', 'good');
    }
  };
}
const _cos_storyAuto = storyAuto;
storyAuto = async function () {
  if (cosOn() && G.mode === 'play') {
    for (const [id, a] of Object.entries(COS$().apps)) {
      if (a.stage !== 'applied' || G.time < a.replyAt) continue;
      const r = COS_ROLES.find((x) => x.id === id);
      const yes = Math.random() < U.clamp((a.match - r.min) / 40 + 0.35, 0.1, 0.9);
      a.stage = yes ? 'interview' : 'rejected';
      message(`CareerOS · ${r.co}`, yes ? `🎤 Interview invite: ${r.role}. Open CareerOS on your phone to join the video interview.` : `Thank you for applying to ${r.role}. We will not be moving forward this time.`);
    }
  }
  return _cos_storyAuto();
};

// ------------------------------------------------------------ phone tab, results title, credits note
(function () {
  const tabs = $('phoneTabs');
  if (tabs) { tabs.insertAdjacentHTML('beforeend', '<button data-t="careeros" title="CareerOS">💼</button>'); tabs.querySelector('[data-t="careeros"]').onclick = () => { phoneTab = 'careeros'; renderPhone(); }; }
  const cred = document.querySelector('#credits .panel p[style*="opacity"]');
  if (cred) cred.insertAdjacentHTML('beforebegin', '<p style="font-size:13px">CareerOS is a product of its respective owners and is used by Ashesi Career Services. The CareerOS screens in this game are a simplified, fictional version for gameplay; this game is not affiliated with or endorsed by CareerOS.</p>');
})();
const _cos_renderPhone = renderPhone;
renderPhone = function () {
  if (phoneTab === 'careeros') {
    document.querySelectorAll('#phoneTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === 'careeros'));
    $('phoneBody').innerHTML = careerOSHTML();
    return;
  }
  _cos_renderPhone();
};
// results screen: an internship offer earns a title
new MutationObserver(() => {
  const el = $('ending'); if (!el.classList.contains('show')) return;
  const offer = G.flags.cos && Object.entries(G.flags.cos.apps).find(([, a]) => a.stage === 'offer');
  const t = document.querySelector('#endBody .titles');
  if (offer && t && !/Internship Secured/.test(t.textContent)) t.insertAdjacentHTML('beforeend', `<span>💼 Internship Secured: ${COS_ROLES.find((r) => r.id === offer[0]).co}</span>`);
}).observe($('ending'), { attributes: true, attributeFilter: ['class'] });
