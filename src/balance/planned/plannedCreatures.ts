// Lab-only planned creature definitions (Worlds 3 L4-L6 and Worlds 4 to 8).
// Generated from tools/power-plan/power_plan_spec.py (NEW_CR).
// IMPORTANT: Imported ONLY by the Balance Lab and its worker. Never import from game runtime code.

export type PlannedCreatureType =
  | 'miststalker'
  | 'avalancheram'
  | 'stormhawk'
  | 'icegargoyle'
  | 'frostwyrm'
  | 'frostwitch'
  | 'reefcrab'
  | 'gullswarm'
  | 'mirrorcrab'
  | 'deeplurker'
  | 'siren'
  | 'tiderunner'
  | 'barnaclebrute'
  | 'jellydrifter'
  | 'leviathan'
  | 'piratewraith'
  | 'magmaslug'
  | 'ashimp'
  | 'lavadrake'
  | 'cinderswarm'
  | 'obsidianknight'
  | 'smokephantom'
  | 'rockcharger'
  | 'emberhound'
  | 'ashtitan'
  | 'fireelemental'
  | 'skyglider'
  | 'hoverbot'
  | 'jettrooper'
  | 'riotmech'
  | 'cloudray'
  | 'stormmech'
  | 'airship'
  | 'gundrone'
  | 'overlord'
  | 'gunship'
  | 'vaultguardian'
  | 'tombswarm'
  | 'runegolem'
  | 'glyphwisp'
  | 'gildedbeetle'
  | 'crystalspider'
  | 'sandwraith'
  | 'shadowtwin'
  | 'vaultkeeper'
  | 'vaultdrake'
  | 'riftwraith'
  | 'voidhulk'
  | 'nullswarm'
  | 'mirrorknight'
  | 'rifthydra'
  | 'shadelord'
  | 'riftleech'
  | 'prismdrake'
  | 'heartrift'
  | 'riftchampion';

export interface PlannedCreatureDef {
  id: PlannedCreatureType;
  name: string;
  first: string;
  hp: number;
  speed: number;
  anchor: number;
  shards: number;
  hit: number;
  size: number;
  flying?: boolean;
  isBoss?: boolean;
  frostproof?: boolean;
  slowResist?: number;
  gravityResist?: number;
  armor?: number;
  fireResist?: number;
  electricResist?: number;
  arrowResist?: number;
  laserResist?: number;
  physResist?: number;
  frostWeak?: number;
  regen?: number;
  splitsInto?: { type: string; count: number };
  camo?: boolean;
  healer?: number;
  healRadius?: number;
  shielded?: boolean;
  shieldRegrows?: boolean;
  shieldsOthers?: boolean;
  charges?: boolean;
  machine?: boolean;
  disables?: boolean;
  phase?: boolean;
}

export const PLANNED_CREATURE_ORDER: readonly PlannedCreatureType[] = [
  "miststalker",
  "avalancheram",
  "stormhawk",
  "icegargoyle",
  "frostwyrm",
  "frostwitch",
  "reefcrab",
  "gullswarm",
  "mirrorcrab",
  "deeplurker",
  "siren",
  "tiderunner",
  "barnaclebrute",
  "jellydrifter",
  "leviathan",
  "piratewraith",
  "magmaslug",
  "ashimp",
  "lavadrake",
  "cinderswarm",
  "obsidianknight",
  "smokephantom",
  "rockcharger",
  "emberhound",
  "ashtitan",
  "fireelemental",
  "skyglider",
  "hoverbot",
  "jettrooper",
  "riotmech",
  "cloudray",
  "stormmech",
  "airship",
  "gundrone",
  "overlord",
  "gunship",
  "vaultguardian",
  "tombswarm",
  "runegolem",
  "glyphwisp",
  "gildedbeetle",
  "crystalspider",
  "sandwraith",
  "shadowtwin",
  "vaultkeeper",
  "vaultdrake",
  "riftwraith",
  "voidhulk",
  "nullswarm",
  "mirrorknight",
  "rifthydra",
  "shadelord",
  "riftleech",
  "prismdrake",
  "heartrift",
  "riftchampion"
] as const;

export const PLANNED_CREATURES: Record<PlannedCreatureType, PlannedCreatureDef> = {
  "miststalker": {
    "id": "miststalker",
    "name": "Mist Stalker",
    "first": "w3-l4",
    "hp": 120,
    "speed": 1.5,
    "anchor": 2,
    "shards": 5,
    "hit": 10,
    "size": 1.0,
    "camo": true
  },
  "avalancheram": {
    "id": "avalancheram",
    "name": "Avalanche Ram",
    "first": "w3-l4",
    "hp": 230,
    "speed": 1.9,
    "anchor": 3,
    "shards": 7,
    "hit": 18,
    "size": 1.0,
    "slowResist": 0.5,
    "gravityResist": 0.8,
    "armor": 0.45
  },
  "stormhawk": {
    "id": "stormhawk",
    "name": "Storm Hawk",
    "first": "w3-l5",
    "hp": 55,
    "speed": 2.8,
    "anchor": 1,
    "shards": 2,
    "hit": 10,
    "size": 1.0,
    "flying": true
  },
  "icegargoyle": {
    "id": "icegargoyle",
    "name": "Ice Gargoyle",
    "first": "w3-l5",
    "hp": 260,
    "speed": 1.1,
    "anchor": 3,
    "shards": 8,
    "hit": 18,
    "size": 1.2,
    "flying": true,
    "armor": 0.4
  },
  "frostwyrm": {
    "id": "frostwyrm",
    "name": "The Frostfang Wyrm",
    "first": "w3-l6",
    "hp": 2200,
    "speed": 0.6,
    "anchor": 12,
    "shards": 80,
    "hit": 18,
    "size": 1.6,
    "flying": true,
    "isBoss": true,
    "slowResist": 0.6,
    "gravityResist": 0.95,
    "armor": 0.4
  },
  "frostwitch": {
    "id": "frostwitch",
    "name": "Frost Witch",
    "first": "w3-l6",
    "hp": 180,
    "speed": 1.1,
    "anchor": 3,
    "shards": 8,
    "hit": 18,
    "size": 1.0,
    "slowResist": 0.4,
    "shieldsOthers": true
  },
  "reefcrab": {
    "id": "reefcrab",
    "name": "Reef Crab",
    "first": "w4-l1",
    "hp": 300,
    "speed": 0.95,
    "anchor": 3,
    "shards": 7,
    "hit": 18,
    "size": 1.2,
    "armor": 0.5,
    "fireResist": 0.3
  },
  "gullswarm": {
    "id": "gullswarm",
    "name": "Gull Swarm",
    "first": "w4-l1",
    "hp": 40,
    "speed": 2.6,
    "anchor": 1,
    "shards": 1,
    "hit": 10,
    "size": 1.0,
    "flying": true
  },
  "mirrorcrab": {
    "id": "mirrorcrab",
    "name": "Mirror Crab",
    "first": "w4-l2",
    "hp": 280,
    "speed": 1.0,
    "anchor": 3,
    "shards": 7,
    "hit": 18,
    "size": 1.2,
    "armor": 0.35,
    "laserResist": 1.0
  },
  "deeplurker": {
    "id": "deeplurker",
    "name": "Deep Lurker",
    "first": "w4-l2",
    "hp": 1100,
    "speed": 0.55,
    "anchor": 6,
    "shards": 20,
    "hit": 18,
    "size": 1.2,
    "slowResist": 0.4,
    "gravityResist": 0.8,
    "armor": 0.2
  },
  "siren": {
    "id": "siren",
    "name": "Siren",
    "first": "w4-l3",
    "hp": 170,
    "speed": 1.2,
    "anchor": 2,
    "shards": 6,
    "hit": 18,
    "size": 1.0,
    "healer": 0.04,
    "healRadius": 3.0
  },
  "tiderunner": {
    "id": "tiderunner",
    "name": "Tide Runner",
    "first": "w4-l3",
    "hp": 100,
    "speed": 2.6,
    "anchor": 1,
    "shards": 3,
    "hit": 10,
    "size": 1.0,
    "slowResist": 0.5
  },
  "barnaclebrute": {
    "id": "barnaclebrute",
    "name": "Barnacle Brute",
    "first": "w4-l4",
    "hp": 360,
    "speed": 0.85,
    "anchor": 4,
    "shards": 10,
    "hit": 18,
    "size": 1.2,
    "armor": 0.5,
    "regen": 0.05
  },
  "jellydrifter": {
    "id": "jellydrifter",
    "name": "Jelly Drifter",
    "first": "w4-l4",
    "hp": 140,
    "speed": 1.3,
    "anchor": 2,
    "shards": 4,
    "hit": 10,
    "size": 1.0,
    "flying": true,
    "electricResist": 1.0
  },
  "leviathan": {
    "id": "leviathan",
    "name": "The Leviathan",
    "first": "w4-l5",
    "hp": 3200,
    "speed": 0.5,
    "anchor": 14,
    "shards": 90,
    "hit": 18,
    "size": 1.6,
    "isBoss": true,
    "slowResist": 0.6,
    "gravityResist": 0.95,
    "armor": 0.5,
    "fireResist": 0.3
  },
  "piratewraith": {
    "id": "piratewraith",
    "name": "Pirate Wraith",
    "first": "w4-l5",
    "hp": 190,
    "speed": 1.6,
    "anchor": 2,
    "shards": 6,
    "hit": 18,
    "size": 1.0,
    "flying": true,
    "arrowResist": 0.4,
    "camo": true
  },
  "magmaslug": {
    "id": "magmaslug",
    "name": "Magma Slug",
    "first": "w5-l1",
    "hp": 380,
    "speed": 0.8,
    "anchor": 3,
    "shards": 9,
    "hit": 18,
    "size": 1.2,
    "fireResist": 1.0,
    "regen": 0.05
  },
  "ashimp": {
    "id": "ashimp",
    "name": "Ash Imp",
    "first": "w5-l1",
    "hp": 70,
    "speed": 2.7,
    "anchor": 1,
    "shards": 2,
    "hit": 10,
    "size": 1.0,
    "flying": true,
    "fireResist": 1.0
  },
  "lavadrake": {
    "id": "lavadrake",
    "name": "Lava Drake",
    "first": "w5-l2",
    "hp": 320,
    "speed": 1.3,
    "anchor": 3,
    "shards": 9,
    "hit": 18,
    "size": 1.2,
    "flying": true,
    "armor": 0.45,
    "fireResist": 0.6
  },
  "cinderswarm": {
    "id": "cinderswarm",
    "name": "Cinder Swarm",
    "first": "w5-l2",
    "hp": 60,
    "speed": 2.2,
    "anchor": 1,
    "shards": 1,
    "hit": 10,
    "size": 1.0,
    "fireResist": 1.0
  },
  "obsidianknight": {
    "id": "obsidianknight",
    "name": "Obsidian Knight",
    "first": "w5-l3",
    "hp": 420,
    "speed": 0.95,
    "anchor": 4,
    "shards": 10,
    "hit": 18,
    "size": 1.2,
    "armor": 0.3,
    "arrowResist": 1.0,
    "shielded": true
  },
  "smokephantom": {
    "id": "smokephantom",
    "name": "Smoke Phantom",
    "first": "w5-l3",
    "hp": 170,
    "speed": 1.6,
    "anchor": 2,
    "shards": 5,
    "hit": 18,
    "size": 1.0,
    "fireResist": 0.5,
    "camo": true
  },
  "rockcharger": {
    "id": "rockcharger",
    "name": "Rock Charger",
    "first": "w5-l4",
    "hp": 340,
    "speed": 2.0,
    "anchor": 3,
    "shards": 8,
    "hit": 18,
    "size": 1.2,
    "slowResist": 0.5,
    "armor": 0.45,
    "charges": true
  },
  "emberhound": {
    "id": "emberhound",
    "name": "Ember Hound",
    "first": "w5-l4",
    "hp": 110,
    "speed": 2.4,
    "anchor": 1,
    "shards": 3,
    "hit": 10,
    "size": 1.0,
    "fireResist": 0.6
  },
  "ashtitan": {
    "id": "ashtitan",
    "name": "The Ashfall Titan",
    "first": "w5-l5",
    "hp": 4600,
    "speed": 0.45,
    "anchor": 16,
    "shards": 110,
    "hit": 18,
    "size": 1.6,
    "isBoss": true,
    "slowResist": 0.6,
    "gravityResist": 0.95,
    "armor": 0.55,
    "fireResist": 0.5
  },
  "fireelemental": {
    "id": "fireelemental",
    "name": "Fire Elemental",
    "first": "w5-l5",
    "hp": 260,
    "speed": 1.3,
    "anchor": 3,
    "shards": 7,
    "hit": 18,
    "size": 1.2,
    "fireResist": 1.0,
    "frostWeak": 2.0
  },
  "skyglider": {
    "id": "skyglider",
    "name": "Sky Glider",
    "first": "w6-l1",
    "hp": 160,
    "speed": 2.2,
    "anchor": 2,
    "shards": 4,
    "hit": 18,
    "size": 1.0,
    "flying": true
  },
  "hoverbot": {
    "id": "hoverbot",
    "name": "Hover Bot",
    "first": "w6-l1",
    "hp": 300,
    "speed": 1.3,
    "anchor": 3,
    "shards": 7,
    "hit": 18,
    "size": 1.2,
    "shielded": true,
    "machine": true
  },
  "jettrooper": {
    "id": "jettrooper",
    "name": "Jet Trooper",
    "first": "w6-l2",
    "hp": 200,
    "speed": 2.0,
    "anchor": 2,
    "shards": 5,
    "hit": 18,
    "size": 1.0,
    "flying": true,
    "armor": 0.25
  },
  "riotmech": {
    "id": "riotmech",
    "name": "Riot Mech",
    "first": "w6-l2",
    "hp": 520,
    "speed": 0.9,
    "anchor": 4,
    "shards": 12,
    "hit": 18,
    "size": 1.2,
    "armor": 0.4,
    "shielded": true,
    "machine": true
  },
  "cloudray": {
    "id": "cloudray",
    "name": "Cloud Ray",
    "first": "w6-l3",
    "hp": 240,
    "speed": 1.5,
    "anchor": 2,
    "shards": 6,
    "hit": 18,
    "size": 1.0,
    "flying": true,
    "camo": true
  },
  "stormmech": {
    "id": "stormmech",
    "name": "Storm Mech",
    "first": "w6-l3",
    "hp": 480,
    "speed": 1.0,
    "anchor": 4,
    "shards": 11,
    "hit": 18,
    "size": 1.2,
    "armor": 0.35,
    "electricResist": 1.0,
    "machine": true
  },
  "airship": {
    "id": "airship",
    "name": "Airship",
    "first": "w6-l4",
    "hp": 1300,
    "speed": 0.6,
    "anchor": 6,
    "shards": 25,
    "hit": 18,
    "size": 1.2,
    "flying": true,
    "armor": 0.3,
    "splitsInto": {
      "type": "jettrooper",
      "count": 3
    }
  },
  "gundrone": {
    "id": "gundrone",
    "name": "Gun Drone",
    "first": "w6-l4",
    "hp": 220,
    "speed": 1.6,
    "anchor": 2,
    "shards": 6,
    "hit": 18,
    "size": 1.0,
    "flying": true,
    "disables": true
  },
  "overlord": {
    "id": "overlord",
    "name": "The Skyport Overlord",
    "first": "w6-l5",
    "hp": 6200,
    "speed": 0.45,
    "anchor": 18,
    "shards": 130,
    "hit": 18,
    "size": 1.6,
    "isBoss": true,
    "slowResist": 0.6,
    "gravityResist": 0.95,
    "armor": 0.4,
    "shielded": true
  },
  "gunship": {
    "id": "gunship",
    "name": "Escort Gunship",
    "first": "w6-l5",
    "hp": 600,
    "speed": 1.0,
    "anchor": 4,
    "shards": 14,
    "hit": 18,
    "size": 1.2,
    "flying": true,
    "armor": 0.4
  },
  "vaultguardian": {
    "id": "vaultguardian",
    "name": "Vault Guardian",
    "first": "w7-l1",
    "hp": 620,
    "speed": 0.9,
    "anchor": 4,
    "shards": 13,
    "hit": 18,
    "size": 1.2,
    "armor": 0.3,
    "arrowResist": 1.0,
    "physResist": 0.6
  },
  "tombswarm": {
    "id": "tombswarm",
    "name": "Tomb Swarm",
    "first": "w7-l1",
    "hp": 80,
    "speed": 2.2,
    "anchor": 1,
    "shards": 1,
    "hit": 10,
    "size": 1.0
  },
  "runegolem": {
    "id": "runegolem",
    "name": "Rune Golem",
    "first": "w7-l2",
    "hp": 700,
    "speed": 0.8,
    "anchor": 5,
    "shards": 15,
    "hit": 18,
    "size": 1.2,
    "armor": 0.3,
    "shielded": true,
    "shieldRegrows": true
  },
  "glyphwisp": {
    "id": "glyphwisp",
    "name": "Glyph Wisp",
    "first": "w7-l2",
    "hp": 140,
    "speed": 2.6,
    "anchor": 1,
    "shards": 3,
    "hit": 10,
    "size": 1.0,
    "camo": true
  },
  "gildedbeetle": {
    "id": "gildedbeetle",
    "name": "Gilded Beetle",
    "first": "w7-l3",
    "hp": 560,
    "speed": 0.9,
    "anchor": 4,
    "shards": 12,
    "hit": 18,
    "size": 1.2,
    "armor": 0.65
  },
  "crystalspider": {
    "id": "crystalspider",
    "name": "Crystal Spider",
    "first": "w7-l3",
    "hp": 260,
    "speed": 1.6,
    "anchor": 2,
    "shards": 6,
    "hit": 18,
    "size": 1.2,
    "laserResist": 1.0,
    "splitsInto": {
      "type": "tombswarm",
      "count": 3
    }
  },
  "sandwraith": {
    "id": "sandwraith",
    "name": "Sand Wraith",
    "first": "w7-l4",
    "hp": 300,
    "speed": 1.4,
    "anchor": 3,
    "shards": 8,
    "hit": 18,
    "size": 1.2,
    "phase": true
  },
  "shadowtwin": {
    "id": "shadowtwin",
    "name": "Shadow Twin",
    "first": "w7-l4",
    "hp": 280,
    "speed": 1.5,
    "anchor": 2,
    "shards": 7,
    "hit": 18,
    "size": 1.2,
    "splitsInto": {
      "type": "glyphwisp",
      "count": 2
    },
    "camo": true
  },
  "vaultkeeper": {
    "id": "vaultkeeper",
    "name": "The Vault Keeper",
    "first": "w7-l5",
    "hp": 8200,
    "speed": 0.42,
    "anchor": 20,
    "shards": 150,
    "hit": 18,
    "size": 1.6,
    "isBoss": true,
    "slowResist": 0.65,
    "gravityResist": 0.95,
    "armor": 0.55,
    "shielded": true
  },
  "vaultdrake": {
    "id": "vaultdrake",
    "name": "Vault Drake",
    "first": "w7-l5",
    "hp": 420,
    "speed": 1.3,
    "anchor": 3,
    "shards": 10,
    "hit": 18,
    "size": 1.2,
    "flying": true,
    "phase": true
  },
  "riftwraith": {
    "id": "riftwraith",
    "name": "Rift Wraith",
    "first": "w8-l1",
    "hp": 420,
    "speed": 1.4,
    "anchor": 3,
    "shards": 9,
    "hit": 18,
    "size": 1.2,
    "phase": true
  },
  "voidhulk": {
    "id": "voidhulk",
    "name": "Void Hulk",
    "first": "w8-l1",
    "hp": 1500,
    "speed": 0.6,
    "anchor": 6,
    "shards": 26,
    "hit": 18,
    "size": 1.2,
    "slowResist": 0.5,
    "armor": 0.55
  },
  "nullswarm": {
    "id": "nullswarm",
    "name": "Null Swarm",
    "first": "w8-l2",
    "hp": 120,
    "speed": 2.3,
    "anchor": 1,
    "shards": 2,
    "hit": 10,
    "size": 1.0,
    "electricResist": 1.0
  },
  "mirrorknight": {
    "id": "mirrorknight",
    "name": "Mirror Knight",
    "first": "w8-l2",
    "hp": 700,
    "speed": 0.9,
    "anchor": 4,
    "shards": 14,
    "hit": 18,
    "size": 1.2,
    "armor": 0.4,
    "laserResist": 1.0,
    "shielded": true
  },
  "rifthydra": {
    "id": "rifthydra",
    "name": "Rift Hydra",
    "first": "w8-l3",
    "hp": 900,
    "speed": 0.9,
    "anchor": 4,
    "shards": 18,
    "hit": 18,
    "size": 1.2,
    "splitsInto": {
      "type": "nullswarm",
      "count": 3
    }
  },
  "shadelord": {
    "id": "shadelord",
    "name": "Shade Lord",
    "first": "w8-l3",
    "hp": 600,
    "speed": 1.2,
    "anchor": 4,
    "shards": 14,
    "hit": 18,
    "size": 1.2,
    "camo": true,
    "shielded": true
  },
  "riftleech": {
    "id": "riftleech",
    "name": "Rift Leech",
    "first": "w8-l4",
    "hp": 380,
    "speed": 1.4,
    "anchor": 2,
    "shards": 9,
    "hit": 18,
    "size": 1.2,
    "disables": true
  },
  "prismdrake": {
    "id": "prismdrake",
    "name": "Prism Drake",
    "first": "w8-l4",
    "hp": 560,
    "speed": 1.3,
    "anchor": 3,
    "shards": 12,
    "hit": 18,
    "size": 1.2,
    "flying": true,
    "armor": 0.3,
    "laserResist": 1.0
  },
  "heartrift": {
    "id": "heartrift",
    "name": "The Heart of the Rift",
    "first": "w8-l5",
    "hp": 12000,
    "speed": 0.38,
    "anchor": 25,
    "shards": 200,
    "hit": 18,
    "size": 1.6,
    "isBoss": true,
    "slowResist": 0.7,
    "gravityResist": 0.95,
    "armor": 0.5,
    "shielded": true
  },
  "riftchampion": {
    "id": "riftchampion",
    "name": "Rift Champion",
    "first": "w8-l5",
    "hp": 900,
    "speed": 1.1,
    "anchor": 5,
    "shards": 18,
    "hit": 18,
    "size": 1.2,
    "armor": 0.45,
    "shielded": true
  }
};
