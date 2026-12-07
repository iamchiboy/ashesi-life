// ===== ENDINGS COLLECTION =====
// A trophy cabinet of every ending and secret title you have unlocked, across all playthroughs on
// this device. Stored separately from the save, so it survives new games and even expulsion.
// Open it from the title screen (🏅 Endings) or the phone. The results screen has a WhatsApp share.

const COLL_KEY = 'ashesiLifeEndings_v1';
const GAME_URL = 'https://ashesi-life.vercel.app';
const COLL_ENDINGS = [
  ['dean', '🎓', "Dean's List", 'Some say the top students get an email from the Dean…'],
  ['founder', '🚀', 'The Founder', 'Investors are watching the EISC. Is your idea big enough?'],
  ['leader', '🦁', 'The Leader', 'Earn the trust of your classmates, and their votes.'],
  ['champion', '🏆', 'The Champion', 'Saturdays matter. Lift something shiny.'],
  ['survivor', '🌱', 'Survivor of First Year', 'Sometimes just making it is the achievement.'],
  ['burnout', '😮‍💨', 'Running on Empty', 'Push too hard for too long and your body pushes back.'],
  ['probation', '📉', 'Academic Probation', 'A letter from the Registry nobody wants to receive.'],
  ['honor', '🚫', 'The Honor Council Hearing', 'Jerome has an offer. What you do next is remembered.'],
];
const COLL_TITLES = [
  ['🌟 The Complete Student', 'Top grades and a real business.'],
  ['⚖️ Top Marks, High Cost', 'Great grades… but at what price?'],
  ['🌿 Comeback Scholar', 'Fall, own it, then rise to the top.'],
  ['🦁 Captain Material', 'Respected in class and on the field.'],
  ['⚠️ Hustle vs. Books', 'The business grew. The grades did not.'],
  ['👑 Legend of the Hill', 'Every achievement. No problems. Only the best.'],
];
const COLL_RARE = [['expelled', '⛔', 'Expelled', 'The Council weighs everything. Lie, and keep lying…']];

function collLoad() { try { return JSON.parse(localStorage.getItem(COLL_KEY)) || {}; } catch (e) { return {}; } }
function collSave(c) { try { localStorage.setItem(COLL_KEY, JSON.stringify(c)); } catch (e) {} }
function coll() { const c = collLoad(); c.endings = c.endings || {}; c.titles = c.titles || {}; c.runs = c.runs || 0; return c; }
const today = () => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
let RUN = { endings: [], titles: [], fresh: new Set() };

function unlockEnding(k, quiet) {
  const c = coll(), isNew = !c.endings[k];
  c.endings[k] = { at: (c.endings[k] && c.endings[k].at) || today(), n: ((c.endings[k] && c.endings[k].n) || 0) + 1 };
  collSave(c);
  if (!RUN.endings.includes(k)) RUN.endings.push(k);
  if (isNew) { RUN.fresh.add(k); if (!quiet) { const e = [...COLL_ENDINGS, ...COLL_RARE].find((x) => x[0] === k); banner('🏅 NEW ENDING UNLOCKED', e ? `${e[1]} ${e[2]}` : k); sfx('good'); } }
}
function unlockTitle(t) {
  const c = coll(), isNew = !c.titles[t];
  c.titles[t] = { at: (c.titles[t] && c.titles[t].at) || today() };
  collSave(c);
  if (!RUN.titles.includes(t)) RUN.titles.push(t);
  if (isNew) RUN.fresh.add(t);
}

// ------------------------------------------------------------ hooks into the endings
if (typeof SCENES !== 'undefined') {
  for (const k of Object.keys(SCENES)) {
    const scene = SCENES[k];
    SCENES[k] = async function () {
      await scene.apply(this, arguments);
      if (k === 'honor' && G.flags.verdict === 'expelled') unlockEnding('expelled'); else unlockEnding(k);
      await wait(900);
    };
  }
  const _co_closing = closingScene;
  closingScene = async function (e) { await _co_closing(e); if (!e.length) { unlockEnding('survivor'); await wait(900); } };
  const _co_showEnding = showEnding;
  showEnding = function () {
    RUN = { endings: [], titles: [], fresh: new Set() };
    const c = coll(); c.runs++; collSave(c);
    return _co_showEnding.apply(this, arguments);
  };
}
// when the results screen appears: record the secret titles, mark what is new, add the share button
new MutationObserver(() => {
  const el = $('ending');
  if (!el.classList.contains('show') || el.dataset.coll === '1') { if (!el.classList.contains('show')) el.dataset.coll = ''; return; }
  el.dataset.coll = '1';
  if (typeof comboTitles === 'function' && G.flags.endings) comboTitles(G.flags.endings, endingFacts()).forEach(unlockTitle);
  // NEW tags on endings and titles unlocked for the first time
  document.querySelectorAll('#endBody .titles span').forEach((s) => { if (RUN.fresh.has(s.textContent.trim())) s.insertAdjacentHTML('beforeend', ' <em class="newtag">NEW</em>'); });
  const c = coll(), nE = COLL_ENDINGS.filter((e) => c.endings[e[0]]).length, nT = COLL_TITLES.filter((t) => c.titles[t[0]]).length;
  const body = $('endBody');
  body.insertAdjacentHTML('beforeend', `<div class="collbar"><span>🏅 Collection: <b>${nE}/${COLL_ENDINGS.length}</b> endings · <b>${nT}/${COLL_TITLES.length}</b> secret titles${RUN.fresh.size ? ` · <b class="newtxt">${RUN.fresh.size} new!</b>` : ''}</span>
    <span><button class="small" id="collShare">📲 Share on WhatsApp</button> <button class="small ghost" id="collOpen">🏅 View collection</button></span></div>`);
  $('collShare').onclick = shareResult;
  $('collOpen').onclick = () => openCollection();
}).observe($('ending'), { attributes: true, attributeFilter: ['class'] });

function shareResult() {
  const c = coll(), nE = COLL_ENDINGS.filter((e) => c.endings[e[0]]).length;
  const all = [...COLL_ENDINGS, ...COLL_RARE];
  const got = RUN.endings.map((k) => all.find((e) => e[0] === k)).filter(Boolean).map((e) => `${e[1]} ${e[2]}`);
  const titles = RUN.titles.length ? `\nSecret title${RUN.titles.length > 1 ? 's' : ''}: ${RUN.titles.join(', ')}` : '';
  const gp = typeof gpa === 'function' && gpa() != null ? ` with a ${gpa().toFixed(2)} GPA` : '';
  const text = `🎮 I finished Year One of *Ashesi Life: Up the Hill*${gp}!\nMy ending${got.length > 1 ? 's' : ''}: ${got.join(' + ') || '🌱 Survivor of First Year'}${titles}\n🏅 ${nE}/${COLL_ENDINGS.length} endings found. Can you beat me?\n👉 ${GAME_URL}`;
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
}

// ------------------------------------------------------------ the gallery
function collectionHTML() {
  const c = coll();
  const nE = COLL_ENDINGS.filter((e) => c.endings[e[0]]).length, nT = COLL_TITLES.filter((t) => c.titles[t[0]]).length;
  const card = (got, icon, name, hint, at, extra = '') => `<div class="ccard ${got ? 'got' : 'lock'}"><div class="cic">${got ? icon : '🔒'}</div><div><b>${got ? name : '???'}</b><small>${got ? `Unlocked ${at}${extra}` : hint}</small></div></div>`;
  return `<h2 class="ctitle">🏅 Endings Collection</h2>
    <p class="cprog">You have discovered <b>${nE} of ${COLL_ENDINGS.length}</b> endings and <b>${nT} of ${COLL_TITLES.length}</b> secret titles${c.runs ? ` across ${c.runs} finished year${c.runs > 1 ? 's' : ''}` : ''}.</p>
    <div class="cbar"><i style="width:${Math.round(((nE + nT) / (COLL_ENDINGS.length + COLL_TITLES.length)) * 100)}%"></i></div>
    <h4>Endings</h4><div class="cgrid">${COLL_ENDINGS.map(([k, ic, nm, h]) => { const g = c.endings[k]; return card(g, ic, nm, h, g && g.at, g && g.n > 1 ? ` · ${g.n}×` : ''); }).join('')}</div>
    <h4>Secret titles</h4><div class="cgrid">${COLL_TITLES.map(([t, h]) => { const g = c.titles[t]; return card(g, t.split(' ')[0], t.split(' ').slice(1).join(' '), h, g && g.at); }).join('')}</div>
    <h4>Rare outcome</h4><div class="cgrid">${COLL_RARE.map(([k, ic, nm, h]) => { const g = c.endings[k]; return card(g, ic, nm, h, g && g.at); }).join('')}</div>
    <p class="muted" style="font-size:12px">Saved in this browser on this device. You can earn several endings in one year. Your collection stays even if you start a new game.</p>`;
}
function openCollection() {
  $('collBody').innerHTML = collectionHTML();
  $('collection').classList.add('show');
}
(function buildUI() {
  document.head.insertAdjacentHTML('beforeend', `<style>
    #collection { position: fixed; inset: 0; background: rgba(0,0,0,.72); display: none; align-items: center; justify-content: center; z-index: 80; }
    #collection.show { display: flex; }
    #collection .panel { width: min(680px, 94vw); max-height: 90vh; overflow: auto; padding: 20px 24px; }
    .ctitle { margin: 0 0 4px; color: var(--maroon); font-family: Georgia, serif; }
    .cprog { margin: 4px 0 8px; }
    .cbar { height: 10px; background: #e3d8c3; border-radius: 6px; overflow: hidden; margin-bottom: 6px; }
    .cbar i { display: block; height: 100%; background: linear-gradient(90deg, #d9a441, #7a1f2b); }
    .cgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
    .ccard { display: flex; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 12px; border: 2px solid #d9c9a8; background: #fffaf0; }
    .ccard.got { border-color: #d9a441; background: #fff4d6; }
    .ccard.lock { opacity: .75; }
    .ccard .cic { font-size: 26px; width: 34px; text-align: center; }
    .ccard b { display: block; font-size: 14px; }
    .ccard small { display: block; font-size: 11.5px; color: #6a5a48; line-height: 1.3; }
    .collbar { display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center; margin-top: 10px; padding: 8px 10px; background: rgba(217,164,65,.18); border-radius: 10px; }
    .newtag { font-style: normal; font-size: 10px; background: #c0392b; color: #fff; padding: 1px 5px; border-radius: 6px; vertical-align: middle; }
    .newtxt { color: #c0392b; }
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="collection"><div class="panel"><div id="collBody"></div><div class="tbtns" style="margin-top:10px"><button class="tbtn" id="collClose">Close</button></div></div></div>`);
  $('collClose').onclick = () => $('collection').classList.remove('show');
  $('collection').addEventListener('click', (e) => { if (e.target.id === 'collection') $('collection').classList.remove('show'); });
  // title screen button
  const cred = $('btnCredits');
  if (cred) { cred.insertAdjacentHTML('beforebegin', '<button class="tbtn ghost" id="btnEndings">🏅 Endings</button>'); $('btnEndings').onclick = openCollection; }
  // phone tab
  const tabs = $('phoneTabs');
  if (tabs) {
    tabs.insertAdjacentHTML('beforeend', '<button data-t="endings" title="Endings">🏅</button>');
    tabs.querySelector('[data-t="endings"]').onclick = () => { phoneTab = 'endings'; renderPhone(); };
  }
})();
const _co_renderPhone = renderPhone;
renderPhone = function () {
  if (phoneTab === 'endings') {
    document.querySelectorAll('#phoneTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === 'endings'));
    $('phoneBody').innerHTML = collectionHTML().replace('class="ctitle"', 'class="ctitle" style="font-size:20px"');
    return;
  }
  _co_renderPhone();
};
// Esc closes the gallery
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('collection').classList.contains('show')) { $('collection').classList.remove('show'); e.stopPropagation(); } }, true);
