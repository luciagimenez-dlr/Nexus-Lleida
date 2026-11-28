// Polarization: face-to-face debate between the most and least satisfied profiles.
import { avatarHtml, personaOf, PROFILE_LABEL } from './avatars.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const deltaCls = (n) => (n > 0 ? 'delta--pos' : n < 0 ? 'delta--neg' : 'delta--zero');

export function showDebate({ model, state, debate }) {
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
    <footer class="debate__foot"><button class="btn-primary" autofocus>Tornar al tauler</button></footer>`;
  document.body.append(dlg);
  dlg.querySelector('button').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  return dlg;
}
