import { DefenderType, HeroPowerId } from './level1';

export interface SpanishRuleTip {
  labelEs: string;
  tipEs: string;
  bridgeEs: string;
}

export interface WordGloss {
  es: string;
  enDef: string;
  esDef?: string;
  cognate?: boolean;
}

export interface SpanishDefenderInfo {
  nameEs: string;
  descEs: string;
  spec: {
    a: { nameEs: string; descEs: string };
    b: { nameEs: string; descEs: string };
  };
}

export const SPANISH_RULE_TIPS: Record<string, SpanishRuleTip> = {
  a: {
    labelEs: 'Vocal corta "a"',
    tipEs: 'Abre la boca bien amplia y baja la lengua al frente, como entre la "a" y la "e" del español.',
    bridgeEs: 'Es más abierta que la "a" del español. Practica con "cat" y "map".',
  },
  e: {
    labelEs: 'Vocal corta "e"',
    tipEs: 'Abre la boca a la mitad con los labios relajados para una "e" rápida y clara.',
    bridgeEs: 'Se parece mucho a la "e" del español, pero un poco más corta, como en "red" y "pen".',
  },
  i: {
    labelEs: 'Vocal corta "i"',
    tipEs: 'Relaja los labios sin sonreír demasiado para lograr un sonido corto entre "i" y "e".',
    bridgeEs: 'En español solo existe la "i" larga. Aquí es más relajada y rápida, como en "pig" y "sit".',
  },
  o: {
    labelEs: 'Vocal corta "o"',
    tipEs: 'Abre la mandíbula hacia abajo y lleva el sonido hacia atrás, parecido a una "a" profunda.',
    bridgeEs: 'En inglés americano la "o" corta suena cerca de una "a" abierta, como en "top" y "hot".',
  },
  u: {
    labelEs: 'Vocal corta "u"',
    tipEs: 'Mantén la boca y la lengua relajadas en el centro para un sonido breve y suave.',
    bridgeEs: 'Es distinta a la "u" del español; suena más suave y corta, como en "cup" y "sun".',
  },
  sh: {
    labelEs: 'Sonido "sh"',
    tipEs: 'Redondea un poco los labios y deja salir un flujo de aire suave y continuo, como al pedir silencio.',
    bridgeEs: 'Sin golpear con la lengua al principio. Es un aire largo y liso, como en "ship" y "rush".',
  },
  ch: {
    labelEs: 'Sonido "ch"',
    tipEs: 'Apoya la lengua arriba un instante y suéltala con un pequeño golpe de aire limpio.',
    bridgeEs: 'Igual que la "ch" del español en "chico" o "noche". Practica con "chip" y "much".',
  },
  th: {
    labelEs: 'Sonido "th"',
    tipEs: 'Coloca la punta de la lengua suavemente entre los dientes de arriba y deja pasar el aire.',
    bridgeEs: 'No bloquees el aire como en una "t" o "d"; deja que el aire pase por la lengua, como en "thin" o "this".',
  },
  wh: {
    labelEs: 'Sonido "wh"',
    tipEs: 'Forma un círculo pequeño con los labios y desliza el sonido directo hacia la vocal.',
    bridgeEs: 'Suena como una "u" rápida antes de la vocal (similar a "hu" en "hueso"), como en "whip".',
  },
  ck: {
    labelEs: 'Sonido final "-ck"',
    tipEs: 'Termina la palabra con un golpe rápido y seco desde la parte trasera de la lengua.',
    bridgeEs: 'Las dos letras juntas hacen un solo sonido /k/, como la "c" fuerte en "casa", al final de "lock".',
  },
  bl: {
    labelEs: 'Combinación "bl"',
    tipEs: 'Junta los labios para la "b" y sube enseguida la punta de la lengua para la "l", sin pausa entre ellas.',
    bridgeEs: 'Muy parecido a "bl" en español ("blanco", "bloque"). Escucha ambos sonidos juntos en "black" y "block".',
  },
  cl: {
    labelEs: 'Combinación "cl"',
    tipEs: 'Haz una "c" fuerte y limpia atrás de la boca y deslízala directo hacia la "l".',
    bridgeEs: 'Igual que "cl" en español ("clase", "claro"). Mantén los dos sonidos unidos en "clap" y "clock".',
  },
  fr: {
    labelEs: 'Combinación "fr"',
    tipEs: 'Sopla una "f" suave sobre el labio inferior y lleva la lengua un poco hacia atrás para la "r" suave del inglés.',
    bridgeEs: 'Se parece a "fr" en "frío", pero la "r" del inglés es suave sin vibrar la punta de la lengua, como en "frog" y "fresh".',
  },
  gr: {
    labelEs: 'Combinación "gr"',
    tipEs: 'Empieza con una "g" firme atrás de la garganta y deslízala hacia la "r" suave del inglés.',
    bridgeEs: 'Similar a "gr" en "grande", pero con la "r" suave del inglés sin vibración, como en "grab" y "grip".',
  },
  sp: {
    labelEs: 'Combinación "sp"',
    tipEs: 'Empieza directo con una "s" limpia seguida de "p", sin poner una vocal "e" antes.',
    bridgeEs: 'En español decimos "especial", pero en inglés empieza directo en "s", como en "spin" y "spot".',
  },
  st: {
    labelEs: 'Combinación "st"',
    tipEs: 'Haz una "s" rápida y toca enseguida con la lengua para la "t", sin agregar "e" al principio.',
    bridgeEs: 'A diferencia de "estar" en español, aquí empieza directo con "s", como en "stop" y "step".',
  },
  nd: {
    labelEs: 'Combinación final "-nd"',
    tipEs: 'Deja sonar la "n" al final de la vocal y cierra con una "d" clara.',
    bridgeEs: 'En inglés pronunciamos ambas letras al final de la sílaba, como en "hand" y "sand".',
  },
  mp: {
    labelEs: 'Combinación final "-mp"',
    tipEs: 'Cierra los labios para la "m" y ábrelos con un toque rápido de "p" al terminar.',
    bridgeEs: 'Escucha el cierre completo de "m" seguido de "p" al final, como en "camp" y "lamp".',
  },
  a_e: {
    labelEs: 'Vocal larga "a_e" (e muda)',
    tipEs: 'La "e" al final no suena, pero hace que la "a" diga su nombre en inglés: "ei".',
    bridgeEs: 'Compara "cap" (a corta) con "cape" (a larga /ei/). Practica con "cake", "lake" y "tape".',
  },
  i_e: {
    labelEs: 'Vocal larga "i_e" (e muda)',
    tipEs: 'La "e" al final es muda y hace que la "i" diga su nombre en inglés: "ai".',
    bridgeEs: 'Compara "bit" (i corta) con "bite" (i larga /ai/). Practica con "bike", "time" y "kite".',
  },
  o_e: {
    labelEs: 'Vocal larga "o_e" (e muda)',
    tipEs: 'La "e" al final es muda y hace que la "o" diga su nombre en inglés: "ou".',
    bridgeEs: 'Compara "hop" (o corta) con "hope" (o larga /ou/). Practica con "home", "note" y "rope".',
  },
  u_e: {
    labelEs: 'Vocal larga "u_e" (e muda)',
    tipEs: 'La "e" al final es muda. La "u" dice su nombre en inglés, "iu", como en "cube", o dice "u", como en "rule".',
    bridgeEs: 'Compara "cub" (u corta) con "cube" (u larga). Practica con "cute", "tube" y "rule".',
  },
  e_e: {
    labelEs: 'Vocal larga "e_e" (e muda)',
    tipEs: 'La "e" al final es muda y hace que la primera "e" diga su nombre en inglés: "i", como la "i" de "sí".',
    bridgeEs: 'Compara "them" (e corta) con "theme" (e larga). Practica con "these" y "theme".',
  },
  ng: {
    labelEs: 'Sonido final "-ng"',
    tipEs: 'Deja que el sonido vibre en la parte de atrás de la boca y en la nariz. La "g" queda en silencio.',
    bridgeEs: 'Es la "n" de "banco" o "tengo", pero al final de la palabra. Compara "sin" con "sing" y "thin" con "thing".',
  },
  nk: {
    labelEs: 'Sonido final "-nk"',
    tipEs: 'Di el sonido "ng" en la parte de atrás de la boca y termina enseguida con una "k" clara.',
    bridgeEs: 'Es la "n" de "banco" seguida de una "k". En inglés "bank" suena casi igual que "banco". Practica con "think", "sink" y "tank".',
  },
  tch: {
    labelEs: 'Sonido final "-tch"',
    tipEs: 'Las tres letras hacen un solo sonido "ch". La "t" no se dice por separado.',
    bridgeEs: 'Suena como la "ch" de "chico" al final de la palabra, como en "match", "catch" y "pitch".',
  },
  floss: {
    labelEs: 'Letras dobles al final ("ff", "ll", "ss")',
    tipEs: 'Las letras dobles se dicen una sola vez. Mantén el sonido final claro antes de parar.',
    bridgeEs: 'En inglés la "ll" suena como una "l" normal, sin la "y" de "calle". Practica con "hill", "well" y "still".',
  },
  lp: {
    labelEs: 'Combinación final "-lp"',
    tipEs: 'Deja sonar la "l" y cierra con una "p" clara.',
    bridgeEs: 'Pronuncia las dos letras al final, como en "help".',
  },
  ft: {
    labelEs: 'Combinación final "-ft"',
    tipEs: 'Deja sonar la "f" y termina con una "t" clara.',
    bridgeEs: 'Pronuncia las dos letras al final, como en "gift" y "left".',
  },
  xt: {
    labelEs: 'Combinación final "-xt"',
    tipEs: 'Suena "kst". Junta la "k", la "s" y la "t" sin vocales entre ellas.',
    bridgeEs: 'Escucha las tres consonantes al final de "next".',
  },
  sk_end: {
    labelEs: 'Combinación final "-sk"',
    tipEs: 'Haz una "s" larga y cierra con una "k" seca.',
    bridgeEs: 'Pronuncia las dos letras al final de la palabra, como en "desk". En inglés no se agrega una "e" al final.',
  },
  st_end: {
    labelEs: 'Combinación final "-st"',
    tipEs: 'Haz una "s" y toca la "t" enseguida.',
    bridgeEs: 'Pronuncia las dos letras al final, como en "mist".',
  },
  soft_c: {
    labelEs: 'Sonido de la "c" suave',
    tipEs: 'Cuando la "c" está antes de "e", "i" o "y", suena como "s". No suena como "k".',
    bridgeEs: 'Es la misma "c" de "cena" y "cine" en Latinoamérica: suena como "s". En "ice" y "face" suena igual.',
  },
  soft_g: {
    labelEs: 'Sonido de la "g" suave y "dge"',
    tipEs: 'Cuando la "g" está antes de "e", suena como la "j" de "jump". Las letras "dge" también suenan así.',
    bridgeEs: 'Cuidado: en español "ge" suena como en "gente". En inglés "ge" suena como la "ch" con voz, como en "page" y "edge".',
  },
  blend3: {
    labelEs: 'Combinación inicial de tres letras',
    tipEs: 'Junta las tres consonantes sin vocales entre ellas. No agregues una "e" al principio.',
    bridgeEs: 'Di "strike", no "estrike". Lo mismo con "spring", "scratch" y "throne".',
  },
  // S-159 (Claude, Dec 10): vowel teams. New lines for the Spanish teacher review.
  ee: {
    labelEs: 'Equipo de vocales "ee"',
    tipEs: 'Dos letras "e" juntas suenan como una "i" larga del español: "ii".',
    bridgeEs: 'Es la "i" de "sí", pero más larga. Cuidado: "sheep" (ee) y "ship" (i corta) no suenan igual.',
  },
  ea: {
    labelEs: 'Equipo de vocales "ea"',
    tipEs: 'Las letras "ea" juntas casi siempre suenan como una "i" larga del español. No se oye la "a".',
    bridgeEs: 'En español "ea" tiene dos sonidos, como en "marea". En inglés es un solo sonido: "sea" suena "sii".',
  },
  ai: {
    labelEs: 'Equipo de vocales "ai"',
    tipEs: 'Las letras "ai" juntas suenan "ei", el nombre de la letra "a" en inglés. No se oye la "i".',
    bridgeEs: 'En español "ai" suena como en "aire". En inglés suena "ei", como en "rain" y "train".',
  },
  ay: {
    labelEs: 'Equipo de vocales "ay"',
    tipEs: 'Las letras "ay" al final de una palabra suenan "ei", el nombre de la letra "a" en inglés.',
    bridgeEs: 'En español "ay" suena como en "hay". En inglés suena "ei", como en "day" y "play".',
  },
  long_closed: {
    labelEs: 'Vocal larga sin "e" final',
    tipEs: 'A veces la vocal dice su nombre aunque no haya una "e" al final, como en "kind", "old" y "most".',
    bridgeEs: 'Pasa con "i" antes de "nd" y "ld", y con "o" antes de "ld", "st" y "lt".',
  },
  br: {
    labelEs: 'Combinación inicial "br"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Parecido a "br" en "brazo", pero con la "r" suave del inglés sin vibrar, como en "brave".',
  },
  cr: {
    labelEs: 'Combinación inicial "cr"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Parecido a "cr" en "crema", pero con la "r" suave del inglés sin vibrar, como en "crab".',
  },
  dr: {
    labelEs: 'Combinación inicial "dr"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Junta la "d" con la "r" suave del inglés sin vibrar la lengua, como en "drip".',
  },
  tr: {
    labelEs: 'Combinación inicial "tr"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Junta la "t" con la "r" suave del inglés sin vibrar la lengua, como en "trip".',
  },
  pr: {
    labelEs: 'Combinación inicial "pr"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Parecido a "pr" en "pronto", pero con la "r" suave del inglés sin vibrar, como en "print".',
  },
  gl: {
    labelEs: 'Combinación inicial "gl"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Muy parecido a "gl" en "globo". Pronuncia los dos sonidos unidos en "glad".',
  },
  pl: {
    labelEs: 'Combinación inicial "pl"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Igual que "pl" en "plan" en español. Mantén los dos sonidos juntos en "plan".',
  },
  sl: {
    labelEs: 'Combinación inicial "sl"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'No agregues una "e" antes de la palabra: di "slip", no "eslip".',
  },
  sm: {
    labelEs: 'Combinación inicial "sm"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'No agregues una "e" antes de la palabra: di "smell", no "esmell".',
  },
  sn: {
    labelEs: 'Combinación inicial "sn"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'No agregues una "e" antes de la palabra: di "snap", no "esnap".',
  },
  sw: {
    labelEs: 'Combinación inicial "sw"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'No agregues una "e" antes de la palabra: di "swim", no "eswim".',
  },
  sk: {
    labelEs: 'Combinación inicial "sk"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'No agregues una "e" antes de la palabra: di "skip", no "eskip".',
  },
  sc: {
    labelEs: 'Combinación inicial "sc"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'No agregues una "e" antes de la palabra: di "scan", no "escan".',
  },
  fl: {
    labelEs: 'Combinación inicial "fl"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Igual que "fl" en "flor". Mantén los dos sonidos unidos en "flag".',
  },
  tw: {
    labelEs: 'Combinación inicial "tw"',
    tipEs: 'Di las dos consonantes juntas, sin una vocal entre ellas.',
    bridgeEs: 'Di la "t" seguida de una "u" rápida hacia la vocal, sin pausa, como en "twin".',
  },
};

export function getSpanishRuleTip(pattern: string): SpanishRuleTip | null {
  const key = String(pattern || '').trim().toLowerCase().replace(/^short\s+/, '');
  return SPANISH_RULE_TIPS[key] || null;
}

export const WORD_GLOSSES: Record<string, WordGloss> = {
  back: { es: 'espalda / atrás', enDef: 'The rear side of something, or returning where you came from.' },
  bath: { es: 'baño', enDef: 'A wash in a tub of warm water.' },
  black: { es: 'negro', enDef: 'The darkest color, like coal or night.' },
  blip: { es: 'punto en el radar / breve señal', enDef: 'A quick small dot on a screen or a brief sudden change.' },
  blob: { es: 'gota espesa / masa', enDef: 'A soft, thick drop or shapeless lump of something.' },
  block: { es: 'bloque / bloquear', enDef: 'A solid square piece, or to stop something from getting past.', cognate: true },
  blot: { es: 'mancha / secar a toques', enDef: 'A dark spot of ink or liquid, or to dab liquid away.' },
  blush: { es: 'sonrojarse', enDef: 'To turn pink or red in the face from shyness or heat.' },
  box: { es: 'caja', enDef: 'A square container for holding things.' },
  bus: { es: 'autobús', enDef: 'A large vehicle that carries many passengers.', cognate: true },
  cab: { es: 'taxi', enDef: 'A car you pay to drive you somewhere.' },
  cash: { es: 'efectivo', enDef: 'Paper money and coins.' },
  chap: { es: 'tipo / muchacho', enDef: 'A casual word for a guy or fellow.' },
  chat: { es: 'charlar', enDef: 'To talk in a friendly, casual way.' },
  chin: { es: 'barbilla', enDef: 'The bottom front part of your face below your mouth.' },
  chip: { es: 'ficha / astilla', enDef: 'A small broken piece, or a crunchy snack.' },
  chop: { es: 'cortar / picar', enDef: 'To cut something into pieces with a quick stroke.' },
  chug: { es: 'avanzar fuerte / tragar', enDef: 'To move steadily like an engine, or drink quickly.' },
  chum: { es: 'amigo / compañero', enDef: 'A close friend or buddy.' },
  clam: { es: 'almeja', enDef: 'A sea creature that lives inside a two-part shell.' },
  clap: { es: 'aplaudir', enDef: 'To strike your hands together to make a sharp sound.' },
  clip: { es: 'clip / sujetador', enDef: 'A small fastener that holds things together, or a short video segment.', cognate: true },
  clock: { es: 'reloj', enDef: 'A device that shows the time of day.' },
  clog: { es: 'atascar / tapar', enDef: 'To block a pipe or path so nothing flows through.' },
  club: { es: 'club / garrote', enDef: 'A group of people who meet for an activity, or a heavy stick.', cognate: true },
  cob: { es: 'mazorca', enDef: 'The center core of an ear of corn.' },
  cub: { es: 'cachorro', enDef: 'A young bear, lion, or wolf.' },
  cut: { es: 'cortar', enDef: 'To slice or divide with a blade or scissors.' },
  deck: { es: 'cubierta / mazo', enDef: 'The flat floor of a ship, or a full set of playing cards.' },
  den: { es: 'guarida', enDef: 'A wild animal home, or a cozy room.' },
  dig: { es: 'cavar', enDef: 'To break up and move dirt or earth.' },
  dish: { es: 'plato', enDef: 'A plate or bowl used to serve food.' },
  dock: { es: 'muelle', enDef: 'A wooden or stone platform where boats tie up.' },
  dot: { es: 'punto', enDef: 'A tiny round mark or spot.' },
  dug: { es: 'cavó', enDef: 'Past tense of dig (made a hole in the ground).' },
  fan: { es: 'ventilador / aficionado', enDef: 'A machine that blows air, or a loyal supporter.' },
  fed: { es: 'alimentó', enDef: 'Past tense of feed (gave food to).' },
  fin: { es: 'aleta', enDef: 'A flat wing-like part on a fish or shark.' },
  fit: { es: 'en forma / quedar bien', enDef: 'Healthy and strong, or the right size.' },
  fog: { es: 'niebla', enDef: 'Thick low clouds near the ground.' },
  fresh: { es: 'fresco / nuevo', enDef: 'Clean, cool, or newly made.', cognate: true },
  fret: { es: 'preocuparse / traste', enDef: 'To feel worried and tense, or a metal bar on a guitar neck.' },
  frill: { es: 'volante / adorno extra', enDef: 'A decorative pleated edge or an unnecessary extra.' },
  frock: { es: 'túnica / vestido', enDef: 'A long loose robe or dress.' },
  frog: { es: 'rana', enDef: 'A small jumping creature that lives near water.' },
  frost: { es: 'escarcha', enDef: 'A thin layer of white ice crystals formed in freezing air.' },
  fun: { es: 'diversión', enDef: 'Something enjoyable or entertaining.' },
  gas: { es: 'gas / gasolina', enDef: 'Air-like matter, or fuel for a car.', cognate: true },
  grab: { es: 'agarrar', enDef: 'To take hold of something quickly and firmly.' },
  grid: { es: 'red / cuadrícula', enDef: 'A network of crossing lines or power stations.' },
  grin: { es: 'sonrisa amplia', enDef: 'A wide, confident smile.' },
  grip: { es: 'agarre / sujetar firme', enDef: 'A tight hold on something so it does not slip.' },
  grit: { es: 'determinación / arenilla', enDef: 'Tough courage and persistence, or tiny grains of stone.' },
  grub: { es: 'larva / comida', enDef: 'A small insect larva, or casual slang for food.' },
  hat: { es: 'sombrero / gorra', enDef: 'Something you wear on your head.' },
  hem: { es: 'dobladillo', enDef: 'The folded and stitched edge of cloth.' },
  hit: { es: 'golpear', enDef: 'To strike something with force.' },
  hot: { es: 'caliente', enDef: 'Having a high temperature.' },
  hut: { es: 'cabaña', enDef: 'A small, simple shelter or cabin.' },
  jab: { es: 'golpe rápido', enDef: 'A quick, sharp poke or punch.' },
  jet: { es: 'avión de reacción', enDef: 'A fast aircraft powered by jet engines.' },
  job: { es: 'trabajo', enDef: 'Work you do to earn pay, or a specific task.' },
  jut: { es: 'sobresalir', enDef: 'To stick out past an edge.' },
  kick: { es: 'patear / patada', enDef: 'To strike something strongly with your foot.' },
  lab: { es: 'laboratorio', enDef: 'A room equipped for science experiments.', cognate: true },
  lock: { es: 'cerradura / bloquear', enDef: 'A metal fastener that keeps a door or gate shut.' },
  log: { es: 'tronco / registro', enDef: 'A thick cut piece of tree trunk, or a written record.' },
  luck: { es: 'suerte', enDef: 'Good fortune that happens by chance.' },
  map: { es: 'mapa', enDef: 'A drawing showing roads, places, or land.', cognate: true },
  mash: { es: 'machacar', enDef: 'To crush soft food into a smooth mix.' },
  math: { es: 'matemáticas', enDef: 'The study of numbers, patterns, and problem solving.' },
  men: { es: 'hombres', enDef: 'More than one adult man.' },
  mix: { es: 'mezclar', enDef: 'To combine two or more things together.' },
  mop: { es: 'trapeador', enDef: 'A long-handled tool used to wash floors.' },
  moth: { es: 'polilla', enDef: 'A night-flying insect drawn toward bright lights.' },
  much: { es: 'mucho', enDef: 'A large amount of something.', cognate: true },
  mug: { es: 'taza', enDef: 'A heavy cup with a handle for hot drinks.' },
  net: { es: 'red', enDef: 'Woven mesh used to catch fish or stop a ball.' },
  pack: { es: 'paquete / mochila', enDef: 'A bundle of items, or a bag carried on your back.', cognate: true },
  pad: { es: 'almohadilla / plataforma', enDef: 'A soft cushion, notepad, or flat stone base.' },
  path: { es: 'sendero / camino', enDef: 'A track or road built for walking or travel.' },
  peg: { es: 'clavija', enDef: 'A short pin or hook used to hold or hang things.' },
  pen: { es: 'pluma / bolígrafo', enDef: 'A tool that writes with ink.' },
  pin: { es: 'alfiler', enDef: 'A thin pointed metal fastener.' },
  pod: { es: 'vaina / cápsula', enDef: 'A seed case like a pea pod, or a small capsule.' },
  pun: { es: 'juego de palabras', enDef: 'A joke that plays on words sounding alike.' },
  red: { es: 'rojo', enDef: 'The bright color of fire or ripe apples.' },
  rich: { es: 'rico', enDef: 'Having lots of wealth, or full of deep flavor.', cognate: true },
  rip: { es: 'rasgar', enDef: 'To tear paper or cloth apart quickly.' },
  rock: { es: 'roca / piedra', enDef: 'A solid chunk of stone from the earth.', cognate: true },
  rod: { es: 'vara / caña', enDef: 'A thin straight bar of metal or wood.' },
  rush: { es: 'prisa / correr', enDef: 'To move very fast with urgency.' },
  shed: { es: 'cobertizo', enDef: 'A small outdoor building used for storing tools.' },
  shin: { es: 'espinilla', enDef: 'The front part of your leg below the knee.' },
  ship: { es: 'barco / nave', enDef: 'A large vessel that travels across water or space.' },
  shop: { es: 'tienda / taller', enDef: 'A store or workshop where things are sold or fixed.' },
  shot: { es: 'tiro / disparo', enDef: 'A launched throw, arrow, or camera photo.' },
  shut: { es: 'cerrar', enDef: 'To close a door, lid, or gate tightly.' },
  such: { es: 'tal / tan', enDef: 'Of that same kind or degree.' },
  sun: { es: 'sol', enDef: 'The bright star that gives Earth light and heat.' },
  tag: { es: 'etiqueta', enDef: 'A small label attached to an item.' },
  ten: { es: 'diez', enDef: 'The number 10.' },
  that: { es: 'ese / esa', enDef: 'Points to a specific person or object over there.' },
  then: { es: 'entonces / luego', enDef: 'At that time, or what happens next.' },
  thin: { es: 'delgado', enDef: 'Narrow or slim, with little thickness.' },
  top: { es: 'cima / parte superior', enDef: 'The highest point or upper surface.' },
  tub: { es: 'tina / bañera', enDef: 'A wide container for washing or holding water.' },
  tug: { es: 'tirar / jalar', enDef: 'To pull hard on something.' },
  vet: { es: 'veterinario', enDef: 'A doctor who treats sick or injured animals.' },
  web: { es: 'telaraña / red', enDef: 'A net spun by a spider, or an interconnected network.' },
  wham: { es: 'golpe fuerte', enDef: 'A sudden, loud crash or heavy impact.' },
  when: { es: 'cuándo', enDef: 'Asks or tells the time something happens.' },
  which: { es: 'cuál', enDef: 'Asks you to choose from a group of options.' },
  whim: { es: 'capricho', enDef: 'A sudden urge or playful idea.' },
  whip: { es: 'látigo / batir', enDef: 'A flexible cord that snaps fast, or to stir quickly.' },
  whiz: { es: 'genio / pasar zumbando', enDef: 'Someone very skilled at a task, or to zip past fast.' },
  win: { es: 'ganar', enDef: 'To succeed or come out ahead in a contest.' },
  with: { es: 'con', enDef: 'Together beside someone or using a tool.' },
  zap: { es: 'descarga', enDef: 'A sudden quick burst of electric energy.' },
  zip: { es: 'cierre / pasar rápido', enDef: 'To close a zipper, or move very quickly.' },
  band: { es: 'banda / cinta', enDef: 'A musical group, or a flat strip wrapped around something.', cognate: true },
  bend: { es: 'doblar', enDef: 'To curve or fold something out of a straight shape.' },
  blast: { es: 'explosión / ráfaga', enDef: 'A sudden strong burst of air, sound, or energy.' },
  blend: { es: 'mezclar / combinar', enDef: 'To mix two or more sounds or things smoothly together.' },
  blink: { es: 'parpadear', enDef: 'To shut and open your eyes quickly, or flash on and off.' },
  bump: { es: 'golpe / bache', enDef: 'A light knock against something, or a raised spot on a road.' },
  camp: { es: 'campamento', enDef: 'An outdoor base with tents or cabins.', cognate: true },
  hand: { es: 'mano', enDef: 'The end of your arm with fingers and a thumb.' },
  jump: { es: 'saltar', enDef: 'To push off the ground into the air with your legs.' },
  lamp: { es: 'lámpara', enDef: 'A device that gives off steady light.', cognate: true },
  land: { es: 'tierra / aterrizar', enDef: 'Solid ground, or to come down safely from the air.' },
  pump: { es: 'bomba / bombear', enDef: 'A machine that pushes water, air, or fuel through pipes.' },
  ramp: { es: 'rampa', enDef: 'A sloped surface linking a lower level to a higher one.', cognate: true },
  sand: { es: 'arena', enDef: 'Tiny loose grains of rock found on beaches and deserts.' },
  send: { es: 'enviar', enDef: 'To make a message, item, or unit go somewhere.' },
  span: { es: 'tramo / alcance', enDef: 'The full distance from one end of a bridge or time period to the other.' },
  sped: { es: 'aceleró / corrió rápido', enDef: 'Past tense of speed (moved very quickly).' },
  spin: { es: 'girar', enDef: 'To turn around fast in circles.' },
  spit: { es: 'escupir', enDef: 'To force liquid or sparks quickly out of the mouth or a nozzle.' },
  spot: { es: 'punto / lugar', enDef: 'A small round mark, a specific place, or to notice something.' },
  spun: { es: 'giró / hiló', enDef: 'Past tense of spin (turned rapidly or twisted fibers into thread).' },
  stag: { es: 'ciervo macho', enDef: 'An adult male deer with branching antlers.' },
  stem: { es: 'tallo', enDef: 'The main upright stalk that supports a plant or flower.' },
  step: { es: 'paso / escalón', enDef: 'One movement of your foot when walking, or a flat stair.' },
  stop: { es: 'parar / alto', enDef: 'To come to a complete halt and stay still.' },
  stub: { es: 'trozo / talón de boleto', enDef: 'A short leftover end of a pencil or ticket.' },
  stun: { es: 'aturdir', enDef: 'To shock or freeze someone in place for a brief moment.' },
  this: { es: 'esto / este', enDef: 'Points to a specific person or object right here.' },
  cake: { es: 'pastel', enDef: 'A sweet baked dessert often served at celebrations.' },
  make: { es: 'hacer / crear', enDef: 'To build, create, or put something together.' },
  lake: { es: 'lago', enDef: 'A large body of fresh water surrounded by land.' },
  tape: { es: 'cinta adhesiva', enDef: 'A sticky strip used to hold paper or boxes together.' },
  cape: { es: 'capa', enDef: 'A sleeveless cloak worn over the shoulders.', cognate: true },
  gate: { es: 'portón / puerta', enDef: 'A hinged barrier that opens an entry through a fence or wall.' },
  late: { es: 'tarde', enDef: 'Arriving or happening after the expected time.' },
  game: { es: 'juego', enDef: 'An activity or contest with rules and a goal.' },
  name: { es: 'nombre', enDef: 'The word used to identify a person, place, or thing.' },
  made: { es: 'hizo / fabricó', enDef: 'Past tense of make (built or created something).' },
  bike: { es: 'bicicleta', enDef: 'A two-wheeled vehicle powered by pedals.' },
  hike: { es: 'caminata', enDef: 'A long walk outdoors along a mountain or forest trail.' },
  like: { es: 'gustar / como', enDef: 'To enjoy something, or similar to something else.' },
  time: { es: 'tiempo / hora', enDef: 'Minutes and hours on a clock, or a moment in a day.' },
  dime: { es: 'moneda de 10 centavos', enDef: 'A small silver U.S. coin worth ten cents.' },
  line: { es: 'línea / fila', enDef: 'A straight mark, or a row of people waiting in order.', cognate: true },
  pine: { es: 'pino', enDef: 'A tall evergreen tree with needles and cones.', cognate: true },
  kite: { es: 'cometa / papalote', enDef: 'A light frame flown in the wind on a long string.' },
  bite: { es: 'morder', enDef: 'To grip or cut into food with your teeth.' },
  ride: { es: 'montar / viajar', enDef: 'To travel on a bike, horse, bus, or train.' },
  home: { es: 'casa', enDef: 'The place where you live with your family.' },
  hope: { es: 'esperanza', enDef: 'A feeling of wanting and expecting something good to happen.' },
  note: { es: 'nota', enDef: 'A short written message, or a single musical sound.', cognate: true },
  rope: { es: 'cuerda', enDef: 'A strong thick cord made by twisting strands together.' },
  robe: { es: 'bata', enDef: 'A long loose garment worn over clothes or after a bath.' },
  code: { es: 'código', enDef: 'A system of words, numbers, or symbols with a special meaning.', cognate: true },
  zone: { es: 'zona', enDef: 'A specific area set aside for a purpose.', cognate: true },
  joke: { es: 'chiste', enDef: 'A short funny story or line meant to make people laugh.' },
  vote: { es: 'votar', enDef: 'To choose a leader or decision by casting a ballot.', cognate: true },
  pole: { es: 'poste', enDef: 'A long, straight rod of wood or metal.' },
  stone: { es: 'piedra', enDef: 'A hard solid piece of rock.' },
  spoke: { es: 'habló', enDef: 'Past tense of speak (said words out loud).' },
  froze: { es: 'se congeló', enDef: 'Past tense of freeze (turned solid with cold or stopped moving).' },
  chose: { es: 'eligió', enDef: 'Past tense of choose (picked one option from several).' },
  cube: { es: 'cubo', enDef: 'A solid 3D shape with six equal square faces.', cognate: true },
  cute: { es: 'lindo', enDef: 'Attractive, sweet, or charming in a small or pleasant way.' },
  mule: { es: 'mula', enDef: 'A strong work animal that is a cross between a donkey and a horse.', cognate: true },
  mute: { es: 'silenciar', enDef: 'To turn off sound, or unable to speak.' },
  fuse: { es: 'fusible', enDef: 'A safety part in a circuit, or a cord that lights a spark.', cognate: true },
  fume: { es: 'humo', enDef: 'Strong smoke, vapor, or gas given off into the air.' },
  use: { es: 'usar', enDef: 'To put a tool, skill, or object to work for a purpose.', cognate: true },
  tube: { es: 'tubo', enDef: 'A long hollow cylinder used to hold or carry something.', cognate: true },
  tune: { es: 'melodía', enDef: 'A musical melody, or adjusting an instrument to the right pitch.' },
  dune: { es: 'duna', enDef: 'A hill or ridge of sand shaped by the wind.', cognate: true },
  rude: { es: 'grosero', enDef: 'Impolite or lacking good manners.' },
  rule: { es: 'regla', enDef: 'An official guide for what is allowed, or to govern a land.' },
  dude: { es: 'tipo', enDef: 'An informal friendly word for a person or guy.' },
  these: { es: 'estos', enDef: 'Plural of this, pointing to things right nearby.' },
  theme: { es: 'tema', enDef: 'The central message, topic, or main idea of a story or event.', cognate: true },
  long: { es: 'largo', enDef: 'Measuring a great distance from end to end, or lasting a big stretch of time.' },
  thing: { es: 'cosa', enDef: 'An object, item, or idea.' },
  song: { es: 'canción', enDef: 'A short piece of music with words meant to be sung.' },
  king: { es: 'rey', enDef: 'A male ruler of a kingdom.' },
  ring: { es: 'anillo', enDef: 'A circular band worn on a finger, or the clear sound of a bell.' },
  wing: { es: 'ala', enDef: 'The limb of a bird, insect, or aircraft used for flying.' },
  hang: { es: 'colgar', enDef: 'To attach or suspend something from above so it swings freely.' },
  sing: { es: 'cantar', enDef: 'To make musical sounds with your voice.' },
  lung: { es: 'pulmón', enDef: 'One of the two organs in your chest used for breathing air.' },
  sting: { es: 'picadura o picar', enDef: 'A sharp pain from an insect or plant, or to pierce with a stinger.' },
  cling: { es: 'aferrarse', enDef: 'To hold on tightly to someone or something.' },
  fang: { es: 'colmillo', enDef: 'A long, sharp tooth found in snakes, wolves, or bats.' },
  length: { es: 'largo o longitud', enDef: 'The distance from one end of an object to the other.' },
  think: { es: 'pensar', enDef: 'To use your mind to consider, solve, or form an idea.' },
  thank: { es: 'agradecer', enDef: 'To tell someone you are grateful for what they did.' },
  bank: { es: 'banco', enDef: 'A place that guards money, or the sloping land beside a river.', cognate: true },
  link: { es: 'eslabón o enlace', enDef: 'One loop in a chain, or a connection between two things.' },
  tank: { es: 'tanque', enDef: 'A large container for liquid or gas, or a heavy armored vehicle.', cognate: true },
  sink: { es: 'hundirse', enDef: 'To go down below the surface of water, or a basin with a faucet.' },
  rank: { es: 'rango', enDef: 'A level or position in a group, contest, or team.' },
  blank: { es: 'en blanco', enDef: 'Empty, unmarked, or with nothing written on it.', cognate: true },
  ink: { es: 'tinta', enDef: 'Colored liquid used inside pens and printers for writing.' },
  chunk: { es: 'trozo', enDef: 'A thick, solid piece broken or cut from something larger.' },
  sank: { es: 'se hundió', enDef: 'Past tense of sink (went down beneath the surface).' },
  match: { es: 'fósforo o partido', enDef: 'A thin stick that lights a flame, a game between teams, or two things that go together.' },
  catch: { es: 'atrapar', enDef: 'To grab and hold something moving through the air.' },
  pitch: { es: 'lanzar', enDef: 'To throw a ball toward a batter, or how high or low a musical note sounds.' },
  patch: { es: 'parche', enDef: 'A piece of cloth or material sewn or placed over a hole or worn spot.' },
  ditch: { es: 'zanja', enDef: 'A long narrow trench dug into the ground to drain water.' },
  hatch: { es: 'escotilla', enDef: 'A small door in a floor, roof, or ship deck, or to break out of an egg.' },
  fetch: { es: 'ir a traer', enDef: 'To go get something and bring it back.' },
  notch: { es: 'muesca', enDef: 'A small V-shaped cut or mark in an edge or surface.' },
  latch: { es: 'pestillo', enDef: 'A metal bar or catch that holds a door or gate closed.' },
  clutch: { es: 'agarrar fuerte', enDef: 'To grip or hold onto something tightly.' },
  stitch: { es: 'puntada', enDef: 'One single loop of thread sewn through cloth.' },
  batch: { es: 'tanda', enDef: 'A group of items made, baked, or handled together at one time.' },
  still: { es: 'quieto o todavía', enDef: 'Not moving at all, or continuing up to now.' },
  well: { es: 'bien o pozo', enDef: 'In a good or healthy way, or a deep hole dug for water.' },
  off: { es: 'apagado o fuera', enDef: 'Switched away from power, or moving away from a surface.' },
  tell: { es: 'decir', enDef: 'To share information, a story, or directions with someone.' },
  less: { es: 'menos', enDef: 'A smaller amount or lower degree.' },
  class: { es: 'clase', enDef: 'A group of students learning together, or a category of things.', cognate: true },
  miss: { es: 'extrañar o fallar', enDef: 'To fail to hit or reach a target, or to feel sad someone is away.' },
  hill: { es: 'colina', enDef: 'A raised mound of land smaller than a mountain.' },
  shell: { es: 'concha', enDef: 'The hard outer covering that protects a turtle, snail, or egg.' },
  grass: { es: 'pasto', enDef: 'Short green blades growing across fields, parks, and yards.' },
  spell: { es: 'hechizo o deletrear', enDef: 'To name the letters of a word in order, or a magical chant.' },
  cliff: { es: 'acantilado', enDef: 'A steep, high wall of rock facing a drop.' },
  moss: { es: 'musgo', enDef: 'Soft green plants that grow in damp carpets on rocks and trees.' },
  chill: { es: 'frío o escalofrío', enDef: 'A cool shiver in the air, or to cool something down.' },
  help: { es: 'ayudar', enDef: 'To give someone support or make a task easier.' },
  gift: { es: 'regalo', enDef: 'Something given freely to someone without expecting payment.' },
  left: { es: 'izquierda o se fue', enDef: 'The side opposite right, or past tense of leave.' },
  desk: { es: 'escritorio', enDef: 'A table with a flat surface for reading, writing, or working.' },
  next: { es: 'siguiente', enDef: 'Coming right after the current one in order or time.' },
  mist: { es: 'neblina', enDef: 'Fine tiny drops of water hanging like a light cloud in the air.' },
  since: { es: 'desde que o puesto que', enDef: 'From a past time until now, or for the reason that.' },
  place: { es: 'lugar', enDef: 'A particular area, spot, or location.' },
  face: { es: 'cara', enDef: 'The front part of the head, or to turn toward something.' },
  nice: { es: 'agradable', enDef: 'Kind, pleasant, or agreeable.' },
  chance: { es: 'oportunidad', enDef: 'A possibility that something will happen, or an opportunity to try.', cognate: true },
  price: { es: 'precio', enDef: 'The amount of money needed to buy something.' },
  space: { es: 'espacio', enDef: 'An open area, room between things, or the expanse beyond Earth.', cognate: true },
  race: { es: 'carrera', enDef: 'A contest of speed to see who finishes first.' },
  ice: { es: 'hielo', enDef: 'Water frozen hard and solid by cold.' },
  dance: { es: 'bailar', enDef: 'To move your body in rhythm with music.', cognate: true },
  twice: { es: 'dos veces', enDef: 'Two times, or double the amount.' },
  prince: { es: 'príncipe', enDef: 'A royal son of a king or queen.', cognate: true },
  slice: { es: 'rebanada', enDef: 'A thin flat piece cut from something larger, or to cut cleanly.' },
  fence: { es: 'cerca', enDef: 'A barrier of wood, wire, or metal that encloses a yard or field.' },
  age: { es: 'edad', enDef: 'How long someone or something has lived or existed.' },
  page: { es: 'página', enDef: 'One side of a sheet of paper in a book or notebook.', cognate: true },
  stage: { es: 'escenario', enDef: 'A raised platform for performing, or one step in a process.' },
  huge: { es: 'enorme', enDef: 'Very large in size or amount.' },
  judge: { es: 'juez o juzgar', enDef: 'A person who decides in a court or contest, or to form an opinion.' },
  bridge: { es: 'puente', enDef: 'A structure built to carry a road or path over water or a gap.' },
  edge: { es: 'borde', enDef: 'The outer line where a surface or object ends.' },
  cage: { es: 'jaula', enDef: 'An enclosure made of bars or wire used to hold birds or animals.' },
  ridge: { es: 'cresta', enDef: 'A long narrow raised crest along the top of a hill or mountain.' },
  badge: { es: 'insignia', enDef: 'A small metal or cloth emblem worn to show rank, membership, or an award.' },
  ledge: { es: 'saliente o repisa', enDef: 'A narrow flat shelf sticking out from a cliff or wall.' },
  wedge: { es: 'cuña', enDef: 'A piece of wood or metal thick at one end and thin at the other.' },
  plunge: { es: 'zambullirse', enDef: 'To dive, jump, or drop suddenly downward.' },
  strong: { es: 'fuerte', enDef: 'Having great physical power, toughness, or force.' },
  spring: { es: 'primavera o resorte', enDef: 'The season after winter, a coiled piece of metal, or to leap up.' },
  strike: { es: 'golpear o huelga', enDef: 'To hit sharply, or when workers stop work together to press a demand.' },
  split: { es: 'dividir o partir', enDef: 'To break, divide, or share into two or more parts.' },
  string: { es: 'cuerda o hilo', enDef: 'A thin cord made of twisted threads used for tying things.' },
  strap: { es: 'correa', enDef: 'A narrow strip of leather, cloth, or webbing used to fasten or carry something.' },
  stretch: { es: 'estirar', enDef: 'To pull or reach out to full length without breaking.' },
  stroke: { es: 'caricia o trazo', enDef: 'A gentle sweeping movement, a single mark of a brush, or an oar pull.' },
  scratch: { es: 'rasguñar o rascar', enDef: 'To scrape a surface lightly with nails or claws, or a shallow mark.' },
  throne: { es: 'trono', enDef: 'The ornate chair where a king or queen sits.' },
  splash: { es: 'salpicar o chapoteo', enDef: 'To scatter drops of liquid through the air with a wet sound.' },
  shrink: { es: 'encoger', enDef: 'To become smaller in size or amount.' },
  stripe: { es: 'raya', enDef: 'A long narrow band of color different from the area around it.' },
  scrape: { es: 'raspar', enDef: 'To rub a hard edge across a surface to remove dirt or leave a mark.' },
  most: { es: 'la mayoría', enDef: 'The greatest number, share, or degree.' },
  find: { es: 'encontrar', enDef: 'To discover or locate something after looking for it.' },
  old: { es: 'viejo', enDef: 'Having lived or existed for a long time.' },
  told: { es: 'dijo o contó', enDef: 'Past tense of tell (shared information or a story).' },
  kind: { es: 'amable', enDef: 'Caring, gentle, and helpful toward others, or a type of thing.' },
  post: { es: 'poste o publicar', enDef: 'A sturdy upright pole in the ground, or to put up a notice.' },
  mind: { es: 'mente', enDef: 'The part of a person that thinks, feels, and remembers.' },
  child: { es: 'niño o niña', enDef: 'A young person between babyhood and the teen years.' },
  hold: { es: 'sostener', enDef: 'To grasp and keep something in your hands or in place.' },
  gold: { es: 'oro', enDef: 'A bright yellow precious metal used in coins and jewelry.' },
  cold: { es: 'frío', enDef: 'Having a low temperature with little heat.' },
  wild: { es: 'salvaje', enDef: 'Living or growing freely in nature without being tamed.' },
  bolt: { es: 'perno o rayo', enDef: 'A heavy metal fastener, a flash of lightning, or to dash away suddenly.' },
  troll: { es: 'trol', enDef: 'A mythical giant or cave creature from folklore.' },
  brave: { es: 'valiente', enDef: 'Ready to face danger or fear with courage.' },
  drive: { es: 'conducir', enDef: 'To steer and operate a vehicle, or to push something forward.' },
  globe: { es: 'globo terráqueo', enDef: 'A round sphere showing a map of the whole Earth.', cognate: true },
  smile: { es: 'sonreír o sonrisa', enDef: 'To curve the corners of your mouth upward in happiness.' },
  flame: { es: 'llama', enDef: 'The bright glowing tongue of fire rising from something burning.' },
  take: { es: 'tomar o llevar', enDef: 'To grab something and carry it, or to accept it.' },
  same: { es: 'mismo o igual', enDef: 'Exactly alike, not different in any way.' },
  state: { es: 'estado', enDef: 'One part of a country, or the condition something is in.', cognate: true },
  gave: { es: 'dio', enDef: 'Past tense of give (handed something to someone).' },
  date: { es: 'fecha', enDef: 'A day on the calendar, or a planned time to meet someone.' },
  trade: { es: 'cambiar o intercambio', enDef: 'To swap one thing for another.' },
  safe: { es: 'seguro', enDef: 'Not in danger and not likely to be hurt.' },
  base: { es: 'base', enDef: 'The bottom of something, or a place where a team gathers and stays.', cognate: true },
  scale: { es: 'escala o escama', enDef: 'A tool for weighing, or one of the thin hard plates on a fish or snake.' },
  grade: { es: 'grado o calificación', enDef: 'A score on a test, or a year of school, like ninth grade.', cognate: true },
  wave: { es: 'ola o saludar con la mano', enDef: 'A ridge of water moving across the sea, or to move your hand to say hello.' },
  frame: { es: 'marco', enDef: 'The border that holds a picture or a window in place.' },
  plate: { es: 'plato', enDef: 'A flat dish you eat food from.', cognate: true },
  crane: { es: 'grúa', enDef: 'A tall machine that lifts heavy things, or a bird with long legs.' },
  skate: { es: 'patinar o patín', enDef: 'To glide over ice or the ground on blades or wheels, or the boot you wear to do it.' },
  blaze: { es: 'llamarada o incendio', enDef: 'A large, bright fire.' },
  shape: { es: 'forma', enDef: 'The outline or form of something, like a circle or a square.' },
  life: { es: 'vida', enDef: 'The time from birth to death, or the state of being alive.' },
  side: { es: 'lado', enDef: 'One edge or surface of something, or one team in a contest.' },
  five: { es: 'cinco', enDef: 'The number that comes after four.' },
  fine: { es: 'bien o fino', enDef: 'Very good or all right, or very thin and delicate.' },
  size: { es: 'tamaño', enDef: 'How big or small something is.' },
  wide: { es: 'ancho', enDef: 'Large from one side to the other.' },
  prime: { es: 'principal o primero', enDef: 'First in importance, or the best part of something.', cognate: true },
  rise: { es: 'subir o levantarse', enDef: 'To go up, or to get out of bed and stand.' },
  prize: { es: 'premio', enDef: 'A reward you get for winning or doing something great.' },
  slide: { es: 'deslizar o resbalar', enDef: 'To move smoothly across a surface, or a ramp you ride down.' },
  tribe: { es: 'tribu', enDef: 'A group of people who share a home, a culture, and a leader.', cognate: true },
  broke: { es: 'se rompió o sin dinero', enDef: 'Past tense of break (snapped apart), or having no money.' },
  rose: { es: 'rosa', enDef: 'A flower with a sweet smell and thorns on its stem.', cognate: true },
  smoke: { es: 'humo', enDef: 'The gray cloud that rises from something burning.' },
  stove: { es: 'estufa', enDef: 'A kitchen machine with burners that heats pots and pans.' },
  // S-159: World 4 Level 1, Saltglass Shore (Claude, Dec 10).
  see: { es: 'ver', enDef: 'To notice something with your eyes.' },
  need: { es: 'necesitar', enDef: 'To have to have something.' },
  feel: { es: 'sentir', enDef: 'To sense something by touch, or to have an emotion.' },
  keep: { es: 'guardar o mantener', enDef: 'To hold on to something and not let it go.' },
  free: { es: 'libre o gratis', enDef: 'Not locked up, or costing no money.' },
  three: { es: 'tres', enDef: 'The number after two.' },
  tree: { es: 'árbol', enDef: 'A tall plant with a wooden trunk, branches and leaves.' },
  green: { es: 'verde', enDef: 'The color of grass and leaves.' },
  deep: { es: 'profundo', enDef: 'Going far down from the top.' },
  sleep: { es: 'dormir', enDef: 'To rest with your eyes closed.' },
  speed: { es: 'velocidad', enDef: 'How fast something moves.' },
  street: { es: 'calle', enDef: 'A road in a town with buildings along it.' },
  steel: { es: 'acero', enDef: 'A very strong, hard metal.' },
  wheel: { es: 'rueda', enDef: 'A round part that turns so something can roll.' },
  sweep: { es: 'barrer', enDef: 'To clean a floor with a broom.' },
  each: { es: 'cada', enDef: 'Every one, taken one at a time.' },
  team: { es: 'equipo', enDef: 'A group that works or plays together.' },
  please: { es: 'por favor', enDef: 'A polite word you use when you ask for something.' },
  east: { es: 'este (el punto cardinal)', enDef: 'The direction where the sun comes up.' },
  eat: { es: 'comer', enDef: 'To put food in your mouth and swallow it.' },
  sea: { es: 'mar', enDef: 'A large body of salt water.' },
  speak: { es: 'hablar', enDef: 'To say words out loud.' },
  clean: { es: 'limpio o limpiar', enDef: 'Not dirty, or to make something not dirty.' },
  reach: { es: 'alcanzar', enDef: 'To stretch out your arm to touch or get something.' },
  dream: { es: 'sueño o soñar', enDef: 'Pictures and stories in your mind while you sleep, or a hope.' },
  heat: { es: 'calor', enDef: 'Warmth, or to make something hot.' },
  seat: { es: 'asiento', enDef: 'A place to sit.' },
  steam: { es: 'vapor', enDef: 'The hot cloud that rises from boiling water.' },
  teach: { es: 'enseñar', enDef: 'To help someone learn.' },
  least: { es: 'lo menos', enDef: 'The smallest amount.' },
  wait: { es: 'esperar', enDef: 'To stay until something happens.' },
  main: { es: 'principal', enDef: 'The most important one.' },
  paid: { es: 'pagó o pagado', enDef: 'Gave money for something.' },
  pain: { es: 'dolor', enDef: 'The hurt you feel when you are injured or sick.' },
  train: { es: 'tren o entrenar', enDef: 'A line of cars that runs on tracks, or to practice hard.', cognate: true },
  claim: { es: 'reclamar', enDef: 'To say something is true, or to say something is yours.' },
  brain: { es: 'cerebro', enDef: 'The part inside your head that thinks.' },
  chain: { es: 'cadena', enDef: 'A row of metal rings joined together.' },
  rain: { es: 'lluvia', enDef: 'Water that falls from clouds.' },
  paint: { es: 'pintura o pintar', enDef: 'Colored liquid you brush on, or to use it.' },
  trail: { es: 'sendero', enDef: 'A path through woods or open land.' },
  plain: { es: 'sencillo o llanura', enDef: 'Simple, with nothing extra.' },
  sail: { es: 'vela o navegar', enDef: 'A large cloth that catches wind to move a boat.' },
  grain: { es: 'grano', enDef: 'A small hard seed, like wheat or rice.' },
  faith: { es: 'fe', enDef: 'Strong trust or belief in someone or something.' },
  way: { es: 'camino o manera', enDef: 'A path or a method for doing something.' },
  may: { es: 'poder (quizás)', enDef: 'Might, or is allowed to.' },
  day: { es: 'día', enDef: 'The time when it is light outside.' },
  say: { es: 'decir', enDef: 'To speak words.' },
  play: { es: 'jugar', enDef: 'To have fun with a game or a sport.' },
  pay: { es: 'pagar', enDef: 'To give money for something.' },
  stay: { es: 'quedarse', enDef: 'To remain in one place.' },
  gray: { es: 'gris', enDef: 'The color between black and white.' },
  bay: { es: 'bahía', enDef: 'Part of the sea that curves into the land.' },
  clay: { es: 'arcilla o barro', enDef: 'Soft wet earth you can shape and bake.' },
  spray: { es: 'rociar', enDef: 'Tiny drops of water flying through the air, or to make them.' },
  tray: { es: 'bandeja', enDef: 'A flat board with low edges for carrying things.' },
  stray: { es: 'perdido o callejero', enDef: 'Lost and wandering, with no home.' },
  sway: { es: 'balancearse', enDef: 'To move slowly from side to side.' },
  ray: { es: 'rayo', enDef: 'A thin line of light.' },
};

export function getWordGloss(
  word: string,
  fallbackEs?: string,
  fallbackCognate?: boolean
): WordGloss | null {
  const key = String(word || '').trim().toLowerCase();
  if (WORD_GLOSSES[key]) return WORD_GLOSSES[key];
  if (fallbackEs) {
    return {
      es: fallbackEs,
      enDef: '',
      cognate: Boolean(fallbackCognate),
    };
  }
  return null;
}

export const SPANISH_DEFENDERS: Record<DefenderType, SpanishDefenderInfo> = {
  archer: {
    nameEs: 'Torre de Arqueros',
    descEs: 'Dispara flechas constantes a las criaturas de la grieta en el camino.',
    spec: {
      a: {
        nameEs: 'Torre Francotiradora',
        descEs: 'Flechas pesadas de largo alcance y gran daño.',
      },
      b: {
        nameEs: 'Torre de Ráfaga',
        descEs: 'Dispara tres flechas a la vez contra tres enemigos.',
      },
    },
  },
  spike: {
    nameEs: 'Foso de Púas',
    descEs: 'Trampa en el sendero. Daña a todo lo que camina encima.',
    spec: {
      a: {
        nameEs: 'Foso de Cuchillas',
        descEs: 'Púas más afiladas con daño masivo al pasar.',
      },
      b: {
        nameEs: 'Foso de Alquitrán',
        descEs: 'El alquitrán pegajoso frena a los enemigos mientras las púas los dañan.',
      },
    },
  },
  golem: {
    nameEs: 'Gólem de Piedra',
    descEs: 'Se para en el camino y detiene enemigos. Se reconstruye si cae.',
    spec: {
      a: {
        nameEs: 'Gólem de Montaña',
        descEs: 'Enorme y resistente. Detiene a 6 criaturas y se reconstruye más rápido.',
      },
      b: {
        nameEs: 'Gólem Sísmico',
        descEs: 'Cada golpe golpea a todas las criaturas que sostiene.',
      },
    },
  },
  frost: {
    nameEs: 'Tótem de Escarcha',
    descEs: 'Ralentiza a cada criatura dentro de su anillo de frío.',
    spec: {
      a: {
        nameEs: 'Tótem Glaciar',
        descEs: 'Cada pocos segundos congela por completo a los enemigos en su radio.',
      },
      b: {
        nameEs: 'Tótem de Ventisca',
        descEs: 'Un anillo más amplio y helado que daña mientras ralentiza.',
      },
    },
  },
  ember: {
    nameEs: 'Cañón de Brasas',
    descEs: 'Lanza proyectiles fundidos que explotan y queman grupos enteros.',
    spec: {
      a: {
        nameEs: 'Mortero Infernal',
        descEs: 'Explosiones de fuego de largo alcance que destrozan oleadas densas.',
      },
      b: {
        nameEs: 'Repetidor de Ceniza',
        descEs: 'Disparos rápidos en llamas que mantienen daño constante en área.',
      },
    },
  },
  tesla: {
    nameEs: 'Aguja Tesla',
    descEs: 'Torre eléctrica que ataca tierra y aire y salta entre enemigos cercanos.',
    spec: {
      a: {
        nameEs: 'Conducto de Tormenta',
        descEs: 'Arcos cargados saltan entre 6 criaturas a la vez, ideal contra enjambres y voladores.',
      },
      b: {
        nameEs: 'Rayo Sobrecargado',
        descEs: 'Fija un arco de plasma en un solo enemigo y aumenta el daño con cada golpe.',
      },
    },
  },
  rail: {
    nameEs: 'Torreta Riel',
    descEs: 'Cañón electromagnético que atraviesa armaduras pesadas por tierra y aire.',
    spec: {
      a: {
        nameEs: 'Riel Perforador',
        descEs: 'Dispara un rayo veloz que atraviesa hasta 4 enemigos en línea recta.',
      },
      b: {
        nameEs: 'Bobina Rompeescudos',
        descEs: 'Golpe devastador que rompe la armadura enemiga por 5 segundos para todas tus torres.',
      },
    },
  },
  gravity: {
    nameEs: 'Trampa de Gravedad',
    descEs: 'Vórtice en el sendero que jala hacia atrás a enemigos terrestres y voladores.',
    spec: {
      a: {
        nameEs: 'Pozo Singular',
        descEs: 'Jala enemigos hacia atrás con fuerza y rompe su armadura durante 4 segundos.',
      },
      b: {
        nameEs: 'Ancla de Estasis',
        descEs: 'Congela por completo a cada enemigo atrapado dentro del vórtice cada pocos segundos.',
      },
    },
  },
  acid: {
    nameEs: 'Rociador de Ácido',
    descEs: 'Rocía ácido que derrite la armadura por unos segundos, para que tus otras torres hagan daño completo. Solo criaturas de tierra.',
    spec: {
      a: {
        nameEs: 'Nube Cáustica',
        descEs: 'Una ráfaga amplia de ácido que derrite la armadura de todo un grupo.',
      },
      b: {
        nameEs: 'Chorro Derretidor',
        descEs: 'Un chorro concentrado que derrite la armadura de una criatura grande por mucho tiempo.',
      },
    },
  },
  foam: {
    nameEs: 'Lanzador de Cristales de la Grieta',
    descEs: 'Dispara fragmentos de la grieta que hacen crecer cristales sobre las criaturas y las frenan aunque se alejen. Solo criaturas de tierra.',
    spec: {
      a: {
        nameEs: 'Cristales Ardientes',
        descEs: 'Los cristales se ponen al rojo vivo 2 segundos después de crecer. Las criaturas en llamas reciben daño, y el fuego detiene la curación.',
      },
      b: {
        nameEs: 'Floración de Cristal',
        descEs: 'Un fragmento enorme estalla en cristales sobre todo un grupo.',
      },
    },
  },
  lens: {
    nameEs: 'Lente Centinela',
    descEs: 'Dispara flechas constantes. El círculo a su alrededor muestra a las criaturas escondidas, así que todas las torres les pueden disparar mientras estén dentro.',
    spec: {
      a: {
        nameEs: 'Lente Faro',
        descEs: 'Un círculo mucho más grande muestra a las criaturas escondidas desde lejos.',
      },
      b: {
        nameEs: 'Lente Cazador',
        descEs: 'Disparos lentos y fuertes que van primero por las criaturas escondidas.',
      },
    },
  },
  flak: {
    nameEs: 'Cañón Antiaéreo',
    descEs: 'Solo aire. Ráfagas de metralla derriban a las criaturas voladoras.',
    spec: {
      a: {
        nameEs: 'Antiaéreo de Tormenta',
        descEs: 'Ráfagas más grandes sobre un cielo más amplio.',
      },
      b: {
        nameEs: 'Antiaéreo Rastreador',
        descEs: 'Un proyectil pesado que sigue a una sola criatura voladora.',
      },
    },
  },
  flame: {
    nameEs: 'Lanzallamas',
    descEs: 'Solo tierra. Una ráfaga corta de fuego que quema grupos, detiene la curación de los trolls y derrite el escudo de hielo.',
    spec: {
      a: {
        nameEs: 'Tormenta de Fuego',
        descEs: 'Una ráfaga de fuego más amplia que golpea más fuerte.',
      },
      b: {
        nameEs: 'Llama Azul',
        descEs: 'Una llama más caliente y angosta que golpea más fuerte.',
      },
    },
  },
  // S-163 (Claude, Dec 10). New lines for the Spanish teacher review.
  harpoon: {
    nameEs: 'Cañón Arpón',
    descEs: 'Largo alcance. Ataca primero a los voladores y los sujeta en su lugar por un momento.',
    spec: {
      a: {
        nameEs: 'Arpón de Cadena',
        descEs: 'Golpea hasta 3 en línea.',
      },
      b: {
        nameEs: 'Arpón Ancla',
        descEs: 'Un arpón pesado que atraviesa la armadura.',
      },
    },
  },
};

export const SPANISH_HERO_POWERS: Record<HeroPowerId, { nameEs: string; descEs: string }> = {
  rally: {
    nameEs: 'Impulso',
    descEs: 'Tus defensores atacan más rápido durante un momento.',
  },
  meteor: {
    nameEs: 'Meteoro',
    descEs: 'Lanza un meteoro sobre el grupo más grande de criaturas.',
  },
  freeze: {
    nameEs: 'Congelar Tiempo',
    descEs: 'Congela a todas las criaturas y detiene la grieta unos segundos.',
  },
};

export const SPANISH_CUTSCENE_CAPTIONS: Record<string, string[]> = {
  'l01-open-v2-1': [
    'Brecha en el Borde Espinoso. Los Espectros y Espinosos avanzan por el sendero.',
    'Lee palabras en la Forja de Runas para cargar nuestros cristales.',
  ],
  'l01-open-v2-2': [
    'Cuatro defensas listas: coloca Torres de Arqueros y Tótems de Escarcha en cualquier terreno abierto junto al camino.',
    'Pon Fosos de Púas y Gólems de Piedra en cualquier parte del camino para detener la oleada.',
  ],
  'l01-open-v2-3': [
    'Llena los dos Sellos de Grieta a la izquierda con lecturas claras de "a" e "i" cortas.',
    'Activa Impulso, Meteoro y Congelar en la barra superior cuando estén cargados. ¿Listo?',
  ],
  'l01-vic-v2-1': [
    '¡Primera grieta sellada! Gran trabajo, Corredor.',
    'Desbloqueado: Cañón de Brasas añadido a tu arsenal. El Cruce Espinoso está abierto.',
  ],
  'l01-vic-v2-2': [
    'Esos eran solo exploradores. Algo más grande despierta en lo profundo del bosque.',
    'Nivel completado. El Cruce Espinoso te espera.',
  ],
  'l01-def-v2-1': [
    'El Ancla cayó y la grieta logró pasar.',
    'Cada palabra limpia que forjaste sigue contando. Ajusta tu defensa e inténtalo de nuevo.',
  ],
  'l02-open-v1-1': [
    'El Cruce Espinoso está bajo ataque. Los Acechadores cargan hacia el puente.',
    'Defiende el desfiladero antes de que crucen hacia nuestro campamento.',
  ],
  'l02-open-v1-2': [
    'Cañón de Brasas desbloqueado: colócalo junto al puente para frenar grupos con fuego.',
    'Llena los Sellos de "o" y "u" cortas para desbloquear la Oleada Final.',
  ],
  'l02-vic-v1-1': [
    '¡El Cruce Espinoso está a salvo! El puente y el Ancla resistieron firmes.',
    'Tus lecturas limpias de "o" y "u" cortas sellaron la grieta del cañón.',
  ],
  'l02-vic-v1-2': [
    'Ruinas antiguas brillan tras la niebla. El Rey Espina sabe que avanzamos.',
    'Nivel 2 completado. Camino al Puente Hueco desbloqueado.',
  ],
  'l02-def-v1-1': [
    'Los Acechadores cruzaron el puente.',
    'Consejo: combina Tótems de Escarcha con un Cañón de Brasas en la curva e inténtalo otra vez.',
  ],
  'l03-open-v1-1': [
    'Murciélagos de la Grieta salen volando del desfiladero.',
    'Vuelan directo por encima de los Fosos de Púas y los Gólems de Piedra.',
  ],
  'l03-open-v1-2': [
    'Usa Torres de Arqueros y Tótems de Escarcha para derribar a los voladores.',
    'Llena los Sellos de "e" e "i" cortas para abrir la Oleada Final.',
  ],
  'l03-vic-v1-1': [
    '¡El Puente Hueco está despejado! Los cielos sobre el cañón están seguros.',
    'Tus lecturas precisas de "e" e "i" cortas mantuvieron la línea.',
  ],
  'l03-vic-v1-2': [
    'Adelante están las Ruinas Sin Sol, donde se combinan las cinco vocales cortas.',
    'Prepárate para los Divisores de Cristal en el patio.',
  ],
  'l03-def-v1-1': [
    'Los Murciélagos de la Grieta superaron la defensa del puente.',
    'Combina Torres de Arqueros con un Tótem de Escarcha cerca de las curvas e inténtalo de nuevo.',
  ],
  'l04-open-v1-1': [
    'Los Divisores de Grieta marchan desde el portal del templo.',
    'Cada Divisor se parte en dos Espectros al ser derrotado.',
  ],
  'l04-open-v1-2': [
    'Los Cañones de Brasas y Fosos de Púas eliminan rápido a los espectros divididos.',
    'Las cinco vocales cortas están activas en la Forja de Runas.',
  ],
  'l04-vic-v1-1': [
    '¡Las cinco vocales cortas dominadas! Las Ruinas Sin Sol están libres.',
    'Solo queda una barrera más en el Bosque Espinoso.',
  ],
  'l04-vic-v1-2': [
    'Siguiente parada: el Corazón del Rey Espina, la batalla final del Mundo 1.',
    'Los Brutos de Corteza y el Rey Espina esperan adelante.',
  ],
  'l04-def-v1-1': [
    'Los espectros divididos superaron la defensa del patio.',
    'Coloca un Cañón de Brasas junto al círculo de runas e inténtalo de nuevo.',
  ],
  'l05-open-v1-1': [
    'Bienvenido al Corazón del Rey Espina, la batalla final del Mundo 1.',
    'Los Brutos de Corteza y el Rey Espina marchan hacia la ciudadela.',
  ],
  'l05-open-v1-2': [
    'Nueva arma desbloqueada: la Aguja Tesla lanza rayos en cadena por tierra y aire.',
    'Sella las cinco vocales cortas y derrota al Rey Espina para cerrar el Mundo 1.',
  ],
  'l05-vic-v1-1': [
    '¡El Rey Espina ha caído y la grieta principal está sellada!',
    'La luz del sol regresa al Mundo 1: El Bosque Espinoso.',
  ],
  'l05-vic-v1-2': [
    'Dominaste las cinco vocales cortas en todo el Mundo 1.',
    'Puedes cargar un video final en cualquier momento usando Load MP4.',
  ],
  'l05-def-v1-1': [
    'El Rey Espina atravesó la puerta de la ciudadela.',
    'Frena a los Brutos en el puente de raíces y usa especialidades de Nivel 3.',
  ],
  'w2-l01-open-v1-1': [
    'Brecha en el Puesto Puerta Ceniza, frontera del Mundo 2: La Fundición Hundida.',
    'Rápidos Diablillos de Ceniza corren en grupos cerrados por el camino volcánico.',
  ],
  'w2-l01-open-v1-2': [
    'Los Diablillos resisten la mitad del frío. Usa Agujas Tesla y Cañones de Brasas contra grupos.',
    'Llena los Sellos de "sh" y "ch" en la Forja para abrir la Oleada Final.',
  ],
  'w2-l01-vic-v1-1': [
    '¡El Puesto Puerta Ceniza está seguro! La brecha de Diablillos quedó sellada.',
    'Tus lecturas limpias de "sh" y "ch" defendieron la frontera de la fundición.',
  ],
  'w2-l01-vic-v1-2': [
    'En lo profundo de la Fundición Hundida, Portadores de Escudo protegen la Calzada.',
    'Siguiente etapa: Calzada del Crisol (desbloqueo de Torreta Riel).',
  ],
  'w2-l01-def-v1-1': [
    'Los Diablillos de Ceniza cruzaron la línea y golpearon el Ancla.',
    'Consejo: combina Agujas Tesla con Cañones de Brasas en las curvas e inténtalo de nuevo.',
  ],
  'w2-l02-open-v1-1': [
    'Portadores de Escudo blindados marchan por el viaducto de la Calzada del Crisol.',
    'Sus escudos de hierro reducen casi la mitad del daño normal.',
  ],
  'w2-l02-open-v1-2': [
    'Nueva torre lista: la Torreta Riel atraviesa armaduras pesadas por tierra y aire.',
    'Usa el botón Loadout para elegir tus 6 defensores y sella los dígrafos "th", "wh" y "-ck".',
  ],
  'w2-l02-vic-v1-1': [
    '¡Calzada del Crisol despejada! Las Torretas Riel destrozaron la columna blindada.',
    'Tus lecturas limpias de "th", "wh" y "-ck" sellaron la grieta del viaducto.',
  ],
  'w2-l02-vic-v1-2': [
    'Más allá del humo se alzan las torres del Cruce de Hierro.',
    'Próxima etapa: Cruce de Hierro con Chilladores voladores blindados.',
  ],
  'w2-l02-def-v1-1': [
    'Los Portadores de Escudo resistieron el fuego ligero y alcanzaron el Ancla.',
    'Consejo: coloca una Torreta Riel cerca de la curva central para perforar su armadura.',
  ],
  'w2-l03-open-v1-1': [
    'Chilladores de Grieta blindados descienden desde el cielo sobre el Cruce de Hierro.',
    'Vuelan sobre los Fosos de Púas y Gólems, y sus placas de acero bloquean flechas ligeras.',
  ],
  'w2-l03-open-v1-2': [
    'Combina Torretas Riel y Agujas Tesla en la isla central para despejar los cielos.',
    'Sella las combinaciones "bl", "cl", "fr" y "gr" en la Forja para abrir la Oleada Final.',
  ],
  'w2-l03-vic-v1-1': [
    '¡Cruce de Hierro asegurado! Los Chilladores blindados huyeron sobre el abismo.',
    'Tus lecturas limpias de "bl", "cl", "fr" y "gr" mantuvieron firme la defensa aérea.',
  ],
  'w2-l03-vic-v1-2': [
    'Más allá del puente arde el Bastión del Crisol, última barrera antes del núcleo.',
    'Nivel 3 completado. Próxima etapa: Bastión del Crisol.',
  ],
  'w2-l03-def-v1-1': [
    'Los Chilladores blindados cruzaron el cielo y golpearon el Ancla.',
    'Consejo: coloca Torretas Riel y Agujas Tesla en el centro con un Tótem de Escarcha para frenarlos.',
  ],
  'w2-l04-open-v1-1': [
    'El Bastión del Crisol protege la entrada al Núcleo del Horno.',
    'Los Tejedores de Forja curan y protegen con escudos dorados a los enemigos cercanos hasta caer.',
  ],
  'w2-l04-open-v1-2': [
    'Nueva trampa desbloqueada: la Trampa de Gravedad jala hacia atrás a enemigos terrestres y voladores.',
    'Llena los Sellos "sp", "st", "nd" y "mp" en la Forja para abrir la Oleada Final.',
  ],
  'w2-l04-vic-v1-1': [
    '¡Bastión del Crisol asegurado! Todos los Tejedores de Forja cayeron.',
    'Tus lecturas limpias de "sp", "st", "nd" y "mp" quebraron la línea del bastión.',
  ],
  'w2-l04-vic-v1-2': [
    'Las grandes puertas se abren hacia el Núcleo del Horno.',
    'Final del Mundo 2 desbloqueado: el Guardián de Hierro te espera adentro.',
  ],
  'w2-l04-def-v1-1': [
    'Los Tejedores de Forja mantuvieron en pie la columna blindada.',
    'Consejo: coloca una Trampa de Gravedad en la curva con Torretas Riel arriba e inténtalo de nuevo.',
  ],
  'w2-l05-open-v1-1': [
    'Batalla Final: el Guardián de Hierro emerge desde el Núcleo del Horno.',
    'Blindado con acero volcánico y respaldado por Tejedores de Forja.',
  ],
  'w2-l05-open-v1-2': [
    'Combina Trampas de Gravedad, Torretas Riel y Agujas Tesla alrededor del anillo de lava.',
    'Sella los cinco Sellos del Mundo 2 y derrota al Guardián de Hierro.',
  ],
  'w2-l05-vic-v1-1': [
    '¡El Guardián de Hierro cayó y el Núcleo del Horno se enfría!',
    'Un pilar de luz del Ancla sella la última grieta volcánica de la Fundición Hundida.',
  ],
  'w2-l05-vic-v1-2': [
    '¡Dominaste todos los dígrafos y combinaciones del Mundo 2!',
    'Mundo 2: La Fundición Hundida completado.',
  ],
  'w2-l05-def-v1-1': [
    'El Guardián de Hierro logró abrirse paso por el anillo del horno.',
    'Consejo: rompe su armadura con una Torreta Riel y retenlo con una Trampa de Gravedad.',
  ],
  'w3-l01-open-v1-1': [
    'Bienvenido al Mundo 3: Las Agujas de Plata.',
    'Espectros de Vendaval avanzan con ráfagas súbitas de viento por el sendero de montaña.',
  ],
  'w3-l01-open-v1-2': [
    'Busca la e muda en la Forja de Runas.',
    'Domina las vocales largas con e muda ("a_e" e "i_e") para sellar la Terraza del Alba.',
  ],
  'w3-l01-vic-v1-1': [
    '¡Terraza del Alba asegurada! Tu diseño libre frenó cada ráfaga de los Espectros de Vendaval.',
    'Sellos de vocal larga "a_e" e "i_e" completados.',
  ],
  'w3-l01-vic-v1-2': [
    'Los puentes superiores de las Agujas de Plata brillan frente a ti.',
    '¡Mundo 3 · Nivel 1 completado!',
  ],
  'w3-l01-def-v1-1': [
    'Los Espectros de Vendaval cruzaron la curva exterior con su impulso de viento.',
    'Consejo: agrupa un Tótem de Escarcha y una Trampa de Gravedad en la curva central.',
  ],
  'w3-l02-open-v1-1': [
    'Paso de la Atalaya de Piedra. Domina la o larga con e muda ("o_e") para sellar el paso.',
  ],
  'w3-l02-vic-v1-1': [
    'El Paso de la Atalaya de Piedra está sellado. Dominaste la o larga ("o_e").',
  ],
  'w3-l02-def-v1-1': [
    'Las criaturas del rift cruzaron el paso. Reagrúpate e inténtalo de nuevo.',
  ],
  'w3-l03-open-v1-1': [
    'Puente del Alcance Celeste. Domina la u larga ("u_e") y la e larga ("e_e") con e muda para cruzar las agujas.',
  ],
  'w3-l03-vic-v1-1': [
    'El Puente del Alcance Celeste está sellado. Dominaste la u larga y la e larga.',
  ],
  'w3-l03-def-v1-1': [
    'Las criaturas del rift tomaron el puente. Reagrúpate e inténtalo de nuevo.',
  ],
  'w3-l04-open-v1-1': [
    'Desfiladero Velo de Bruma. Domina las terminaciones (ng, nk, tch) y las letras dobles para defender el paso.',
  ],
  'w3-l04-vic-v1-1': [
    'El Desfiladero Velo de Bruma está sellado. Dominaste las terminaciones del desfiladero.',
  ],
  'w3-l04-def-v1-1': [
    'Las criaturas del rift inundaron el desfiladero. Reagrúpate e inténtalo de nuevo.',
  ],
  'w3-l05-open-v1-1': [
    'La Corona de Plata. Domina la c y la g suaves, las combinaciones de tres letras y las vocales largas para defender la cima.',
  ],
  'w3-l05-vic-v1-1': [
    'La Corona de Plata está sellada. La cima es tuya.',
  ],
  'w3-l05-def-v1-1': [
    'Las criaturas del rift invadieron la cima. Reagrúpate e inténtalo de nuevo.',
  ],
  'w3-l06-open-v1-1': [
    'La Fortaleza de la Aguja Tormentosa. Lee cada palabra con e muda para defender la fortaleza.',
  ],
  'w3-l06-vic-v1-1': [
    'La Fortaleza de la Aguja Tormentosa está sellada. Las Agujas de Plata son tuyas.',
  ],
  'w3-l06-def-v1-1': [
    'Las criaturas del rift asaltaron la fortaleza. Reagrúpate e inténtalo de nuevo.',
  ],
  'w4-l01-open-v1-1': [
    'La Costa de Vidrio Salado. Lee cada equipo de vocales de e larga y a larga para defender el faro.',
  ],
  'w4-l01-vic-v1-1': [
    'La Costa de Vidrio Salado está sellada. La Costa Ahogada te espera.',
  ],
  'w4-l01-def-v1-1': [
    'Las criaturas del rift tomaron la costa. Reagrúpate e inténtalo de nuevo.',
  ],
  'bt-open-v1-1': [
    'Bienvenido al Entrenamiento Básico de Corredores. Veamos qué habilidades ya dominas.',
    'Muestra lo que sabes para abrir tu nivel inicial ideal en el mapa.',
  ],
  'bt-open-v1-2': [
    'Coloca defensores libremente en el pasto o sobre el camino, y lee palabras en la Forja.',
    'Cada nivel de habilidad que superes otorga +75 cristales y abre la siguiente etapa.',
  ],
  'bt-vic-v1-1': [
    '¡Entrenamiento Básico completado! Tu perfil de lectura quedó guardado.',
    'Revisa tu Reporte de Ubicación para entrar directo a tu nivel inicial recomendado.',
  ],
  'bt-def-v1-1': [
    'Buena práctica en el campo de entrenamiento. Cada palabra leída cuenta para tu ubicación.',
    'Revisa tu Reporte de Ubicación para ver qué nivel se abrió para ti.',
  ],
};

export function getCutsceneSpanishCaption(beatId: string, captionIndex: number): string | null {
  const lines = SPANISH_CUTSCENE_CAPTIONS[beatId];
  if (!lines || lines.length === 0) return null;
  return lines[Math.min(captionIndex, lines.length - 1)] || lines[0] || null;
}
