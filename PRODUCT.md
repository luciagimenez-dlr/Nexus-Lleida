# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Desktop only (≥1280 px, `<meta name="viewport" content="width=1280">`). No mobile version.

## Users

- **Now: HackEPS 2026 jury** (La Paeria challenge, Lleida). They see a short guided demo and must grasp the loop fast: place a decision on the map, watch the city react.
- **Later: Lleida citizens aged 16 to 70** playing to discover how different neighbours live the same decision. Mixed digital literacy; assumes no urban-planning or gaming knowledge.
- Any screen must be understood in about **5 seconds**: what is happening, what to do next.

## Product Purpose

A playful city game about *convivència* in Lleida. The player places municipal decisions on a map of Lleida; 12 AI-voiced citizen profiles react, zones shift in satisfaction, influence grows and unlocks bigger decision tiers. Success: the player feels that one decision lands differently on each neighbour and each zone, and wants to try another.

## Positioning

Real Lleida, real trade-offs: real zones (Z1–Z9 with landmarks), 12 grounded profiles (Montserrat, 78, Centre Històric; Tariq, 27, repartidor; Fatou, 34, Mariola…) each backed by a cited study, and 150 real-world decisions. A deterministic, tested engine computes every number; the LLM only picks a branch and writes the citizen's words, so reactions feel alive but outcomes stay explainable.

## Operating Context

- Live demo in front of a jury, fixed seed and a scripted run of ~5 decisions (C1→C2 unlock, one polarization debate). `?offline=1` forces local fallback text.
- Core loop: pick decision (filtered by unlocked tiers) → drop on a zone → reactions from 3 sampled citizens → profile bars, zone colors, influence update → occasional live debate when polarization ≥110 → opinion rounds every 3 turns or 60 s add new voices (bell + pin badges).
- Each past decision stays as a numbered pin; opening it shows per-profile ± bars, zone heatmap, step-by-step explanation, received voices and "Què es diu a la ciutat".

## Capabilities and Constraints

- Stack: Vite + vanilla JS + Leaflet; serverless `api/` for Gemini (text) and ElevenLabs (voices, optional; text-only if it fails). Keys only in `.env`.
- All arithmetic (sampling, deltas, influence, zones, opinion caps) lives in `src/engine/` and is unit-tested.
- Game text in Catalan; code and comments in English.
- Terminology: satisfaction 0–1000 (start 500, *crisi* <250, *eufòria* >800); tiers C1/C2/G3/G4 (unlock at 250/750/1500 influence); profiles P1–P12; zones Z1–Z9; sectors S1–S10; branch tags such as `positiu`, `sorpresa_positiva`, `rebuig_rar`.
- `data/` and `public/` are filled by teammates; missing files use `src/mocks/` (currently only `voices.json` is pending).
- Every AI call has a fallback (timeout → faster model → local phrases); the game must stay playable offline.

## Brand Commitments

- Name: **Nexus Lleida**. No other naming committed.
- Tone: playful but clean, like a modern board game or a gentle city-builder. It should invite touching, yet read in 5 seconds. Rigor stays available (explanations, sources) but never leads.
- Visual identity is inspired by Lleida itself (river Segre, Seu Vella, l'Horta, sweet fruit); details live in DESIGN.md.
- Anti-references: SaaS dashboards, neon gamer aesthetics, loud gradients, cards nested in cards.
- La Paeria and HackEPS logos/credits must appear. **Logo files are not in the repo yet** — request them; do not recreate or approximate them.

## Evidence on Hand

- `data/lleida_sim_ai_probabilistic_v3 (1).json`: tiers, curves, 12 profiles with personas, home areas, needs and source citations, 10 sectors, 150 decisions.
- `data/lleida_zones_map_companion.json`: zones Z1–Z9 with share, grid position, landmark, sector boosts and profile mix; `data/zones.geojson` draws them.
- `data/citizens_pool.json`: 8 named citizens per profile with age, home zone and bio. `data/fallback_phrases.json`: offline phrases per profile and reaction.
- `public/avatars/`: one SVG face per profile with sad / neutral / happy expressions.
- No testimonials, user research, usage metrics or endorsements exist. Do not invent them.

## Product Principles

1. **Feel first, explain on demand.** The reaction is the reward; the numbers behind it are one click away, never in the way.
2. **Every number is honest.** Displayed values come from the engine, never from the LLM.
3. **Lleida, not a generic city.** Places, people and words are local and specific.
4. **Many voices, none wrong.** Opposed reactions are shown as legitimate perspectives, not good vs bad players.
5. **Demo-proof.** Works offline, with a fixed seed, at 1280 px, without relying on any external service.

## Accessibility & Inclusion

- **WCAG 2.2 AA is mandatory**: text contrast, keyboard operation of decisions, pins and panels, visible focus.
- Satisfaction and delta colors must never be the only signal (add numbers, signs or labels); account for color-vision deficiency on the map and bars.
- Voices (ElevenLabs) always have their text shown alongside.
