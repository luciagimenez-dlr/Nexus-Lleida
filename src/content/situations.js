// Curated convivència situations. Each one is a real conflict in one zone between
// 2-3 groups. options.vei: what a neighbour without office can do; options.govern:
// what the town hall can do. Each option reuses a decision from data/ (its curves
// and exposure) and txt is how the player sees it. Game text in Catalan.
// lines are the offline fallback of the AI scene.
export const SITUATIONS = [
  {
    id: 'botellot',
    title: 'Botellot a la Ribera de Cappont',
    zoneId: 'Z3',
    context: 'Cada divendres centenars de joves es troben a la ribera del Segre. Els veïns no dormen, al matí hi ha deixalles i els bars de la zona diuen que perden clients.',
    sides: { a: 'P2', b: 'P1', c: 'P5' },
    options: {
      vei: [
        { id: 'S3.01', txt: 'Baixar a parlar amb els joves i pactar que a la una s\'abaixa la música' },
        { id: 'S3.06', txt: 'Proposar a l\'associació de veïns una alternativa d\'oci per als divendres' },
        { id: 'S6.07', txt: 'Organitzar una ronda veïnal i trucar a la Guàrdia Urbana quan hi hagi soroll' },
      ],
      govern: [{ id: 'S4.11' }, { id: 'S3.10' }, { id: 'S3.14' }],
    },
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
    options: {
      vei: [
        { id: 'S6.05', txt: 'Fer una passejada nocturna amb veïnes per apuntar els racons foscos' },
        { id: 'S6.04', txt: 'Avisar cada fanal espatllat per l\'app i insistir fins que l\'arreglin' },
        { id: 'S6.01', txt: 'Muntar un grup de WhatsApp per tornar acompanyades a casa' },
      ],
      govern: [{ id: 'S6.09' }, { id: 'S6.15' }, { id: 'S6.13' }],
    },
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
    options: {
      vei: [
        { id: 'S1.02', txt: 'Convocar una trobada al barri entre gent amb patinet i gent amb cadira de rodes' },
        { id: 'S4.07', txt: 'Organitzar amb l\'institut un taller de conducció segura per als joves' },
        { id: 'S1.03', txt: 'Penjar cartells a les botigues demanant que es baixi del patinet a la vorera' },
      ],
      govern: [{ id: 'S1.11' }, { id: 'S1.13' }, { id: 'S1.09' }],
    },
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
    options: {
      vei: [
        { id: 'S3.03', txt: 'Parlar amb els bars del carrer per recollir les cadires sense soroll a la nit' },
        { id: 'S5.07', txt: 'Recórrer el carrer amb gent amb cadira de rodes i ensenyar als bars on no s\'hi passa' },
        { id: 'S5.02', txt: 'Recollir signatures perquè es respecti el pas a la vorera' },
      ],
      govern: [{ id: 'S5.11' }, { id: 'S3.09' }, { id: 'S3.03' }],
    },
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
    options: {
      vei: [
        { id: 'S8.01', txt: 'Apadrinar els arbres de la plaça i regar-los entre veïns' },
        { id: 'S3.05', txt: 'Organitzar un cinema a la fresca a la plaça perquè la gent hi baixi de nit' },
        { id: 'S8.05', txt: 'Proposar un hort comunitari amb ombra al solar del costat' },
      ],
      govern: [{ id: 'S8.08' }, { id: 'S8.09' }, { id: 'S5.08' }],
    },
    lines: [
      { who: 'a', txt: 'Al pis no tenim aire condicionat: la plaça és l\'únic lloc on respirem.' },
      { who: 'b', txt: 'Necessito un banc a l\'ombra cada cent metres, si no no surto de casa.' },
      { who: 'c', txt: 'Els nens no poden jugar a la plaça a les sis de la tarda: crema el terra.' },
      { who: 'a', txt: 'Si traieu els bancs, ens traieu del barri.' },
    ],
  },
  {
    id: 'gossos',
    title: 'Gossos deslligats al parc infantil dels Camps Elisis',
    zoneId: 'Z2',
    context: 'A primera hora i al vespre molta gent deixa anar el gos a la gespa del costat dels gronxadors. Les famílies diuen que els nens s\'espanten i que hi ha excrements; els amos diuen que no tenen cap altre espai.',
    sides: { a: 'P6', b: 'P11', c: 'P1' },
    options: {
      vei: [
        { id: 'S9.02', txt: 'Parlar amb els amos que hi van cada dia i acordar horaris per deixar-los anar' },
        { id: 'S9.05', txt: 'Organitzar una jornada d\'educació canina oberta a tothom al parc' },
        { id: 'S2.07', txt: 'Repartir bosses i deixar un dispensador a l\'entrada del parc' },
      ],
      govern: [{ id: 'S9.08' }, { id: 'S9.09' }, { id: 'S9.07' }],
    },
    lines: [
      { who: 'a', txt: 'La meva filla té tres anys i ahir un gos sense corretja li va saltar a sobre.' },
      { who: 'b', txt: 'El meu gos necessita córrer i al barri no hi ha cap pipicà decent.' },
      { who: 'c', txt: 'Jo només vull seure al banc sense trepitjar cap merda al tornar.' },
      { who: 'b', txt: 'Que posin un espai per a gossos i ja no ens trobareu a la gespa.' },
    ],
  },
  {
    id: 'grafitis',
    title: 'Pintades a les persianes del Carrer Major',
    zoneId: 'Z7',
    context: 'Cada setmana apareixen signatures noves a les persianes de les botigues. Els comerciants paguen per netejar-les i al cap de dos dies tornen a ser-hi. Alguns joves del barri pinten i diuen que no tenen cap paret on fer-ho.',
    sides: { a: 'P4', b: 'P2', c: 'P1' },
    options: {
      vei: [
        { id: 'S2.02', txt: 'Fer una reunió al casal entre botiguers i joves que pinten' },
        { id: 'S2.06', txt: 'Proposar als botiguers un mural pintat pels joves a les persianes' },
        { id: 'S2.05', txt: 'Muntar una jornada de neteja de persianes amb veïns voluntaris' },
      ],
      govern: [{ id: 'S2.10' }, { id: 'S4.15' }, { id: 'S2.09' }],
    },
    lines: [
      { who: 'a', txt: 'Aquest any ja he pagat tres vegades per netejar la persiana. Això és un impost més.' },
      { who: 'b', txt: 'Pintar no és embrutar. Si hi hagués parets legals, no tocaríem les botigues.' },
      { who: 'c', txt: 'A mi em fa pena veure el carrer de sempre tan deixat.' },
      { who: 'a', txt: 'Que pintin on vulguin, però a la meva persiana no.' },
    ],
  },
  {
    id: 'brossa',
    title: 'Bosses fora del contenidor a la Bordeta',
    zoneId: 'Z4',
    context: 'Els contenidors del carrer s\'omplen el cap de setmana i les bosses s\'acumulen a terra. Hi ha olor, gats i rates. Hi ha veïns que no saben els horaris de recollida i d\'altres que en tenen prou.',
    sides: { a: 'P6', b: 'P10', c: 'P4' },
    options: {
      vei: [
        { id: 'S2.07', txt: 'Fer un cartell amb els horaris i penjar-lo a cada portal en diversos idiomes' },
        { id: 'S2.05', txt: 'Organitzar una neteja del carrer un dissabte amb el veïnat' },
        { id: 'S4.04', txt: 'Parar els rumors al grup del barri que culpen sempre els mateixos veïns' },
      ],
      govern: [{ id: 'S2.12' }, { id: 'S2.14' }, { id: 'S2.13' }],
    },
    lines: [
      { who: 'a', txt: 'Els dissabtes no podem passar amb el cotxet: hi ha bosses per tot arreu.' },
      { who: 'b', txt: 'Treballo de nit i quan llenço la brossa el contenidor ja està ple. On la poso?' },
      { who: 'c', txt: 'Els clients es queixen de l\'olor davant la botiga i jo no hi tinc res a veure.' },
      { who: 'a', txt: 'No és culpa d\'un sol veí, però algú ho ha d\'arreglar.' },
    ],
  },
  {
    id: 'pista',
    title: 'La pista de bàsquet de Mangraners a la nit',
    zoneId: 'Z5',
    context: 'La pista és l\'únic lloc on els joves del barri es troben. A l\'estiu hi juguen fins a mitjanit, amb música i crits. Els pisos del davant tenen les finestres obertes per la calor.',
    sides: { a: 'P2', b: 'P6', c: 'P10' },
    options: {
      vei: [
        { id: 'S3.01', txt: 'Anar a la pista i pactar amb els joves un horari i la música més baixa' },
        { id: 'S4.05', txt: 'Proposar un torneig de bàsquet a la tarda entre els joves del barri' },
        { id: 'S4.02', txt: 'Obrir el debat a l\'associació sobre qui cuida la pista i com' },
      ],
      govern: [{ id: 'S4.08' }, { id: 'S4.14' }, { id: 'S3.10' }],
    },
    lines: [
      { who: 'a', txt: 'Si ens treuen la pista, on anem? Al centre tot costa diners.' },
      { who: 'b', txt: 'Tinc un nadó i a les dotze encara sento la pilota contra la tanca.' },
      { who: 'c', txt: 'Al meu fill la pista l\'ha salvat de moltes coses. No la tanqueu.' },
      { who: 'b', txt: 'No vull tancar-la, només poder dormir quan obrim la finestra.' },
    ],
  },
  {
    id: 'repartidors',
    title: 'Repartidors en doble fila a l\'Eix Comercial',
    zoneId: 'Z6',
    context: 'Furgonetes i motos de repartiment paren on poden a qualsevol hora. Els botiguers necessiten rebre la mercaderia i els repartidors van amb el temps just, però els vianants i els busos es queden encallats.',
    sides: { a: 'P9', b: 'P4', c: 'P8' },
    options: {
      vei: [
        { id: 'S7.02', txt: 'Parlar amb els repartidors del barri sobre on poden parar sense molestar' },
        { id: 'S7.01', txt: 'Comprar més a les botigues del barri i demanar menys enviaments a casa' },
        { id: 'S1.01', txt: 'Proposar als botiguers del carrer pactar horaris de càrrega entre ells' },
      ],
      govern: [{ id: 'S7.08' }, { id: 'S7.09' }, { id: 'S7.14' }],
    },
    lines: [
      { who: 'a', txt: 'Tinc vint minuts per a deu entregues. Si no paro aquí, no arribo.' },
      { who: 'b', txt: 'Sense mercaderia al matí no obro. Però tampoc vull el carrer col·lapsat.' },
      { who: 'c', txt: 'Amb tanta furgoneta a la vorera, amb la cadira he de fer marrades.' },
      { who: 'a', txt: 'Doneu-nos un lloc per parar i us prometo que no pujarem a la vorera.' },
    ],
  },
];

export const situationById = Object.fromEntries(SITUATIONS.map((s) => [s.id, s]));
