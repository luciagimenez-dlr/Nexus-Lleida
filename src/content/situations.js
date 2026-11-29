// Curated convivència situations (plan v3, phase B). Each one is a real conflict
// in one zone between 2-3 groups, answered with decisions that already exist in
// data/. Game text in Catalan. lines are the offline fallback of the AI scene.
export const SITUATIONS = [
  {
    id: 'botellot',
    title: 'Botellot a la Ribera de Cappont',
    zoneId: 'Z3',
    context: 'Cada divendres centenars de joves es troben a la ribera del Segre. Els veïns no dormen, al matí hi ha deixalles i els bars de la zona diuen que perden clients.',
    sides: { a: 'P2', b: 'P1', c: 'P5' },
    options: ['S3.06', 'S3.10', 'S3.14'],
    lines: [
      { who: 'a', txt: 'No tenim cap lloc on quedar que no costi deu euros la copa. La ribera és de tothom.' },
      { who: 'b', txt: 'Tinc 78 anys i a les tres de la matinada encara sento els crits sota el balcó.' },
      { who: 'c', txt: 'Si la gent beu al carrer, al meu bar no hi entra ningú i jo pago la terrassa igual.' },
      { who: 'a', txt: 'Doncs que ens donin una alternativa, no només multes.' },
    ],
  },
  {
    id: 'parc-fosc',
    title: 'El parc fosc de Pardinyes',
    zoneId: 'Z1',
    context: 'Al Parc de les Basses hi ha fanals espatllats i racons sense visibilitat. Moltes dones l\'eviten quan tornen de nit, però és on la gent passeja el gos i on la gent gran fa la passejada del vespre.',
    sides: { a: 'P3', b: 'P11', c: 'P1' },
    options: ['S6.09', 'S6.15', 'S6.05'],
    lines: [
      { who: 'a', txt: 'Quan surto del torn de nit faig la volta llarga: per dins del parc no hi veig res.' },
      { who: 'b', txt: 'Si el tanquen de nit, on porto el gos a les onze? No tinc cap altre espai.' },
      { who: 'c', txt: 'Jo hi passejo al vespre, però amb tants arbres i tan poca llum em fa respecte.' },
      { who: 'a', txt: 'No demano tancar res: demano poder-hi passar tranquil·la.' },
    ],
  },
  {
    id: 'patinets',
    title: 'Patinets a les voreres de Prat de la Riba',
    zoneId: 'Z6',
    context: 'Bicis i patinets elèctrics circulen per les voreres de l\'avinguda perquè la calçada fa por. Persones amb mobilitat reduïda i gent gran diuen que han tingut ensurts.',
    sides: { a: 'P8', b: 'P12', c: 'P4' },
    options: ['S1.11', 'S1.02', 'S1.13'],
    lines: [
      { who: 'a', txt: 'Amb la cadira de rodes, un patinet a 20 per hora a la vorera em pot fer caure.' },
      { who: 'b', txt: 'Jo vaig per la vorera perquè per la calçada els cotxes em passen a un pam.' },
      { who: 'c', txt: 'Si prohibiu les bicis, els repartiments i els clients que venen pedalant on van?' },
      { who: 'a', txt: 'Que vagin on vulguin, però la vorera ha de ser segura per a nosaltres.' },
    ],
  },
  {
    id: 'terrasses',
    title: 'Terrasses que ocupen la vorera al Carrer Major',
    zoneId: 'Z7',
    context: 'Les terrasses han crescut tant que en alguns trams queda menys d\'un metre per passar. Els bars diuen que sense terrassa no surten els números.',
    sides: { a: 'P5', b: 'P8', c: 'P1' },
    options: ['S5.11', 'S3.09', 'S3.03'],
    lines: [
      { who: 'a', txt: 'La terrassa és la meitat de la caixa. Sense ella hauré de tancar o acomiadar gent.' },
      { who: 'b', txt: 'Amb el caminador no hi passo: he de baixar a la calçada entre cotxes.' },
      { who: 'c', txt: 'I a les dotze de la nit encara arrosseguen cadires sota casa meva.' },
      { who: 'a', txt: 'Podem parlar d\'horaris, però no em demaneu que desaparegui.' },
    ],
  },
  {
    id: 'calor',
    title: 'Onada de calor a la Mariola',
    zoneId: 'Z9',
    context: 'A la plaça del barri no hi ha ombra ni fonts. Hi ha veïns que s\'hi passen la tarda perquè a casa fa més calor, i d\'altres que demanen retirar els bancs per les queixes de soroll.',
    sides: { a: 'P10', b: 'P1', c: 'P6' },
    options: ['S8.08', 'S8.09', 'S5.08'],
    lines: [
      { who: 'a', txt: 'Al pis no tenim aire condicionat: la plaça és l\'únic lloc on respirem.' },
      { who: 'b', txt: 'Necessito un banc a l\'ombra cada cent metres, si no no surto de casa.' },
      { who: 'c', txt: 'Els nens no poden jugar a la plaça a les sis de la tarda: crema el terra.' },
      { who: 'a', txt: 'Si traieu els bancs, ens traieu del barri.' },
    ],
  },
];

export const situationById = Object.fromEntries(SITUATIONS.map((s) => [s.id, s]));
