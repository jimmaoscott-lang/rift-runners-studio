// S-228 (Claude, Dec 13, 2026): every cutscene's words. Source: tools/cutscenes/scripts_source.py in the director's repo.
// Do not edit the text here. The Studio keeps the pictures: each beat takes the picture of the beat at the same place in
// the level's own cutscene in level1.ts (the last picture if there are more beats than pictures).
// A level with no victory beats (the four boss levels) skips its victory cutscene: the animated scene comes later.
import type { CutsceneId, CutsceneScript, LevelConfig } from './level1';

export interface ScriptBeat {
  id: string;
  motion: 'zoom' | 'pan' | 'lift';
  accent: 'violet' | 'cyan' | 'crimson';
  durationMs: number;
  voiceStyle: string | null;
  voiceText: string;
  captions: string[];
  es: string[];
}
export interface LevelScript {
  opening: ScriptBeat[];
  victory: ScriptBeat[];
  defeat: ScriptBeat[];
}

export const CUTSCENE_SCRIPTS: Record<string, LevelScript> = {
  "w1-l1": {
    opening: [
      {
        id: "l01-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 9500,
        voiceStyle: null,
        voiceText: "Runner, we have a breach at Thornwood Edge. Rift Wisps and Thornbacks are pouring down the trail toward our Anchor. Read words in the Rune Forge to power our crystals.",
        captions: ["Breach at Thornwood Edge. Rift Wisps and Thornbacks are pushing down the trail.", "Read words in the Rune Forge to charge our crystals."],
        es: ["Brecha en el Borde Espinoso. Los Espectros y Espinosos avanzan por el sendero.", "Lee palabras en la Forja de Runas para cargar nuestros cristales."],
      },
      {
        id: "l01-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 11000,
        voiceStyle: null,
        voiceText: "You have four defenses ready to deploy. Place Archer Towers and Frost Totems on any open ground beside the trail. Drop Spike Pits and Stone Golems anywhere along the dirt path to hold the line.",
        captions: ["Four defenses ready: place Archer Towers and Frost Totems on any open ground beside the trail.", "Drop Spike Pits and Stone Golems anywhere along the dirt path to hold the line."],
        es: ["Cuatro defensas listas: coloca Torres de Arqueros y Tótems de Escarcha en cualquier terreno abierto junto al camino.", "Pon Fosos de Púas y Gólems de Piedra en cualquier parte del camino para detener la oleada."],
      },
      {
        id: "l01-open-v2-3",
        motion: "lift",
        accent: "cyan",
        durationMs: 10500,
        voiceStyle: null,
        voiceText: "Fill both Rift Locks on the left with clean short a and short i reads to unlock the final wave. When your top bar powers charge, fire Rally, Meteor, or Freeze. Ready, Runner? Let us hold the edge.",
        captions: ["Fill both Rift Locks on the left with clean short a and short i reads.", "Fire Rally, Meteor, and Freeze on the top bar when charged. Ready, Runner?"],
        es: ["Llena los dos Sellos de Grieta a la izquierda con lecturas claras de \"a\" e \"i\" cortas.", "Activa Impulso, Meteoro y Congelar en la barra superior cuando estén cargados. ¿Listo?"],
      },
    ],
    victory: [
      {
        id: "l01-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "First rift sealed. Solid work, Runner. Holding this border unlocked heavy firepower for your armory: the Ember Cannon is now yours, and the road to Bramble Crossing is open.",
        captions: ["First rift sealed! Solid work, Runner.", "Unlocked: Ember Cannon added to your armory. Bramble Crossing is open."],
        es: ["¡Primera grieta sellada! Gran trabajo, Corredor.", "Desbloqueado: Cañón de Brasas añadido a tu arsenal. El Cruce Espinoso está abierto."],
      },
      {
        id: "l01-vic-v2-2",
        motion: "zoom",
        accent: "crimson",
        durationMs: 9500,
        voiceStyle: null,
        voiceText: "Those were only scouts at the treeline. Something much larger is waking up deeper in the woods. Catch your breath. We push into Bramble Crossing next.",
        captions: ["Those were only scouts. Something bigger is waking deeper in the woods.", "Level Clear. Bramble Crossing awaits."],
        es: ["Esos eran solo exploradores. Algo más grande despierta en lo profundo del bosque.", "Nivel completado. El Cruce Espinoso te espera."],
      },
    ],
    defeat: [
      {
        id: "l01-def-v3-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Anchor took too many hits, and the rift pushed through. Shake it off, Runner. Each word you read made you stronger. Let us reset the line and try again.",
        captions: ["The Anchor took too many hits, and the rift pushed through. Shake it off, Runner.", "Each word you read made you stronger. Let us reset the line and try again."],
        es: ["El Ancla recibió demasiados golpes y la grieta logró pasar. Ánimo, Corredor.", "Cada palabra que leíste te hizo más fuerte. Reorganicemos la defensa e inténtalo de nuevo."],
      },
    ],
  },
  "w1-l2": {
    opening: [
      {
        id: "l02-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10500,
        voiceStyle: null,
        voiceText: "Welcome to Bramble Crossing, Runner. A fresh rift tore open above the ravine, and tough Bramble Stalkers are charging straight for our timber bridge.",
        captions: ["Bramble Crossing is under attack. Tough Bramble Stalkers are charging the bridge.", "Hold the gorge before they cross into our Anchor camp."],
        es: ["El Cruce Espinoso está bajo ataque. Los Acechadores cargan hacia el puente.", "Defiende el desfiladero antes de que crucen hacia nuestro campamento."],
      },
      {
        id: "l02-open-v1-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 11000,
        voiceStyle: null,
        voiceText: "Your new Ember Cannon is live on the build bar. Place it near the bridge choke to blast packed waves with splash fire. Fill the short o and short u Rift Locks to unlock the final push.",
        captions: ["Ember Cannon unlocked: place it by the bridge to blast packed waves with splash fire.", "Fill the short o and short u Rift Locks to unlock the Final Wave."],
        es: ["Cañón de Brasas desbloqueado: colócalo junto al puente para frenar grupos con fuego.", "Llena los Sellos de \"o\" y \"u\" cortas para desbloquear la Oleada Final."],
      },
    ],
    victory: [
      {
        id: "l02-vic-v1-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "Bramble Crossing is secure! Your Ember Cannons and clean short o and short u reads shattered the breach before the Stalkers could take the bridge.",
        captions: ["Bramble Crossing is secure! The bridge and Anchor held strong.", "Clean short o and short u reads sealed the gorge rift."],
        es: ["¡El Cruce Espinoso está a salvo! El puente y el Ancla resistieron firmes.", "Tus lecturas limpias de \"o\" y \"u\" cortas sellaron la grieta del cañón."],
      },
      {
        id: "l02-vic-v1-2",
        motion: "zoom",
        accent: "crimson",
        durationMs: 9500,
        voiceStyle: null,
        voiceText: "Look past the treeline. Ancient stone ruins are glowing through the mist, and the Thornking knows we are coming. Rest up, Runner. Hollow Bridge is next.",
        captions: ["Ancient ruins glow beyond the mist. The Thornking knows we are coming.", "Level 2 Clear. Road to Hollow Bridge unlocked."],
        es: ["Ruinas antiguas brillan tras la niebla. El Rey Espina sabe que avanzamos.", "Nivel 2 completado. Camino al Puente Hueco desbloqueado."],
      },
    ],
    defeat: [
      {
        id: "l02-def-v3-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Stalkers broke across the bridge and cracked our Anchor. Keep your head up, Runner. Frost barely slows them. Build Ember Cannons and Archer Towers near a bend, and try again.",
        captions: ["The Stalkers broke across the bridge and cracked our Anchor. Keep your head up, Runner.", "Frost barely slows them. Build Ember Cannons and Archer Towers near a bend, and try again."],
        es: ["Los Acechadores cruzaron el puente y dañaron el Ancla. Ánimo, Corredor.", "El hielo casi no los frena. Construye Cañones de Brasas y Torres de Arqueros junto a una curva e inténtalo de nuevo."],
      },
    ],
  },
  "w1-l3": {
    opening: [
      {
        id: "l03-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Steady, focused veteran guardian warning a teen recruit.",
        voiceText: "We reached Hollow Bridge, Runner. Fast Rift Bats are pouring straight out of the gorge, and they fly clean over floor spikes and Stone Golems.",
        captions: [],
        es: ["Murciélagos de la Grieta salen volando del desfiladero.", "Vuelan directo por encima de los Fosos de Púas y los Gólems de Piedra."],
      },
      {
        id: "l03-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Archer Towers shoot the bats down, so line the bridge with them. Frost Totems cannot hit fliers, so keep them for the ground. Watch short e and short i closely in the Forge to seal this crossing.",
        captions: ["Archer Towers shoot the bats down, so line the bridge with them. Frost Totems cannot hit fliers, so keep them for the ground.", "Watch short e and short i closely in the Forge to seal this crossing."],
        es: ["Las Torres de Arqueros derriban a los murciélagos. Los Tótems de Escarcha no alcanzan a los voladores.", "Fíjate bien en la \"e\" y la \"i\" cortas en la Forja para sellar este cruce."],
      },
    ],
    victory: [
      {
        id: "l03-vic-v1-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 9500,
        voiceStyle: "Warm, proud veteran guardian celebrating a clean win.",
        voiceText: "Hollow Bridge is clear! Your sharp short e and short i reads kept the skies locked down across the whole gorge.",
        captions: [],
        es: ["¡El Puente Hueco está despejado! Los cielos sobre el cañón están seguros.", "Tus lecturas precisas de \"e\" e \"i\" cortas mantuvieron la línea."],
      },
      {
        id: "l03-vic-v1-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 9500,
        voiceStyle: "Low, steady, adventurous mentor setting up the next mission.",
        voiceText: "Just past the stone arch lie the Sunless Ruins. Every short vowel lock is firing at once down there, and strange crystal creatures are splitting apart in the courtyard.",
        captions: [],
        es: ["Adelante están las Ruinas Sin Sol, donde se combinan las cinco vocales cortas.", "Prepárate para los Divisores de Cristal en el patio."],
      },
    ],
    defeat: [
      {
        id: "l03-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Rift Bats slipped past our line and hit the Anchor. Shake it off, Runner. Frost Totems cannot hit fliers. Build two or three Archer Towers near the bridge, and try again.",
        captions: ["The Rift Bats slipped past our line and hit the Anchor. Shake it off, Runner.", "Frost Totems cannot hit fliers. Build two or three Archer Towers near the bridge, and try again."],
        es: ["Los murciélagos de la Grieta pasaron nuestra línea y golpearon el Ancla. Ánimo, Corredor.", "Los Tótems de Escarcha no alcanzan a los voladores. Construye dos o tres Torres de Arqueros junto al puente e inténtalo de nuevo."],
      },
    ],
  },
  "w1-l4": {
    opening: [
      {
        id: "l04-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, focused veteran guardian briefing a teen recruit.",
        voiceText: "We are deep inside the Sunless Ruins now. Heavy Rift Splitters are marching out of the temple gate, and each one bursts into two fast Rift Wisps when it shatters.",
        captions: [],
        es: ["Los Divisores de Grieta marchan desde el portal del templo.", "Cada Divisor se parte en dos Espectros al ser derrotado."],
      },
      {
        id: "l04-open-v1-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10500,
        voiceStyle: "Encouraging, steady, plain-spoken guardian.",
        voiceText: "Keep Ember Cannons and Spike Pits behind your front line to wipe out the split wisps fast. All five short vowels are live in the Forge now. Fill every lock to break through to the Thornking.",
        captions: [],
        es: ["Los Cañones de Brasas y Fosos de Púas eliminan rápido a los espectros divididos.", "Las cinco vocales cortas están activas en la Forja de Runas."],
      },
    ],
    victory: [
      {
        id: "l04-vic-v1-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 9500,
        voiceStyle: "Warm, proud veteran guardian.",
        voiceText: "All five short vowels locked down, and the Sunless Ruins are ours! Every single Splitter wave shattered before reaching the Anchor.",
        captions: [],
        es: ["¡Las cinco vocales cortas dominadas! Las Ruinas Sin Sol están libres.", "Solo queda una barrera más en el Bosque Espinoso."],
      },
      {
        id: "l04-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Beyond the ruins lies the Thornking's Heart. Ironbark Brutes guard the root causeway, and the Thornking himself is waking. You earned the Tesla Spire for this fight. Ready your best towers, Runner. This is the last stand of World One.",
        captions: ["Beyond the ruins lies the Thornking's Heart. Ironbark Brutes guard the root causeway, and the Thornking himself is waking.", "You earned the Tesla Spire for this fight. Ready your best towers, Runner. This is the last stand of World One."],
        es: ["Más allá de las ruinas está el Corazón del Rey Espina. Los Brutos de Corteza vigilan el puente de raíces y el Rey Espina despierta.", "Ganaste la Aguja Tesla para esta batalla. Prepara tus mejores torres, Corredor. Es la última batalla del Mundo 1."],
      },
    ],
    defeat: [
      {
        id: "l04-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "Those split wisps slipped past the courtyard and hit the Anchor. Keep your chin up, Runner. Put Ember Cannons where the road bends and back them with Spike Pits. Try again.",
        captions: ["Those split wisps slipped past the courtyard and hit the Anchor. Keep your chin up, Runner.", "Put Ember Cannons where the road bends and back them with Spike Pits. Try again."],
        es: ["Los espectros divididos pasaron el patio y golpearon el Ancla. Ánimo, Corredor.", "Pon Cañones de Brasas donde el camino se curva y apóyalos con Fosos de Púas. Inténtalo de nuevo."],
      },
    ],
  },
  "w1-l5": {
    opening: [
      {
        id: "l05-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10500,
        voiceStyle: "Resolute, epic, grounded veteran guardian before a final boss fight.",
        voiceText: "This is the heart of the Thornwood, Runner. Massive Ironbark Brutes are marching down the root bridge, and the Thornking himself is stepping through the crown portal.",
        captions: [],
        es: ["Bienvenido al Corazón del Rey Espina, la batalla final del Mundo 1.", "Los Brutos de Corteza y el Rey Espina marchan hacia la ciudadela."],
      },
      {
        id: "l05-open-v1-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10500,
        voiceStyle: "Steadfast, inspiring guardian rallying a teen hero.",
        voiceText: "We built our first arc-tech weapon for this fight: the Tesla Spire. Chain lightning across the swarms or push it to Overcharge Beam to melt the Thornking. Lock all five short vowels and seal World One for good.",
        captions: [],
        es: ["Nueva arma desbloqueada: la Aguja Tesla lanza rayos en cadena por tierra y aire.", "Sella las cinco vocales cortas y derrota al Rey Espina para cerrar el Mundo 1."],
      },
    ],
    victory: [
    ],
    defeat: [
      {
        id: "l05-def-v1-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 9500,
        voiceStyle: "Steady, encouraging guardian after a tough boss attempt.",
        voiceText: "The Thornking pushed through the citadel gate. Do not back down, Runner. Slow the Brutes on the root causeway with Frost Totems and hammer them with Sharpshooter and Inferno upgrades.",
        captions: [],
        es: ["El Rey Espina atravesó la puerta de la ciudadela.", "Frena a los Brutos en el puente de raíces y usa especialidades de Nivel 3."],
      },
    ],
  },
  "w2-l1": {
    opening: [
      {
        id: "w2-l01-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "Welcome to the Sunken Foundry, Runner. A new breach just split the obsidian cliffs above Ashgate Outpost, and fast Cinder Imps are sprinting down the stone road in tight packs.",
        captions: ["Breach at Ashgate Outpost, the border of World 2: The Sunken Foundry.", "Fast Cinder Imps are sprinting down the ash road in tight packs."],
        es: ["Brecha en el Puesto Puerta Ceniza, frontera del Mundo 2: La Fundición Hundida.", "Rápidos Diablillos de Ceniza corren en grupos cerrados por el camino volcánico."],
      },
      {
        id: "w2-l01-open-v1-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 11000,
        voiceStyle: null,
        voiceText: "Cinder Imps shrug off half of frost slows, so bring your full World One roster: chain lightning with Tesla Spires and blast clusters with Ember Cannons. Lock sh and ch digraphs in the Forge to seal the gate.",
        captions: ["Cinder Imps resist half of slows. Use Tesla Spires and Ember Cannons against packs.", "Fill the sh and ch Rift Locks in the Forge to unlock the Final Wave."],
        es: ["Los Diablillos resisten la mitad del frío. Usa Agujas Tesla y Cañones de Brasas contra grupos.", "Llena los Sellos de \"sh\" y \"ch\" en la Forja para abrir la Oleada Final."],
      },
    ],
    victory: [
      {
        id: "w2-l01-vic-v1-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "Ashgate Outpost is ours, Runner! Your clean sh and ch reads locked the fissure down before the Cinder Imps could torch the Anchor.",
        captions: ["Ashgate Outpost is secure! The Cinder Imp breach is sealed.", "Clean sh and ch digraph reads held the foundry border."],
        es: ["¡El Puesto Puerta Ceniza está seguro! La brecha de Diablillos quedó sellada.", "Tus lecturas limpias de \"sh\" y \"ch\" defendieron la frontera de la fundición."],
      },
      {
        id: "w2-l01-vic-v1-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "Look past the iron arch. The smelters deeper in the gorge are roaring, and armored Shieldbearers are marching across Smelter Causeway. Our engineers are finishing the Rail Turret for what comes next.",
        captions: ["Deeper inside the Sunken Foundry, armored Shieldbearers guard Smelter Causeway.", "Next stage ahead: Smelter Causeway (Rail Turret unlock)."],
        es: ["En lo profundo de la Fundición Hundida, Portadores de Escudo protegen la Calzada.", "Siguiente etapa: Calzada del Crisol (desbloqueo de Torreta Riel)."],
      },
    ],
    defeat: [
      {
        id: "w2-l01-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Cinder Imps rushed past our line and cracked the Anchor. Shake it off, Runner. Frost only slows them a little. Use Archer Towers and Tesla Spires, and add Spike Pits along the bends.",
        captions: ["The Cinder Imps rushed past our line and cracked the Anchor. Shake it off, Runner.", "Frost only slows them a little. Use Archer Towers and Tesla Spires, and add Spike Pits along the bends."],
        es: ["Los Diablillos de Ceniza pasaron la línea y dañaron el Ancla. Ánimo, Corredor.", "El hielo solo los frena un poco. Usa Torres de Arqueros y Agujas Tesla, y añade Fosos de Púas en las curvas."],
      },
    ],
  },
  "w2-l2": {
    opening: [
      {
        id: "w2-l02-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "Welcome to Smelter Causeway, Runner. Heavily armored Shieldbearers are marching across the iron viaduct, and their forged shields block almost half of normal damage.",
        captions: ["Armored Shieldbearers are marching across Smelter Causeway.", "Their forged iron shields block nearly half of standard tower hits."],
        es: ["Portadores de Escudo blindados marchan por el viaducto de la Calzada del Crisol.", "Sus escudos de hierro reducen casi la mitad del daño normal."],
      },
      {
        id: "w2-l02-open-v1-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 11000,
        voiceStyle: null,
        voiceText: "Our foundry engineers finished the Rail Turret just in time. Its electromagnetic rounds punch straight through heavy armor. Use the Loadout button below to pick your six active defenders, and lock t h, w h, and c k in the Forge.",
        captions: ["New tower unlocked: Rail Turret pierces heavy enemy armor on ground and air.", "Use the Loadout picker below to customize 6 active towers, and seal th, wh, and -ck."],
        es: ["Nueva torre lista: la Torreta Riel atraviesa armaduras pesadas por tierra y aire.", "Usa el botón Loadout para elegir tus 6 defensores y sella los dígrafos \"th\", \"wh\" y \"-ck\"."],
      },
    ],
    victory: [
      {
        id: "w2-l02-vic-v1-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "Smelter Causeway is clear! Your Rail Turrets punched straight through the Shieldbearer column, and your clean t h, w h, and c k reads locked the viaduct breach down tight.",
        captions: ["Smelter Causeway is clear! The armored Shieldbearer column is broken.", "Your sharp th, wh, and -ck reads sealed the viaduct Rift."],
        es: ["¡Calzada del Crisol despejada! Las Torretas Riel destrozaron la columna blindada.", "Tus lecturas limpias de \"th\", \"wh\" y \"-ck\" sellaron la grieta del viaducto."],
      },
      {
        id: "w2-l02-vic-v1-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "Look past the smokestacks ahead. The high iron bridges of Ironrift Crossing are swarming with armored flying Shriekers. Keep those Rail Turrets and Tesla Spires tuned up for the skies.",
        captions: ["Ahead rise the high foundry bridges of Ironrift Crossing.", "Next stage ahead: Ironrift Crossing (armored Rift Shriekers + L and R blends)."],
        es: ["Más allá del humo se alzan las torres del Cruce de Hierro.", "Próxima etapa: Cruce de Hierro con Chilladores voladores blindados."],
      },
    ],
    defeat: [
      {
        id: "w2-l02-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Shieldbearers shrugged off our light fire and pushed through to the Anchor. Shake it off, Runner. Place a Rail Turret by a bend to punch through their shields, then upgrade it to Piercing Rail or Shatter Coil.",
        captions: ["The Shieldbearers shrugged off our light fire and pushed through to the Anchor. Shake it off, Runner.", "Place a Rail Turret by a bend to punch through their shields, then upgrade it to Piercing Rail or Shatter Coil."],
        es: ["Los Portadores de Escudo resistieron el fuego ligero y llegaron al Ancla. Ánimo, Corredor.", "Coloca una Torreta Riel junto a una curva para perforar sus escudos y mejórala a Riel Perforador o Bobina Rompeescudos."],
      },
    ],
  },
  "w2-l3": {
    opening: [
      {
        id: "w2-l03-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 7400,
        voiceStyle: "Focused, urgent, grounded veteran guardian warning a teenage recruit about armored airborne enemies.",
        voiceText: "Eyes up, Runner! Armored Rift Shriekers are diving straight across Ironrift Crossing. They fly right over Spike Pits and Stone Golems, and their steel plates shrug off light arrows.",
        captions: ["Armored Rift Shriekers dive straight across Ironrift Crossing.", "They fly over ground traps and deflect light arrows with steel plates."],
        es: ["Chilladores de Grieta blindados descienden desde el cielo sobre el Cruce de Hierro.", "Vuelan sobre los Fosos de Púas y Gólems, y sus placas de acero bloquean flechas ligeras."],
      },
      {
        id: "w2-l03-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Rail Turrets and Tesla Spires can hit fliers, so build them close to the road. Archer Towers help too. Read clean b l, c l, f r, and g r blends in the Rune Forge to unlock the Final Wave.",
        captions: ["Rail Turrets and Tesla Spires can hit fliers, so build them close to the road. Archer Towers help too.", "Read clean bl, cl, fr, and gr blends in the Rune Forge to unlock the Final Wave."],
        es: ["Las Torretas Riel y las Agujas Tesla alcanzan a los voladores. Constrúyelas cerca del camino.", "Sella los Sellos \"bl\", \"cl\", \"fr\" y \"gr\" en la Forja para abrir la Oleada Final."],
      },
    ],
    victory: [
      {
        id: "w2-l03-vic-v1-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 7200,
        voiceStyle: "Warm, proud, grounded mentor celebrating a clean anti-air victory.",
        voiceText: "Ironrift Crossing is clear! The armored Shrieker flock broke apart over the gorge, and your steady blend reads kept our air grid locked tight.",
        captions: ["Ironrift Crossing is clear! The armored Shriekers broke above the gorge.", "Your clean bl, cl, fr, and gr reads kept the anti-air grid locked."],
        es: ["¡Cruce de Hierro asegurado! Los Chilladores blindados huyeron sobre el abismo.", "Tus lecturas limpias de \"bl\", \"cl\", \"fr\" y \"gr\" mantuvieron firme la defensa aérea."],
      },
      {
        id: "w2-l03-vic-v1-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 7000,
        voiceStyle: "Calm, resolute veteran looking across the bridge toward the fortress ahead.",
        voiceText: "Ahead stands Crucible Bastion, the last fortified gate before the Furnace Core. Catch your breath, Runner. The foundry is throwing everything it has left at us.",
        captions: ["Ahead burns Crucible Bastion, the final barrier before the Furnace Core.", "Level 3 cleared. Crucible Bastion lies ahead."],
        es: ["Más allá del puente arde el Bastión del Crisol, última barrera antes del núcleo.", "Nivel 3 completado. Próxima etapa: Bastión del Crisol."],
      },
    ],
    defeat: [
      {
        id: "w2-l03-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The armored Shriekers slipped past the skybridge and struck the Anchor. Shake it off, Runner. Frost Totems cannot hit fliers. Put Rail Turrets and Tesla Spires near the road, and add an Archer Tower or two.",
        captions: ["The armored Shriekers slipped past the skybridge and struck the Anchor. Shake it off, Runner.", "Frost Totems cannot hit fliers. Put Rail Turrets and Tesla Spires near the road, and add an Archer Tower or two."],
        es: ["Los Chilladores blindados cruzaron el puente aéreo y golpearon el Ancla. Ánimo, Corredor.", "Los Tótems de Escarcha no alcanzan a los voladores. Pon Torretas Riel y Agujas Tesla cerca del camino y añade una o dos Torres de Arqueros."],
      },
    ],
  },
  "w2-l4": {
    opening: [
      {
        id: "w2-l04-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Crucible Bastion guards the gate to the Furnace Core. Forge Weavers heal the iron column and wrap their allies in shields. Take the Weavers out first. Rail Turrets are the best tool for the job.",
        captions: ["Crucible Bastion guards the gate to the Furnace Core. Forge Weavers heal the iron column and wrap their allies in shields.", "Take the Weavers out first. Rail Turrets are the best tool for the job."],
        es: ["El Bastión del Crisol protege la entrada al Núcleo del Horno. Los Tejedores de Forja curan la columna de hierro y protegen a sus aliados con escudos.", "Elimina primero a los Tejedores. Las Torretas Riel son lo mejor para eso."],
      },
      {
        id: "w2-l04-open-v1-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 11000,
        voiceStyle: null,
        voiceText: "Our engineers unlocked the Gravity Snare. Drop it on the trail to drag both flyers and armored foes into range, and read every sp, st, nd, and mp blend cleanly to crack their line.",
        captions: ["New trap unlocked: Gravity Snare pulls ground and flying foes backward on the trail.", "Fill the sp, st, nd, and mp Rift Locks to open the Final Wave."],
        es: ["Nueva trampa desbloqueada: la Trampa de Gravedad jala hacia atrás a enemigos terrestres y voladores.", "Llena los Sellos \"sp\", \"st\", \"nd\" y \"mp\" en la Forja para abrir la Oleada Final."],
      },
    ],
    victory: [
      {
        id: "w2-l04-vic-v1-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 9500,
        voiceStyle: null,
        voiceText: "Every Forge Weaver fell, and the Gravity Snares pinned the bastion garrison in its tracks. Your starting and ending blends stayed crisp under pressure.",
        captions: ["Crucible Bastion secured! Every Forge Weaver fell.", "Your clean sp, st, nd, and mp blend reads broke the bastion line."],
        es: ["¡Bastión del Crisol asegurado! Todos los Tejedores de Forja cayeron.", "Tus lecturas limpias de \"sp\", \"st\", \"nd\" y \"mp\" quebraron la línea del bastión."],
      },
      {
        id: "w2-l04-vic-v1-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "The heavy gates stand open to the Furnace Core. Deep inside waits the Iron Warden. Bring your strongest loadout and get ready to seal the Sunken Foundry for good.",
        captions: ["The heavy gates stand open to the Furnace Core.", "World 2 Boss Finale unlocked: The Iron Warden awaits."],
        es: ["Las grandes puertas se abren hacia el Núcleo del Horno.", "Final del Mundo 2 desbloqueado: el Guardián de Hierro te espera adentro."],
      },
    ],
    defeat: [
      {
        id: "w2-l04-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Forge Weavers kept the armored column standing too long. Shake it off, Runner. Take out the Weavers first with Rail Turrets, and place a Gravity Snare at a bend to hold the column in range.",
        captions: ["The Forge Weavers kept the armored column standing too long. Shake it off, Runner.", "Take out the Weavers first with Rail Turrets, and place a Gravity Snare at a bend to hold the column in range."],
        es: ["Los Tejedores de Forja mantuvieron en pie la columna blindada demasiado tiempo. Ánimo, Corredor.", "Elimina primero a los Tejedores con Torretas Riel y coloca una Trampa de Gravedad en una curva para retener la columna."],
      },
    ],
  },
  "w2-l5": {
    opening: [
      {
        id: "w2-l05-open-v1-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: null,
        voiceText: "We have reached the heart of the Sunken Foundry. Out of the magma rift rises the Iron Warden, armored in furnace steel and backed by Forge Weavers.",
        captions: ["Boss Finale: The Iron Warden rises from the Furnace Core.", "Armored in furnace steel and backed by Forge Weavers."],
        es: ["Batalla Final: el Guardián de Hierro emerge desde el Núcleo del Horno.", "Blindado con acero volcánico y respaldado por Tejedores de Forja."],
      },
      {
        id: "w2-l05-open-v1-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 11000,
        voiceStyle: null,
        voiceText: "Combine Gravity Snares, Rail Turrets, and Tesla Spires around the furnace ring. Seal all five digraph and blend locks, shatter the Iron Warden, and close this foundry rift forever.",
        captions: ["Combine Gravity Snares, Rail Turrets, and Tesla Spires around the molten ring.", "Seal all five World 2 locks and defeat the Iron Warden."],
        es: ["Combina Trampas de Gravedad, Torretas Riel y Agujas Tesla alrededor del anillo de lava.", "Sella los cinco Sellos del Mundo 2 y derrota al Guardián de Hierro."],
      },
    ],
    victory: [
    ],
    defeat: [
      {
        id: "w2-l05-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Iron Warden takes serious firepower to bring down. Shake it off, Runner. Rail Turrets pierce his armor, and fire and frost barely hurt him. Keep fast towers ready for the Cinder Imps he calls.",
        captions: ["The Iron Warden takes serious firepower to bring down. Shake it off, Runner.", "Rail Turrets pierce his armor, and fire and frost barely hurt him. Keep fast towers ready for the Cinder Imps he calls."],
        es: ["El Guardián de Hierro requiere mucha potencia de fuego. Ánimo, Corredor.", "Las Torretas Riel perforan su armadura, y el fuego y el hielo casi no le hacen daño. Ten torres rápidas listas para los Diablillos de Ceniza que llama."],
      },
    ],
  },
  "w3-l1": {
    opening: [
      {
        id: "w3-l01-open-v1-1",
        motion: "zoom",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, inspiring veteran guardian surveying high mountain spires at sunrise.",
        voiceText: "Welcome to the Silver Spires, Runner. High above the clouds, Dawnbreak Terrace is under attack by Gale Wraiths that ride bursts of wind straight down the mountain road.",
        captions: [],
        es: ["Bienvenido al Mundo 3: Las Agujas de Plata.", "Espectros de Vendaval avanzan con ráfagas súbitas de viento por el sendero de montaña."],
      },
      {
        id: "w3-l01-open-v1-2",
        motion: "pan",
        accent: "violet",
        durationMs: 11000,
        voiceStyle: "Encouraging, energetic mentor.",
        voiceText: "Watch for silent e in the Rune Forge. It makes the vowel say its long name. Lock in long a and long i to seal Dawnbreak Terrace.",
        captions: [],
        es: ["Busca la e muda en la Forja de Runas.", "Domina las vocales largas con e muda (\"a_e\" e \"i_e\") para sellar la Terraza del Alba."],
      },
    ],
    victory: [
      {
        id: "w3-l01-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Dawnbreak Terrace is clear! A cold Gale Wraith cannot dash, and your towers broke every wind burst. Your silent e reads locked in long a and long i. Well done, Runner.",
        captions: ["Dawnbreak Terrace is clear! A cold Gale Wraith cannot dash, and your towers broke every wind burst.", "Your silent e reads locked in long a and long i. Well done, Runner."],
        es: ["¡Terraza del Alba asegurada! Un Espectro de Vendaval frío no puede lanzarse, y tus torres frenaron cada ráfaga.", "Tus lecturas con e muda sellaron la \"a\" y la \"i\" largas. Bien hecho, Corredor."],
      },
      {
        id: "w3-l01-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "The mountain road climbs on to Stonewatch Pass. Rest your voice, Runner. Even higher peaks are waiting.",
        captions: ["The mountain road climbs on to Stonewatch Pass. Rest your voice, Runner.", "Even higher peaks are waiting."],
        es: ["El camino de la montaña sigue hacia el Paso de la Atalaya de Piedra. Descansa la voz, Corredor.", "Cumbres aún más altas nos esperan."],
      },
    ],
    defeat: [
      {
        id: "w3-l01-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "Those Gale Wraiths dashed right past our outer bend. Shake it off, Runner. Cold stops their dash. Put a Frost Totem and a Gravity Snare on a bend to shut down their wind bursts.",
        captions: ["Those Gale Wraiths dashed right past our outer bend. Shake it off, Runner.", "Cold stops their dash. Put a Frost Totem and a Gravity Snare on a bend to shut down their wind bursts."],
        es: ["Los Espectros de Vendaval cruzaron la curva exterior con su impulso de viento. Ánimo, Corredor.", "El frío detiene su impulso. Pon un Tótem de Escarcha y una Trampa de Gravedad en una curva para frenar sus ráfagas."],
      },
    ],
  },
  "w3-l2": {
    opening: [
      {
        id: "w3-l02-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Stonewatch Pass, Runner. The road climbs the mountain in tight switchbacks, and Crag Trolls are marching down it. Trolls heal themselves in seconds. Fire and acid stop the healing.",
        captions: ["Stonewatch Pass, Runner. The road climbs the mountain in tight switchbacks, and Crag Trolls are marching down it.", "Trolls heal themselves in seconds. Fire and acid stop the healing."],
        es: ["El Paso de la Atalaya de Piedra, Corredor. El camino sube la montaña en curvas cerradas y los Crag Trolls bajan por él.", "Los Trolls se curan en segundos. El fuego y el ácido detienen la curación."],
      },
      {
        id: "w3-l02-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Acid Sprayer melts armor, so every tower hits the Granite Shellbacks at full power. Build inside the hairpin turns to reach the road twice. Read silent e with long o, and keep long a and long i sharp.",
        captions: ["Your new Acid Sprayer melts armor, so every tower hits the Granite Shellbacks at full power. Build inside the hairpin turns to reach the road twice.", "Read silent e with long o, and keep long a and long i sharp."],
        es: ["Tu nuevo Rociador de Ácido derrite la armadura, así que todas las torres golpean a los Granite Shellbacks con toda su fuerza. Construye dentro de las curvas cerradas para alcanzar el camino dos veces.", "Lee la e muda con la \"o\" larga y mantén afiladas la \"a\" y la \"i\" largas."],
      },
    ],
    victory: [
      {
        id: "w3-l02-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Stonewatch Pass is clear! The trolls could not out-heal your fire and acid. Your long o reads with silent e locked the pass down.",
        captions: ["Stonewatch Pass is clear! The trolls could not out-heal your fire and acid.", "Your long o reads with silent e locked the pass down."],
        es: ["¡Paso de la Atalaya de Piedra asegurado! Los Trolls no lograron curarse más rápido que tu fuego y tu ácido.", "Tus lecturas de la \"o\" larga con e muda sellaron el paso."],
      },
      {
        id: "w3-l02-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Skyreach Bridge is next. Three stone spires are joined by rope bridges high above the clouds. Spire Wyverns fly those bridges, and Rime Hounds race across them in packs. Rest up, Runner.",
        captions: ["Skyreach Bridge is next. Three stone spires are joined by rope bridges high above the clouds.", "Spire Wyverns fly those bridges, and Rime Hounds race across them in packs. Rest up, Runner."],
        es: ["Sigue el Puente del Alcance del Cielo. Tres torres de piedra unidas por puentes de cuerda sobre las nubes.", "Los Spire Wyverns vuelan por esos puentes y los Rime Hounds los cruzan en manadas. Descansa, Corredor."],
      },
    ],
    defeat: [
      {
        id: "w3-l02-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The trolls healed through our fire and reached the Anchor. Shake it off, Runner. Fire and acid stop their healing. Build an Acid Sprayer and an Ember Cannon where the road bends, and try again.",
        captions: ["The trolls healed through our fire and reached the Anchor. Shake it off, Runner.", "Fire and acid stop their healing. Build an Acid Sprayer and an Ember Cannon where the road bends, and try again."],
        es: ["Los Trolls se curaron a pesar de nuestro fuego y llegaron al Ancla. Ánimo, Corredor.", "El fuego y el ácido detienen su curación. Construye un Rociador de Ácido y un Cañón de Brasas donde el camino se curva e inténtalo de nuevo."],
      },
    ],
  },
  "w3-l3": {
    opening: [
      {
        id: "w3-l03-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Skyreach Bridge, Runner. Rope bridges swing between three stone spires above the clouds. Rime Hounds race across in fast packs, and ice cannot slow them. Spire Wyverns fly right over the top.",
        captions: ["Skyreach Bridge, Runner. Rope bridges swing between three stone spires above the clouds.", "Rime Hounds race across in fast packs, and ice cannot slow them. Spire Wyverns fly right over the top."],
        es: ["El Puente del Alcance del Cielo, Corredor. Puentes de cuerda se mecen entre tres torres de piedra sobre las nubes.", "Los Rime Hounds cruzan en manadas rápidas y el hielo no los frena. Los Spire Wyverns vuelan por encima."],
      },
      {
        id: "w3-l03-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Rift Crystal Launcher grows crystals on the hounds and weighs them down. Use Tesla Spires on the packs and Archers on the Wyverns. Read silent e with long u and long e, and keep your other long vowels sharp.",
        captions: ["Your new Rift Crystal Launcher grows crystals on the hounds and weighs them down. Use Tesla Spires on the packs and Archers on the Wyverns.", "Read silent e with long u and long e, and keep your other long vowels sharp."],
        es: ["Tu nuevo Lanzador de Cristales de la Grieta hace crecer cristales sobre los perros y los frena. Usa Agujas Tesla contra las manadas y Arqueros contra los Wyverns.", "Lee la e muda con la \"u\" larga y la \"e\" larga, y mantén afiladas tus otras vocales largas."],
      },
    ],
    victory: [
      {
        id: "w3-l03-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Skyreach Bridge is clear! The hounds could not outrun your crystals, and the Wyverns fell from the sky. Long u and long e are yours, Runner.",
        captions: ["Skyreach Bridge is clear! The hounds could not outrun your crystals, and the Wyverns fell from the sky.", "Long u and long e are yours, Runner."],
        es: ["¡Puente del Alcance del Cielo asegurado! Los perros no escaparon de tus cristales y los Wyverns cayeron del cielo.", "La \"u\" larga y la \"e\" larga son tuyas, Corredor."],
      },
      {
        id: "w3-l03-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Fog is rolling in below us. Mistveil Gorge is next, a narrow road beside a roaring waterfall. Mist Stalkers hide in that fog, and no tower can aim at them without a Lens. Rest up.",
        captions: ["Fog is rolling in below us. Mistveil Gorge is next, a narrow road beside a roaring waterfall.", "Mist Stalkers hide in that fog, and no tower can aim at them without a Lens. Rest up."],
        es: ["La niebla sube desde abajo. Sigue el Desfiladero del Velo de Niebla, un camino estrecho junto a una cascada rugiente.", "Los Mist Stalkers se esconden en esa niebla y ninguna torre puede apuntarles sin una Lente. Descansa."],
      },
    ],
    defeat: [
      {
        id: "w3-l03-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The hounds raced across the bridge and hit the Anchor. Shake it off, Runner. Ice cannot slow them. Use Rift Crystal Launchers and Tesla Spires on the ground, and Archers for the Wyverns.",
        captions: ["The hounds raced across the bridge and hit the Anchor. Shake it off, Runner.", "Ice cannot slow them. Use Rift Crystal Launchers and Tesla Spires on the ground, and Archers for the Wyverns."],
        es: ["Los perros cruzaron el puente corriendo y golpearon el Ancla. Ánimo, Corredor.", "El hielo no los frena. Usa Lanzadores de Cristales y Agujas Tesla en tierra, y Arqueros contra los Wyverns."],
      },
    ],
  },
  "w3-l4": {
    opening: [
      {
        id: "w3-l04-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Mistveil Gorge, Runner. The road winds along the bottom of the gorge, past a roaring waterfall. Mist Stalkers hide in the fog, and Avalanche Rams charge down with thick stone hides.",
        captions: ["Mistveil Gorge, Runner. The road winds along the bottom of the gorge, past a roaring waterfall.", "Mist Stalkers hide in the fog, and Avalanche Rams charge down with thick stone hides."],
        es: ["El Desfiladero del Velo de Niebla, Corredor. El camino serpentea por el fondo, junto a una cascada rugiente.", "Los Mist Stalkers se esconden en la niebla y los Avalanche Rams bajan con pieles de piedra gruesas."],
      },
      {
        id: "w3-l04-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Sentinel Lens shows hidden creatures inside its ring, so every tower can shoot them there. Acid melts a Ram's hide. Read the endings n g, n k, t c h, and the double letters, to seal the gorge.",
        captions: ["Your new Sentinel Lens shows hidden creatures inside its ring, so every tower can shoot them there. Acid melts a Ram's hide.", "Read the endings ng, nk, tch, and the double letters ff, ll and ss to seal the gorge."],
        es: ["Tu nueva Lente Centinela muestra a las criaturas ocultas dentro de su círculo y todas las torres pueden dispararles. El ácido derrite la piel de un Ram.", "Lee las terminaciones \"ng\", \"nk\", \"tch\" y las letras dobles para sellar el desfiladero."],
      },
    ],
    victory: [
      {
        id: "w3-l04-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Mistveil Gorge is clear! You found the hidden Stalkers, and the Rams ran out of road. Every ending is sealed. Nice work, Runner.",
        captions: ["Mistveil Gorge is clear! You found the hidden Stalkers, and the Rams ran out of road.", "Every ending is sealed. Nice work, Runner."],
        es: ["¡Desfiladero asegurado! Encontraste a los Stalkers ocultos y los Rams se quedaron sin camino.", "Todas las terminaciones están selladas. Buen trabajo, Corredor."],
      },
      {
        id: "w3-l04-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "The Silver Crown is next, a fortress of silver towers at the top of the world. Storm Hawks fly in big flocks up there, so bring something that can shoot them out of the sky. Rest up.",
        captions: ["The Silver Crown is next, a fortress of silver towers at the top of the world.", "Storm Hawks fly in big flocks up there, so bring something that can shoot them out of the sky. Rest up."],
        es: ["Sigue la Corona de Plata, una fortaleza de torres plateadas en lo alto del mundo.", "Allí vuelan grandes bandadas de Storm Hawks, así que trae algo que pueda derribarlas del cielo. Descansa."],
      },
    ],
    defeat: [
      {
        id: "w3-l04-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "Something slipped through the mist and hit the Anchor. Shake it off, Runner. Put a Sentinel Lens beside the road so every tower can hit the Stalkers, and melt the Rams' hides with an Acid Sprayer.",
        captions: ["Something slipped through the mist and hit the Anchor. Shake it off, Runner.", "Put a Sentinel Lens beside the road so every tower can hit the Stalkers, and melt the Rams' hides with an Acid Sprayer."],
        es: ["Algo cruzó la niebla y golpeó el Ancla. Ánimo, Corredor.", "Pon una Lente Centinela junto al camino para que todas las torres alcancen a los Stalkers, y derrite la piel de los Rams con un Rociador de Ácido."],
      },
    ],
  },
  "w3-l5": {
    opening: [
      {
        id: "w3-l05-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "The Silver Crown, Runner. A road climbs a fortress of silver towers at the top of the world. Storm Hawks come in big flocks, and Ice Gargoyles are slow stone fliers with thick armor.",
        captions: ["The Silver Crown, Runner. A road climbs a fortress of silver towers at the top of the world.", "Storm Hawks come in big flocks, and Ice Gargoyles are slow stone fliers with thick armor."],
        es: ["La Corona de Plata, Corredor. Un camino sube por una fortaleza de torres plateadas en lo alto del mundo.", "Los Storm Hawks vienen en grandes bandadas y las Ice Gargoyles son voladoras lentas de piedra con armadura gruesa."],
      },
      {
        id: "w3-l05-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Flak Cannon blasts fliers out of the sky and hits a whole flock at once. It cannot hit the ground, so keep your other towers close. Read soft c and soft g, three-letter blends, and long vowels with no silent e.",
        captions: ["Your new Flak Cannon blasts fliers out of the sky and hits a whole flock at once. It cannot hit the ground, so keep your other towers close.", "Read soft c and soft g, three-letter blends, and long vowels with no silent e."],
        es: ["Tu nuevo Cañón Antiaéreo derriba voladores y golpea a toda una bandada a la vez. No alcanza el suelo, así que mantén cerca tus otras torres.", "Lee la \"c\" y la \"g\" suaves, las combinaciones de tres letras y las vocales largas sin e muda."],
      },
    ],
    victory: [
      {
        id: "w3-l05-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "The Silver Crown is clear! Burst after burst of flak brought the Hawks down, and the Gargoyles crumbled. Soft c, soft g, and the long vowels are yours.",
        captions: ["The Silver Crown is clear! Burst after burst of flak brought the Hawks down, and the Gargoyles crumbled.", "Soft c, soft g, and the long vowels are yours."],
        es: ["¡Corona de Plata asegurada! Ráfaga tras ráfaga derribó a los Hawks y las Gargoyles se desmoronaron.", "La \"c\" y la \"g\" suaves y las vocales largas son tuyas."],
      },
      {
        id: "w3-l05-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Storm clouds are gathering over Stormspire Keep, the last fortress of the Silver Spires. Something big is waiting in that storm. Rest up, Runner. We climb at first light.",
        captions: ["Storm clouds are gathering over Stormspire Keep, the last fortress of the Silver Spires.", "Something big is waiting in that storm. Rest up, Runner. We climb at first light."],
        es: ["Nubes de tormenta se juntan sobre la Fortaleza Aguja de Tormenta, la última de las Agujas de Plata.", "Algo grande espera en esa tormenta. Descansa, Corredor. Subiremos al amanecer."],
      },
    ],
    defeat: [
      {
        id: "w3-l05-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The flocks got past our line and hit the Anchor. Shake it off, Runner. Flak Cannons hit fliers only, so build one or two, and keep Archers and Rail Turrets near the road.",
        captions: ["The flocks got past our line and hit the Anchor. Shake it off, Runner.", "Flak Cannons hit fliers only, so build one or two, and keep Archers and Rail Turrets near the road."],
        es: ["Las bandadas pasaron nuestra línea y golpearon el Ancla. Ánimo, Corredor.", "Los Cañones Antiaéreos solo alcanzan a los voladores, así que construye uno o dos y mantén Arqueros y Torretas Riel junto al camino."],
      },
    ],
  },
  "w3-l6": {
    opening: [
      {
        id: "w3-l06-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Serious, steady veteran guardian facing a huge threat, calm under pressure. Clear natural pacing.",
        voiceText: "Stormspire Keep, Runner. A storm tore a breach in the wall, and the Frostfang Wyrm is coming through. It is a frost serpent the size of a bridge. Its breath freezes one tower for a moment, and it calls Frost Witches to shield its allies with ice.",
        captions: ["Stormspire Keep, Runner. A storm tore a breach in the wall, and the Frostfang Wyrm is coming through. It is a frost serpent the size of a bridge.", "Its breath freezes one tower for a moment, and it calls Frost Witches to shield its allies with ice."],
        es: ["Fortaleza Aguja de Tormenta, Corredor. Una tormenta abrió una brecha en el muro y el Frostfang Wyrm viene por ella. Es una serpiente de hielo del tamaño de un puente.", "Su aliento congela una torre por un momento y llama a las Frost Witches para proteger a sus aliados con hielo."],
      },
      {
        id: "w3-l06-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Serious, steady veteran guardian facing a huge threat, calm under pressure. Clear natural pacing.",
        voiceText: "Your new Flamethrower melts a Witch's ice shield at once. Put one near the road and stop the Witches first. Fill every silent e lock, then read the Rift Seal to bring the Final Wave. Hurt the Wyrm enough, and it falls to the ground, where every tower can hit it.",
        captions: ["Your new Flamethrower melts a Witch's ice shield at once. Put one near the road and stop the Witches first.", "Fill every silent e lock, then read the Rift Seal to bring the Final Wave. Hurt the Wyrm enough, and it falls to the ground, where every tower can hit it."],
        es: ["Tu nuevo Lanzallamas derrite al instante el escudo de hielo de una Witch. Pon uno cerca del camino y detén primero a las Witches.", "Llena todos los Sellos de e muda y lee el Sello de la Grieta para traer la Oleada Final. Hiere al Wyrm lo suficiente y caerá al suelo, donde todas las torres pueden golpearlo."],
      },
    ],
    victory: [
    ],
    defeat: [
      {
        id: "w3-l06-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Wyrm broke through the gate and the Anchor fell. Shake it off, Runner. Fire melts the Witches' ice shields, so build a Flamethrower near the road and stop the Witches first.",
        captions: ["The Wyrm broke through the gate and the Anchor fell. Shake it off, Runner.", "Fire melts the Witches' ice shields, so build a Flamethrower near the road and stop the Witches first."],
        es: ["El Wyrm rompió la puerta y el Ancla cayó. Ánimo, Corredor.", "El fuego derrite los escudos de hielo de las Witches, así que construye un Lanzallamas cerca del camino y detén primero a las Witches."],
      },
    ],
  },
  "w4-l1": {
    opening: [
      {
        id: "w4-l01-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Welcome to the Drowned Coast, Runner. Two rifts tore open over the salt flats at Saltglass Shore, and creatures are coming from both sides. Reef Crabs wear shells like stone, and Gull Swarms fly in fast flocks. We must hold the old lighthouse.",
        captions: ["Welcome to the Drowned Coast, Runner. Two rifts tore open over the salt flats at Saltglass Shore, and creatures are coming from both sides.", "Reef Crabs wear shells like stone, and Gull Swarms fly in fast flocks. We must hold the old lighthouse."],
        es: ["Bienvenido a la Costa Hundida, Corredor. Dos grietas se abrieron sobre las salinas de la Orilla de Cristal de Sal y vienen criaturas por ambos lados.", "Los Reef Crabs tienen caparazones de piedra y los Gull Swarms vuelan en bandadas veloces. Debemos defender el viejo faro."],
      },
      {
        id: "w4-l01-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Harpoon Gun has long range and spears fliers first. Use Flak on the flocks and acid on the crabs. Read the vowel teams e e, e a, a i, and a y to seal the shore.",
        captions: ["Your new Harpoon Gun has long range and spears fliers first. Use Flak on the flocks and acid on the crabs.", "Read the vowel teams ee, ea, ai, and ay to seal the shore."],
        es: ["Tu nuevo Cañón Arpón tiene largo alcance y atraviesa primero a los voladores. Usa el Cañón Antiaéreo contra las bandadas y ácido contra los cangrejos.", "Lee los equipos de vocales \"ee\", \"ea\", \"ai\" y \"ay\" para sellar la orilla."],
      },
    ],
    victory: [
      {
        id: "w4-l01-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Saltglass Shore is clear! The crabs could not take the lighthouse, and the gulls fell to your Harpoons. Your long e and long a vowel teams are sealed.",
        captions: ["Saltglass Shore is clear! The crabs could not take the lighthouse, and the gulls fell to your Harpoons.", "Your long e and long a vowel teams are sealed."],
        es: ["¡Orilla de Cristal de Sal asegurada! Los cangrejos no tomaron el faro y las gaviotas cayeron ante tus Arpones.", "Tus equipos de vocales con \"e\" y \"a\" largas están sellados."],
      },
      {
        id: "w4-l01-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "The tide is going out toward the Mirror Shoals, where still tide pools shine like glass. Mirror Crabs and Deep Lurkers wait there. Rest up, Runner.",
        captions: ["The tide is going out toward the Mirror Shoals, where still tide pools shine like glass.", "Mirror Crabs and Deep Lurkers wait there. Rest up, Runner."],
        es: ["La marea baja hacia los Bajíos Espejo, donde pozas quietas brillan como el vidrio.", "Allí esperan los Mirror Crabs y los Deep Lurkers. Descansa, Corredor."],
      },
    ],
    defeat: [
      {
        id: "w4-l01-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The creatures came from both sides and hit the lighthouse. Shake it off, Runner. Build near where the two roads meet, use acid on the crabs, and keep Flak or a Harpoon Gun ready for the gulls.",
        captions: ["The creatures came from both sides and hit the lighthouse. Shake it off, Runner.", "Build near where the two roads meet, use acid on the crabs, and keep Flak or a Harpoon Gun ready for the gulls."],
        es: ["Las criaturas vinieron por ambos lados y golpearon el faro. Ánimo, Corredor.", "Construye cerca de donde se unen los dos caminos, usa ácido contra los cangrejos y ten listo un Cañón Antiaéreo o un Cañón Arpón para las gaviotas."],
      },
    ],
  },
  "w4-l2": {
    opening: [
      {
        id: "w4-l02-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "The Mirror Shoals, Runner. Still tide pools shine like glass, and both rifts are open again. Mirror Crabs have shells like mirrors, and Deep Lurkers are huge, slow beasts from the deep.",
        captions: ["The Mirror Shoals, Runner. Still tide pools shine like glass, and both rifts are open again.", "Mirror Crabs have shells like mirrors, and Deep Lurkers are huge, slow beasts from the deep."],
        es: ["Los Bajíos Espejo, Corredor. Pozas quietas brillan como el vidrio y las dos grietas están abiertas otra vez.", "Los Mirror Crabs tienen caparazones como espejos y los Deep Lurkers son bestias enormes y lentas de las profundidades."],
      },
      {
        id: "w4-l02-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Laser Turret burns harder the longer it holds a creature. It will not aim at a Mirror Crab, so use flame or acid on the crabs. Read the vowel teams i g h, o a, o w, and o u to seal the shoals.",
        captions: ["Your new Laser Turret burns harder the longer it holds a creature. It will not aim at a Mirror Crab, so use flame or acid on the crabs.", "Read the vowel teams igh, oa, ow, and ou to seal the shoals."],
        es: ["Tu nueva Torreta Láser quema más fuerte cuanto más tiempo sostiene a una criatura. No apunta a un Mirror Crab, así que usa fuego o ácido contra los cangrejos.", "Lee los equipos de vocales \"igh\", \"oa\", \"ow\" y \"ou\" para sellar los bajíos."],
      },
    ],
    victory: [
      {
        id: "w4-l02-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "The Mirror Shoals are clear! Your lasers held on the Lurkers until they went down. Your vowel teams i g h, o a, o w, and o u are sealed.",
        captions: ["The Mirror Shoals are clear! Your lasers held on the Lurkers until they went down.", "Your vowel teams igh, oa, ow, and ou are sealed."],
        es: ["¡Bajíos Espejo asegurados! Tus láseres sostuvieron a los Lurkers hasta derribarlos.", "Tus equipos de vocales \"igh\", \"oa\", \"ow\" y \"ou\" están sellados."],
      },
      {
        id: "w4-l02-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "A bell is ringing across the water. Siren Reef is next, a coral reef where sand channels braid through the coral. Sirens sing there, and their song heals the creatures around them. Rest up, Runner.",
        captions: ["A bell is ringing across the water. Siren Reef is next, a coral reef where sand channels braid through the coral.", "Sirens sing there, and their song heals the creatures around them. Rest up, Runner."],
        es: ["Una campana suena sobre el agua. Sigue el Arrecife de las Sirenas, un arrecife de coral donde canales de arena se entrelazan.", "Allí cantan las Sirens y su canto cura a las criaturas a su alrededor. Descansa, Corredor."],
      },
    ],
    defeat: [
      {
        id: "w4-l02-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Lurkers and crabs got through to the tide tower. Shake it off, Runner. Lock a Laser on each Lurker, and use flame or acid on the Mirror Crabs, because lasers bounce off them.",
        captions: ["The Lurkers and crabs got through to the tide tower. Shake it off, Runner.", "Lock a Laser on each Lurker, and use flame or acid on the Mirror Crabs, because lasers bounce off them."],
        es: ["Los Lurkers y los cangrejos llegaron a la torre de la marea. Ánimo, Corredor.", "Fija un Láser en cada Lurker y usa fuego o ácido contra los Mirror Crabs, porque los láseres rebotan en ellos."],
      },
    ],
  },
  "w4-l3": {
    opening: [
      {
        id: "w4-l03-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Siren Reef, Runner. Two sand channels braid through the coral, and we must hold the old bell buoy. Sirens heal and shield the creatures near them, and Tide Runners are very fast.",
        captions: ["Siren Reef, Runner. Two sand channels braid through the coral, and we must hold the old bell buoy.", "Sirens heal and shield the creatures near them, and Tide Runners are very fast."],
        es: ["El Arrecife de las Sirenas, Corredor. Dos canales de arena se entrelazan entre el coral y debemos defender la vieja boya de campana.", "Las Sirens curan y protegen a las criaturas cercanas, y los Tide Runners son muy veloces."],
      },
      {
        id: "w4-l03-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Tide Mortar lobs a heavy shell a long way and blasts a whole group. Tesla and flame catch the Runners. Read o i, o y, a w, and a u, and watch for the silent letters k n and w r.",
        captions: ["Your new Tide Mortar lobs a heavy shell a long way and blasts a whole group. Tesla and flame catch the Runners.", "Read oi, oy, aw, and au, and watch for the silent letters kn and wr."],
        es: ["Tu nuevo Mortero de Marea lanza un proyectil pesado muy lejos y golpea a todo un grupo. La Aguja Tesla y el fuego atrapan a los Runners.", "Lee \"oi\", \"oy\", \"aw\" y \"au\", y fíjate en las letras mudas \"kn\" y \"wr\"."],
      },
    ],
    victory: [
      {
        id: "w4-l03-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Siren Reef is clear! The songs went quiet, and the Runners ran straight into your blasts. Your vowel teams and silent letters are sealed.",
        captions: ["Siren Reef is clear! The songs went quiet, and the Runners ran straight into your blasts.", "Your vowel teams and silent letters are sealed."],
        es: ["¡Arrecife de las Sirenas asegurado! Los cantos callaron y los Runners corrieron directo a tus explosiones.", "Tus equipos de vocales y tus letras mudas están sellados."],
      },
      {
        id: "w4-l03-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Barnacle Wreck is next. A great ship lies wrecked on the sand, and its bell still rings. Barnacle Brutes heal fast behind thick shells, and Jelly Drifters float over the road. Rest up, Runner.",
        captions: ["Barnacle Wreck is next. A great ship lies wrecked on the sand, and its bell still rings.", "Barnacle Brutes heal fast behind thick shells, and Jelly Drifters float over the road. Rest up, Runner."],
        es: ["Sigue el Naufragio de los Percebes. Un gran barco yace destrozado en la arena y su campana aún suena.", "Los Barnacle Brutes se curan rápido tras caparazones gruesos y los Jelly Drifters flotan sobre el camino. Descansa, Corredor."],
      },
    ],
    defeat: [
      {
        id: "w4-l03-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Sirens kept the pack healing, and the Runners raced to the buoy. Shake it off, Runner. Hit the Sirens first or blast the whole group with a Tide Mortar, and catch the Runners with Tesla or flame.",
        captions: ["The Sirens kept the pack healing, and the Runners raced to the buoy. Shake it off, Runner.", "Hit the Sirens first or blast the whole group with a Tide Mortar, and catch the Runners with Tesla or flame."],
        es: ["Las Sirens mantuvieron curándose al grupo y los Runners corrieron hasta la boya. Ánimo, Corredor.", "Golpea primero a las Sirens o dispara a todo el grupo con un Mortero de Marea, y atrapa a los Runners con Tesla o fuego."],
      },
    ],
  },
  "w4-l4": {
    opening: [
      {
        id: "w4-l04-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Barnacle Wreck, Runner. A great ship lies wrecked in this cove, and we hold its old bell. Barnacle Brutes heal fast behind thick shells, and Jelly Drifters float over the road.",
        captions: ["Barnacle Wreck, Runner. A great ship lies wrecked in this cove, and we hold its old bell.", "Barnacle Brutes heal fast behind thick shells, and Jelly Drifters float over the road."],
        es: ["El Naufragio de los Percebes, Corredor. Un gran barco yace destrozado en esta cala y defendemos su vieja campana.", "Los Barnacle Brutes se curan rápido tras caparazones gruesos y los Jelly Drifters flotan sobre el camino."],
      },
      {
        id: "w4-l04-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Calm, steady, plain-spoken veteran guardian briefing a teenage recruit. Clear natural pacing.",
        voiceText: "Your new Poison Fog sits on the road. It hurts creatures, strips their armor, and stops their healing. Zap does nothing to a Drifter, so use Flak or a Harpoon. Read the vowel teams o o with both sounds, e w, and u e, and e a as in head.",
        captions: ["Your new Poison Fog sits on the road. It hurts creatures, strips their armor, and stops their healing. Zap does nothing to a Drifter, so use Flak or a Harpoon.", "Read the vowel teams oo with both sounds, ew, and ue, and ea as in head."],
        es: ["Tu nueva Niebla Venenosa se queda en el camino. Daña a las criaturas, les quita la armadura y detiene su curación. La electricidad no afecta a un Drifter, así que usa el Cañón Antiaéreo o un Arpón.", "Lee los equipos \"oo\" con sus dos sonidos, \"ew\" y \"ue\", y \"ea\" como en head."],
      },
    ],
    victory: [
      {
        id: "w4-l04-vic-v2-1",
        motion: "lift",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "Barnacle Wreck is clear! The fog stopped the Brutes from healing, and the Drifters fell from the sky. Your o o, e w, and u e teams are sealed.",
        captions: ["Barnacle Wreck is clear! The fog stopped the Brutes from healing, and the Drifters fell from the sky.", "Your oo, ew, and ue teams are sealed."],
        es: ["¡Naufragio de los Percebes asegurado! La niebla impidió que los Brutes se curaran y los Drifters cayeron del cielo.", "Tus equipos \"oo\", \"ew\" y \"ue\" están sellados."],
      },
      {
        id: "w4-l04-vic-v2-2",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Warm, proud, plain-spoken veteran guardian congratulating a teenage recruit. Clear natural pacing.",
        voiceText: "The Leviathan Deep is next, a drowned shrine where the rift opens on two shores. Something huge is stirring under the water. Rest up, Runner, and bring everything you have.",
        captions: ["The Leviathan Deep is next, a drowned shrine where the rift opens on two shores.", "Something huge is stirring under the water. Rest up, Runner, and bring everything you have."],
        es: ["Sigue la Profundidad del Leviatán, un santuario hundido donde la grieta se abre en dos orillas.", "Algo enorme se agita bajo el agua. Descansa, Corredor, y trae todo lo que tienes."],
      },
    ],
    defeat: [
      {
        id: "w4-l04-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Brutes healed through our fire and reached the ship's bell. Shake it off, Runner. Poison Fog stops their healing and strips their shells. Use Flak or a Harpoon on the Drifters.",
        captions: ["The Brutes healed through our fire and reached the ship's bell. Shake it off, Runner.", "Poison Fog stops their healing and strips their shells. Use Flak or a Harpoon on the Drifters."],
        es: ["Los Brutes se curaron a pesar de nuestro fuego y llegaron a la campana del barco. Ánimo, Corredor.", "La Niebla Venenosa detiene su curación y les quita el caparazón. Usa el Cañón Antiaéreo o un Arpón contra los Drifters."],
      },
    ],
  },
  "w4-l5": {
    opening: [
      {
        id: "w4-l05-open-v2-1",
        motion: "zoom",
        accent: "violet",
        durationMs: 10000,
        voiceStyle: "Serious, steady veteran guardian facing a huge threat, calm under pressure. Clear natural pacing.",
        voiceText: "The Leviathan Deep, Runner. A drowned shrine sits where two roads end, and the rift opens on both shores. We must hold the broken altar. The Leviathan is as big as a ship, and when it is hurt it calls eels.",
        captions: ["The Leviathan Deep, Runner. A drowned shrine sits where two roads end, and the rift opens on both shores. We must hold the broken altar.", "The Leviathan is as big as a ship, and when it is hurt it calls eels."],
        es: ["La Profundidad del Leviatán, Corredor. Un santuario hundido donde terminan dos caminos y la grieta se abre en ambas orillas. Debemos defender el altar roto.", "El Leviathan es tan grande como un barco y, cuando lo hieren, llama a las anguilas."],
      },
      {
        id: "w4-l05-open-v2-2",
        motion: "pan",
        accent: "cyan",
        durationMs: 10000,
        voiceStyle: "Serious, steady veteran guardian facing a huge threat, calm under pressure. Clear natural pacing.",
        voiceText: "Eels leap over Golems and Spike Pits, so use beams and shells. Pirate Wraiths are ghosts you cannot see without a Sentinel Lens. Your new Net Boat floats on deep water and slows what passes. Fill every lock, read the Rift Seal, and bring the Final Wave. Fire and Poison Fog hurt the Leviathan most.",
        captions: ["Eels leap over Golems and Spike Pits, so use beams and shells. Pirate Wraiths are ghosts you cannot see without a Sentinel Lens. Your new Net Boat floats on deep water and slows what passes.", "Fill every lock, read the Rift Seal, and bring the Final Wave. Fire and Poison Fog hurt the Leviathan most."],
        es: ["Las anguilas saltan sobre los Gólems y los Fosos de Púas, así que usa rayos y proyectiles. Los Pirate Wraiths son fantasmas que no ves sin una Lente Centinela. Tu nuevo Bote de Redes flota en aguas profundas y frena lo que pasa.", "Llena todos los Sellos, lee el Sello de la Grieta y trae la Oleada Final. El fuego y la Niebla Venenosa son lo que más daña al Leviathan."],
      },
    ],
    victory: [
    ],
    defeat: [
      {
        id: "w4-l05-def-v2-1",
        motion: "zoom",
        accent: "crimson",
        durationMs: 10000,
        voiceStyle: "Calm, supportive, steady mentor giving clear advice after a tough run. Never harsh.",
        voiceText: "The Leviathan rose up the east road, and the altar fell. Shake it off, Runner. A Golem cannot hold it. Hit it with fire and Poison Fog, and put a Sentinel Lens by the east road for the wraiths.",
        captions: ["The Leviathan rose up the east road, and the altar fell. Shake it off, Runner.", "A Golem cannot hold it. Hit it with fire and Poison Fog, and put a Sentinel Lens by the east road for the wraiths."],
        es: ["El Leviathan subió por el camino del este y el altar cayó. Ánimo, Corredor.", "Un Gólem no puede detenerlo. Golpéalo con fuego y Niebla Venenosa, y pon una Lente Centinela junto al camino del este para los espectros."],
      },
    ],
  },
};

const scriptCache = new Map<string, CutsceneScript>();

/** The words for one cutscene of one level, with the pictures from the level's own cutscene. Cached, so the object
 *  stays the same between renders (the player restarts when its script object changes). */
export function getCutsceneScript(level: LevelConfig, id: CutsceneId): CutsceneScript {
  const base = level.cutscenes[id];
  const text = CUTSCENE_SCRIPTS[level.id]?.[id];
  if (!text) return base;
  const key = `${level.id}:${id}`;
  const hit = scriptCache.get(key);
  if (hit) return hit;
  const fallbackImage = level.cutscenes.opening.beats[0]?.image ?? '';
  const made: CutsceneScript = {
    ...base,
    beats: text.map((b, i) => ({
      id: b.id,
      image: base.beats[Math.min(i, base.beats.length - 1)]?.image ?? fallbackImage,
      motion: b.motion,
      durationMs: b.durationMs,
      speaker: 'The Rift Warden',
      voiceText: b.voiceText,
      captions: b.captions,
      accent: b.accent,
      ...(b.voiceStyle ? { voiceStyle: b.voiceStyle } : {}),
    })),
  };
  scriptCache.set(key, made);
  return made;
}

let esMap: Map<string, string[]> | null = null;
/** The Spanish caption for a beat of these scripts, or null when the beat is not one of them. */
export function getScriptSpanishCaption(beatId: string, captionIndex: number): string | null {
  if (!esMap) {
    esMap = new Map();
    for (const sc of Object.values(CUTSCENE_SCRIPTS)) {
      for (const bs of [sc.opening, sc.victory, sc.defeat]) for (const b of bs) esMap.set(b.id, b.es);
    }
  }
  const lines = esMap.get(beatId);
  if (!lines || lines.length === 0) return null;
  return lines[Math.min(captionIndex, lines.length - 1)] || lines[0] || null;
}

/** Every beat id in these scripts (for the audio check). */
export function allScriptBeats(): ScriptBeat[] {
  return Object.values(CUTSCENE_SCRIPTS).flatMap((sc) => [...sc.opening, ...sc.victory, ...sc.defeat]);
}

