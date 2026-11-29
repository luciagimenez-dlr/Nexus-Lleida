// Situation event scene (plan v3): context, 2-3 neighbours arguing, then the
// player picks one of the options for their role (neighbour or government), with
// its slider if it has one. Reuses the debate dialog styles.
// onChoose(decisionId, paramValue, { label, role }); onLater().
import { avatarHtml, PROFILE_LABEL } from './avatars.js';
import { paramInfo } from './actionCatalog.js';
import { needsOf } from '../engine/why.js';
import { situationOptions } from '../engine/situations.js';
import { TIER_NAME } from './hud.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const firstName = (name) => String(name).split(' ')[0];

export function showSituation({ model, state, situation, scene, onChoose, onLater }) {
  const zone = model.zonesById[situation.zoneId];
  const byWho = Object.fromEntries(scene.speakers.map((s) => [s.who, s]));
  const params = {};
  const opts = situationOptions(model, state, situation);
  const role = opts[0]?.role ?? 'vei';
  const labels = Object.fromEntries(opts.map((o) => [o.id, o.label]));

  const face = (s) => {
    const p = model.profiles.find((x) => x.id === s.pid);
    return `<div class="face face--${s.who}">${avatarHtml(s.pid, state.profiles[s.pid])}
      <div><b>${esc(PROFILE_LABEL[s.pid] ?? s.pid)}</b><span>${esc(firstName(s.citizen.name))}${s.citizen.age ? `, ${s.citizen.age}` : ''}</span><br>
      <span class="face__needs">${esc(needsOf(p).slice(0, 3).join(' · '))}</span></div></div>`;
  };
  const bubble = (l, k) => {
    const s = byWho[l.who];
    return `<div class="line line--${l.who}" style="animation-delay:${k * 320}ms">
      ${avatarHtml(s.pid, state.profiles[s.pid])}
      <p><b>${esc(PROFILE_LABEL[s.pid] ?? s.pid)}</b>${esc(l.txt)}</p></div>`;
  };
  const option = ({ id, label }) => {
    const d = model.decisionsById[id];
    const p = role === 'govern' ? paramInfo(d.param) : null;
    if (p) params[id] = p.default;
    return `<div class="debate__opt sit__opt">
      ${role === 'govern' ? `<span class="decision__meta"><span class="tier-tag">${d.tier}</span>${esc(d.kind === 'debat' ? 'Obrir debat' : 'Mesura')}</span>` : ''}
      <b>${esc(label)}</b>
      ${p ? `<label class="param"><span class="param__head"><span>${esc(p.label)}</span><b class="param__val">${p.default}${esc(p.unit)}</b></span>
        <input type="range" data-param="${id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.default}"></label>` : ''}
      <button class="btn-primary sit__pick" data-pick="${id}">Fer això</button></div>`;
  };

  const dlg = document.createElement('dialog');
  dlg.className = 'debate sit';
  dlg.setAttribute('aria-labelledby', 'sit-t');
  dlg.innerHTML = `
    <header class="debate__head">
      <p>Situació · ${esc(zone.id)} ${esc(zone.name)}</p>
      <h2 id="sit-t">${esc(situation.title)}</h2>
      <p class="sit__context">${esc(situation.context)}</p>
    </header>
    <div class="debate__faces debate__faces--${scene.speakers.length}">${scene.speakers.map(face).join('')}</div>
    <div class="debate__lines" aria-live="polite">${scene.lines.map(bubble).join('')}
</div>
    <section class="debate__choose" aria-labelledby="sit-q">
      <h3 id="sit-q">${role === 'govern' ? `Des de la ${esc(TIER_NAME[state.tier] ?? 'Paeria')}, què decideixes?` : 'Hi vius a prop. Què hi fas?'}</h3>
      <p class="debate__how">${role === 'govern' ? 'Cap opció deixarà tothom content.' : 'No tens cap càrrec, però el que facis també compta. Cap opció deixarà tothom content.'}</p>
      <div class="debate__opts">${opts.map(option).join('')}</div>
      <button class="sit__later" type="button">Més tard</button>
    </section>`;
  document.body.append(dlg);

  dlg.querySelectorAll('[data-param]').forEach((r) => r.addEventListener('input', () => {
    params[r.dataset.param] = Number(r.value);
    r.closest('.param').querySelector('.param__val').textContent = `${r.value}${paramInfo(model.decisionsById[r.dataset.param].param).unit}`;
  }));
  let done = false;
  dlg.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    if (done) return;
    done = true;
    dlg.close();
    onChoose(b.dataset.pick, params[b.dataset.pick] ?? null, { label: labels[b.dataset.pick], role });
  }));
  dlg.querySelector('.sit__later').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { dlg.remove(); if (!done) onLater?.(); });
  dlg.showModal();
  dlg.scrollTop = 0;
  dlg.querySelector('.sit__pick')?.focus({ preventScroll: true });
  return dlg;
}
