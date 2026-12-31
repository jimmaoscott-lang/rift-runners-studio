import { CreatureType, LevelConfig } from './level1';

export interface CreatureIntelEntry {
  id: CreatureType;
  does: string;
  beats: string;
  esDoes: string;
  esBeats: string;
}

export type IntelAudioMode = 'full' | 'word' | 'none';

export const CREATURE_INTEL: Record<CreatureType, CreatureIntelEntry> = {
  wisp: {
    id: 'wisp',
    does: 'It is small and fast. It comes in big packs.',
    beats: 'Any tower can stop it.',
    esDoes: 'Es pequeño y rápido. Llega en grupos grandes.',
    esBeats: 'Cualquier torre lo puede detener.',
  },
  thornback: {
    id: 'thornback',
    does: 'It is slow but tough. Thorns stop some arrows.',
    beats: 'Spike Pits and Golems hit it hard.',
    esDoes: 'Es lento pero fuerte. Sus espinas detienen algunas flechas.',
    esBeats: 'Los Spike Pits y los Golems le hacen mucho daño.',
  },
  bramble: {
    id: 'bramble',
    does: 'It runs fast and hits hard. Frost does not slow it much.',
    beats: 'Use Ember Cannons and Archer Towers.',
    esDoes: 'Corre rápido y golpea fuerte. El hielo casi no lo frena.',
    esBeats: 'Usa Ember Cannons y Archer Towers.',
  },
  bat: {
    id: 'bat',
    does: "It flies over the trail. Spike Pits and Golems can't reach it.",
    beats: 'Archer Towers shoot it down.',
    esDoes: 'Vuela sobre el camino. Los Spike Pits y los Golems no lo alcanzan.',
    esBeats: 'Las Archer Towers lo derriban.',
  },
  splitter: {
    id: 'splitter',
    does: 'When it falls, it makes two Wisps. Shock does not hurt it much.',
    beats: 'Ember Cannons burn it and the Wisps.',
    esDoes: 'Cuando cae, se convierte en dos Wisps. Los rayos casi no le hacen daño.',
    esBeats: 'Los Ember Cannons lo queman a él y a los Wisps.',
  },
  brute: {
    id: 'brute',
    does: 'It is big and slow. Bark armor blocks some harm.',
    beats: 'Hit it hard and often. A Meteor cuts through the bark.',
    esDoes: 'Es grande y lento. Su armadura de corteza bloquea parte del daño.',
    esBeats: 'Golpéalo fuerte y seguido. Un Meteor atraviesa la corteza.',
  },
  thornking: {
    id: 'thornking',
    does: 'The Thornking rules the woods. Bark armor guards it. Frost slows it just a bit.',
    beats: 'Build a long line of towers. Save a Meteor for the king.',
    esDoes:
      'El Thornking gobierna el bosque. Una armadura de corteza lo protege. El hielo lo frena solo un poco.',
    esBeats: 'Construye una larga fila de torres. Guarda un Meteor para el rey.',
  },
  cinderimp: {
    id: 'cinderimp',
    does: 'Cinder Imps dash down the trail in fast swarms. Frost only slows them a little.',
    beats: 'Archer Towers and Tesla Spires catch them quickly.',
    esDoes: 'Los Cinder Imps corren por el camino en grupos rápidos. El hielo solo los frena un poco.',
    esBeats: 'Las Archer Towers y las Tesla Spires los atrapan rápido.',
  },
  shieldbearer: {
    id: 'shieldbearer',
    does: 'Its huge shield blocks half of most tower damage. Arrows barely hurt it.',
    beats: 'The Rail Turret punches straight through the shield.',
    esDoes:
      'Su gran escudo bloquea la mitad del daño de casi todas las torres. Las flechas casi no le hacen daño.',
    esBeats: 'La Rail Turret atraviesa el escudo.',
  },
  shrieker: {
    id: 'shrieker',
    does: "Shriekers fly over the trail in armored shells. Spike Pits and Golems can't touch them.",
    beats: 'Rail Turrets pierce their armor, and Archers help.',
    esDoes:
      'Los Shriekers vuelan sobre el camino con caparazones blindados. Los Spike Pits y los Golems no los alcanzan.',
    esBeats: 'Las Rail Turrets atraviesan su armadura, y los Archers ayudan.',
  },
  weaver: {
    id: 'weaver',
    does: 'The Weaver heals the creatures around it. It also gives them a short shield. Fire barely burns it.',
    beats: 'Take out the Weaver first with Rail Turrets.',
    esDoes:
      'El Weaver cura a las criaturas a su alrededor. También les da un escudo corto. El fuego casi no lo quema.',
    esBeats: 'Elimina primero al Weaver con Rail Turrets.',
  },
  ironwarden: {
    id: 'ironwarden',
    does: 'The Iron Warden rules the Foundry. It shields nearby creatures and calls in Cinder Imps. Fire and frost barely hurt it.',
    beats: 'Rail Turrets pierce its armor. Keep fast towers ready for the Imps.',
    esDoes:
      'El Iron Warden gobierna la Fundición. Protege a las criaturas cercanas y llama a Cinder Imps. El fuego y el hielo casi no le hacen daño.',
    esBeats: 'Las Rail Turrets atraviesan su armadura. Ten torres rápidas listas para los Imps.',
  },
  galewraith: {
    id: 'galewraith',
    does: 'The Gale Wraith rides the wind. Every few seconds it dashes ahead in a burst of speed, but cold stops the dash. Shock and gravity barely hurt it.',
    beats:
      'Chill it with a Frost Totem, because a cold Wraith cannot dash. Then burn it with Ember Cannons.',
    esDoes:
      'El Gale Wraith viaja con el viento. Cada pocos segundos se lanza hacia adelante con mucha velocidad, pero el frío detiene el impulso. Los rayos y la gravedad casi no le hacen daño.',
    esBeats:
      'Enfríalo con un Frost Totem, porque un Wraith frío no puede lanzarse. Luego quémalo con Ember Cannons.',
  },
  cragtroll: {
    id: 'cragtroll',
    does: 'The Crag Troll heals itself very fast. If you only hit it a little, it will be fine again in a few seconds.',
    beats:
      'Fire and acid stop the healing, so spray it with an Acid Sprayer or burn it with an Ember Cannon first.',
    esDoes:
      'El Crag Troll se cura muy rápido. Si solo lo golpeas un poco, en unos segundos estará bien otra vez.',
    esBeats:
      'El fuego y el ácido detienen la curación, así que rocíalo con un Acid Sprayer o quémalo con un Ember Cannon primero.',
  },
  shellback: {
    id: 'shellback',
    does: 'This creature wears a thick stone shell. Arrows, fire and lightning barely scratch it.',
    beats:
      'Acid melts the shell, so every tower hits it at full power. A Rail Turret can also punch right through it.',
    esDoes:
      'Esta criatura lleva un caparazón grueso de piedra. Las flechas, el fuego y los rayos casi no le hacen daño.',
    esBeats:
      'El ácido derrite el caparazón, así que todas las torres le hacen daño completo. Una Rail Turret también lo atraviesa.',
  },
  rimehound: {
    id: 'rimehound',
    does: 'Rime Hounds run in fast packs. Ice cannot slow them, so a Frost Totem and Time Freeze do nothing to them.',
    beats:
      'Rift crystals still slow them down. A Golem can block the pack, and a Tesla Spire can zap the whole group.',
    esDoes:
      'Los Rime Hounds corren en grupos rápidos. El hielo no los frena, así que un Frost Totem y Time Freeze no les hacen nada.',
    esBeats:
      'Los cristales de la grieta sí los frenan. Un Golem puede bloquear al grupo, y una Tesla Spire puede electrocutar a todos.',
  },
  wyvern: {
    id: 'wyvern',
    does: 'The Spire Wyvern flies over the bridges, so crystals, spikes and Golems cannot touch it. Its scales block some damage.',
    beats:
      'Archers, Tesla Spires and Rail Turrets can hit it in the air, so mix them in with your crystals.',
    esDoes:
      'El Spire Wyvern vuela sobre los puentes, así que los cristales, los pinchos y los Golems no lo tocan. Sus escamas bloquean algo de daño.',
    esBeats:
      'Los Archers, las Tesla Spires y las Rail Turrets pueden darle en el aire, así que combínalos con tus cristales.',
  },
  miststalker: {
    id: 'miststalker',
    does: 'The Mist Stalker hides in the fog. No tower can aim at it unless it walks inside the ring of a Sentinel Lens.',
    beats:
      'Build a Sentinel Lens beside the road. While the Stalker is inside the ring, every tower can shoot it.',
    esDoes:
      'El Mist Stalker se esconde en la niebla. Ninguna torre puede apuntarle a menos que entre al círculo de una Sentinel Lens.',
    esBeats:
      'Construye una Sentinel Lens junto al camino. Mientras el Stalker esté dentro del círculo, todas las torres le pueden disparar.',
  },
  avalancheram: {
    id: 'avalancheram',
    does: 'The Avalanche Ram charges down the gorge with a thick stone hide. Frost and gravity barely slow it.',
    beats:
      'Acid melts its hide so every tower hits at full power. A Rail Turret punches right through it.',
    esDoes:
      'El Avalanche Ram baja corriendo por el desfiladero con una piel gruesa de piedra. El hielo y la gravedad casi no lo frenan.',
    esBeats:
      'El ácido derrite su piel para que todas las torres le hagan daño completo. Una Rail Turret la atraviesa.',
  },
  stormhawk: {
    id: 'stormhawk',
    does: 'Storm Hawks are fast fliers that come in big flocks. Towers that only hit the ground cannot touch them.',
    beats: 'One Flak Cannon burst can catch the whole flock. Tesla chains jump between them too.',
    esDoes:
      'Los Storm Hawks son voladores rápidos que llegan en bandadas grandes. Las torres que solo atacan por tierra no los pueden tocar.',
    esBeats:
      'Una sola ráfaga del Flak Cannon puede atrapar a toda la bandada. Las cadenas de la Tesla también saltan entre ellos.',
  },
  icegargoyle: {
    id: 'icegargoyle',
    does: 'The Ice Gargoyle is a slow stone flier with thick armor. Towers that only hit the ground cannot touch it.',
    beats: 'Seeker Flak and the Rail Turret punch through its armor. Acid cannot reach it in the air.',
    esDoes:
      'El Ice Gargoyle es un volador de piedra, lento y con armadura gruesa. Las torres que solo atacan por tierra no lo pueden tocar.',
    esBeats: 'El Seeker Flak y la Rail Turret atraviesan su armadura. El ácido no lo alcanza en el aire.',
  },
  frostwitch: {
    id: 'frostwitch',
    does: 'Frost Witches shield nearby creatures with ice, so they take less damage.',
    beats: 'Fire melts the shield, so a Flamethrower near the road helps. Stop her first.',
    esDoes: 'Las Frost Witches cubren con un escudo de hielo a las criaturas cercanas, y así reciben menos daño.',
    esBeats: 'El fuego derrite el escudo, así que un Flamethrower cerca del camino ayuda. Detenla primero.',
  },
  frostwyrm: {
    id: 'frostwyrm',
    does: 'A frost serpent the size of a bridge. Its breath freezes one tower for a moment, and it calls Frost Witches to help.',
    beats:
      'It swoops low when it breathes, so ground towers get a turn. Wound it and it falls to the ground, where every tower can hit it.',
    esDoes:
      'Una serpiente de hielo del tamaño de un puente. Su aliento congela una torre por un momento, y llama a Frost Witches para que la ayuden.',
    esBeats:
      'Baja en picada cuando lanza su aliento, así que las torres de tierra tienen su turno. Hiérela y cae al suelo, donde todas las torres pueden golpearla.',
  },
  // S-163 (Claude, W4-L1 brief). New Spanish lines for the Spanish teacher review.
  reefcrab: {
    id: 'reefcrab',
    does: 'A slow sea beast with a shell like stone. Fire and arrows bounce off it.',
    beats: 'Acid melts the shell. The Rail Turret and the Overcharge Beam punch right through it.',
    esDoes: 'Una bestia marina lenta con un caparazón como de piedra. El fuego y las flechas rebotan.',
    esBeats: 'El ácido derrite el caparazón. La Rail Turret y el Overcharge Beam lo atraviesan.',
  },
  gullswarm: {
    id: 'gullswarm',
    does: 'A fast flock of rift gulls. Each gull is small, but they come in big numbers.',
    beats: 'Flak breaks the flock. The Harpoon Gun spears fliers first.',
    esDoes: 'Una bandada rápida de gaviotas de la grieta. Cada gaviota es pequeña, pero llegan muchas.',
    esBeats: 'El Flak rompe la bandada. El Harpoon Gun ataca primero a los voladores.',
  },
  // S-169 (Claude, W4-L2 brief, Mr. Scott Dec 11: the card says why a Laser will not aim at it). New Spanish lines for
  // the Spanish teacher review.
  mirrorcrab: {
    id: 'mirrorcrab',
    does: 'A sea beast with a shell like a mirror. Lasers bounce off it, so a Laser will not aim at it.',
    beats: 'Use flame, acid or the Tesla Spire. Acid melts right through the shell.',
    esDoes: 'Una bestia marina con un caparazón como un espejo. Los láseres rebotan, así que un Laser no le apunta.',
    esBeats: 'Usa fuego, ácido o la Tesla Spire. El ácido atraviesa el caparazón.',
  },
  deeplurker: {
    id: 'deeplurker',
    does: 'A huge, slow beast from the deep. Frost and gravity barely slow it down.',
    beats: 'Lock a Laser on it. The longer the beam holds, the harder it burns.',
    esDoes: 'Una bestia enorme y lenta de las profundidades. El hielo y la gravedad casi no la frenan.',
    esBeats: 'Fija un Laser en ella. Mientras más tiempo dura el rayo, más fuerte quema.',
  },
  // S-183 (Claude, W4-L3 brief). New Spanish lines for the Spanish teacher review.
  siren: {
    id: 'siren',
    does: 'Its song heals the creatures near it and shields them for a moment.',
    beats: 'Hit it first, or hit the whole group with a Tide Mortar.',
    esDoes: 'Su canto cura a las criaturas cercanas y las protege por un momento.',
    esBeats: 'Atácala primero, o golpea a todo el grupo con un Tide Mortar.',
  },
  tiderunner: {
    id: 'tiderunner',
    does: 'Very fast. Frost slows it only half as much.',
    beats: 'Catch it with Tesla, flame or a wide blast.',
    esDoes: 'Muy rápido. El hielo solo lo frena la mitad.',
    esBeats: 'Atrápalo con Tesla, fuego o una explosión amplia.',
  },
  // S-198 (Claude, W4-L4 brief). New Spanish lines for the Spanish teacher review.
  barnaclebrute: {
    id: 'barnaclebrute',
    does: 'A thick shell, and it heals itself fast.',
    beats: 'Fire, acid or Poison Fog stop the healing. Fog also takes off its shell.',
    esDoes: 'Un caparazón grueso, y se cura solo muy rápido.',
    esBeats: 'El fuego, el ácido o la Poison Fog detienen la curación. La niebla también le quita el caparazón.',
  },
  jellydrifter: {
    id: 'jellydrifter',
    does: 'It floats over the road. Zap does nothing to it.',
    beats: 'Use Flak, a Harpoon or arrows.',
    esDoes: 'Flota sobre el camino. Los rayos no le hacen nada.',
    esBeats: 'Usa Flak, un Harpoon o flechas.',
  },
  // S-204 (Claude, W4-L5 brief). New Spanish lines for the Spanish teacher review.
  eelstrike: {
    id: 'eelstrike',
    does: 'A fast eel. It leaps over a Golem or a Spike Pit.',
    beats: 'Hit it as it runs. Use beams and shells, not traps.',
    esDoes: 'Una anguila rápida. Salta sobre un Golem o un Spike Pit.',
    esBeats: 'Golpéala mientras corre. Usa rayos y proyectiles, no trampas.',
  },
  piratewraith: {
    id: 'piratewraith',
    does: 'A ghost that flies. You can not see it without a Lens. It comes from the east.',
    beats: 'Put a Sentinel Lens near the east road, then use Flak or a Harpoon. Arrows do little.',
    esDoes: 'Un fantasma que vuela. No puedes verlo sin una Lens. Viene del este.',
    esBeats: 'Pon una Sentinel Lens cerca del camino del este y usa Flak o un Harpoon. Las flechas hacen poco.',
  },
  leviathan: {
    id: 'leviathan',
    does: 'A sea beast as big as a ship. Its shell is thick. Hurt it and it calls eels.',
    beats: 'It comes up the east road. A Golem can not hold it. Hit it hard with fire and the Poison Fog.',
    esDoes: 'Una bestia marina grande como un barco. Su caparazón es grueso. Si la hieres, llama a las anguilas.',
    esBeats: 'Sube por el camino del este. Un Golem no puede sujetarla. Golpéala fuerte con fuego y con la Poison Fog.',
  },
  // S-279 (Claude, W5-L5 brief). New Spanish lines for the Spanish teacher review.
  fireelemental: {
    id: 'fireelemental',
    does: 'A blaze in the shape of a beast. Burn will not harm it at all.',
    beats: 'Frost will hurt it a lot more.',
    esDoes: 'Una llama con forma de bestia. El fuego no le hace ningún daño.',
    esBeats: 'La escarcha le hace mucho más daño.',
  },
  ashtitan: {
    id: 'ashtitan',
    does: 'A huge lord of stone and ash. Hurt it, and it will slam the ground. The blaze will burst out, and the slam will freeze what is near.',
    beats: 'The hide is hard, and burn will not harm it much. No one can hold it in place.',
    esDoes: 'Un señor enorme de piedra y ceniza. Si lo hieres, golpea el suelo. Salen las llamas y el golpe congela lo que está cerca.',
    esBeats: 'Su piel es dura y el fuego no le hace mucho daño. Nadie puede sujetarlo.',
  },
  // S-290 (Claude, W6-L1 brief). World 6 cards have no audio either. New Spanish lines for the Spanish teacher review.
  skyglider: {
    id: 'skyglider',
    does: 'A wing that can glide fast in the air. It is quick and thin. It will dive at the airport.',
    beats: 'A trap will not stop it.',
    esDoes: 'Un ala que planea rápido por el aire. Es veloz y delgada. Se lanza en picada hacia el aeropuerto.',
    esBeats: 'Una trampa no la detiene.',
  },
  hoverbot: {
    id: 'hoverbot',
    does: 'A bot with a hard shell. With the shell on, a hit will do less harm.',
    beats: 'A zap or a big blast will pass the shell.',
    esDoes: 'Un robot con un caparazón duro. Con el caparazón puesto, un golpe hace menos daño.',
    esBeats: 'Una descarga o una gran explosión atraviesa el caparazón.',
  },
  // S-306 (Claude, W6-L2 brief). New Spanish lines for the Spanish teacher review.
  jettrooper: {
    id: 'jettrooper',
    does: 'A robot with a jet pack. It can fly fast.',
    beats: 'The metal coat will block part of a hit.',
    esDoes: 'Un robot con una mochila propulsora. Puede volar rápido.',
    esBeats: 'La capa de metal bloquea parte de un golpe.',
  },
  riotmech: {
    id: 'riotmech',
    does: 'A heavy robot with a metal coat and a hard shell. It is slow, but it can take a big hit and keep on.',
    beats: 'A zap or a big blast will pass the shell.',
    esDoes: 'Un robot pesado con una capa de metal y un caparazón duro. Es lento, pero aguanta un golpe fuerte y sigue adelante.',
    esBeats: 'Una descarga o una gran explosión atraviesa el caparazón.',
  },
  // S-316 (Claude, W6-L3 brief). New Spanish lines for the Spanish teacher review.
  cloudray: {
    id: 'cloudray',
    does: 'A robot that can fly and hide in a cloud. No one can aim at it until a radar can see it.',
    beats: 'A big blast can still harm it.',
    esDoes: 'Un robot que puede volar y esconderse en una nube. Nadie puede apuntarle hasta que un radar lo vea.',
    esBeats: 'Una gran explosión todavía puede dañarlo.',
  },
  stormmech: {
    id: 'stormmech',
    does: 'A robot tank with a metal coat. It can soak up a zap, so a zap will not harm it.',
    beats: 'Hit it with frost, a flame or a blast.',
    esDoes: 'Un tanque robot con una capa de metal. Absorbe las descargas, así que una descarga no le hace daño.',
    esBeats: 'Golpéalo con hielo, fuego o una explosión.',
  },
  // S-330 (Claude, W6-L4 brief). New Spanish lines for the Spanish teacher review.
  airship: {
    id: 'airship',
    does: 'A giant ship that can fly. It is slow and has a metal coat. Shoot it down, and each jet in it will drop to the road.',
    beats: 'Hit it far from the base.',
    esDoes: 'Una nave gigante que puede volar. Es lenta y tiene una capa de metal. Si la derribas, cada jet que lleva cae al camino.',
    esBeats: 'Golpéala lejos de la base.',
  },
  gundrone: {
    id: 'gundrone',
    does: 'A little robot that can fly fast. It will sting a cannon near the road and jam it for a moment.',
    beats: 'It can not jam a trap on the road.',
    esDoes: 'Un pequeño robot que vuela rápido. Pica un cañón cerca del camino y lo bloquea un momento.',
    esBeats: 'No puede bloquear una trampa en el camino.',
  },
  // S-362 (Claude, W6-L5 brief). New Spanish lines for the Spanish teacher review.
  gunship: {
    id: 'gunship',
    does: 'A big ship that can fly. It has a metal coat. It will protect the overlord.',
    beats: 'A blast or a beam will help.',
    esDoes: 'Una nave grande que puede volar. Tiene una capa de metal. Protege al jefe supremo.',
    esBeats: 'Una explosión o un rayo ayudan.',
  },
  overlord: {
    id: 'overlord',
    does: 'The robot in charge of the fortress. It is huge and slow, with a metal coat and a shell. Hurt it, and it will send an escort to fly next to it.',
    beats: 'A beam can pass the shell. No one can hold it in place.',
    esDoes: 'El robot que manda en la fortaleza. Es enorme y lento, con una capa de metal y un escudo. Si lo hieres, envía una escolta que vuela a su lado.',
    esBeats: 'Un rayo puede atravesar el escudo. Nadie puede sujetarlo.',
  },
  // S-526 (Claude, W8-L5 brief). New Spanish lines for the Spanish teacher review.
  heartrift: {
    id: 'heartrift',
    does: 'The beast that opens each rift. It comes up out of the pit in the final wave. It is huge and slow, and a thick shell stops most of each shot. When it is hurt, it sends for help: champions march out of the west rift and the east rift.',
    beats: 'A photon blast goes past the shell. Keep some towers on the last road for the champions.',
    esDoes: 'La bestia que abre cada grieta. Sale del pozo en la última oleada. Es enorme y lenta, y un escudo grueso detiene casi todo el daño de cada disparo. Cuando la hieres, pide ayuda: salen campeones de la grieta del oeste y de la grieta del este.',
    esBeats: 'Una explosión de fotones atraviesa el escudo. Deja algunas torres en el último camino para los campeones.',
  },
  riftchampion: {
    id: 'riftchampion',
    does: 'The strongest beast that fights for the heart. It has a thick coat and a shell, so most shots do not hurt it much.',
    beats: 'A slow ring gives each tower more time to hit it. A zap, a beam or a photon blast goes past the shell.',
    esDoes: 'La bestia más fuerte que pelea por el corazón. Tiene una capa gruesa y un escudo, así que casi ningún disparo le hace mucho daño.',
    esBeats: 'Un anillo que frena les da a las torres más tiempo para darle. Una descarga eléctrica, un rayo láser o una explosión de fotones atraviesan el escudo.',
  },
  // S-505 (Claude, W8-L4 brief). New Spanish lines for the Spanish teacher review.
  gloommoth: {
    id: 'gloommoth',
    does: 'A ground beast of the rift that comes in swarms. It crawls and does not fly. When a moth gets close to a tower, it jams that tower for a few seconds.',
    beats: 'It can not reach a tower that stands well back from the road. It can not jam a road trap or a golem. One wide blast can stop a whole swarm. A tower that slows the swarm gives the blast time to load.',
    esDoes: 'Una bestia terrestre de la grieta que llega en enjambres. Se arrastra y no vuela. Cuando una polilla se acerca a una torre, la bloquea por unos segundos.',
    esBeats: 'No alcanza a una torre que está bien lejos del camino. No puede bloquear una trampa del camino ni un gólem. Una explosión ancha puede parar a todo un enjambre. Una torre que frena al enjambre le da tiempo a la explosión para cargar.',
  },
  prismdrake: {
    id: 'prismdrake',
    does: 'A beast with plates that flies over the hollow.',
    beats: 'No beam can hurt it. Build a tower that can hit the sky and does not use a beam.',
    esDoes: 'Una bestia con placas que vuela sobre la hondonada.',
    esBeats: 'Ningún rayo láser puede hacerle daño. Construye una torre que pueda darle a lo que vuela y que no use un rayo láser.',
  },
  // S-483 (Claude, W8-L3 brief). New Spanish lines for the Spanish teacher review.
  rifthydra: {
    id: 'rifthydra',
    does: 'A big, slow beast of the rift. When it drops, it splits into three tiny beasts, and those three are a null swarm.',
    beats: 'Zap can not hurt a null swarm. So a hydra is two jobs. Drop the big beast. Then slow the three down and blast them.',
    esDoes: 'Una bestia grande y lenta de la grieta. Cuando cae, se divide en tres bestias diminutas, y esas tres son un enjambre nulo.',
    esBeats: 'La descarga eléctrica no le hace daño a un enjambre nulo. Así que una hidra son dos trabajos. Tumba a la bestia grande. Luego haz ir más lento a las tres y usa una explosión.',
  },
  shadelord: {
    id: 'shadelord',
    does: 'A hidden beast that is fairly quick. You can not see it or aim at it until the radar or the lens shows it. The sniper can hit it with no help.',
    beats: 'The shell makes plain shots and darts weak. Blasts, zap, beams and photons go right past the shell.',
    esDoes: 'Una bestia oculta bastante rápida. No puedes verla ni apuntarle hasta que el radar o la lente la muestre. El francotirador puede darle sin ayuda.',
    esBeats: 'El escudo debilita los disparos simples y los dardos. Las explosiones, las descargas, los rayos y los fotones pasan el escudo.',
  },
  // S-469 (Claude, W8-L2 brief). New Spanish lines for the Spanish teacher review.
  nullswarm: {
    id: 'nullswarm',
    does: 'A tight cloud of tiny beasts that moves like one beast. It is fast and not hard to hurt.',
    beats: 'Zap can not hurt it, so do not set a shock trap for it. Null swarms keep close, so a photon chain can jump from one to the next.',
    esDoes: 'Una nube apretada de bestias diminutas que se mueve como una sola bestia. Es rápida y no es difícil hacerle daño.',
    esBeats: 'La descarga eléctrica no le hace daño, así que no le pongas una trampa eléctrica. Los enjambres van muy juntos, así que una cadena de fotones puede saltar de uno a otro.',
  },
  mirrorknight: {
    id: 'mirrorknight',
    does: 'A slow knight in plates of glass. A beam bounces off the glass, so the ion beam and the sky beam can not hurt it.',
    beats: 'The plates and the shell make shots and darts weak. A photon goes right through the plates.',
    esDoes: 'Un caballero lento con placas de espejo. Los rayos de luz rebotan en ellas, así que el rayo de iones y el rayo del cielo no le hacen daño.',
    esBeats: 'Las placas y el escudo debilitan los disparos y los dardos. Un fotón atraviesa las placas.',
  },
  // S-452 (Claude, W8-L1 brief). New Spanish lines for the Spanish teacher review.
  riftwraith: {
    id: 'riftwraith',
    does: 'A fast wraith from inside the rift. Shots and blasts go right past it.',
    beats: 'Light can hurt it, and the ion beam makes it solid for a moment. It has more health than a sand wraith.',
    esDoes: 'Un espectro rápido que viene de dentro de la grieta. Los disparos y las explosiones lo atraviesan sin hacerle daño.',
    esBeats: 'La luz le hace daño, y el rayo de iones lo vuelve sólido por un momento. Tiene más vida que un espectro de arena.',
  },
  voidhulk: {
    id: 'voidhulk',
    does: 'A giant beast with thick plates from head to foot. It is slow, and frost can not slow it much more.',
    beats: 'The light cannon goes right through the plates. Start to hit it early and do not stop.',
    esDoes: 'Una bestia gigante con placas gruesas de la cabeza a los pies. Es lenta, y la escarcha no puede frenarla mucho más.',
    esBeats: 'El cañón de luz atraviesa las placas. Empieza a pegarle pronto y no pares.',
  },
  // S-437 (Claude, W7-L5 brief). New Spanish lines for the Spanish teacher review.
  vaultkeeper: {
    id: 'vaultkeeper',
    does: 'The oldest and strongest beast in the vault. It is huge and slow, in a thick coat of gold with a shell. No one can hold it in place. Hurt it, and it turns to sand for a moment.',
    beats: 'Light, a zap and the sniper go past the shell. When it is sand, just light or the sniper can hurt it, until the ion beam makes it solid.',
    esDoes: 'La bestia más antigua y más fuerte de la bóveda. Es enorme y lenta, con una capa gruesa de oro y un escudo. Nadie puede sujetarla. Si la hieres, se vuelve arena por un momento.',
    esBeats: 'La luz, una descarga eléctrica y el francotirador atraviesan el escudo. Cuando es arena, solo la luz o el francotirador le hacen daño, hasta que el rayo de iones la vuelve sólida.',
  },
  vaultdrake: {
    id: 'vaultdrake',
    does: 'A fast drake made of sand that can fly. Shots and blasts go right past it.',
    beats: 'Light can hurt it, and the sniper can, too. The ion beam makes it solid for a moment, and then each cannon can hit it.',
    esDoes: 'Un dragón pequeño y rápido hecho de arena que puede volar. Los disparos y las explosiones lo atraviesan sin hacerle daño.',
    esBeats: 'La luz le hace daño, y el francotirador también. El rayo de iones lo vuelve sólido por un momento, y entonces todos los cañones le dan.',
  },
  // S-420 (Claude, W7-L4 brief). New Spanish lines for the Spanish teacher review.
  sandwraith: {
    id: 'sandwraith',
    does: 'A fast wraith made of sand. Shots and blasts go right past it.',
    beats: 'Light can hurt it. The ion beam makes it solid for a moment, and then each cannon can hit it.',
    esDoes: 'Un espectro rápido hecho de arena. Los disparos y las explosiones lo atraviesan sin hacerle daño.',
    esBeats: 'La luz sí le hace daño. El rayo de iones lo vuelve sólido por un momento, y entonces todos los cañones le dan.',
  },
  shadowtwin: {
    id: 'shadowtwin',
    does: 'A fast shadow that is hidden in the darkness. You can not hit it until it is inside a ring of light.',
    beats: 'When it breaks, it splits into two wisps.',
    esDoes: 'Una sombra rápida escondida en la oscuridad. No puedes darle hasta que esté dentro de un anillo de luz.',
    esBeats: 'Cuando se rompe, se divide en dos fuegos fatuos.',
  },
  // S-400 (Claude, W7-L3 brief). New Spanish lines for the Spanish teacher review.
  gildedbeetle: {
    id: 'gildedbeetle',
    does: 'A big, slow beetle in a thick coat of gold. The coat stops most of each hit.',
    beats: 'The ray goes right past the coat.',
    esDoes: 'Un escarabajo grande y lento con una gruesa capa de oro. La capa detiene casi todo el daño de cada golpe.',
    esBeats: 'El rayo gamma atraviesa la capa.',
  },
  crystalspider: {
    id: 'crystalspider',
    does: 'A fast spider made of glass. A beam of light bounces off it and does no harm.',
    beats: 'When it breaks, it splits into three little beasts.',
    esDoes: 'Una araña rápida hecha de cristal. Los rayos de luz rebotan en ella y no le hacen daño.',
    esBeats: 'Cuando se rompe, se divide en tres bestias pequeñas.',
  },
  // S-386 (Claude, W7-L2 brief). New Spanish lines for the Spanish teacher review.
  runegolem: {
    id: 'runegolem',
    does: 'A slow, strong golem with a glowing shell of runes. While the shell is up, most hits do little harm.',
    beats: 'A zap cracks the shell for a moment. Then it grows back, so zap it again.',
    esDoes: 'Un gólem lento y fuerte con un caparazón de runas que brilla. Mientras el caparazón está activo, casi todos los golpes hacen poco daño.',
    esBeats: 'Una descarga eléctrica rompe el caparazón por un momento. Luego vuelve a crecer, así que dale otra descarga.',
  },
  glyphwisp: {
    id: 'glyphwisp',
    does: 'A little, pale wisp, and the fastest beast in the vault. It is hidden in the darkness.',
    beats: 'You can not hit it until it is inside a ring of light.',
    esDoes: 'Un fuego fatuo pequeño y pálido, y la bestia más rápida de la bóveda. Está escondido en la oscuridad.',
    esBeats: 'No puedes darle hasta que esté dentro de un anillo de luz.',
  },
  // S-373 (Claude, W7-L1 brief). New Spanish lines for the Spanish teacher review.
  vaultguardian: {
    id: 'vaultguardian',
    does: 'A giant made of stone. It is slow and strong. A shot from a bow or a rail just bounces off it.',
    beats: 'Use light, flames or a zap.',
    esDoes: 'Un gigante de piedra. Es lento y fuerte. Los disparos de arco o de riel rebotan en él.',
    esBeats: 'Usa luz, llamas o una descarga eléctrica.',
  },
  tombswarm: {
    id: 'tombswarm',
    does: 'A swarm of little, fast bugs from the vault. Each bug is weak, but lots of them come at once.',
    beats: 'Slow them down, then blast them.',
    esDoes: 'Un enjambre de bichos pequeños y rápidos de la bóveda. Cada uno es débil, pero llegan muchos a la vez.',
    esBeats: 'Hazlos ir más lento y luego usa una explosión.',
  },
  // S-236 (Claude, W5-L1 brief). From World 5 the cards have no audio, so the words stay easy to read.
  // New Spanish lines for the Spanish teacher review.
  magmaslug: {
    id: 'magmaslug',
    does: 'A slug of hot rock. Flame can not harm it. It heals fast.',
    beats: 'Frost or fog will stop the heal.',
    esDoes: 'Una babosa de roca caliente. Las llamas no le hacen daño. Se cura rápido.',
    esBeats: 'La escarcha o la niebla detienen la curación.',
  },
  ashimp: {
    id: 'ashimp',
    does: 'A small imp with wings of ash. It is quick and comes in a flock.',
    beats: 'Flame can not harm it. Use Flak, a Harpoon or a Tesla.',
    esDoes: 'Un diablillo pequeño con alas de ceniza. Es rápido y viene en bandada.',
    esBeats: 'Las llamas no le hacen daño. Usa Flak, un Harpoon o una Tesla.',
  },
  // S-248 (Claude, W5-L2 brief). New Spanish lines for the Spanish teacher review.
  lavadrake: {
    id: 'lavadrake',
    does: 'A drake with plates of cooled lava. It flies, and its thick plates turn aside weak shots.',
    beats: 'Flame does less harm to it. Use a Rocket or a Harpoon.',
    esDoes: 'Un dragón con placas de lava fría. Vuela, y sus placas gruesas desvían los disparos débiles.',
    esBeats: 'Las llamas le hacen menos daño. Usa un Rocket o un Harpoon.',
  },
  cinderswarm: {
    id: 'cinderswarm',
    does: 'Small bugs of hot cinder that rush in by the dozen. Flame can not harm them.',
    beats: 'Hit the whole pack at once.',
    esDoes: 'Pequeños bichos de ceniza caliente que llegan por docenas. Las llamas no les hacen daño.',
    esBeats: 'Golpea a todo el grupo a la vez.',
  },
  // S-255 (Claude, W5-L3 brief). New Spanish lines for the Spanish teacher review.
  obsidianknight: {
    id: 'obsidianknight',
    does: 'A knight in armor of black glass. Arrows do nothing to it, and its shield blocks half of most hits.',
    beats: 'Zaps, blasts and beams of light get through.',
    esDoes: 'Un caballero con armadura de vidrio negro. Las flechas no le hacen nada y su escudo bloquea la mitad de casi todos los golpes.',
    esBeats: 'Los rayos, las explosiones y los haces de luz sí lo atraviesan.',
  },
  smokephantom: {
    id: 'smokephantom',
    does: 'A shape of living smoke. Towers can not aim at it unless a Sentinel Lens can see it.',
    beats: 'Clouds of poison and blasts still hurt it.',
    esDoes: 'Una figura de humo vivo. Las torres no pueden apuntarle si una Sentinel Lens no la ve.',
    esBeats: 'Las nubes de veneno y las explosiones sí le hacen daño.',
  },
  // S-268 (Claude, W5-L4 brief). New Spanish lines for the Spanish teacher review.
  rockcharger: {
    id: 'rockcharger',
    does: 'A beast of rock. It has a big horn. If you hit it, it will charge and run fast.',
    beats: 'A shock or a stun will stop the charge.',
    esDoes: 'Una bestia de roca con un cuerno grande. Si le pegas, embiste y corre rápido.',
    esBeats: 'Una descarga o un aturdimiento detiene la embestida.',
  },
  emberhound: {
    id: 'emberhound',
    does: 'A hound of hot ash. The pack is fast. It can leap a trap or a block on the road.',
    beats: 'A flame will not harm it much, and a trap will not stop it.',
    esDoes: 'Un sabueso de ceniza caliente. La jauría es rápida. Puede saltar una trampa o un bloqueo en el camino.',
    esBeats: 'Las llamas casi no le hacen daño, y una trampa no lo detiene.',
  },
};

export function getCreatureIntel(type: CreatureType): CreatureIntelEntry | null {
  const entry = (CREATURE_INTEL as Partial<Record<CreatureType, CreatureIntelEntry>>)[type];
  if (!entry) {
    console.warn(`[Rift Intel] Missing intel card for creature "${type}".`);
    return null;
  }
  return entry;
}

export function getLevelWorldNumber(level: LevelConfig): number {
  const match = /^w(\d+)$/i.exec(level.worldId);
  if (match) return Math.max(1, Number(match[1]));
  return 1;
}

export function getIntelAudioMode(worldNumber: number): IntelAudioMode {
  if (worldNumber <= 2) return 'full';
  if (worldNumber <= 4) return 'word';
  return 'none';
}

/**
 * Lists every unique creature type that appears in a level's waves
 * (covering regular, Final, and Bonus waves) in order of first appearance.
 */
export function getLevelCreatureOrder(level: LevelConfig): CreatureType[] {
  const seen = new Set<CreatureType>();
  const order: CreatureType[] = [];

  for (const wave of level.waves) {
    let cursor = 0.6;
    const timedGroups = wave.groups.map((grp, idx) => {
      const startAt = grp.delay !== undefined ? Math.max(0.6, grp.delay) : cursor;
      const endAt = startAt + Math.max(0, grp.count - 1) * grp.gap;
      cursor = Math.max(cursor, endAt + 0.9);
      return { type: grp.type, startAt, idx };
    });
    timedGroups.sort((a, b) => a.startAt - b.startAt || a.idx - b.idx);
    for (const grp of timedGroups) {
      if (!seen.has(grp.type)) {
        seen.add(grp.type);
        order.push(grp.type);
      }
    }
  }

  return order;
}
