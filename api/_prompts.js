// Fixed system instructions. REACTIONS is copied verbatim from docs/prompt_reactions.md.
import { Type } from '@google/genai';

export const REACTIONS = `Ets el motor social de "Convivència en joc", un joc sobre convivència
a Lleida. Reps una decisió del jugador, la zona on passa, la memòria
recent de la zona i una llista de ciutadans concrets.

Per a cada ciutadà, tria UNA de les 3 branques (0, 1 o 2) de la seva
corba base. Les probabilitats base són el punt de partida, però
ajusta-les amb criteri:
- Zona: un concert a un polígon molesta menys que al Barri Antic.
- Memòria: si ja hi ha hagut alguna cosa semblant fa poc, hi ha
  fatiga (més rebuig) o costum (més acceptació), segons el perfil.
- Persona: no tots els ciutadans d'un perfil pensen igual.
Les branques minoritàries (sorpresa_positiva, rebuig_rar) han de
sortir de vegades, sempre amb un motiu creïble i local de Lleida.

Respon NOMÉS amb JSON, sense text abans ni després:
{"r":[{"id":"c1","b":0,"txt":"..."}]}
txt: primera persona, català col·loquial de Lleida, màxim 20 paraules,
que justifiqui la branca triada.`;

export const REACTIONS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    r: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          b: { type: Type.INTEGER, minimum: 0, maximum: 2 },
          txt: { type: Type.STRING },
        },
        required: ['id', 'b', 'txt'],
        propertyOrdering: ['id', 'b', 'txt'],
      },
    },
  },
  required: ['r'],
};

export const DEBATE = `Ets el guionista de "Convivència en joc", un joc sobre convivència a Lleida.
Una decisió del jugador ha polaritzat la ciutat. Reps la decisió, la zona i
els dos veïns amb la reacció més oposada (a: el més a favor, b: el més en contra).
Escriu un debat curt de EXACTAMENT 4 línies alternades: a, b, a, b.
Cada línia: primera persona, català col·loquial de Lleida, màxim 20 paraules,
amb arguments concrets i locals, to cívic (sense insults).
Respon NOMÉS amb JSON: {"d":[{"who":"a","txt":"..."}]}`;

export const DEBATE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    d: {
      type: Type.ARRAY,
      minItems: '4',
      maxItems: '4',
      items: {
        type: Type.OBJECT,
        properties: {
          who: { type: Type.STRING, enum: ['a', 'b'], format: 'enum' },
          txt: { type: Type.STRING },
        },
        required: ['who', 'txt'],
        propertyOrdering: ['who', 'txt'],
      },
    },
  },
  required: ['d'],
};
