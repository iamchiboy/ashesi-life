// ===== CALMER PLAY: game pace, quieter notifications, a morning "Today" summary =====
// Players found the game stressful: a fast clock, alarms and bursts of pop-ups. This module:
//  • applies the pace chosen at New Game or in Settings (Chill / Balanced / Real Ashesi; see PACES in game.js).
//    Old saves start on Balanced.
//  • queues pop-ups so at most 3 show at once, a moment apart, and drops repeats.
//  • merges phone messages that arrive together into one pop-up.
//  • shows one "📅 Today" summary each morning instead of many separate alerts.

setPace(G.flags.pace);

// ------------------------------------------------------------ TOAST QUEUE
const _calm_toast = toast;
const CALM_TQ = [], CALM_SEEN = new Map();
let calmPumping = false;
function calmVisible() { return [...$('toasts').children].filter((e) => !e.classList.contains('out')).length; }
function calmPump() {
  if (calmPumping || !CALM_TQ.length) return;
  if (calmVisible() >= 3) { setTimeout(calmPump, 500); return; }
  const t = CALM_TQ.shift();
  _calm_toast(t.text, t.kind, t.dur);
  calmPumping = true;
  setTimeout(() => { calmPumping = false; calmPump(); }, 700);
}
toast = function (text, kind = '', dur) {
  const now = Date.now();
  if ((CALM_SEEN.get(text) || 0) > now - 8000 || CALM_TQ.some((q) => q.text === text)) return;
  CALM_SEEN.set(text, now);
  if (CALM_SEEN.size > 60) for (const [k, v] of CALM_SEEN) if (v < now - 8000) CALM_SEEN.delete(k);
  // reading time grows with length, so long tips don't vanish mid-sentence
  const plain = String(text).replace(/<[^>]+>/g, '');
  CALM_TQ.push({ text, kind, dur: dur || U.clamp(2600 + plain.length * 35, 3600, 7000) });
  calmPump();
};

// ------------------------------------------------------------ MERGED MESSAGES
let CALM_MQ = [], calmMqTimer = 0;
message = function (from, text) {
  G.messages.unshift({ from, text, t: G.time });
  G.unread++;
  CALM_MQ.push({ from, text });
  if (!calmMqTimer) calmMqTimer = setTimeout(calmFlushMessages, 400);
};
function calmFlushMessages() {
  const list = CALM_MQ; CALM_MQ = []; calmMqTimer = 0;
  if (!list.length) return;
  sfx('msg');
  if (list.length === 1) {
    const { from, text } = list[0];
    toast(`📱 <b>${from}</b>: ${text.length > 70 ? text.slice(0, 70) + '…' : text}`);
  } else {
    const names = [...new Set(list.map((m) => m.from))];
    toast(`📱 <b>${list.length} new messages</b> from ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}. Open your phone to read them.`);
  }
}

// ------------------------------------------------------------ MORNING "TODAY" SUMMARY
function todayDigest() {
  const d = dayOf(), wd = d % 7, lines = [];
  const w = weatherOf(d);
  lines.push(`📅 <b>${DAYS[wd]}, Week ${Math.floor(d / 7) + 1}</b>${w === 'harmattan' ? ' · 🌫️ Harmattan haze' : w === 'rain' ? ' · 🌧️ Rain' : ''}`);
  const cls = classesOn(d).filter((c) => !G.classLog[c.key] && c.start + LATE_LIMIT > G.time);
  lines.push(cls.length ? `📚 ${cls.map((c) => `${COURSES[c.course].short} ${clockStr(c.start)}`).join(' · ')}` : '📚 No classes today');
  const wk = G.flags.work;
  if (wk && wk.tasks) {
    const due = wk.tasks.filter((t) => (t.type === 'asg' || t.type === 'group') && t.due >= G.time && t.due < (d + 2) * 1440).sort((a, b) => a.due - b.due);
    if (due.length) lines.push(`📝 Due soon: ${due.slice(0, 2).map((t) => `${t.title.split(':')[0]} (${dueStr(t.due)})`).join(' · ')}`);
  }
  if (typeof passportOn === 'function') { const e = passportOn(d); if (e && G.time < e.end && !PP$().att.includes(e.key)) lines.push(`🎟️ Passport Event ${clockStr(e.start)} at the Hive`); }
  if (typeof sessionsOn === 'function' && G.flags.sports) {
    for (const k of Object.keys(G.flags.sports.clubs || {})) for (const s of sessionsOn(k, d)) if (s.to > G.time) lines.push(`${SPORT_CLUBS[k].icon} ${s.match ? 'League match' : SPORT_CLUBS[k].short + ' practice'} ${clockStr(s.from)}`);
  }
  if (wd === 0) lines.push('⛪ Sunday service at the Hive, 8:00 to 11:30');
  if (lines.length === 2 && !cls.length) lines.push('🌴 A free day. Rest, see friends or explore.');
  return lines.join('<br>');
}
const _calm_storyAuto = storyAuto;
storyAuto = async function () {
  const f = G.flags, h = hourNow();
  if (G.story.i >= 5 && dayOf() >= 1 && f.digestDay !== dayOf() && h >= 5 && h < 13) {
    f.digestDay = dayOf();
    setTimeout(() => toast(todayDigest(), 'obj digest', 9000), 2200);
  }
  return _calm_storyAuto();
};

// ------------------------------------------------------------ PACE PICKERS
let calmPick = 'balanced';
function paceButtons(sel, fn) {
  return Object.values(PACES).map((p) => `<button data-p="${p.id}" class="${p.id === sel ? 'on' : ''}" onclick="${fn}('${p.id}')">${p.icon} ${p.name}</button>`).join('');
}
function renderCreatorPace() {
  const box = $('ccPace'); if (!box) return;
  box.innerHTML = paceButtons(calmPick, 'pickCreatorPace');
  $('ccPaceDesc').textContent = PACES[calmPick].desc + ' You can change it later in Settings.';
}
function pickCreatorPace(id) { calmPick = id; renderCreatorPace(); }
renderCreatorPace();
const _calm_ccStart = $('ccStart').onclick;
$('ccStart').onclick = function (e) { setPace(calmPick); return _calm_ccStart.call(this, e); };

function paceSettingsHTML() {
  return `<div class="seg" style="margin:4px 0 2px"><b style="display:block;margin-bottom:6px">⏱️ Game pace</b>${paceButtons(PACE.id, 'pickSettingsPace')}</div>
    <p class="muted" style="margin-top:0">${PACE.desc}</p>`;
}
function pickSettingsPace(id) {
  setPace(id); saveGame(true); renderPhone();
  toast(`${PACE.icon} Pace set to ${PACE.name}.`, 'good');
}
