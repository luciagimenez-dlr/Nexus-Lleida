# Pla NEXUS LLEIDA

## Context
Dades reals: `lleida_sim_ai_probabilistic_v3 (1).json` (meta, 4 tiers C1/C2/G3/G4 amb S i inf_mult, 8 corbes 0/A/B/C/X/D/E/F de 3 branques, 12 perfils amb volatilitat, 10 sectors, 150 decisions `[id,tier,sector,títol,corba12]`) i `lleida_zones_map_companion_v1.json` (Z1–Z8 amb share, grid_xy 0..100, landmark, sector_boosts, share per perfil). **Buits**: `docs/demo_requisits.md`, `citizens_pool.json`, `fallback_phrases.json`, `voices.json`, `zones.geojson` → mocks a `src/mocks/`. Fitxer amb " (1)" al nom: el carregarem via un sol `src/data.js` per poder canviar el path.

## Estructura
```
index.html  vite.config.js  package.json  .env.example
src/main.js  src/data.js            # carrega data/ o src/mocks/
src/engine/ rng.js sample.js zones.js influence.js state.js citizens.js  (+ *.test.js, vitest)
src/ai/     gemini.js prompts.js fallback.js
src/ui/     map.js bars.js decisionPanel.js reactions.js debate.js hud.js
src/mocks/  citizens_pool.json fallback_phrases.json voices.json
api/        gemini.js elevenlabs.js
```

## Estat del joc
```json
{ "turn": 7, "seed": 42, "influence": 380, "tier": "C2", "unlocked": ["C1","C2"],
  "profiles": { "P1": 512, "...": 500, "P12": 470 },
  "zones": { "Z1": { "sat": { "P1": 505, "...": 500 }, "overall": 498,
                     "memory": [ { "turn": 6, "id": "S5.01", "sector": "S5",
                                   "delta": 12, "tags": { "P1": "positiu" } } ] } },
  "used": ["S1.01","S5.01"], "lastResult": null }
```
`memory` = últimes 5 decisions per zona (FIFO).

## Fases
1. **Motor** (`src/engine`, tot testejat amb RNG amb llavor): `sample.js` regla 2 (branca→m→delta clamp ±S); `zones.js` regla 3 + **col·locació**: el jugador deixa la decisió a una zona Z; factor = `sector_boost × proximitat` (1.0 a Z, 0.5 si dist(grid_xy)<20, 0.2 resta), clamp ±100, overall ponderat per share de perfils; ciutat = Σ overall·share (regla 4); `influence.js` regla 4 + desbloqueig tiers; polarització ≥110 (regla 5); `citizens.js` sorteja 3 ciutadans de la zona amb probabilitat = `profiles_P1_to_P12[Pi].share` (sense repetir perfil), agafa persona del pool/mock.
2. **Mapa** (`ui/map.js`): Leaflet amb transformació lineal grid 0..100 → bbox de Lleida; cercle per zona (radi ∝ pop) acolorit per `overall` (crisi <250, eufòria >800), tooltip amb landmark; drop/clic de decisió sobre zona; quan arribi `zones.geojson`, substituir cercles per polígons.
3. **IA** (`src/ai` + `api/`): el motor ja ha calculat deltes i tags; Gemini rep `{decisió, zona, landmark, ciutadans sortejats amb tag i delta, memòria zona}` i només retorna JSON `{frases[], debat?}` en català. **Fallback**: timeout 4 s / error / sense clau → `fallback.js` tria frase per `tag` de `fallback_phrases` (mock), interpolant persona i landmark; àudio ElevenLabs opcional, si falla només text.
4. **UI**: panell de decisions filtrades per tiers desbloquejats, 12 barres de perfil, HUD influència/tier, targetes de reacció dels ciutadans, modal de debat si polarització.
5. **Demo**: seed fixa + guió de 5 decisions (C1→C2 desbloqueig, una polarització), mode `?offline=1` que força fallback, comprovació a 1280 px.

## Vista d'una decisió
Cada decisió presa queda a `state.log` (motor) i es dibuixa com un **pin** al mapa sobre la zona on s'ha col·locat (numerat pel torn).
En clicar-lo s'obre un panell amb:
- **Gràfic de 12 barres ±**: delta final per perfil (original + ajust d'opinió), amb una marca al **valor esperat** `Σ prob·mid·S·vol` (clamp ±S).
- **Mapa de calor per zona**: delta overall de cada zona (Z1–Z8 a `grid_xy`, color divergent).
- **Explicació pas a pas** generada per codi (`engine/explain.js`): S del tier, branca i `m` de cada perfil, boost de sector i proximitat, delta de zona, ciutat, influència i ajustos.
- **Veus rebudes**: les del torn i les de les rondes d'opinió.
- Botó **«Què es diu a la ciutat»**: crida `/api/city` (`GEMINI_MODEL_SMART`, fallback FAST i després text local) només en obrir-lo; la resposta es guarda en cache per decisió fins que arribi feedback nou (`feedbackVersion`).

### Rondes d'opinió
- Cada **3 torns o 60 s** (el que passi primer, mai dues alhora): **una sola crida** `/api/opinion` (FAST) amb totes les decisions pendents (hi ha hagut decisions posteriors des de l'última ronda i < 3 rondes), més la cronologia de decisions posteriors.
- La IA retorna 1–2 veus noves per decisió: `{pid, b, txt}`. La IA només tria branca + text.
- El motor calcula l'ajust: `(delta_branca − delta_original) × 0.15`, i el **límit acumulat és el 30% de |delta original|** per perfil (`engine/opinion.js`, testejat). L'ajust s'aplica a perfils i zones (mateix factor zona) i no toca la influència.
- Notificació: **globus** amb el nombre de veus noves al pin i **comptador a la campana**; obrir la decisió les marca com a llegides.

## Verificació
`npm test` (vitest: distribució de branques, clamps, influència, sorteig ponderat, fallback); `npm run dev` i jugar el guió amb i sense `.env`.
