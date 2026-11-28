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

  const restyle = () => Object.entries(layers).forEach(([id, l]) => l.setStyle(style(id)));

  return {
    update(state, selectedZone) {
      selected = selectedZone;
      overall = Object.fromEntries(Object.entries(state.zones).map(([id, z]) => [id, z.overall]));
      restyle();
      layers[selected]?.bringToFront();
    },
  };
}
