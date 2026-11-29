// Debate event scene: 2-3 neighbours of the zone argue in speech bubbles,
// then the player sides with A, with B, or mediates.
import { avatarHtml, PROFILE_LABEL } from './avatars.js';
import { debateDeltas, debateChoices } from '../engine/debate.js';
import { chatButton } from './chat.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const deltaCls = (n) => (n > 0 ? 'delta--pos' : n < 0 ? 'delta--neg' : 'delta--zero');
const firstName = (name) => String(name).split(' ')[0];

// debate: { speakers: [{who, pid, citizen, delta}], lines: [{who, txt}] }.
// onChoose(choice) -> Promise<{lines:[{who, txt, delta}]}>.
// chatOffer: optional Promise<(() => void) | null>; shows "Debatre amb un ciutadà" when ready.
export function showDebate({ model, state, debate, onChoose, chatOffer }) {
  const r = state.lastResult;
  const byWho = Object.fromEntries(debate.speakers.map((s) => [s.who, s]));
  const nameOf = (who) => firstName(byWho[who].citizen.name);
  const zone = model.zonesById[r.zoneId];
  const zoneName = zone?.name ?? r.zoneId;

  const face = (s) => `<div class="face face--${s.who}">${avatarHtml(s.pid, state.profiles[s.pid])}
    <div><b>${esc(nameOf(s.who))}${s.citizen.age ? `, ${s.citizen.age}` : ''}</b><span>${esc(PROFILE_LABEL[s.pid] ?? '')}</span><br>
    <span class="delta ${deltaCls(s.delta)}">${sign(s.delta)}</span></div></div>`;

  const bubble = (l, k, extra = '', delta = null) => {
    const s = byWho[l.who];
    const d = delta == null ? '' : ` <span class="delta ${deltaCls(delta)}">${sign(delta)}</span>`;
    return `<div class="line line--${l.who}${extra}" style="animation-delay:${k * 320}ms">
      ${avatarHtml(s.pid, state.profiles[s.pid])}
      <p><b>${esc(nameOf(l.who))}${d}</b>${esc(l.txt)}</p></div>`;
  };

  // The player never talks here: they back one group (via its speaker) or mediate.
  const group = (who) => PROFILE_LABEL[byWho[who].pid] ?? byWho[who].pid;
  const options = debateChoices(r).filter((c) => c === 'mediate' || byWho[c]).map((choice) => ({
    choice,
    label: choice === 'mediate' ? 'Mediar entre tots' : `Donar suport a ${group(choice)} (${nameOf(choice)})`,
  }));
  const optHtml = ({ choice, label }) => {
    const d = debateDeltas(r, choice);
    const parts = debate.speakers.map((s) => `${esc(nameOf(s.who))} <span class="delta ${deltaCls(d[s.pid])}">${sign(d[s.pid])}</span>`);
    return `<button class="debate__opt" data-choice="${choice}"><b>${esc(label)}</b><span>${parts.join(' · ')}</span></button>`;
  };

  const dlg = document.createElement('dialog');
  dlg.className = 'debate';
  dlg.setAttribute('aria-labelledby', 'debate-t');
  dlg.innerHTML = `
    <header class="debate__head">
      <p>Debat al carrer · ${esc(zoneName)}</p>
      <h2 id="debate-t">${esc(model.decisionsById[r.decisionId].title)}</h2>
    </header>
    <div class="debate__faces debate__faces--${debate.speakers.length}">${debate.speakers.map(face).join('')}</div>
    <div class="debate__lines" aria-live="polite">${debate.lines.map((l, k) => bubble(l, k)).join('')}</div>
    <section class="debate__choose" aria-labelledby="debate-q">
      <h3 id="debate-q">A quin grup dones suport, alcalde?</h3>
      <p class="debate__how">La teva postura canvia la satisfacció dels veïns del debat i dels grups que pensen com ells, a la ciutat i a ${esc(zoneName)}. Mai més d'un 30% del que va moure la decisió.</p>
      <div class="debate__opts">${options.map(optHtml).join('')}</div>
    </section>
    <footer class="debate__foot" hidden><button class="btn-primary">Tornar al tauler</button></footer>`;
  document.body.append(dlg);
  const foot = dlg.querySelector('.debate__foot');
  const choose = dlg.querySelector('.debate__choose');
  let decided = false;
  foot.querySelector('button').addEventListener('click', () => dlg.close());
  dlg.addEventListener('cancel', (e) => { if (!decided) e.preventDefault(); });
  dlg.addEventListener('close', () => dlg.remove());
  choose.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-choice]');
    if (!btn || decided) return;
    decided = true;
    choose.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    btn.classList.add('is-picked');
    const res = await onChoose(btn.dataset.choice);
    dlg.querySelector('.debate__lines').insertAdjacentHTML('beforeend',
      res.lines.map((l, k) => bubble(l, k, ' line--verdict', l.delta)).join(''));
    choose.hidden = true;
    foot.hidden = false;
    foot.querySelector('button').focus();
  });
  chatOffer?.then((open) => {
    if (!open || !dlg.isConnected) return;
    const btn = chatButton(() => { btn.remove(); open(); });
    dlg.querySelector('.debate__head').append(btn);
  });
  dlg.showModal();
  return dlg;
}
