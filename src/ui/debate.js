// Polarization: face-to-face debate between the most and least satisfied profiles.
import { avatarHtml, personaOf, PROFILE_LABEL } from './avatars.js';
import { debateDeltas } from '../engine/debate.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const deltaCls = (n) => (n > 0 ? 'delta--pos' : n < 0 ? 'delta--neg' : 'delta--zero');

// onChoose(choice) -> Promise<{lines:[{pid, txt, delta}]}>; applies engine deltas and returns the reaction.
export function showDebate({ model, state, debate, onChoose }) {
  const r = state.lastResult;
  const { maxProfile: a, minProfile: b } = r.polarization;
  const delta = (pid) => r.samples.find((s) => s.pid === pid)?.delta ?? 0;
  const prof = (pid) => model.profiles.find((p) => p.id === pid);
  const face = (pid, side) => {
    const { name, age } = personaOf(prof(pid));
    const d = delta(pid);
    return `<div class="face face--${side}">${avatarHtml(pid, state.profiles[pid])}
      <div><b>${esc(name)}${age ? `, ${age}` : ''}</b><span>${esc(PROFILE_LABEL[pid] ?? '')}</span><br>
      <span class="delta ${deltaCls(d)}">${sign(d)}</span></div></div>`;
  };
  const zone = model.zonesById[r.zoneId];
  const nameOf = (pid) => personaOf(prof(pid)).name;
  const options = [
    { choice: 'a', label: `Donar la raó a ${nameOf(a)}` },
    { choice: 'b', label: `Donar la raó a ${nameOf(b)}` },
    { choice: 'mediate', label: 'Mediar' },
  ];
  const optHtml = ({ choice, label }) => {
    const d = debateDeltas(r, choice);
    return `<button class="debate__opt" data-choice="${choice}"><b>${esc(label)}</b>
      <span>${esc(nameOf(a))} <span class="delta ${deltaCls(d[a])}">${sign(d[a])}</span>
      · ${esc(nameOf(b))} <span class="delta ${deltaCls(d[b])}">${sign(d[b])}</span></span></button>`;
  };

  const dlg = document.createElement('dialog');
  dlg.className = 'debate';
  dlg.setAttribute('aria-labelledby', 'debate-t');
  dlg.innerHTML = `
    <header class="debate__head">
      <p>Debat al carrer · ${esc(zone?.name ?? r.zoneId)}</p>
      <h2 id="debate-t">${esc(model.decisionsById[r.decisionId].title)}</h2>
    </header>
    <div class="debate__faces">${face(a, 'a')}<span class="debate__vs" aria-hidden="true">vs</span>${face(b, 'b')}</div>
    <div class="debate__lines">
      ${debate.lines.map((l, k) => {
        const side = l.pid === a ? 'a' : 'b';
        return `<p class="line line--${side}" style="animation-delay:${k * 220}ms"><b>${esc(personaOf(prof(l.pid)).name)}</b>${esc(l.txt)}</p>`;
      }).join('')}
    </div>
    <section class="debate__choose" aria-labelledby="debate-q">
      <h3 id="debate-q">Què fas, alcalde?</h3>
      <p class="debate__how">La teva postura canvia la satisfacció dels dos veïns i dels grups que pensen com ells, a la ciutat i a ${esc(zone?.name ?? r.zoneId)}.</p>
      <div class="debate__opts">${options.map(optHtml).join('')}</div>
    </section>
    <footer class="debate__foot" hidden><button class="btn-primary">Tornar al tauler</button></footer>`;
  document.body.append(dlg);
  const foot = dlg.querySelector('.debate__foot');
  const choose = dlg.querySelector('.debate__choose');
  foot.querySelector('button').addEventListener('click', () => dlg.close());
  dlg.addEventListener('cancel', (e) => { if (!decided) e.preventDefault(); });
  dlg.addEventListener('close', () => dlg.remove());
  let decided = false;
  choose.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-choice]');
    if (!btn || decided) return;
    decided = true;
    choose.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    btn.classList.add('is-picked');
    const res = await onChoose(btn.dataset.choice);
    const lines = dlg.querySelector('.debate__lines');
    lines.insertAdjacentHTML('beforeend', res.lines.map((l, k) => {
      const side = l.pid === a ? 'a' : 'b';
      return `<p class="line line--${side} line--verdict" style="animation-delay:${k * 220}ms"><b>${esc(personaOf(prof(l.pid)).name)} <span class="delta ${deltaCls(l.delta)}">${sign(l.delta)}</span></b>${esc(l.txt)}</p>`;
    }).join(''));
    choose.hidden = true;
    foot.hidden = false;
    foot.querySelector('button').focus();
  });
  dlg.showModal();
  return dlg;
}
