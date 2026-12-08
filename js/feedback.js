// ===== FEEDBACK FORM =====
// A "Give Feedback" button on the title screen, pause menu and ending screen opens the player
// feedback form (Microsoft Forms) in a new tab. After the first week of play, one phone message
// also invites the player to share feedback. Change FEEDBACK_URL to point at a different form.

const FEEDBACK_URL = 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=9WHGbQzuDka9tANK6z82cPF_FLF89MJAujve_hPoTjlUN1QyOTlLRFpUOENDMFdKRDYwVzdPOElTUC4u';

function openFeedback() {
  const w = window.open(FEEDBACK_URL, '_blank', 'noopener');
  if (!w) location.href = FEEDBACK_URL; // pop-up blocked: open it in this tab instead
}
(function () {
  if (!FEEDBACK_URL) return;
  const mk = (cls, id, text) => { const b = document.createElement('button'); b.className = cls; b.id = id; b.textContent = text; b.onclick = openFeedback; return b; };
  const tb = document.querySelector('#title .tbtns');
  if (tb) tb.appendChild(mk('tbtn ghost', 'btnFeedback', '📝 Give Feedback'));
  const quit = $('pQuit');
  if (quit) quit.parentNode.insertBefore(mk('big alt', 'pFeedback', '📝 Give feedback on the game'), quit);
  const cont = $('endContinue');
  if (cont) cont.parentNode.insertBefore(mk('big', 'endFeedback', '📝 Tell us what you think (2 min)'), cont);
})();

// one invitation in the phone after the first week of classes
const _fb_storyAuto = storyAuto;
storyAuto = async function () {
  if (G.story.i >= 8 && !G.flags.fbAsked && !G.busy && !G.modal) {
    G.flags.fbAsked = 1;
    message('Ashesi Life team', `Enjoying the game so far? 🎮 We'd love your feedback: what feels real, what's missing, and anything that went wrong. It takes about 3 minutes. <a href="${FEEDBACK_URL}" target="_blank" rel="noopener">📝 Open the feedback form</a> (also in the pause menu).`);
  }
  return _fb_storyAuto();
};
