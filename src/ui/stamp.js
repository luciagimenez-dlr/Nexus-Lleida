// Irreversible-decision moment: the card gets stamped "Decidit" and stays while the city reacts.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MIN_MS = 1200;

export function showStamp(stage, { title, tier, zone }) {
  const t0 = performance.now();
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `
    <div class="stamp-card stamp-card--hit" role="status" aria-live="assertive">
      <span class="tier-tag">${esc(tier)}</span>
      <h2>${esc(title)}</h2>
      <p>${esc(zone)}</p>
      <p class="stamp-card__wait"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>El veïnat ho està comentant…</p>
      <div class="stamp" aria-label="Decidit. No es pot desfer.">Decidit<small>sense marxa enrere</small></div>
    </div>`;
  stage.append(ov);
  return {
    async done() {
      const wait = MIN_MS - (performance.now() - t0);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      ov.classList.add('overlay--leaving');
      await new Promise((r) => setTimeout(r, 300));
      ov.remove();
    },
  };
}
