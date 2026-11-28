---
name: Nexus Lleida
description: Joc de taula modern sobre el mapa de Lleida, càlid, net i llegible en 5 segons.
colors:
  segre: "#1D6A85"
  segre-deep: "#134E63"
  segre-soft: "#D6E7EC"
  terracota: "#A9502B"
  terracota-deep: "#83391B"
  terracota-soft: "#F2DCCF"
  horta: "#4A7535"
  horta-deep: "#365A26"
  horta-soft: "#DDE8D2"
  fruita: "#F2B632"
  fruita-text: "#8A6100"
  fruita-soft: "#FBEBC2"
  paper: "#F6EFE3"
  paper-deep: "#EADFCC"
  surface: "#FFFBF5"
  ink: "#2B2420"
  ink-muted: "#6B5C50"
  line: "#E3D7C5"
  line-strong: "#8F7D69"
typography:
  hero:
    fontFamily: "Fredoka, 'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
  display:
    fontFamily: "Fredoka, 'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0em"
  headline:
    fontFamily: "Fredoka, 'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0em"
  title:
    fontFamily: "Fredoka, 'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0em"
  label:
    fontFamily: "Fredoka, 'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.01em"
  body:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  small:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  caption:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0em"
  number:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
rounded:
  sm: "6px"
  md: "12px"
  lg: "18px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.segre}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.segre-deep}"
  button-primary-disabled:
    backgroundColor: "{colors.paper-deep}"
    textColor: "{colors.ink-muted}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  decision-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  decision-tile-selected:
    backgroundColor: "{colors.segre-soft}"
  side-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "24px"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  citizen-voice:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  tier-chip:
    backgroundColor: "{colors.fruita}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  map-pin:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    size: "32px"
  satisfaction-bar:
    backgroundColor: "{colors.paper-deep}"
    rounded: "{rounded.pill}"
    height: "12px"
---

# Nexus Lleida — Design

## Overview

**Un joc de taula sobre la ciutat.** La pantalla és un tauler: el mapa de Lleida al centre, com una làmina impresa en paper càlid, i a banda i banda les peces del joc (cartes de decisió, fitxes de perfil, comptadors). Ha de semblar un joc de taula modern o un *city-builder* amable: formes arrodonides, colors de terra i de riu, res que brilli.

Dues lleis governen tot: **fa ganes de tocar-ho** (les peces semblen agafables, responen al ratolí) i **es llegeix en 5 segons** (una acció principal visible, jerarquia clara, cap soroll).

This is a seed: the incumbent CSS (`src/style.css`, cool greys and system-ui) predates this world and is replaced by it. Re-run `/impeccable document` once the new world is implemented to sync tokens with the code.

**The Board Rule.** Every screen reads as one board with pieces on it, never as an app with widgets. If it looks like a SaaS dashboard, it's wrong.

**The 5-Second Rule.** On any screen, a first-time 16-to-70-year-old must be able to say what just happened and what to press next within 5 seconds.

## Colors

The palette is Lleida's landscape on warm paper. Four landscape colors, each with a fixed job, plus warm neutrals that do most of the work.

### Primary — Segre
- **Blau del Segre** (`segre`): the player's hand. Primary actions, selection, focus, links, the positive end of every scale.
- `segre-deep` for hover/pressed; `segre-soft` for selected backgrounds.

### Secondary — Seu Vella
- **Terracota de la Seu Vella** (`terracota`): tension and loss. The negative end of every scale, crisis states, polarization debates.
- `terracota-deep` for text on light backgrounds when emphasis is needed; `terracota-soft` for crisis tints.

### Tertiary — Horta and Fruita
- **Verd de l'Horta** (`horta`): ground and growth. Map land, parks and horta areas, influence gains, tier unlocks.
- **Groc de fruita dolça** (`fruita`): reward and attention. Tier chips, influence counter, new-voice badges, the notification bell. A fill colour only: never use it for text on light backgrounds; use `fruita-text` instead.

### Neutral — warm paper
- `paper` is the board (page background); `paper-deep` is recessed areas (bar tracks, disabled); `surface` is pieces lifted from the board (tiles, sheets, voices).
- `ink` for text, `ink-muted` for secondary text, `line` for quiet dividers, `line-strong` for borders of interactive controls (≥3:1).

### Data scales
- **Satisfaction and deltas use a terracota ↔ paper ↔ segre diverging scale** (crisis <250 terracota, neutral 500 paper, euphoria >800 segre). Orange–blue stays readable for red–green colour blindness. Never red–green.
- Every coloured value also shows its number and sign (`+12`, `−8`) or a label (*crisi*, *eufòria*).

### Verified contrast (AA)
Body text: `ink` on `paper` 13.4:1, `ink-muted` on `paper` 5.6:1. White on `segre` 6.1:1, on `terracota` 5.4:1, on `horta` 5.4:1. `ink` on `fruita` 8.4:1. `segre`, `terracota`, `horta`, `fruita-text` as text on `paper` all ≥4.7:1. `line-strong` on `paper` 3.5:1.

**The One-Job Rule.** Each landscape colour has one meaning. Blue never means "bad", terracota never means "click me".

**The No-Glow Rule.** No gradients on UI, no neon, no glows, no dark mode. Flat fills on warm paper. The only gradient allowed is the data scale on the map.

## Typography

- **Fredoka** (rounded, friendly) for display, titles, labels, buttons, numbers in chips. It carries the board-game warmth.
- **Atkinson Hyperlegible Next** for all reading text: decision titles, citizen voices, explanations. Chosen for legibility across ages and low vision.
- Load both from Google Fonts with the `latin-ext` subset (Catalan needs `à è é í ï ò ó ú ü ç ŀ`). Write *l·l* with the middle dot `·`.
- Body text minimum 16px. Reading text never below 14px (`small`); `caption` (13px) is only for short labels: tier tags, counters, chart labels, map attribution. `hero` (64px) is the start-screen title only; `headline` (24px) titles sheets and dialogs. Numbers use `font-variant-numeric: tabular-nums` so counters don't jitter.
- Sentence case everywhere, in Catalan. No all-caps blocks; short uppercase is allowed only in tier codes (C1, C2, G3, G4).

**The Two-Voice Rule.** Fredoka speaks for the game; Atkinson speaks for the citizens and the facts. Never set a paragraph in Fredoka.

## Layout

- Desktop only, 1280 px minimum, full viewport height, no page scroll.
- Three-zone board: decisions on the left (~320px), map in the centre (flexible, the hero), city state on the right (~320px: influence, tier, 12 profile bars, voices).
- One primary action visible at a time ("Decideix aquí" once a decision and zone are chosen).
- Spacing on an 8px grid (`spacing`); panels use `lg` padding; groups separated by space, not boxes.
- Decision detail opens as a single **sheet** over the board, not a new page; the map stays visible behind.

**The No-Nesting Rule.** A piece never sits inside another piece. Panels are areas of the board (no border box); tiles, sheets and voices are the only lifted surfaces. No card inside a card.

## Elevation & Depth

Depth is physical, like cardboard pieces on a table:
- Board (`paper`): flat.
- Pieces (`surface` tiles, voices): a small, warm, tight shadow (`0 1px 0 line`, `0 2px 6px rgba(43,36,32,.08)`).
- Picked-up piece (hover, drag, selected): lifts 2px with a slightly larger shadow.
- Sheets and debate modal: largest shadow, with the board dimmed by `rgba(43,36,32,.35)`. No blur.

Shadows are always warm-tinted (`ink` based), never pure black or coloured.

## Shapes

- Generous, friendly rounding: `md` for tiles, `lg` for sheets and voice bubbles, `pill` for buttons, chips and bars.
- Map pins are round tokens (like board-game counters) with the turn number, not teardrop markers.
- Zones on the map have soft edges and a thin `surface` outline, like printed regions.
- Icons: simple rounded-stroke line icons, 2px stroke, matching Fredoka's softness. No emoji as UI icons.

## Components

- **Decision tile**: sector + tier on a small line, title in body text. Selected: `segre-soft` fill, `segre` 2px border, lifted. Locked tiers show as faded tiles with a lock icon and the influence needed.
- **Primary button**: pill, `segre`, Fredoka label, 48px tall. Disabled: `paper-deep` with `ink-muted` text and a text hint why.
- **Profile bar**: persona name + profile label left, value right (tabular). Track `paper-deep`, fill from the diverging scale. Crisis/euphoria add a label word, not only colour.
- **Citizen voice**: speech bubble (`surface`, `lg` radius) with a small round avatar in the profile's tag, name and age, quoted text in Atkinson. Audio, if any, is a small play button; text is always visible.
- **Tier chip / influence counter**: `fruita` pill with `ink` text. Unlock moment: a short celebratory scale bounce and `horta` confirmation line.
- **Map pin**: 32px round `ink` token with turn number; new-voice badge is a small `fruita` circle with count.
- **Debate modal**: sheet with two voices facing each other (terracota side vs segre side), no winner styling.
- **Focus**: 3px `segre` outline with 2px offset on every interactive element, including map pins and zones (keyboard reachable).

### Motion
Short and tactile: 150–250ms, ease-out. Pieces lift on hover, bars slide to new values (400ms), pins drop in with a small bounce. Respect `prefers-reduced-motion`: replace movement with instant changes or fades.

## Do's and Don'ts

**Do**
- Make the map the hero and keep it warm and quiet so decisions and voices stand out.
- Pair every colour signal with a number, sign or word.
- Use Catalan, sentence case, short and friendly copy ("Tria una decisió", "Deixa-la al mapa").
- Keep one obvious next action per screen.

**Don't**
- Don't build a SaaS dashboard: no KPI tile grids, no data tables as the main view, no sidebars full of charts.
- Don't use neon, glows, dark gamer themes, glassmorphism or loud gradients.
- Don't nest cards in cards or box every section.
- Don't use red–green for good/bad.
- Don't use `fruita` as text on light backgrounds or for body copy.
- Don't recreate the La Paeria or HackEPS logos; use the official files when provided.
