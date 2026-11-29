# Demo final: guió i requisits

URL: `/?seed=42` (amb IA) o `/?seed=42&offline=1` (sense xarxa, mateixos números).

| Requisit del repte | On es veu |
|---|---|
| 1. Dues situacions de convivència | Amb `?seed=42`, en començar surt «El parc fosc de Pardinyes». Després de 3 accions (o amb el botó «Situació nova») surt «Onada de calor a la Mariola». N'hi ha 10 a `src/content/situations.js`. |
| 2. Tres o més perfils | Cada situació enfronta 3 grups (Dones de nit, Amb gos, Gent gran; Veïnat vulnerable, Gent gran, Famílies del barri). Al panell dret hi ha els 12 grups. |
| 3. Decisions de l'usuari | 3 opcions per situació (algunes amb control lliscant) i el catàleg de 150 accions a qualsevol zona del mapa. |
| 4. Efecte diferent per perfil | La fitxa «Com ho viu cada grup»: veredicte (satisfet, parcialment, perjudicat), la necessitat que toca, el per què i els factors (exposició, zona, cansament, crisi). Els que no hi tenen res a veure surten a «No els afecta». |
| 5. Ús real de la IA | Reaccions i per què de cada grup, discussió de la situació, xat «Pregunta-li per què» amb àrbitre (només suma si respons a la seva necessitat), resum «Què ha passat». |

## Guió (5 min)
1. Pantalla d'inici: «una mateixa decisió no afecta tothom igual» i què fa la IA.
2. Situació 1 (Parc fosc): llegir la discussió i triar una opció.
3. Fitxes: qui queda satisfet i qui perjudicat, cadascun amb el seu per què. Obrir «Com s'ha calculat».
4. «Pregunta-li per què» al grup més perjudicat i respondre-li amb un argument del tema.
5. Dues accions del catàleg en zones diferents: el mateix tema pesa diferent segons la zona i, si el repeteixes, cansa.
6. Situació 2 (Calor a la Mariola): triar una opció i comparar qui hi guanya ara.
