// Leaflet map of Lleida with clickable zone polygons.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { satColor } from './satColor.js';

export const LENS_GAIN = 5;

export function createMap(el, { geojson, provisional, model, onSelect }) {
  const map = L.map(el, { zoomControl: true }).setView([41.6176, 0.62], 14);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);

  let selected = null;
  let overall = {};
  let lensLabel = null; // group name when the map shows one group's satisfaction
  const layers = {};

  const style = (id) => ({
    color: id === selected ? '#1d6a85' : '#fffbf5',
    weight: id === selected ? 4 : 2,
    // Lens: one group's changes are small on a 0-1000 scale, so its colour is
    // stretched LENS_GAIN times around the start value (the tooltip shows the real number).
    fillColor: satColor(lensLabel ? 500 + ((overall[id] ?? 500) - 500) * LENS_GAIN : overall[id] ?? 500),
    fillOpacity: lensLabel ? 0.65 : id === selected ? 0.6 : 0.45,
  });

  const zonesLayer = L.geoJSON(geojson, {
    onEachFeature(feature, layer) {
      const id = feature.properties.id;
      layers[id] = layer;
      const z = model.zonesById[id];
      const name = feature.properties.name ?? z?.name ?? id;
      layer.bindTooltip(() => `<b>${id} · ${name}</b>${z ? `<br>${z.landmark}` : ''}<br>${lensLabel ? `${lensLabel}: ` : 'Satisfacció: '}<b>${Math.round(overall[id] ?? 500)}</b>`,
        { sticky: true, direction: 'top', offset: [0, -12], className: 'zone-tip' });
      layer.on('click', () => onSelect(id));
      // Keyboard: zones are focusable SVG paths (Enter/Space selects).
      layer.on('add', () => {
        const path = layer.getElement?.();
        if (!path) return;
        path.setAttribute('tabindex', '0');
        path.setAttribute('role', 'button');
        path.setAttribute('aria-label', `Zona ${id} · ${name}`);
        path.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(id); }
        });
      });
    },
  }).addTo(map);
  map.fitBounds(zonesLayer.getBounds(), { padding: [20, 20] });

  if (provisional) {
    const note = L.control({ position: 'bottomleft' });
    note.onAdd = () => {
      const d = L.DomUtil.create('div', 'map-note');
      d.textContent = 'Zones provisionals';
      return d;
    };
    note.addTo(map);
  }

  const pinsLayer = L.layerGroup().addTo(map);

  // One pin per logged decision at its zone, fanned out when a zone has several.
  function setPins(log, onOpen) {
    pinsLayer.clearLayers();
    const perZone = {};
    for (const e of log) {
      const center = layers[e.zoneId]?.getBounds().getCenter();
      if (!center) continue;
      const k = (perZone[e.zoneId] = (perZone[e.zoneId] ?? -1) + 1);
      const pt = map.latLngToLayerPoint(center).add([((k % 4) - 1.5) * 26, -Math.floor(k / 4) * 30]);
      const badge = e.unread ? `<span class="pin__badge">${e.unread}</span>` : '';
      const icon = L.divIcon({
        className: 'pin',
        html: `<div class="pin__head${e.unread ? ' pin__head--new' : ''}"><span>${e.turn}</span></div>${badge}`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      L.marker(map.layerPointToLatLng(pt), { icon, title: model.decisionsById[e.decisionId]?.title ?? e.decisionId })
        .on('click', () => onOpen(e.turn))
        .addTo(pinsLayer);
    }
  }
  let lastPins = null;
  map.on('zoomend', () => lastPins && setPins(...lastPins));

  const restyle = () => Object.entries(layers).forEach(([id, l]) => l.setStyle(style(id)));

  // Speech bubbles stacked above the zone (below it when the zone is near the top).
  let bubbles = null;
  function showBubbles(zoneId, html, { onOpen, onClose } = {}) {
    hideBubbles();
    const center = layers[zoneId]?.getBounds().getCenter();
    if (!center) return;
    const up = map.latLngToContainerPoint(center).y > map.getSize().y * 0.55;
    const icon = L.divIcon({
      className: 'bubbles-marker',
      html: `<div class="bubbles bubbles--${up ? 'up' : 'down'}" role="region" aria-label="Reaccions del veïnat">${html}</div>`,
      iconSize: [0, 0],
      iconAnchor: [0, up ? 18 : -18],
    });
    bubbles = L.marker(center, { icon, interactive: true, keyboard: false, zIndexOffset: 1000 }).addTo(map);
    const el = bubbles.getElement();
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
    el.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => onOpen?.()));
    el.querySelector('[data-close]')?.addEventListener('click', () => { hideBubbles(); onClose?.(); });
  }
  function hideBubbles() {
    bubbles?.remove();
    bubbles = null;
  }

  // Floating +/- chips over a zone for 2 s after an opinion round.
  function showChips(zoneId, chips) {
    const center = layers[zoneId]?.getBounds().getCenter();
    if (!center || !chips.length) return;
    const icon = L.divIcon({
      className: 'chips-marker',
      html: `<div class="chips" aria-hidden="true">${chips.map((c) => `<span class="chip chip--${c.adj > 0 ? 'pos' : 'neg'}">${c.adj > 0 ? '+' : ''}${c.adj} ${c.label}</span>`).join('')}</div>`,
      iconSize: [0, 0],
    });
    const m = L.marker(center, { icon, interactive: false, keyboard: false, zIndexOffset: 900 }).addTo(map);
    setTimeout(() => m.remove(), 2000);
  }

  return {
    showBubbles,
    showChips,
    hideBubbles,
    // lens: { pid, label } colours each zone by that group's satisfaction there.
    update(state, selectedZone, lens = null) {
      selected = selectedZone;
      lensLabel = lens?.label ?? null;
      overall = Object.fromEntries(Object.entries(state.zones).map(([id, z]) => [id, lens ? z.sat[lens.pid] : z.overall]));
      restyle();
      layers[selected]?.bringToFront();
    },
    setPins(log, onOpen) {
      lastPins = [log, onOpen];
      setPins(log, onOpen);
    },
  };
}
