// Lab-only planned defender definitions (Worlds 3 L4-L6 and Worlds 4 to 8).
// Generated from tools/power-plan/power_plan_spec.py (NEW_DEF) scaled by tools/power-plan/scale.json.
// IMPORTANT: Imported ONLY by the Balance Lab and its worker. Never import from game runtime code.

import type { DefenderLevelStats, DefenderSpec, DefenderType } from '../../data/level1';

export type PlannedDefenderType =
  | 'lens'
  | 'flak'
  | 'flame'
  | 'harpoon'
  | 'laser'
  | 'mortar'
  | 'fog'
  | 'net'
  | 'cryo'
  | 'rocket'
  | 'prism'
  | 'shocktrap'
  | 'plasma'
  | 'drone'
  | 'sonic'
  | 'radar'
  | 'missile'
  | 'orbital'
  | 'chrono'
  | 'arclance'
  | 'nanite'
  | 'ion'
  | 'phasesniper'
  | 'photon'
  | 'photonspire'
  | 'starfall'
  | 'nova'
  | 'fortress';

export type PlannedDamageType =
  | 'arrow'
  | 'fire'
  | 'electric'
  | 'frost'
  | 'gravity'
  | 'physical'
  | 'rail'
  | 'acid'
  | 'laser'
  | 'true';

export interface PlannedDefenderLevelStats extends DefenderLevelStats {
  beamRamp?: number;
  chainRange?: number;
  groundsAir?: number;
  groundEvery?: number;
}

export interface PlannedDefenderSpec extends Omit<DefenderSpec, 'stats'> {
  stats: PlannedDefenderLevelStats;
}

export interface PlannedDefenderDef {
  id: PlannedDefenderType;
  name: string;
  shortName: string;
  desc: string;
  first: string;
  kind: 'tower' | 'trail';
  cost: number;
  up: [number, number];
  levels: [
    PlannedDefenderLevelStats,
    PlannedDefenderLevelStats,
    PlannedDefenderLevelStats,
  ];
  spec: { a: PlannedDefenderSpec; b: PlannedDefenderSpec };
  behavior: DefenderType;
  damageType?: PlannedDamageType;
  airOnly?: boolean;
  groundOnly?: boolean;
  airBonus?: number;
  fieldLimit?: number;
  breaksPhase?: number;
  detects?: boolean;
  slowsAir?: boolean;
  reward?: ['a' | 'b', string];
  problem?: string;
}

export const PLANNED_DEFENDER_ORDER: readonly PlannedDefenderType[] = [
  "lens",
  "flak",
  "flame",
  "harpoon",
  "laser",
  "mortar",
  "fog",
  "net",
  "cryo",
  "rocket",
  "prism",
  "shocktrap",
  "plasma",
  "drone",
  "sonic",
  "radar",
  "missile",
  "orbital",
  "chrono",
  "arclance",
  "nanite",
  "ion",
  "phasesniper",
  "photon",
  "photonspire",
  "starfall",
  "nova",
  "fortress"
] as const;

export const PLANNED_DEFENDERS: Record<PlannedDefenderType, PlannedDefenderDef> = {
  "lens": {
    "id": "lens",
    "name": "Sentinel Lens",
    "shortName": "Sentinel",
    "desc": "Sentinel Lens",
    "first": "w3-l4",
    "kind": "tower",
    "cost": 90,
    "up": [
      60,
      95
    ],
    "levels": [
      {
        "dmg": 6.0,
        "range": 8.0,
        "rate": 1.0
      },
      {
        "dmg": 8.64,
        "range": 8.0,
        "rate": 1.0
      },
      {
        "dmg": 12,
        "range": 8.0,
        "rate": 1.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Beacon Lens",
        "desc": "Beacon Lens",
        "cost": 150,
        "stats": {
          "dmg": 12,
          "range": 10.5,
          "rate": 1.0
        }
      },
      "b": {
        "id": "b",
        "name": "Hunter Lens",
        "desc": "Hunter Lens",
        "cost": 150,
        "stats": {
          "dmg": 40,
          "range": 10.0,
          "rate": 0.8
        }
      }
    },
    "behavior": "archer",
    "damageType": "arrow",
    "detects": true,
    "problem": "camo"
  },
  "flak": {
    "id": "flak",
    "name": "Flak Cannon",
    "shortName": "Flak",
    "desc": "Flak Cannon",
    "first": "w3-l5",
    "kind": "tower",
    "cost": 120,
    "up": [
      85,
      125
    ],
    "levels": [
      {
        "dmg": 16.3,
        "range": 10.0,
        "rate": 0.9,
        "splash": 2.6
      },
      {
        "dmg": 23.5,
        "range": 10.0,
        "rate": 0.9,
        "splash": 2.6
      },
      {
        "dmg": 32.7,
        "range": 10.0,
        "rate": 0.9,
        "splash": 2.6
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Storm Flak",
        "desc": "Storm Flak",
        "cost": 180,
        "stats": {
          "dmg": 38.4,
          "range": 10.5,
          "rate": 0.95,
          "splash": 3.4
        }
      },
      "b": {
        "id": "b",
        "name": "Seeker Flak",
        "desc": "Seeker Flak",
        "cost": 180,
        "stats": {
          "dmg": 69.2,
          "range": 11.0,
          "rate": 0.8
        }
      }
    },
    "behavior": "ember",
    "damageType": "physical",
    "airOnly": true,
    "reward": [
      "a",
      "w4-l1"
    ]
  },
  "flame": {
    "id": "flame",
    "name": "Flamethrower",
    "shortName": "Flamethrower",
    "desc": "Flamethrower",
    "first": "w3-l6",
    "kind": "tower",
    "cost": 125,
    "up": [
      85,
      130
    ],
    "levels": [
      {
        "dmg": 12.0,
        "range": 4.2,
        "rate": 3.0,
        "splash": 2.0
      },
      {
        "dmg": 17.3,
        "range": 4.2,
        "rate": 3.0,
        "splash": 2.0
      },
      {
        "dmg": 24.0,
        "range": 4.2,
        "rate": 3.0,
        "splash": 2.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Firestorm",
        "desc": "Firestorm",
        "cost": 185,
        "stats": {
          "dmg": 25.8,
          "range": 4.6,
          "rate": 3.0,
          "splash": 2.8,
          "burnDps": 17.1
        }
      },
      "b": {
        "id": "b",
        "name": "Blue Flame",
        "desc": "Blue Flame",
        "cost": 185,
        "stats": {
          "dmg": 37.8,
          "range": 4.4,
          "rate": 3.2,
          "splash": 1.6
        }
      }
    },
    "behavior": "ember",
    "damageType": "fire",
    "groundOnly": true,
    "reward": [
      "a",
      "w4-l1"
    ]
  },
  "harpoon": {
    "id": "harpoon",
    "name": "Harpoon Gun",
    "shortName": "Harpoon",
    "desc": "Harpoon Gun",
    "first": "w4-l1",
    "kind": "tower",
    "cost": 130,
    "up": [
      90,
      135
    ],
    "levels": [
      {
        "dmg": 15.9,
        "range": 10.5,
        "rate": 0.9
      },
      {
        "dmg": 22.9,
        "range": 10.5,
        "rate": 0.9
      },
      {
        "dmg": 31.9,
        "range": 10.5,
        "rate": 0.9
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Chain Harpoon",
        "desc": "Chain Harpoon",
        "cost": 195,
        "stats": {
          "dmg": 36.2,
          "range": 11.0,
          "rate": 0.9,
          "pierceCount": 3
        }
      },
      "b": {
        "id": "b",
        "name": "Anchor Harpoon",
        "desc": "Anchor Harpoon",
        "cost": 195,
        "stats": {
          "dmg": 60.8,
          "range": 11.0,
          "rate": 0.72,
          "armorPierce": true
        }
      }
    },
    "behavior": "rail",
    "damageType": "arrow",
    "airBonus": 1.6,
    "reward": [
      "a",
      "w5-l1"
    ]
  },
  "laser": {
    "id": "laser",
    "name": "Laser Turret",
    "shortName": "Laser",
    "desc": "Laser Turret",
    "first": "w4-l2",
    "kind": "tower",
    "cost": 140,
    "up": [
      95,
      140
    ],
    "levels": [
      {
        "dmg": 10.2,
        "range": 9.0,
        "rate": 1.5,
        "chain": 1,
        "beamRamp": 0.4
      },
      {
        "dmg": 14.7,
        "range": 9.0,
        "rate": 1.5,
        "chain": 1,
        "beamRamp": 0.4
      },
      {
        "dmg": 20.4,
        "range": 9.0,
        "rate": 1.5,
        "chain": 1,
        "beamRamp": 0.4
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Twin Laser",
        "desc": "Twin Laser",
        "cost": 200,
        "stats": {
          "dmg": 21.9,
          "range": 9.4,
          "rate": 1.5,
          "chain": 2,
          "chainRange": 4.0,
          "beamRamp": 0.4
        }
      },
      "b": {
        "id": "b",
        "name": "Focus Laser",
        "desc": "Focus Laser",
        "cost": 200,
        "stats": {
          "dmg": 23.5,
          "range": 9.8,
          "rate": 1.6,
          "chain": 1,
          "beamRamp": 0.65
        }
      }
    },
    "behavior": "tesla",
    "damageType": "laser",
    "reward": [
      "a",
      "w5-l1"
    ]
  },
  "mortar": {
    "id": "mortar",
    "name": "Mortar",
    "shortName": "Mortar",
    "desc": "Mortar",
    "first": "w4-l3",
    "kind": "tower",
    "cost": 135,
    "up": [
      95,
      140
    ],
    "levels": [
      {
        "dmg": 42.5,
        "range": 12.5,
        "rate": 0.45,
        "splash": 3.0
      },
      {
        "dmg": 61.1,
        "range": 12.5,
        "rate": 0.45,
        "splash": 3.0
      },
      {
        "dmg": 84.9,
        "range": 12.5,
        "rate": 0.45,
        "splash": 3.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Cluster Mortar",
        "desc": "Cluster Mortar",
        "cost": 200,
        "stats": {
          "dmg": 90.8,
          "range": 13.0,
          "rate": 0.45,
          "splash": 3.9
        }
      },
      "b": {
        "id": "b",
        "name": "Siege Mortar",
        "desc": "Siege Mortar",
        "cost": 200,
        "stats": {
          "dmg": 161.0,
          "range": 13.5,
          "rate": 0.4,
          "splash": 2.3
        }
      }
    },
    "behavior": "ember",
    "damageType": "physical",
    "groundOnly": true,
    "reward": [
      "a",
      "w5-l1"
    ]
  },
  "fog": {
    "id": "fog",
    "name": "Poison Fog",
    "shortName": "Poison",
    "desc": "Poison Fog",
    "first": "w4-l4",
    "kind": "trail",
    "cost": 110,
    "up": [
      75,
      115
    ],
    "levels": [
      {
        "dps": 34.1,
        "radius": 3.0,
        "armorShred": 3
      },
      {
        "dps": 49.1,
        "radius": 3.0,
        "armorShred": 3
      },
      {
        "dps": 68.2,
        "radius": 3.0,
        "armorShred": 3
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Dense Fog",
        "desc": "Dense Fog",
        "cost": 175,
        "stats": {
          "dps": 76.7,
          "radius": 3.8,
          "armorShred": 3
        }
      },
      "b": {
        "id": "b",
        "name": "Corrosive Fog",
        "desc": "Corrosive Fog",
        "cost": 175,
        "stats": {
          "dps": 107.9,
          "radius": 3.0,
          "armorShred": 5
        }
      }
    },
    "behavior": "spike",
    "damageType": "acid",
    "groundOnly": true,
    "fieldLimit": 2
  },
  "net": {
    "id": "net",
    "name": "Net Launcher",
    "shortName": "Net",
    "desc": "Net Launcher",
    "first": "w4-l5",
    "kind": "tower",
    "cost": 88,
    "up": [
      62,
      92
    ],
    "levels": [
      {
        "range": 8.0,
        "slow": 0.5
      },
      {
        "range": 8.0,
        "slow": 0.5
      },
      {
        "range": 8.0,
        "slow": 0.5
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Grounding Nets",
        "desc": "Grounding Nets",
        "cost": 145,
        "stats": {
          "range": 8.5,
          "slow": 0.55,
          "groundsAir": 2.5,
          "groundEvery": 5
        }
      },
      "b": {
        "id": "b",
        "name": "Barbed Nets",
        "desc": "Barbed Nets",
        "cost": 145,
        "stats": {
          "range": 8.5,
          "slow": 0.5,
          "dps": 10
        }
      }
    },
    "behavior": "frost",
    "slowsAir": true,
    "problem": "fliers: Grounding Nets pull netted fliers to the ground for 2.5 seconds, so ground towers (Flamethrower, Mortar, Poison Fog, traps) can hit them"
  },
  "cryo": {
    "id": "cryo",
    "name": "Cryo Cannon",
    "shortName": "Cryo",
    "desc": "Cryo Cannon",
    "first": "w5-l1",
    "kind": "tower",
    "cost": 150,
    "up": [
      100,
      150
    ],
    "levels": [
      {
        "dmg": 40.6,
        "range": 9.5,
        "rate": 0.6,
        "splash": 2.4,
        "slow": 0.5
      },
      {
        "dmg": 58.4,
        "range": 9.5,
        "rate": 0.6,
        "splash": 2.4,
        "slow": 0.5
      },
      {
        "dmg": 81.2,
        "range": 9.5,
        "rate": 0.6,
        "splash": 2.4,
        "slow": 0.5
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Deep Freeze",
        "desc": "Deep Freeze",
        "cost": 215,
        "stats": {
          "dmg": 87.5,
          "range": 10.0,
          "rate": 0.6,
          "splash": 3.0,
          "freezeEvery": 5,
          "freezeTime": 1.2
        }
      },
      "b": {
        "id": "b",
        "name": "Ice Lance",
        "desc": "Ice Lance",
        "cost": 215,
        "stats": {
          "dmg": 148.3,
          "range": 10.5,
          "rate": 0.55,
          "splash": 1.4
        }
      }
    },
    "behavior": "ember",
    "damageType": "frost",
    "groundOnly": true,
    "reward": [
      "a",
      "w6-l1"
    ]
  },
  "rocket": {
    "id": "rocket",
    "name": "Rocket Launcher",
    "shortName": "Rocket",
    "desc": "Rocket Launcher",
    "first": "w5-l2",
    "kind": "tower",
    "cost": 155,
    "up": [
      105,
      155
    ],
    "levels": [
      {
        "dmg": 31.2,
        "range": 11.0,
        "rate": 0.6,
        "splash": 2.2
      },
      {
        "dmg": 45.0,
        "range": 11.0,
        "rate": 0.6,
        "splash": 2.2
      },
      {
        "dmg": 62.5,
        "range": 11.0,
        "rate": 0.6,
        "splash": 2.2
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Swarm Rockets",
        "desc": "Swarm Rockets",
        "cost": 220,
        "stats": {
          "dmg": 36.8,
          "range": 11.5,
          "rate": 0.6,
          "splash": 2.2,
          "multi": 3
        }
      },
      "b": {
        "id": "b",
        "name": "Bunker Buster",
        "desc": "Bunker Buster",
        "cost": 220,
        "stats": {
          "dmg": 119.5,
          "range": 11.5,
          "rate": 0.5,
          "splash": 1.6,
          "armorShred": 3
        }
      }
    },
    "behavior": "ember",
    "damageType": "physical",
    "reward": [
      "a",
      "w6-l1"
    ]
  },
  "prism": {
    "id": "prism",
    "name": "Prism Tower",
    "shortName": "Prism",
    "desc": "Prism Tower",
    "first": "w5-l3",
    "kind": "tower",
    "cost": 165,
    "up": [
      110,
      165
    ],
    "levels": [
      {
        "dmg": 13.5,
        "range": 9.5,
        "rate": 1.3,
        "chain": 3,
        "chainRange": 4.2
      },
      {
        "dmg": 19.5,
        "range": 9.5,
        "rate": 1.3,
        "chain": 3,
        "chainRange": 4.2
      },
      {
        "dmg": 27.0,
        "range": 9.5,
        "rate": 1.3,
        "chain": 3,
        "chainRange": 4.2
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Rainbow Prism",
        "desc": "Rainbow Prism",
        "cost": 230,
        "stats": {
          "dmg": 28.7,
          "range": 10.0,
          "rate": 1.35,
          "chain": 5,
          "chainRange": 4.8
        }
      },
      "b": {
        "id": "b",
        "name": "Solar Prism",
        "desc": "Solar Prism",
        "cost": 230,
        "stats": {
          "dmg": 38.2,
          "range": 10.5,
          "rate": 1.4,
          "chain": 2,
          "beamRamp": 0.4
        }
      }
    },
    "behavior": "tesla",
    "damageType": "laser",
    "reward": [
      "a",
      "w6-l1"
    ]
  },
  "shocktrap": {
    "id": "shocktrap",
    "name": "Shock Trap",
    "shortName": "Shock",
    "desc": "Shock Trap",
    "first": "w5-l4",
    "kind": "trail",
    "cost": 120,
    "up": [
      80,
      125
    ],
    "levels": [
      {
        "dps": 44.5,
        "radius": 2.8,
        "freezeEvery": 4,
        "freezeTime": 0.8
      },
      {
        "dps": 64.0,
        "radius": 2.8,
        "freezeEvery": 4,
        "freezeTime": 0.8
      },
      {
        "dps": 88.9,
        "radius": 2.8,
        "freezeEvery": 4,
        "freezeTime": 0.8
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Storm Trap",
        "desc": "Storm Trap",
        "cost": 185,
        "stats": {
          "dps": 104.6,
          "radius": 3.4,
          "freezeEvery": 4,
          "freezeTime": 0.8
        }
      },
      "b": {
        "id": "b",
        "name": "Overload Trap",
        "desc": "Overload Trap",
        "cost": 185,
        "stats": {
          "dps": 143.9,
          "radius": 2.8,
          "freezeEvery": 6,
          "freezeTime": 0.6
        }
      }
    },
    "behavior": "spike",
    "damageType": "electric",
    "groundOnly": true,
    "fieldLimit": 2
  },
  "plasma": {
    "id": "plasma",
    "name": "Plasma Cannon",
    "shortName": "Plasma",
    "desc": "Plasma Cannon",
    "first": "w5-l5",
    "kind": "tower",
    "cost": 190,
    "up": [
      130,
      190
    ],
    "levels": [
      {
        "dmg": 54.8,
        "range": 10.0,
        "rate": 0.45,
        "splash": 3.0
      },
      {
        "dmg": 78.8,
        "range": 10.0,
        "rate": 0.45,
        "splash": 3.0
      },
      {
        "dmg": 109.5,
        "range": 10.0,
        "rate": 0.45,
        "splash": 3.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Plasma Storm",
        "desc": "Plasma Storm",
        "cost": 260,
        "stats": {
          "dmg": 114.0,
          "range": 10.5,
          "rate": 0.48,
          "splash": 3.9
        }
      },
      "b": {
        "id": "b",
        "name": "Sun Core",
        "desc": "Sun Core",
        "cost": 260,
        "stats": {
          "dmg": 209.7,
          "range": 11.0,
          "rate": 0.4,
          "splash": 2.2
        }
      }
    },
    "behavior": "ember",
    "damageType": "fire",
    "reward": [
      "a",
      "w6-l1"
    ]
  },
  "drone": {
    "id": "drone",
    "name": "Drone Bay",
    "shortName": "Drone",
    "desc": "Drone Bay",
    "first": "w6-l1",
    "kind": "tower",
    "cost": 170,
    "up": [
      115,
      170
    ],
    "levels": [
      {
        "dmg": 10.9,
        "range": 14.0,
        "rate": 1.2,
        "multi": 2
      },
      {
        "dmg": 15.6,
        "range": 14.0,
        "rate": 1.2,
        "multi": 2
      },
      {
        "dmg": 21.7,
        "range": 14.0,
        "rate": 1.2,
        "multi": 2
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Drone Swarm",
        "desc": "Drone Swarm",
        "cost": 240,
        "stats": {
          "dmg": 20.5,
          "range": 15.0,
          "rate": 1.25,
          "multi": 4
        }
      },
      "b": {
        "id": "b",
        "name": "Hunter Drones",
        "desc": "Hunter Drones",
        "cost": 240,
        "stats": {
          "dmg": 42.2,
          "range": 15.0,
          "rate": 1.1,
          "multi": 1
        }
      }
    },
    "behavior": "archer",
    "damageType": "physical",
    "reward": [
      "a",
      "w7-l1"
    ]
  },
  "sonic": {
    "id": "sonic",
    "name": "Sonic Cannon",
    "shortName": "Sonic",
    "desc": "Sonic Cannon",
    "first": "w6-l2",
    "kind": "trail",
    "cost": 160,
    "up": [
      110,
      160
    ],
    "levels": [
      {
        "dps": 15.0,
        "radius": 3.0,
        "slow": 0.5,
        "pullEvery": 2.4,
        "pullStrength": 0.03,
        "hitsAir": true
      },
      {
        "dps": 21.6,
        "radius": 3.0,
        "slow": 0.5,
        "pullEvery": 2.4,
        "pullStrength": 0.03,
        "hitsAir": true
      },
      {
        "dps": 30,
        "radius": 3.0,
        "slow": 0.5,
        "pullEvery": 2.4,
        "pullStrength": 0.03,
        "hitsAir": true
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Shockwave",
        "desc": "Shockwave",
        "cost": 230,
        "stats": {
          "dps": 34,
          "radius": 3.6,
          "slow": 0.5,
          "pullEvery": 2.0,
          "pullStrength": 0.035,
          "hitsAir": true
        }
      },
      "b": {
        "id": "b",
        "name": "Resonator",
        "desc": "Resonator",
        "cost": 230,
        "stats": {
          "dps": 50,
          "radius": 3.0,
          "slow": 0.45,
          "pullEvery": 2.6,
          "pullStrength": 0.03,
          "hitsAir": true,
          "armorShred": 3
        }
      }
    },
    "behavior": "gravity",
    "damageType": "physical",
    "fieldLimit": 2
  },
  "radar": {
    "id": "radar",
    "name": "Radar Tower",
    "shortName": "Radar",
    "desc": "Radar Tower",
    "first": "w6-l3",
    "kind": "tower",
    "cost": 120,
    "up": [
      80,
      120
    ],
    "levels": [
      {
        "dmg": 9.0,
        "range": 11.0,
        "rate": 1.0
      },
      {
        "dmg": 12.96,
        "range": 11.0,
        "rate": 1.0
      },
      {
        "dmg": 18,
        "range": 11.0,
        "rate": 1.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Wide Radar",
        "desc": "Wide Radar",
        "cost": 180,
        "stats": {
          "dmg": 18,
          "range": 14.0,
          "rate": 1.0
        }
      },
      "b": {
        "id": "b",
        "name": "Target Lock",
        "desc": "Target Lock",
        "cost": 180,
        "stats": {
          "dmg": 60,
          "range": 12.0,
          "rate": 0.9
        }
      }
    },
    "behavior": "archer",
    "damageType": "physical",
    "detects": true,
    "problem": "camo fliers"
  },
  "missile": {
    "id": "missile",
    "name": "Missile Silo",
    "shortName": "Missile",
    "desc": "Missile Silo",
    "first": "w6-l4",
    "kind": "tower",
    "cost": 200,
    "up": [
      135,
      200
    ],
    "levels": [
      {
        "dmg": 72.0,
        "range": 30.0,
        "rate": 0.3,
        "splash": 2.4
      },
      {
        "dmg": 103.7,
        "range": 30.0,
        "rate": 0.3,
        "splash": 2.4
      },
      {
        "dmg": 144.0,
        "range": 30.0,
        "rate": 0.3,
        "splash": 2.4
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Cluster Missiles",
        "desc": "Cluster Missiles",
        "cost": 270,
        "stats": {
          "dmg": 144.0,
          "range": 30.0,
          "rate": 0.3,
          "splash": 3.6
        }
      },
      "b": {
        "id": "b",
        "name": "Bunker Missiles",
        "desc": "Bunker Missiles",
        "cost": 270,
        "stats": {
          "dmg": 271.1,
          "range": 30.0,
          "rate": 0.27,
          "splash": 1.8
        }
      }
    },
    "behavior": "rail",
    "damageType": "physical",
    "reward": [
      "a",
      "w7-l1"
    ]
  },
  "orbital": {
    "id": "orbital",
    "name": "Orbital Laser",
    "shortName": "Orbital",
    "desc": "Orbital Laser",
    "first": "w6-l5",
    "kind": "tower",
    "cost": 230,
    "up": [
      155,
      230
    ],
    "levels": [
      {
        "dmg": 11.9,
        "range": 30.0,
        "rate": 1.0,
        "chain": 1,
        "beamRamp": 0.5
      },
      {
        "dmg": 17.1,
        "range": 30.0,
        "rate": 1.0,
        "chain": 1,
        "beamRamp": 0.5
      },
      {
        "dmg": 23.7,
        "range": 30.0,
        "rate": 1.0,
        "chain": 1,
        "beamRamp": 0.5
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Sweeping Orbit",
        "desc": "Sweeping Orbit",
        "cost": 300,
        "stats": {
          "dmg": 23.7,
          "range": 30.0,
          "rate": 1.0,
          "chain": 3,
          "chainRange": 4.5,
          "beamRamp": 0.5
        }
      },
      "b": {
        "id": "b",
        "name": "Focused Orbit",
        "desc": "Focused Orbit",
        "cost": 300,
        "stats": {
          "dmg": 31.6,
          "range": 30.0,
          "rate": 1.0,
          "chain": 1,
          "beamRamp": 0.8
        }
      }
    },
    "behavior": "tesla",
    "damageType": "laser",
    "reward": [
      "a",
      "w7-l1"
    ]
  },
  "chrono": {
    "id": "chrono",
    "name": "Chrono Tower",
    "shortName": "Chrono",
    "desc": "Chrono Tower",
    "first": "w7-l1",
    "kind": "tower",
    "cost": 150,
    "up": [
      100,
      150
    ],
    "levels": [
      {
        "range": 9.0,
        "slow": 0.55,
        "dps": 6.0
      },
      {
        "range": 9.0,
        "slow": 0.55,
        "dps": 8.64
      },
      {
        "range": 9.0,
        "slow": 0.55,
        "dps": 12
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Time Lock",
        "desc": "Time Lock",
        "cost": 215,
        "stats": {
          "range": 9.5,
          "slow": 0.6,
          "dps": 12,
          "freezeEvery": 5,
          "freezeTime": 1.6
        }
      },
      "b": {
        "id": "b",
        "name": "Decay Field",
        "desc": "Decay Field",
        "cost": 215,
        "stats": {
          "range": 9.5,
          "slow": 0.5,
          "dps": 30
        }
      }
    },
    "behavior": "frost",
    "damageType": "physical",
    "slowsAir": true
  },
  "arclance": {
    "id": "arclance",
    "name": "Arc Lance",
    "shortName": "Arc",
    "desc": "Arc Lance",
    "first": "w7-l2",
    "kind": "tower",
    "cost": 190,
    "up": [
      130,
      190
    ],
    "levels": [
      {
        "dmg": 38.7,
        "range": 12.0,
        "rate": 0.7
      },
      {
        "dmg": 55.8,
        "range": 12.0,
        "rate": 0.7
      },
      {
        "dmg": 77.4,
        "range": 12.0,
        "rate": 0.7
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Arc Spear",
        "desc": "Arc Spear",
        "cost": 260,
        "stats": {
          "dmg": 84.4,
          "range": 12.5,
          "rate": 0.7,
          "pierceCount": 4
        }
      },
      "b": {
        "id": "b",
        "name": "Breaker Lance",
        "desc": "Breaker Lance",
        "cost": 260,
        "stats": {
          "dmg": 126.6,
          "range": 12.5,
          "rate": 0.65,
          "armorShred": 4
        }
      }
    },
    "behavior": "rail",
    "damageType": "electric",
    "reward": [
      "a",
      "w8-l1"
    ]
  },
  "nanite": {
    "id": "nanite",
    "name": "Nanite Hive",
    "shortName": "Nanite",
    "desc": "Nanite Hive",
    "first": "w7-l3",
    "kind": "tower",
    "cost": 180,
    "up": [
      120,
      180
    ],
    "levels": [
      {
        "dmg": 20.2,
        "range": 8.0,
        "rate": 1.3,
        "splash": 2.2,
        "armorShred": 5
      },
      {
        "dmg": 29.0,
        "range": 8.0,
        "rate": 1.3,
        "splash": 2.2,
        "armorShred": 5
      },
      {
        "dmg": 40.4,
        "range": 8.0,
        "rate": 1.3,
        "splash": 2.2,
        "armorShred": 5
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Nanite Cloud",
        "desc": "Nanite Cloud",
        "cost": 250,
        "stats": {
          "dmg": 44.4,
          "range": 8.5,
          "rate": 1.3,
          "splash": 3.0,
          "armorShred": 6
        }
      },
      "b": {
        "id": "b",
        "name": "Devourer Hive",
        "desc": "Devourer Hive",
        "cost": 250,
        "stats": {
          "dmg": 70.6,
          "range": 8.5,
          "rate": 1.1,
          "armorShred": 6
        }
      }
    },
    "behavior": "acid",
    "damageType": "acid",
    "groundOnly": true,
    "reward": [
      "a",
      "w8-l1"
    ]
  },
  "ion": {
    "id": "ion",
    "name": "Ion Beam",
    "shortName": "Ion",
    "desc": "Ion Beam",
    "first": "w7-l4",
    "kind": "tower",
    "cost": 210,
    "up": [
      140,
      210
    ],
    "levels": [
      {
        "dmg": 14.1,
        "range": 10.0,
        "rate": 1.4,
        "chain": 1,
        "beamRamp": 0.45
      },
      {
        "dmg": 20.3,
        "range": 10.0,
        "rate": 1.4,
        "chain": 1,
        "beamRamp": 0.45
      },
      {
        "dmg": 28.1,
        "range": 10.0,
        "rate": 1.4,
        "chain": 1,
        "beamRamp": 0.45
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Ion Storm",
        "desc": "Ion Storm",
        "cost": 280,
        "stats": {
          "dmg": 28.1,
          "range": 10.5,
          "rate": 1.4,
          "chain": 3,
          "chainRange": 4.5,
          "beamRamp": 0.45
        }
      },
      "b": {
        "id": "b",
        "name": "Ion Spear",
        "desc": "Ion Spear",
        "cost": 280,
        "stats": {
          "dmg": 36.3,
          "range": 11.0,
          "rate": 1.5,
          "chain": 1,
          "beamRamp": 0.75
        }
      }
    },
    "behavior": "tesla",
    "damageType": "laser",
    "reward": [
      "a",
      "w8-l1"
    ],
    "problem": "phase",
    "breaksPhase": 3
  },
  "phasesniper": {
    "id": "phasesniper",
    "name": "Phase Sniper",
    "shortName": "Phase",
    "desc": "Phase Sniper",
    "first": "w7-l5",
    "kind": "tower",
    "cost": 220,
    "up": [
      150,
      220
    ],
    "levels": [
      {
        "dmg": 41.2,
        "range": 14.0,
        "rate": 0.55
      },
      {
        "dmg": 59.4,
        "range": 14.0,
        "rate": 0.55
      },
      {
        "dmg": 82.5,
        "range": 14.0,
        "rate": 0.55
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Ghost Round",
        "desc": "Ghost Round",
        "cost": 290,
        "stats": {
          "dmg": 88.0,
          "range": 15.0,
          "rate": 0.55,
          "pierceCount": 3
        }
      },
      "b": {
        "id": "b",
        "name": "Void Round",
        "desc": "Void Round",
        "cost": 290,
        "stats": {
          "dmg": 154.0,
          "range": 15.0,
          "rate": 0.5
        }
      }
    },
    "behavior": "rail",
    "damageType": "true",
    "detects": true,
    "reward": [
      "a",
      "w8-l1"
    ]
  },
  "photon": {
    "id": "photon",
    "name": "Photon Cannon",
    "shortName": "Photon",
    "desc": "Photon Cannon",
    "first": "w8-l1",
    "kind": "tower",
    "cost": 260,
    "up": [
      175,
      260
    ],
    "levels": [
      {
        "dmg": 47.0,
        "range": 11.0,
        "rate": 0.45,
        "splash": 3.0
      },
      {
        "dmg": 67.7,
        "range": 11.0,
        "rate": 0.45,
        "splash": 3.0
      },
      {
        "dmg": 94.0,
        "range": 11.0,
        "rate": 0.45,
        "splash": 3.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Photon Burst",
        "desc": "Photon Burst",
        "cost": 340,
        "stats": {
          "dmg": 94.0,
          "range": 11.5,
          "rate": 0.48,
          "splash": 4.0
        }
      },
      "b": {
        "id": "b",
        "name": "Photon Lance",
        "desc": "Photon Lance",
        "cost": 340,
        "stats": {
          "dmg": 188.1,
          "range": 12.0,
          "rate": 0.42,
          "splash": 1.8
        }
      }
    },
    "behavior": "ember",
    "damageType": "true"
  },
  "photonspire": {
    "id": "photonspire",
    "name": "Photon Spire",
    "shortName": "Photon",
    "desc": "Photon Spire",
    "first": "w8-l2",
    "kind": "tower",
    "cost": 270,
    "up": [
      180,
      270
    ],
    "levels": [
      {
        "dmg": 16.2,
        "range": 10.0,
        "rate": 1.2,
        "chain": 4,
        "chainRange": 4.5
      },
      {
        "dmg": 23.3,
        "range": 10.0,
        "rate": 1.2,
        "chain": 4,
        "chainRange": 4.5
      },
      {
        "dmg": 32.3,
        "range": 10.0,
        "rate": 1.2,
        "chain": 4,
        "chainRange": 4.5
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Photon Web",
        "desc": "Photon Web",
        "cost": 350,
        "stats": {
          "dmg": 33.3,
          "range": 10.5,
          "rate": 1.25,
          "chain": 6,
          "chainRange": 5.0
        }
      },
      "b": {
        "id": "b",
        "name": "Photon Arc",
        "desc": "Photon Arc",
        "cost": 350,
        "stats": {
          "dmg": 50.8,
          "range": 11.0,
          "rate": 1.3,
          "chain": 2
        }
      }
    },
    "behavior": "tesla",
    "damageType": "true"
  },
  "starfall": {
    "id": "starfall",
    "name": "Starfall Array",
    "shortName": "Starfall",
    "desc": "Starfall Array",
    "first": "w8-l3",
    "kind": "tower",
    "cost": 290,
    "up": [
      195,
      290
    ],
    "levels": [
      {
        "dmg": 30.6,
        "range": 13.0,
        "rate": 0.7,
        "splash": 3.6
      },
      {
        "dmg": 44.0,
        "range": 13.0,
        "rate": 0.7,
        "splash": 3.6
      },
      {
        "dmg": 61.1,
        "range": 13.0,
        "rate": 0.7,
        "splash": 3.6
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Meteor Rain",
        "desc": "Meteor Rain",
        "cost": 370,
        "stats": {
          "dmg": 64.5,
          "range": 14.0,
          "rate": 0.72,
          "splash": 4.6
        }
      },
      "b": {
        "id": "b",
        "name": "Star Spear",
        "desc": "Star Spear",
        "cost": 370,
        "stats": {
          "dmg": 129.0,
          "range": 14.0,
          "rate": 0.6,
          "splash": 2.4
        }
      }
    },
    "behavior": "ember",
    "damageType": "true"
  },
  "nova": {
    "id": "nova",
    "name": "Nova Bomb",
    "shortName": "Nova",
    "desc": "Nova Bomb",
    "first": "w8-l4",
    "kind": "tower",
    "cost": 300,
    "up": [
      200,
      300
    ],
    "levels": [
      {
        "dmg": 193.6,
        "range": 9.0,
        "rate": 0.16,
        "splash": 5.0
      },
      {
        "dmg": 278.8,
        "range": 9.0,
        "rate": 0.16,
        "splash": 5.0
      },
      {
        "dmg": 387.2,
        "range": 9.0,
        "rate": 0.16,
        "splash": 5.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Supernova",
        "desc": "Supernova",
        "cost": 380,
        "stats": {
          "dmg": 424.1,
          "range": 9.5,
          "rate": 0.17,
          "splash": 6.0
        }
      },
      "b": {
        "id": "b",
        "name": "Nova Shell",
        "desc": "Nova Shell",
        "cost": 380,
        "stats": {
          "dmg": 645.4,
          "range": 9.5,
          "rate": 0.15,
          "splash": 3.5
        }
      }
    },
    "behavior": "ember",
    "damageType": "true"
  },
  "fortress": {
    "id": "fortress",
    "name": "Photon Fortress",
    "shortName": "Photon",
    "desc": "Photon Fortress",
    "first": "w8-l5",
    "kind": "tower",
    "cost": 360,
    "up": [
      240,
      360
    ],
    "levels": [
      {
        "dmg": 159.0,
        "range": 30.0,
        "rate": 0.12,
        "splash": 6.0
      },
      {
        "dmg": 229.0,
        "range": 30.0,
        "rate": 0.12,
        "splash": 6.0
      },
      {
        "dmg": 318.0,
        "range": 30.0,
        "rate": 0.12,
        "splash": 6.0
      }
    ],
    "spec": {
      "a": {
        "id": "a",
        "name": "Dawn Fortress",
        "desc": "Dawn Fortress",
        "cost": 450,
        "stats": {
          "dmg": 339.2,
          "range": 30.0,
          "rate": 0.13,
          "splash": 8.0
        }
      },
      "b": {
        "id": "b",
        "name": "Final Light",
        "desc": "Final Light",
        "cost": 450,
        "stats": {
          "dmg": 583.0,
          "range": 30.0,
          "rate": 0.12,
          "splash": 4.0
        }
      }
    },
    "behavior": "ember",
    "damageType": "true"
  }
};
