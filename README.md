# Nexus Lleida

Un joc de ciutat sobre convivència a Lleida, pensat per mostrar que una mateixa decisió no afecta tothom de la mateixa manera.

Comences la partida com un veí més i vas prenent decisions sobre la ciutat de dues maneres. D'una banda, al mapa de Lleida van apareixent situacions de convivència reals, com un botellot a Cappont, el parc de Pardinyes que queda fosc de nit o els patinets que circulen per les voreres, i has de decidir com respondre-hi. De l'altra, entre situació i situació pots triar pel teu compte quines mesures vols aplicar i a quina zona, a partir d'un catàleg d'accions municipals, i veure com hi reacciona la gent.

En tots dos casos, hi ha dotze grups de veïns i cadascun reacciona a la seva manera. Pot passar que la Gent gran estigui satisfeta amb una mesura i que el Jovent se senti perjudicat, o que una cosa que funciona a Cappont no funcioni a la Mariola. Si el barri et va donant confiança, guanyes influència i acabes decidint des de la Paeria.

El projecte connecta amb diversos Objectius de Desenvolupament Sostenible. Respon a l'ODS 3 (salut i benestar), perquè situacions com el soroll nocturn o els patinets a les voreres afecten el descans i la seguretat de les persones. També respon a l'ODS 5 (igualtat de gènere), ja que hem treballat amb perspectiva de gènere: un parc fosc de nit no es viu igual segons qui el travessa, i el joc ho té en compte. Encaixa amb l'ODS 10 (reducció de les desigualtats), perquè mostra que una mateixa mesura pot beneficiar uns col·lectius i perjudicar-ne d'altres. I s'alinea amb l'ODS 11 (ciutats i comunitats sostenibles) i l'ODS 16 (pau, justícia i institucions sòlides), perquè posa la convivència i la participació veïnal al centre de les decisions sobre la ciutat.

El principi que hem seguit des del començament és que els números els calcula el codi. A partir d'aquestes dades, la IA tria quina reacció és més plausible per a cada perfil i explica per què. Com que té en compte el context previ i la zona on es pren la decisió, un mateix grup pot respondre de manera diferent en cada moment de la partida. Així el joc té vida, però cada resultat es pot explicar.

**Contingut:** [Com es juga](#com-es-juga) · [Què cobreix del repte](#què-cobreix-del-repte) · [Arquitectura](#arquitectura) · [El motor determinista](#el-motor-determinista) · [Com fem servir la IA](#com-fem-servir-la-ia) · [Dades](#dades) · [Posar-ho en marxa](#posar-ho-en-marxa) · [Tests](#tests) · [Com hi hem arribat](#com-hi-hem-arribat) · [Què faríem després](#què-faríem-després)

## Com es juga

1. Periòdicament apareix una situació, una escena on 2 o 3 veïns discuteixen en un lloc concret de Lleida. Hi ha 3 opcions per triar, i algunes inclouen un control lliscant (per exemple, instal·lar sonòmetres a partir de X dB). En surt una cada 3 accions, sempre entre una acció i la següent i mai mentre s'està llegint un informe. Si la deixes per «Més tard», torna a aparèixer després de la propera acció.
2. Quan tries, els grups afectats reaccionen al mapa amb bafarades. Els que no hi tenen relació no diuen res.
3. La fitxa «Com ho viu cada grup» mostra, grup per grup, el veredicte (satisfet, parcialment, perjudicat…), quina necessitat toca la decisió, el motiu i els factors que han intervingut en el càlcul: exposició, zona, cansament i crisi.
4. Pots parlar 1:1 amb el grup que ha sortit més perjudicat. Si respons a la seva necessitat amb arguments concrets pot canviar d'opinió; si canvies de tema, no.
5. Entre una situació i la següent pots fer servir el catàleg, amb 150 accions municipals aplicables a qualsevol zona.
6. Les decisions donen influència. En arribar al nivell G3 passes de veí a govern municipal, i les opcions disponibles canvien.
7. La partida acaba quan arribes a G4 (Alcaldia) o després de 12 rondes de 3 accions. La pantalla final mostra la Convivència, la influència aconseguida i quins grups han guanyat i perdut al llarg de la partida.

A més, hi ha rondes d'opinió que afegeixen veus noves amb el temps (la campana), debats que s'activen quan la ciutat es polaritza, una «lent» per veure el mapa des del punt de vista d'un sol grup i l'indicador de Convivència.

## Què cobreix del repte

| Requisit | On es veu |
|---|---|
| Situacions de convivència a l'espai públic | 10 situacions a [`src/content/situations.js`](src/content/situations.js), cadascuna en una zona i un lloc reals |
| ≥ 3 perspectives | A cada situació hi ha 3 grups enfrontats, i en total n'hi ha 12 (Gent gran, Jovent, Dona, Comerç, Mobilitat reduïda…) |
| Decisions amb conseqüències | 3 opcions per situació i 150 accions al catàleg, amb efectes que es queden al mapa |
| Efecte diferent per perfil | Veredicte i motiu per a cada grup, i els indicadors de Convivència, Seguretat de nit, Descans, Vida econòmica i Espai públic |
| Ús real de la IA | Reaccions amb el seu per què, escenes de les situacions, debats, xat amb àrbitre i el resum «Què ha passat» |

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
| [`src/engine/`](src/engine) | El motor, sense DOM ni xarxa, completament cobert per tests |
| [`src/ai/`](src/ai) | Les crides a `/api/*`, la construcció del payload, la validació i el fallback local |
| [`src/ui/`](src/ui) | El mapa Leaflet, els panells, les escenes de situació, debat i xat, i la vista de decisió |
| [`src/content/`](src/content) | El contingut propi del joc (situacions, noms dels grups) |
| [`api/`](api) | Les funcions serverless amb els prompts, els esquemes JSON i la crida a Gemini |
| [`data/`](data) | Les dades del joc preparades per l'equip (perfils, decisions, zones, frases) |
| [`src/test/`](src/test) | El bloqueig de xarxa per als tests i dades d'exemple petites (fixtures) |

## El motor determinista

Tot el motor és a [`src/engine/`](src/engine) i fa servir un RNG amb llavor ([`rng.js`](src/engine/rng.js)), de manera que amb `?seed=42` es pot reproduir exactament la mateixa partida.

| Regla | Fitxer | Com funciona |
|---|---|---|
| Branques i delta | [`sample.js`](src/engine/sample.js) | Cada grup té una corba de 3 branques `[prob, min, max, etiqueta]`. Es tria una branca, es mostreja `m` i es calcula `delta = m · S(tier) · volatilitat · exposició`, limitat a ±S |
| Exposició | [`sample.js`](src/engine/sample.js) | Qui no està afectat per la decisió té exposició 0, així que no reacciona ni en surt perjudicat |
| Zona | [`zones.js`](src/engine/zones.js) | Boost del sector a la zona multiplicat per la proximitat (1 a la mateixa zona, 0,5 a les properes i 0,2 a la resta) |
| Moment | [`context.js`](src/engine/context.js) | Repetir el mateix tema a la mateixa zona genera cansament (−25 % cada vegada, fins a un mínim del 40 %), i si la zona està en crisi (< 250) l'efecte es multiplica per 1,5 |
| Influència | [`influence.js`](src/engine/influence.js) | `round(Σ|Δ| / 12 · inf_mult)`, que desbloqueja C2 (250), G3 (750) i G4 (1500) |
| Per què | [`why.js`](src/engine/why.js) | Dona el veredicte amb les paraules del repte i els factors del càlcul, i marca «reacció inesperada» quan surt una branca poc probable (p < 0,2) |
| Opinió | [`opinion.js`](src/engine/opinion.js) | Les veus noves desplacen el resultat cap a la seva branca (amb pes 0,15) fins a un màxim acumulat del 30 % del delta original |
| Xat | [`chat.js`](src/engine/chat.js) | L'àrbitre retorna un canvi de postura entre −1 i 1 i el motor el converteix en un delta de ±40 com a màxim. Si la conversa surt del tema, no suma mai |
| Convivència | [`indicators.js`](src/engine/indicators.js) | `1000 − 2 · desviació típica` de la satisfacció dels 12 grups |

L'indicador de Convivència no va ser la nostra primera opció. Al principi fèiem servir la mitjana de satisfacció, però en provar el joc vam veure que es podia obtenir una mitjana alta afavorint uns quants grups i deixant-ne d'altres de banda, que és justament el contrari del que vol mesurar. Per això ara el que mesurem és com d'igualats estan els grups entre ells.

## Com fem servir la IA

La norma que hem seguit és que la IA no fa càlculs. Rep els números que ja ha calculat el motor i només s'encarrega de triar la reacció més plausible en aquell context i d'escriure-la en un català col·loquial.

| Endpoint | Model | Què li demanem | Què fa el codi amb la resposta |
|---|---|---|---|
| `/api/react` | ràpid | Per a cada grup afectat, la branca (0-2), la necessitat que toca, el per què (≤ 18 paraules) i una frase en 1a persona | Valida els rangs i aplica la branca al motor; si alguna cosa no és vàlida, la tria el RNG |
| `/api/situation` | ràpid (o gran, si està configurat) | L'escena de la situació, de 4-6 línies entre 2-3 veïns | Si falla, fa servir les línies escrites a mà a la situació |
| `/api/debate` | ràpid (o gran, si està configurat) | El debat quan la ciutat es polaritza | — |
| `/api/verdict` | ràpid | Una frase de cada veí del debat sobre l'opció triada | Els efectes els calcula el motor, com a màxim el 30 % de la decisió |
| `/api/opinion` | ràpid | Una sola crida per a totes les decisions pendents, amb 1-2 veus noves per a cadascuna | El motor calcula l'ajust amb el límit del 30 % |
| `/api/city` | ràpid (o gran, si està configurat) | 2 frases per al «Què ha passat» | Quins grups s'han prioritzat i quins s'han oblidat ho calcula el codi; la IA només ho explica |
| `/api/chat` | ràpid | Que el veí respongui en personatge, centrat en la seva necessitat | Màxim 3 intercanvis |
| `/api/judge` | ràpid | Que puntuï la conversa (inclou si respon a la necessitat, de 0 a 10) | El motor acota el delta; si falla, hi ha un àrbitre local |

Els prompts i els esquemes JSON són a [`api/_prompts.js`](api/_prompts.js), i el client de Gemini amb els timeouts i els reintents, a [`api/_gemini.js`](api/_gemini.js).

Cada crida està protegida en tres nivells. Primer, demanem sortida estructurada (`responseSchema`) i la validem al client ([`parseAiReactions`](src/ai/reactions.js), [`parseVerdict`](src/engine/chat.js)…), de manera que una resposta mal formada es descarta camp per camp. Segon, cada crida té un pressupost de temps d'entre 5,5 i 9 s, per sota del límit de 10 s de les funcions serverless, i si Gemini respon que està saturat (503/429) i encara queda temps, es fa un segon intent. Tercer, si tot això falla, entra el fallback local, amb frases per grup i etiqueta, motius generats per `why.js` i un àrbitre local basat en paraules clau. Amb `?offline=1` el joc funciona sencer sense xarxa i amb els mateixos números.

### Què hem après treballant amb la IA

Per nosaltres era la primera vegada que integràvem un LLM en un projecte real a través d'una API, i bona part del que ara és l'arquitectura d'aquesta secció ha sortit d'anar-ho provant.

#### Separar càlcul i text

Al principi vam provar de deixar que el model decidís alguns valors numèrics, i el resultat era difícil d'explicar i impossible de testejar, perquè la mateixa jugada podia donar números diferents. Quan vam limitar la IA a triar entre opcions acotades (una branca entre 0 i 2, una necessitat d'una llista, un canvi de postura entre −1 i 1) i vam deixar els números al motor, el joc va passar a ser reproduïble i alhora va mantenir la part viva que aporta el model.

#### Les quotes i la latència condicionen el disseny

No havíem tingut en compte els límits de l'API fins que els vam trobar. El model «intel·ligent» té una quota gratuïta de 20 peticions al dia, i a la primera prova llarga la vam esgotar amb debats i situacions; a partir d'aquí l'àrbitre del xat fallava sempre amb un 429. Vam començar a mesurar els temps de resposta i vam veure que el model ràpid responia en 2-4 s, mentre que els grans sovint retornaven 503 o trigaven més de 15 s. D'aquí vénen les decisions actuals: tot passa pel model ràpid per defecte i el gran és opcional, cada crida té un pressupost de temps amb un reintent i hi ha un àrbitre local de reserva. També vam agrupar en una sola crida totes les veus noves de les rondes d'opinió i vam reduir el payload al mínim imprescindible. També vam consultar els mentors de MLH, que proporcionaven la clau de Gemini, per confirmar quin model convenia més a cada cas d'ús.

#### Mai confiar a cegues en la resposta

Encara que demanéssim JSON, de tant en tant arribaven camps fora de rang o respostes incompletes. Fer servir `responseSchema` va reduir molt els errors, però el que realment ens va donar seguretat va ser validar camp per camp al client i tenir sempre una alternativa local. Si una part de la resposta no és vàlida, només es descarta aquella part.

#### Les respostes arriben quan volen

Una crida pot tornar quan el jugador ja ha fet una altra acció. Gràcies a l'estat immutable, el codi comprova si el torn encara és el mateix i, si no ho és, ignora la resposta. És un problema que no havíem previst i que vam descobrir jugant.

#### La clau es queda al servidor

Totes les crides a Gemini passen per les funcions de `api/`, i la clau només viu al `.env` del servidor. El navegador mai la veu.

#### El prompt determina el to

Amb les primeres versions dels prompts, la IA tendia a moralitzar («cal respectar tothom…») i els textos sonaven artificials. Vam afegir instruccions explícites perquè no faci sermons i perquè esmenti sempre la mesura concreta i el lloc, i vam treure les etiquetes «IA» de la interfície. Vam comprovar que com més curt i concret és el text que demanem, més creïbles resulten els personatges.

#### Dissenyar pensant en la fallada

La conclusió de tot plegat és que una integració amb IA ha de funcionar també quan la IA no respon. El mode sense xarxa va començar com una mesura de seguretat per a la demo i ha acabat sent una part central de l'arquitectura.

## Dades

Els fitxers de [`data/`](data) els ha preparat la part de l'equip encarregada de les dades.

- `lleida_sim_ai_probabilistic_v3 (1).json` conté les regles del motor, els 4 nivells (C1 → G4), 8 corbes de reacció, els 12 perfils amb les seves necessitats i la referència als estudis, 10 sectors i les 150 decisions (amb l'exposició per grup, el tipus i el paràmetre opcional).
- `lleida_zones_map_companion.json` conté les 9 zones amb la població, el pes de cada perfil, els punts de referència i els boosts per sector.
- `zones.geojson` conté els polígons de les 9 zones, dibuixats a mà. Vam consultar a persones locals de la ciutat de Lleida per confirmar que els barris decidits reflectissin la realitat de la ciutat, encara que fos amb algun petit matís.
- `citizens_pool.json` i `fallback_phrases.json` contenen els veïns i les frases del mode sense IA.

Les dades van arribar en diverses versions i amb formats diferents: les decisions primer eren arrays i després objectes amb exposició, i el GeoJSON tenia claus del tipus `{"Z3": 3}` en lloc d'`id`. Tenir un sol carregador amb normalitzadors i mocks ens va permetre avançar en paral·lel sense dependre que les dades estiguessin acabades.

## Posar-ho en marxa

Cal Node 20 o una versió més recent.

```bash
npm install
cp .env.example .env   # posa-hi GEMINI_API_KEY (opcional)
npm run dev            # http://localhost:5173
```

Sense clau, el joc fa servir el fallback local i funciona igual. `?seed=42` fixa la partida i `?offline=1` força el mode sense IA.

Hi ha dues variables opcionals: `GEMINI_MODEL_FAST` (per defecte `gemini-3.5-flash-lite`) i `GEMINI_MODEL_SMART` (sense valor per defecte; si s'hi posa, es prova primer per a les situacions, els debats i el «Què ha passat»).

En desenvolupament, Vite serveix els fitxers `api/*.js` a `/api/*`; en producció són funcions serverless en format compatible amb Vercel.

## Tests

```bash
npm test
```

Hi ha 169 tests (Vitest) sobre el motor, el parseig de les respostes de la IA i el carregador de dades. Els tests bloquegen la xarxa ([`src/test/noNetwork.js`](src/test/noNetwork.js)), de manera que sempre passen pel camí del fallback i són deterministes.

Vam escriure el motor i els tests abans de la interfície. No teníem gaire experiència fent tests en un projecte d'aquesta mida, però van resultar molt útils: cada vegada que canviàvem una regla (exposició, zona, moment), ens indicaven de seguida què s'havia trencat.

## Com hi hem arribat

### v1 — dissabte a la tarda

La v1 la vam fer dissabte a la tarda, amb el motor i el mapa. Vam començar pel motor amb llavor i els tests, i després vam construir el mapa, els panells i les primeres crides a Gemini. Tot funcionava, però el joc es reduïa a triar una acció d'una llista i veure com es movien 12 barres.

Dissabte al vespre vam fer la primera prova jugant-hi, i en vam treure una llista de 14 problemes. Els principals eren aquests:

- Un tall de llum feia queixar fins i tot els grups a qui no afectava, i per això vam afegir l'exposició per grup.
- Les reaccions portaven noms propis i no s'entenia qui parlava, així que vam passar a mostrar el grup (Jovent, Gent gran…).
- El debat només era informatiu, i ara s'hi pot decidir.
- La zona i el moment no tenien cap efecte, i vam afegir els boosts per zona, el cansament i la crisi.
- Volíem decisions amb matisos, i per això hi ha paràmetres numèrics (per exemple, el % d'un impost).
- La influència no s'entenia, i vam afegir un tooltip amb la fórmula i el desglossament.

### v2 — durant la nit

Durant la nit vam fer la v2, amb més regles i més IA: el catàleg únic per temes, les rondes d'opinió, els debats com a esdeveniments, el xat amb àrbitre i un mapa de calor de zona per grup. En aquell punt el joc tenia moltes funcionalitats.

De matinada vam rellegir el repte i ens vam preguntar si el jugador entenia per què passaven les coses. La resposta era que no. La vista de decisió deia qui guanyava i qui perdia, però no per què. La IA tenia un paper decoratiu: cada funció afegia text, però cap ajudava a entendre el que passava. El repte parlava de situacions i conflictes concrets, i nosaltres teníem un catàleg abstracte. I els perfils de l'enunciat (la dona que torna a casa de nit, la persona gran, la persona amb mobilitat reduïda…) no es reconeixien a les nostres etiquetes.

### v3 — diumenge

D'aquí va sortir la v3, amb les situacions i la fitxa «Com ho viu cada grup».

- Les situacions van passar a ser esdeveniments amb una escena i 3 opcions.
- Vam crear una fitxa per grup amb el veredicte, la necessitat, el motiu i els factors, i el càlcul detallat queda plegat per a qui el vulgui consultar.
- Vam eliminar el mapa de calor de 9 × 12 cel·les, que tenia totes les dades però no ajudava a entendre-les.
- Vam afegir els rols: comences com a veí i a G3 passes al govern, i tant les opcions com els prompts ho tenen en compte.
- El xat ha de tractar el tema real, i els arguments fora de tema no sumen.
- Vam afegir l'indicador de Convivència i la lent de grup al mapa.

### El que ens emportem

Integrar una IA en un producte no consisteix a demanar-li text, sinó a decidir amb molta cura què li deixes decidir. Limitar-la a opcions acotades i deixar els números al codi ha estat la decisió que més ha millorat el projecte.

Els límits de les APIs (quotes, latència, errors 503/429) s'han de tenir en compte des del principi, i val la pena mesurar-los abans de triar quin model fer servir per a cada cosa.

Tenir més funcionalitats no vol dir tenir un joc millor. La v2 tenia més coses que la v3, i la v3 s'entén molt més. Algunes de les millores més importants van consistir a treure coses.

Rellegir l'enunciat a mitja hackató ens va fer canviar el plantejament quan encara hi érem a temps.

La llista dels 14 problemes va sortir de jugar-hi 10 minuts. Provar el producte ens va donar més informació que qualsevol planificació prèvia.

Treballar en paral·lel va funcionar perquè havíem acordat bé les interfícies entre parts, amb mocks per a les dades, un sol carregador i commits petits a `main`. Era la primera vegada que ens organitzàvem així i el resultat va ser millor del que esperàvem.

## Què faríem després

- Afegir un mode per prendre decisions mentre camines realment pels barris de Lleida, i trobar persones que et donin feedback de manera més individual i personalitzada.
- Ajustar millor les corbes amb més partides reals i tests de distribució.
- Permetre que els mateixos veïns proposin situacions i valorin les teves decisions.
