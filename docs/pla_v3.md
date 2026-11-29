# Nexus Lleida — Auditoría y plan v3: «entender por qué»

## Context
El reto pide: situaciones/conflictos de espacio público, ≥3 perspectivas, decisiones con consecuencias, efecto *distinto* por perfil o indicador, e IA usada de verdad. Hoy el motor cumple (150 decisiones, 12 perfiles, zonas, exposición, fatiga/crisis, todo testeado), pero:
- **La explicación no explica.** El jugador ve *quién* gana/pierde (barras, mapa de calor 9×12, titular) pero no *por qué*. Solo 2 ciudadanos reciben texto de IA (`src/ai/reactions.js` → `mostAffected(…, 2)`); el resto son números. La frase de IA no está atada a la necesidad concreta del perfil (`triggers` en data: «Bancs, ombra, silenci…») ni a los factores del motor (exposición, zona, momento). `src/engine/explain.js` existe pero ya no se muestra.
- **IA decorativa.** Rondas de opinión, «Què ha passat», debate por polarización, chat-juez y voces conviven sin un hilo: cada una añade texto, ninguna ayuda a entender la decisión.
- **Falta la «situación».** El reto habla de situaciones y conflictos; ahora solo hay un catálogo de acciones abstracto.
- Los 5 ejemplos del reto (veí, jove, comerciant, dona de nit, persona gran/PMR) no se reconocen en las etiquetas (`P3 = «Vida de nit»`).

Decisión acordada: **catálogo sigue siendo el bucle principal + situaciones como eventos**. Lo técnico se queda, pero en un subapartado plegable. Chat-juez se mantiene con puntos, pero el vecino debe argumentar sobre el tema real. 4-6 h, 1-2 personas.

## Auditoría (resumen)
| Área | Estado | Acción |
|---|---|---|
| Motor `src/engine/` | Sólido, determinista, testeado | Añadir `why.js`; permitir decisiones de situación sin bloqueo de tier |
| Reacciones IA `api/react` | Rama + 20 palabras para 2 ciudadanos | Todos los grupos afectados, con necesidad + porqué |
| Decision view | Barras + heatmap + voces + IA 2 frases | Fichas «Com ho viu cada grup»; heatmap fuera; cálculo en `<details>` |
| Burbujas mapa | Muestran nombre propio (feedback 4 pedía grupo) | Grupo primero, nombre secundario |
| Debate polarización | Funciona | Se reutiliza su escena para situaciones; solo salta si no toca situación |
| Chat + juez | Vecino genérico | Prompt anclado a decisión + necesidad; el juez puntúa si respondes a esa necesidad |
| Rondas opinión / campana | Funcionan, confunden | Se mantienen; cada chip enseña motivo (fase opcional) |
| `voices.json` vacío | ElevenLabs sin uso | No invertir tiempo |
| Git | `data/…v3 (1).json` modificado sin commit (campo `theme`, exposición) | Avisar a los compañeros antes de commitear |

## Fase A — «Per què?» por grupo (núcleo, ~2 h)
1. **`src/engine/why.js`** (nuevo, con test): para cada sample de una entrada del log:
   - `verdict`: `satisfet` (≥ +0,3·S) · `parcialment satisfet` (>0) · `indiferent` (0 o no afectado) · `perjudicat` (<0) · `molt perjudicat` (≤ −0,3·S). Son las palabras del reto.
   - `factors`: exposición del perfil (`sample.exposure`), boost de sector en la zona (`zone.boosts`), proximidad/fatiga/crisis (`entry.zoneImpact[z].moment`, `proximity`), parámetro (`sample.paramRatio`).
   - `surprise`: rama minoritaria (prob < 0,2) → «reacció inesperada (p=…)», para ser honestos con el azar.
   - `sentence(factor)`: frases cortas en catalán («Li toca de ple (90 %)», «A Cappont pesa més (×1,3)», «Segona vegada aquí: cansament (×0,75)»).
2. **Payload + prompt** (`src/ai/payload.js`, `api/_prompts.js` REACTIONS + schema, `src/ai/reactions.js`):
   - Enviar **todos los grupos afectados** (exposición > 0), cada uno con `necessitats` (triggers partidos por coma), exposición y ramas. Incluir `kind`, valor del parámetro y descripción de zona.
   - Respuesta por grupo: `{pid, b, n, why, txt}` — `n` = índice de la necesidad tocada (validado en rango), `why` ≤ 18 palabras que nombre el elemento concreto de la decisión y la necesidad, `txt` = cita en primera persona.
   - `parseAiReactions` valida; fallback en código: necesidad 0 y `why` plantilla desde `why.js`.
   - Las burbujas del mapa siguen mostrando 3 (más a favor, más en contra, uno parcial), con **etiqueta de grupo** primero.
   - Guardar `need` y `why` en las voces (`addTurnVoices`, `src/engine/opinion.js`) para que la vista sea persistente.
3. **`src/ui/decisionView.js`** reordenado:
   1. Titular (`headline`) + 2 frases IA «Què ha passat» (ya existe, `cityTalk`).
   2. **«Com ho viu cada grup»**: ficha por grupo afectado, ordenadas de más contento a más perjudicado: avatar, grupo, veredicto + número, chip de necesidad, `why`, línea de factores pequeña, botón «Pregunta-li» (chat).
   3. «No els afecta: …» en una sola línea.
   4. Prioritzes / oblides (ya existe, `priorities`).
   5. `<details>` **«Com s'ha calculat»**: barras divergentes compactas + pasos de `explainDecision` (`src/engine/explain.js`). Se elimina `heatmapSvg`.
4. Etiquetas (`PROFILE_LABEL` en `src/ui/avatars.js`): `P3 → «Dones de nit»`, `P6 → «Famílies del barri»`, `P8 → «Mobilitat reduïda»`, para que el jurado vea los perfiles del enunciado.

## Fase B — Situaciones como eventos (~1,5 h)
1. **`src/content/situations.js`** (código propio, no toca `data/`): 5 situaciones, cada una `{id, title, zoneId, context, sides:[pid…], fallbackLines, options:[decisionId…]}` usando decisiones existentes:
   - Botellot a Cappont (Z3): S3.06, S3.10, S3.14 — Jovent vs Famílies/Gent gran vs Hostaleria.
   - Parc fosc de nit a Pardinyes (Z1): S6.09, S6.15, S6.05 — Dones de nit vs Amb gos vs Gent gran.
   - Patinets a les voreres de l'Eix (Z6): S1.11, S1.02, S1.13 — Mobilitat reduïda vs Bici vs Repartiment.
   - Terrasses que ocupen la vorera (Z7): S5.11, S3.09, S3.03 — Hostaleria vs Mobilitat reduïda vs Veïnat.
   - Calor a la Mariola (Z9): S8.08, S8.09, S5.08 — Veïnat vulnerable vs Gent gran vs Comerç.
2. **`src/engine/situations.js`** (con test): `situationDue(state)` (turno 1 y luego cada 3, sin repetir), `nextSituation(state)`; elección determinista por semilla.
3. **Motor**: `canPlay`/`applyDecision` (`src/engine/state.js`) aceptan `opts.situation` → ignoran `tier_locked` (la magnitud sigue siendo la del tier). Test.
4. **UI**: reutilizar la escena de debate (`src/ui/debate.js`, avatares + bocadillos) en modo situación: contexto + 4 líneas de conflicto (IA vía `api/debate.js` con prompt `SITUATION` que recibe contexto y necesidades de cada lado; fallback `fallbackLines`) + 3 botones de opción (+ slider si la decisión tiene `param`). Al elegir → mismo `playTurn` → burbujas + «Per què?».
5. `src/main.js`: tras cada turno, si `situationDue` gana al debate por polarización. Botón «Situació pendent» en el HUD para no forzarla.

## Fase C — Chat «Pregunta-li per què» anclado al tema (~45 min)
- `CHAT` prompt: el vecino debe nombrar la decisión concreta, su necesidad tocada (`need` de la fase A) y una consecuencia cotidiana (lugar, hora, rutina en la zona). Prohibido lo genérico.
- `JUDGE` prompt + schema: añadir `respon_necessitat` (0-10): ¿el alcalde responde a *esa* necesidad? Los puntos (delta acotado ya existente en `src/engine/chat.js`) solo suben si `respon_necessitat ≥ 6`; argumentos fuera de tema dan 0.
- `chatPayload` (`src/ai/chat.js`) añade `necessitat` y `why`. Se abre desde la ficha del grupo.

## Fase D — Opcional si sobra tiempo
- **Lente de grupo**: clic en un grupo del panel derecho (`src/ui/bars.js`) → el mapa colorea zonas por `state.zones[z].sat[pid]` («Mira la ciutat amb els ulls de: Dones de nit»).
- **Indicadores** `src/engine/indicators.js`: Seguretat de nit (P3,P10,P1,P8), Descans (P1,P6,P10), Vida econòmica (P4,P5,P9,P7), Espai per a tothom (P8,P1,P6,P11,P12) como media ponderada; delta en el «Per què?».
- Chips de rondas de opinión con su `why`.

## Fase E — Demo y docs (~30 min)
- Insignia «IA» en textos generados; en la pantalla de inicio, 3 líneas «Què fa la IA aquí» (tria la reacció plausible dins la corba, explica per què segons la necessitat, escriu el conflicte, fa de veí al xat; els números són del motor).
- `docs/demo_requisits.md`: guion con semilla fija mapeado a los 5 criterios (2 situaciones, ≥3 perfiles, decisión, efecto diferente, IA).

**Corte mínimo (si solo hay 4 h):** A1-A3 + B1-B4 + E. Lo demás después.

## Verificación
- `npm test` (nuevos tests: `why.test.js`, `situations.test.js`, `state.test.js` con `situation`, `reactions.test.js` con `n/why` y fallback).
- `npm run dev` y `?offline=1`: jugar 2 situaciones + 2 acciones de catálogo; comprobar fichas por grupo, «Com s'ha calculat», chat (online) y que todo funciona sin red.
- Ensayo del guion de demo con `?seed=42`.
- Flujo git del CLAUDE.md: commits pequeños, `git pull --rebase`, push a main; no commitear el JSON de `data/` sin hablar con los compañeros.
