// Leaflet map of Lleida with clickable zone polygons.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { satColor } from './satColor.js';

export function createMap(el, { geojson, provisional, model, onSelect }) {
  const map = L.map(el, { zoomControl: true }).setView([41.6176, 0.62], 14);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);

  let selected = null;
  let overall = {};
  const layers = {};

  const style = (id) => ({
    color: id === selected ? '#111' : '#333',
    weight: id === selected ? 4 : 1.5,
    fillColor: satColor(overall[id] ?? 500),
    fillOpacity: id === selected ? 0.55 : 0.35,
  });

  const zonesLayer = L.geoJSON(geojson, {
    onEachFeature(feature, layer) {
      const id = feature.properties.id;
      layers[id] = layer;
      const z = model.zonesById[id];
      const name = feature.properties.name ?? z?.name ?? id;
      layer.bindTooltip(`<b>${id} · ${name}</b>${z ? `<br>${z.landmark}` : ''}`, { sticky: true });
      layer.on('click', () => onSelect(id));
    },
  }).addTo(map);
  map.fitBounds(zonesLayer.getBounds(), { padding: [20, 20] });

  if (provisional) {
    const note = L.control({ position: 'topright' });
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
        iconSize: [24, 30],
        iconAnchor: [12, 30],
      });
      L.marker(map.layerPointToLatLng(pt), { icon, title: model.decisionsById[e.decisionId]?.title ?? e.decisionId })
        .on('click', () => onOpen(e.turn))
        .addTo(pinsLayer);
    }
  }
  let lastPins = null;
  map.on('zoomend', () => lastPins && setPins(...lastPins));

  const restyle = () => Object.entries(layers).forEach(([id, l]) => l.setStyle(style(id)));

  return {
    update(state, selectedZone) {
      selected = selectedZone;
      overall = Object.fromEntries(Object.entries(state.zones).map(([id, z]) => [id, z.overall]));
      restyle();
      layers[selected]?.bringToFront();
    },
    setPins(log, onOpen) {
      lastPins = [log, onOpen];
      setPins(log, onOpen);
    },
  };
}
