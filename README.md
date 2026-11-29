# Nexus Lleida

**Un joc de ciutat sobre convivència a Lleida: una mateixa decisió no afecta tothom igual.**

HackEPS 2026 · Repte de La Paeria · Web d'escriptori (≥1280 px)

Comences com un veí més. Al mapa de Lleida apareixen situacions reals de convivència (botellot a Cappont, el parc fosc de Pardinyes, patinets a les voreres…) i tu tries què fer. Dotze grups de veïns reaccionen, cadascun a la seva manera: la Gent gran pot estar satisfeta mentre el Jovent se sent perjudicat, i el mateix que funciona a Cappont pot fallar a la Mariola. Si el barri et fa confiança, guanyes influència i acabes decidint des de la Paeria.

> **La idea central:** el codi calcula tots els números; la IA tria la reacció més plausible i explica *per què*. Així el joc sembla viu però sempre es pot explicar.

---

## Índex
1. [Com es juga](#com-es-juga)
2. [Què cobreix del repte](#què-cobreix-del-repte)
3. [Arquitectura](#arquitectura)
4. [El motor determinista](#el-motor-determinista)
5. [Com fem servir la IA](#com-fem-servir-la-ia)
6. [Dades](#dades)
7. [Posar-ho en marxa](#posar-ho-en-marxa)
8. [Tests](#tests)
9. [Com hi hem arribat](#com-hi-hem-arribat)
10. [Què faríem després](#què-faríem-després)

---

## Com es juga

1. **Situació.** Surt una escena: 2-3 veïns discuteixen en un lloc concret de Lleida. Tens 3 opcions (algunes amb un control lliscant, p. ex. «sonòmetres a partir de X dB»). En surt una cada 3 accions, sempre entre una acció i la següent: mai mentre llegeixes un informe. Si la deixes per «Més tard», torna després de la propera acció.
2. **Reacció.** Els grups afectats reaccionen al mapa amb bafarades. Els que no hi tenen res a veure no diuen res.
3. **Per què?** La fitxa «Com ho viu cada grup» explica, grup per grup: veredicte (satisfet, parcialment, perjudicat…), la necessitat que toca, el motiu i els factors del càlcul (exposició, zona, cansament, crisi).
4. **Pregunta-li.** Pots parlar 1:1 amb el grup més perjudicat. Si respons a *la seva* necessitat amb arguments concrets, canvia d'opinió; si canvies de tema, no.
5. **Catàleg.** Entre situació i situació, pots aplicar qualsevol de les 150 accions municipals a qualsevol zona.
6. **Progrés.** Les decisions donen influència. Quan arribes al nivell G3 passes de veí a govern municipal i les opcions canvien.
7. **Final.** La partida acaba quan arribes a G4 (Alcaldia) o després de 12 rondes de 3 accions. La pantalla final mostra la Convivència, la influència i quins grups hi han guanyat i perdut al llarg de la partida.

A més: rondes d'opinió que afegeixen veus noves amb el temps (campana), debats quan la ciutat es polaritza, una «lent» per veure el mapa amb els ulls d'un sol grup i l'indicador de **Convivència**.

## Què cobreix del repte

| Requisit | On es veu |
|---|---|
| Situacions de convivència a l'espai públic | 10 situacions a [`src/content/situations.js`](src/content/situations.js), cadascuna en una zona i un lloc reals |
| ≥ 3 perspectives | Cada situació enfronta 3 grups; en total n'hi ha 12 (Gent gran, Jovent, Dona, Comerç, Mobilitat reduïda…) |
| Decisions amb conseqüències | 3 opcions per situació + 150 accions del catàleg, amb efectes que es queden al mapa |
| Efecte diferent per perfil | Veredicte i motiu per grup; indicadors (Convivència, Seguretat de nit, Descans, Vida econòmica, Espai públic) |
| Ús real de la IA | Reaccions + per què, escenes de situació, debats, xat amb àrbitre, resum «Què ha passat» |

## Arquitectura

```
┌──────────────── Navegador (Vite + JS vanilla + Leaflet) ────────────────┐
│                                                                         │
│  src/ui/       mapa, panells, escenes  ◄──── render(state)              │
│     │ acció del jugador                                                 │
│     ▼                                                                   │
│  src/ai/       prepara un payload compacte ──► POST /api/*  (timeout)    │
│     │          valida la resposta JSON       ◄── o null → fallback      │
│     ▼                                                                   │
│  src/engine/   motor determinista: estat immutable, RNG amb llavor      │
│                (branques, deltes, zones, influència, opinió, xat)       │
└─────────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────── api/ (funcions serverless, Node) ────────┐
│  react · situation · debate · verdict · opinion  │
│  city · chat · judge   →   Gemini (JSON schema)  │
│  La clau només viu al servidor (.env)            │
└──────────────────────────────────────────────────┘
```

| Carpeta | Què hi ha |
|---|---|
| [`src/engine/`](src/engine) | Motor pur, sense DOM ni xarxa. Tot testejat. |
| [`src/ai/`](src/ai) | Crides a `/api/*`, construcció del payload, validació i fallback local |
| [`src/ui/`](src/ui) | Mapa Leaflet, panells, escenes de situació/debat/xat, vista de decisió |
| [`src/content/`](src/content) | Contingut propi del joc (situacions, noms dels grups) |
| [`api/`](api) | Funcions serverless: prompts, esquemes JSON i crida a Gemini |
| [`data/`](data) | Dades del joc preparades per l'equip (perfils, decisions, zones, frases) |
| [`src/test/`](src/test) | Bloqueig de xarxa per als tests i dades d'exemple petites (fixtures) |

**Decisions de disseny que ens han funcionat:**
- **Estat immutable.** Cada acció retorna un estat nou (`applyDecision`, `applyOpinion`, `applyChat`). Això ens va permetre descartar respostes d'IA que arriben tard (si el torn ja ha canviat, s'ignoren) sense trencar res.
- **Un sol punt de càrrega de dades** ([`src/data.js`](src/data.js)). Els fitxers de `data/` arribaven per parts i amb formats que anaven canviant; tot passa per un normalitzador, de manera que el motor sempre rep el mateix format.
- **Sense framework.** Vite + JS vanilla: menys configuració, arrencada immediata i res a aprendre a mitja hackató.

## El motor determinista

Tot és a [`src/engine/`](src/engine) i fa servir un RNG amb llavor ([`rng.js`](src/engine/rng.js)): amb `?seed=42` la partida és reproduïble.

| Regla | Fitxer | Com funciona |
|---|---|---|
| Branques i delta | [`sample.js`](src/engine/sample.js) | Cada grup té una corba de 3 branques `[prob, min, max, etiqueta]`. Es tria branca, es mostreja `m` i `delta = m · S(tier) · volatilitat · exposició`, limitat a ±S. |
| Exposició | [`sample.js`](src/engine/sample.js) | Qui no està afectat per la decisió té exposició 0: no reacciona ni molesta. |
| Zona | [`zones.js`](src/engine/zones.js) | Boost del sector a la zona × proximitat (1 a la zona, 0,5 a les properes, 0,2 a la resta). |
| Moment | [`context.js`](src/engine/context.js) | Repetir el mateix tema a la mateixa zona cansa (−25 % per cop, mínim 40 %); una zona en crisi (< 250) ho amplifica ×1,5. |
| Influència | [`influence.js`](src/engine/influence.js) | `round(Σ|Δ| / 12 · inf_mult)`; desbloqueja C2 (250), G3 (750) i G4 (1500). |
| Per què | [`why.js`](src/engine/why.js) | Veredicte amb les paraules del repte, factors del càlcul i «reacció inesperada» quan surt una branca minoritària (p < 0,2). |
| Opinió | [`opinion.js`](src/engine/opinion.js) | Les veus noves mouen el resultat cap a la seva branca (pes 0,15), amb un límit acumulat del **30 %** del delta original. |
| Xat | [`chat.js`](src/engine/chat.js) | L'àrbitre retorna un canvi de postura entre −1 i 1; el motor el converteix en un delta de **±40 màxim**. Fora de tema, mai suma. |
| Convivència | [`indicators.js`](src/engine/indicators.js) | `1000 − 2 · desviació típica` de la satisfacció dels 12 grups. |

> **Après:** al principi l'indicador principal era la mitjana de satisfacció. Ens vam adonar que es pot tenir una mitjana alta contentant uns grups i oblidant-ne d'altres, que és just el contrari de convivència. Ara mesurem com d'**igualats** estan els grups.

## Com fem servir la IA

**Regla d'or:** la IA mai fa aritmètica. Rep números ja calculats i decideix només el que un model fa bé: triar la reacció més creïble en context i escriure-la en català col·loquial.

| Endpoint | Model | Què demanem | Què fa el codi amb la resposta |
|---|---|---|---|
| `/api/react` | ràpid | Per a cada grup afectat: branca (0-2), necessitat tocada, *per què* (≤ 18 paraules) i frase en 1a persona | Valida rangs i aplica la branca al motor; si no, la tria el RNG |
| `/api/situation` | ràpid (o gran, si està configurat) | Escena de la situació: 4-6 línies entre 2-3 veïns | Si falla, línies escrites a mà a la situació |
| `/api/debate` | ràpid (o gran, si està configurat) | Debat quan la ciutat es polaritza | — |
| `/api/verdict` | ràpid | Una frase de cada veí del debat sobre la teva tria | Els efectes els calcula el motor, màxim el 30 % de la decisió |
| `/api/opinion` | ràpid | Una sola crida per a totes les decisions pendents: 1-2 veus noves cadascuna | El motor calcula l'ajust amb el límit del 30 % |
| `/api/city` | ràpid (o gran, si està configurat) | 2 frases de «Què ha passat» | Prioritzats/oblidats els calcula el codi; la IA només ho explica |
| `/api/chat` | ràpid | El veí respon en personatge, ancorat a la seva necessitat | Màxim 3 intercanvis |
| `/api/judge` | ràpid | Puntua la conversa (inclou «respon a la necessitat?» 0-10) | El motor acota el delta; si falla, àrbitre local |

Prompts i esquemes JSON: [`api/_prompts.js`](api/_prompts.js). Client Gemini, timeouts i reintents: [`api/_gemini.js`](api/_gemini.js).

**Cada crida té tres xarxes de seguretat:**
1. **Sortida estructurada** (`responseSchema`) i validació al client ([`parseAiReactions`](src/ai/reactions.js), [`parseVerdict`](src/engine/chat.js)…): una resposta mal formada es descarta camp per camp.
2. **Pressupost de temps** per crida (5,5-9 s, per sota del límit de 10 s de les funcions serverless), amb un segon intent si Gemini respon «saturat» (503/429) i encara queda temps.
3. **Fallback local**: frases per grup i etiqueta, motius generats per `why.js`, un àrbitre local per paraules clau. Amb `?offline=1` el joc funciona sencer sense xarxa i **amb els mateixos números**.

> **Après:** el model «intel·ligent» té una quota gratuïta de 20 peticions/dia. A la primera prova llarga el gastàvem en debats i situacions, i l'àrbitre del xat fallava sempre amb un 429. Després vam mesurar-ho: el model ràpid respon en 2-4 s, mentre que els models grans sovint donaven 503 o trigaven més de 15 s. Ara tot va pel ràpid per defecte (el gran és opcional), cada crida té un pressupost de temps amb un reintent i hi ha un àrbitre local de reserva. Lliçó: dissenyar per a la fallada des del primer dia.

> **Après:** la IA tendia a sermonejar («cal respectar tothom…») i els textos sonaven a IA. Vam treure les etiquetes «IA» de la interfície i vam afegir al prompt que no moralitzi i que nomeni sempre la mesura concreta i el lloc. Els textos curts i concrets fan més creïbles els personatges.

## Dades

Els fitxers de [`data/`](data) els ha preparat l'equip de dades:

- `lleida_sim_ai_probabilistic_v3 (1).json`: regles del motor, 4 nivells (C1 → G4), 8 corbes de reacció, 12 perfils amb necessitats i referència a estudis, 10 sectors i 150 decisions (amb exposició per grup, tipus i paràmetre opcional).
- `lleida_zones_map_companion.json`: 9 zones (població, pes de cada perfil, punts de referència, boosts per sector).
- `zones.geojson`: polígons de les 9 zones dibuixats a mà.
- `citizens_pool.json`, `fallback_phrases.json`: veïns i frases per al mode sense IA.

> **Après:** les dades van arribar en diverses versions i amb formats diferents (decisions primer com a arrays, després com a objectes amb exposició; el GeoJSON amb claus del tipus `{"Z3": 3}` en lloc d'`id`). Tenir un sol carregador amb normalitzadors i mocks ens va permetre avançar en paral·lel sense esperar ningú.

## Posar-ho en marxa

Cal Node 20 o més.

```bash
npm install
cp .env.example .env   # posa-hi GEMINI_API_KEY (opcional)
npm run dev            # http://localhost:5173
```

- Sense clau, el joc usa el fallback local i funciona igual.
- `?seed=42` fixa la partida; `?offline=1` força el mode sense IA.
- Variables opcionals: `GEMINI_MODELS_FAST` (llista separada per comes; per defecte `gemini-3.5-flash-lite,gemini-3.1-flash-lite`) i `GEMINI_MODELS_SMART` (cap per defecte; si hi és, se'n prova un primer a situacions, debats i «Què ha passat»). Les crides van rotant entre els models de la llista, i un model que respon 429 o 503 queda apartat una estona. `GEMINI_MODEL_FAST` i `GEMINI_MODEL_SMART` (un sol model) continuen funcionant.
- En desenvolupament, Vite serveix `api/*.js` a `/api/*`; en producció són funcions serverless (format compatible amb Vercel).

## Tests

```bash
npm test
```

169 tests (Vitest) sobre el motor, el parseig de les respostes de la IA i el carregador de dades. Els tests **bloquegen la xarxa** ([`src/test/noNetwork.js`](src/test/noNetwork.js)), de manera que sempre passen pel camí del fallback i són deterministes.

> **Après:** començar pel motor i els tests abans de la interfície ens va estalviar molt de temps després. Quan vam canviar les regles (exposició, zona, moment), els tests ens deien a l'instant què havíem trencat.

## Com hi hem arribat

Unes 14 hores i ~80 commits petits, tots a `main`. Aquestes van ser les iteracions principals:

**v1: motor + mapa (dissabte tarda).** Vam començar escrivint el motor amb llavor i els tests, i després el mapa, els panells i les primeres crides a Gemini. Tot funcionava, però el joc era «tria una acció d'una llista i mira com es mouen 12 barres».

**Primera prova i feedback (dissabte vespre).** En jugar-hi vam fer una llista de 14 problemes. Els més importants:
- Un tall de llum feia queixar fins i tot a qui no li afectava → **exposició per grup**.
- Les reaccions tenien noms propis i no s'entenia qui parlava → mostrem el **grup** (Jovent, Gent gran…).
- El debat era només informatiu → ara **hi decideixes**.
- La zona i el moment no comptaven → **boosts per zona, cansament i crisi**.
- Volíem decisions amb matisos → **paràmetres numèrics** (p. ex. el % d'un impost).
- Ningú entenia la influència → tooltip amb la fórmula i el desglossament.

**v2: més regles i més IA (nit).** Catàleg únic per temes, rondes d'opinió, debats com a esdeveniments, xat amb àrbitre, mapa de calor zona × grup… En aquest punt el joc tenia *moltes* coses.

**Auditoria «entendre per què» (matinada).** Vam tornar a llegir el repte i ens vam fer una pregunta incòmoda: *el jugador entén per què passa el que passa?* La resposta era que no:
- La vista de decisió deia **qui** guanyava i perdia, però no **per què**.
- La IA era decorativa: cada funció afegia text, cap ajudava a entendre.
- El repte parla de **situacions** i conflictes, i nosaltres teníem un catàleg abstracte.
- Els perfils de l'enunciat (dona de nit, persona gran, mobilitat reduïda…) no es reconeixien a les nostres etiquetes.

**v3: situacions i «Com ho viu cada grup».**
- Situacions com a esdeveniments amb escena i 3 opcions.
- Fitxa per grup amb veredicte, necessitat, motiu i factors; el càlcul detallat queda plegat.
- El **mapa de calor de 9 × 12 cel·les se'n va**: tenia totes les dades i no ajudava gens a entendre-les.
- Rols: comences com a veí i passes a govern a G3; les opcions i els prompts en tenen en compte.
- El xat ha de parlar del tema real: arguments fora de tema no sumen punts.
- Indicador de Convivència i lent de grup al mapa.

**Polit final.** Textos més curts i humans, sense etiquetes «IA», el prompt demana no moralitzar, i el joc funciona sencer sense xarxa.

### El que ens emportem
- **Separar números i text.** Deixar que l'LLM decideixi números fa el joc inexplicable i impossible de testejar. Que només triï entre opcions acotades ens ha donat el millor dels dos mons.
- **Més funcionalitats ≠ millor joc.** La v2 tenia més coses que la v3; la v3 s'entén molt millor. Algunes de les millores més grans van ser treure coses.
- **Tornar al repte.** Rellegir l'enunciat a mitja hackató ens va fer canviar el plantejament quan encara hi érem a temps.
- **Provar-ho de debò.** La llista de 14 punts va sortir de jugar 10 minuts, no de pensar-hi.
- **Dissenyar per a la fallada.** Quotes, timeouts i JSON mal format passen. El mode sense xarxa ens dona tranquil·litat per a la demo.
- **Treballar en paral·lel amb contractes clars.** Dades amb mocks i un sol carregador; commits petits a `main` amb Conventional Commits.

## Què faríem després

- Epíleg escrit per la IA a la pantalla final.
- Calibrar les corbes amb més partides reals i tests de distribució.
- Situacions proposades pels mateixos veïns.

---

*Fet a la HackEPS 2026 per a La Paeria de Lleida.*
