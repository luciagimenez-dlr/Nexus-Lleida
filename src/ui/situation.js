// Situation event scene (plan v3): context, 2-3 neighbours arguing, then the
// player picks one of the situation's options (with its slider if it has one).
// Reuses the debate dialog styles. onChoose(decisionId, paramValue); onLater().
import { avatarHtml, PROFILE_LABEL } from './avatars.js';
import { paramInfo } from './actionCatalog.js';
import { needsOf } from '../engine/why.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const firstName = (name) => String(name).split(' ')[0];

export function showSituation({ model, state, situation, scene, onChoose, onLater }) {
  const zone = model.zonesById[situation.zoneId];
  const byWho = Object.fromEntries(scene.speakers.map((s) => [s.who, s]));
  const params = {};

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
  const option = (id) => {
    const d = model.decisionsById[id];
    const p = paramInfo(d.param);
    if (p) params[id] = p.default;
    return `<div class="debate__opt sit__opt">
      <span class="decision__meta"><span class="tier-tag">${d.tier}</span>${esc(d.kind === 'debat' ? 'Obrir debat' : 'Mesura')}</span>
      <b>${esc(d.title)}</b>
      ${p ? `<label class="param"><span class="param__head"><span>${esc(p.label)}</span><b class="param__val">${p.default}${esc(p.unit)}</b></span>
        <input type="range" data-param="${id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.default}"></label>` : ''}
      <button class="btn-primary sit__pick" data-pick="${id}">Decidir això</button></div>`;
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
      ${scene.source === 'ai' ? '<p class="sit__ai"><span class="ai-tag">IA</span> Discussió escrita per IA a partir de les necessitats de cada grup.</p>' : ''}</div>
    <section class="debate__choose" aria-labelledby="sit-q">
      <h3 id="sit-q">Què fas, alcalde?</h3>
      <p class="debate__how">Cada opció afecta diferent cada grup. Després veuràs qui hi guanya, qui hi perd i per què.</p>
      <div class="debate__opts">${situation.options.map(option).join('')}</div>
      <button class="sit__later" type="button">Ara no, més tard</button>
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
    onChoose(b.dataset.pick, params[b.dataset.pick] ?? null);
  }));
  dlg.querySelector('.sit__later').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { dlg.remove(); if (!done) onLater?.(); });
  dlg.showModal();
  dlg.scrollTop = 0;
  dlg.querySelector('.sit__pick')?.focus({ preventScroll: true });
  return dlg;
}
