// Minimal reaction cards + debate lines under the bars (full UI comes in phase 4).
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function renderReactions(el, model, reactions, debate) {
  if (!reactions.length) return;
  const box = document.createElement('section');
  box.className = 'reactions';
  box.innerHTML = '<h2>Veus del carrer</h2>' + reactions.map((r) => `
    <div class="reaction">
      <div class="reaction__who">${esc(r.citizen.name)}${r.citizen.age ? ` (${r.citizen.age})` : ''} · ${r.pid} · ${r.delta > 0 ? '+' : ''}${r.delta}</div>
      <div class="reaction__txt">«${esc(r.txt)}»</div>
    </div>`).join('');
  if (debate) {
    const name = (pid) => model.profiles.find((p) => p.id === pid)?.persona ?? pid;
    box.innerHTML += '<h2>Debat</h2>' + debate.lines.map((l) => `
      <div class="reaction"><div class="reaction__who">${esc(name(l.pid))}</div><div class="reaction__txt">${esc(l.txt)}</div></div>`).join('');
  }
  el.append(box);
}
