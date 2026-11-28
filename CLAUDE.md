# NEXUS LLEIDA (HackEPS 2026, Lleida)
Web d'escriptori (≥1280 px): decisions a un mapa de Lleida, 12 perfils IA reaccionen.

## Regles fixes
- Dades a data/*.json. NO les llegeixis senceres: usa jq o un script
  per extreure només el camp que necessitis.
- data/ i public/ els omplen companys: no els reescriguis. Si un fitxer
  falta, usa dades d'exemple a src/mocks/.
- Tota l'aritmètica (sampling, deltes, influència, zones) va en codi
  a src/engine/. El LLM només tria branca + escriu text.
- IA: Gemini (api/). Veus: ElevenLabs (api/). Claus només a .env.
- Textos del joc en català. Codi i comentaris en anglès.
- Stack: Vite + JS vanilla + Leaflet. Només escriptori, sense versió mòbil.
- Respostes curtes: no expliquis el codi si no t'ho demano.

## Flux git (repo luciagimenez-dlr/Nexus-Lleida)
- Tot es treballa a main, sense branques ni PR.
- Abans de començar: git pull --rebase.
- Commits petits amb Conventional Commits (feat:, fix:, test:, docs:).
- En acabar: npm test, git pull --rebase (resol conflictes i
  avisa'm), git push origin main.
- Mai commitejar .env ni claus.
- No posar a Claude com a autor de cap commit ni cap push-

## Estructura
src/engine/  motor determinista (testejat)
src/ai/      crides IA + prompts + fallback
src/ui/      mapa, barres, panells
api/         funcions serverless (Gemini, ElevenLabs)