// Lab-only World 4 stand-in levels (Power Plan step 2).
// Mirrors tools/power-plan/w4_patch.py, w4_waves.json, and fix.ts.
// IMPORTANT: Imported ONLY by the Balance Lab and its worker. Never touches game LEVELS or LEVEL_ORDER.

import {
  ALL_DEFENDER_ORDER,
  CREATURES,
  CreatureType,
  DEFENDERS,
  DefenderType,
  DifficultyId,
  LevelConfig,
  LEVELS,
  WaveDef,
  WaveGroup,
} from '../../data/level1';
import type { SimExtraDefenderDef } from '../sim';
import {
  PLANNED_CREATURE_ORDER,
  PLANNED_CREATURES,
  PlannedCreatureType,
} from './plannedCreatures';
import {
  PLANNED_DEFENDER_ORDER,
  PLANNED_DEFENDERS,
  PlannedDefenderType,
} from './plannedDefs';

export type PlannedWorldId = 'w4' | 'w5' | 'w6' | 'w7' | 'w8';

export type PlannedW4LevelId = 'w4-l1' | 'w4-l2' | 'w4-l3' | 'w4-l4' | 'w4-l5';

export type PlannedW5ToW8LevelId =
  | 'w5-l1'
  | 'w5-l2'
  | 'w5-l3'
  | 'w5-l4'
  | 'w5-l5'
  | 'w6-l1'
  | 'w6-l2'
  | 'w6-l3'
  | 'w6-l4'
  | 'w6-l5'
  | 'w7-l1'
  | 'w7-l2'
  | 'w7-l3'
  | 'w7-l4'
  | 'w7-l5'
  | 'w8-l1'
  | 'w8-l2'
  | 'w8-l3'
  | 'w8-l4'
  | 'w8-l5';

export type PlannedLevelId = PlannedW4LevelId | PlannedW5ToW8LevelId;

export interface PlannedLevelConfig extends Omit<LevelConfig, 'id' | 'worldId' | 'defenders'> {
  id: PlannedLevelId;
  worldId: PlannedWorldId;
  defenders: Array<DefenderType | PlannedDefenderType>;
  borrowedFrom: string;
  newestTower: PlannedDefenderType;
  lockedSpecs: Partial<Record<DefenderType | PlannedDefenderType, 'a' | 'b'>>;
  economy: {
    readingPayMult: number;
    waveKillCap: number;
  };
}

export interface PlannedWorldMeta {
  id: PlannedWorldId;
  num: number;
  name: string;
  levelIds: readonly PlannedLevelId[];
}

export const PLANNED_WORLD_ORDER: readonly PlannedWorldId[] = [
  'w4',
  'w5',
  'w6',
  'w7',
  'w8',
] as const;

export const PLANNED_WORLDS: Record<PlannedWorldId, PlannedWorldMeta> = {
  w4: {
    id: 'w4',
    num: 4,
    name: 'World 4: The Drowned Coast',
    levelIds: ['w4-l1', 'w4-l2', 'w4-l3', 'w4-l4', 'w4-l5'],
  },
  w5: {
    id: 'w5',
    num: 5,
    name: 'World 5: The Ashfall Caldera',
    levelIds: ['w5-l1', 'w5-l2', 'w5-l3', 'w5-l4', 'w5-l5'],
  },
  w6: {
    id: 'w6',
    num: 6,
    name: 'World 6: Skyport Zero',
    levelIds: ['w6-l1', 'w6-l2', 'w6-l3', 'w6-l4', 'w6-l5'],
  },
  w7: {
    id: 'w7',
    num: 7,
    name: 'World 7: The Sunken Vault',
    levelIds: ['w7-l1', 'w7-l2', 'w7-l3', 'w7-l4', 'w7-l5'],
  },
  w8: {
    id: 'w8',
    num: 8,
    name: 'World 8: The Rift Core',
    levelIds: ['w8-l1', 'w8-l2', 'w8-l3', 'w8-l4', 'w8-l5'],
  },
};

export const PLANNED_W5_TO_W8_ORDER: readonly PlannedW5ToW8LevelId[] = [
  'w5-l1',
  'w5-l2',
  'w5-l3',
  'w5-l4',
  'w5-l5',
  'w6-l1',
  'w6-l2',
  'w6-l3',
  'w6-l4',
  'w6-l5',
  'w7-l1',
  'w7-l2',
  'w7-l3',
  'w7-l4',
  'w7-l5',
  'w8-l1',
  'w8-l2',
  'w8-l3',
  'w8-l4',
  'w8-l5',
] as const;

export const PLANNED_LEVEL_ORDER: readonly PlannedLevelId[] = [
  'w4-l1',
  'w4-l2',
  'w4-l3',
  'w4-l4',
  'w4-l5',
  ...PLANNED_W5_TO_W8_ORDER,
] as const;

/** Default starting balance scales (Hard/Expert for Worlds 4 to 8 from fix round 4, S-141: Rail x0.85, Sentinel Lens in World 4, wave fixes for W5-L2, W7-L1, W8-L4). */
export const PLANNED_DEFAULT_BALANCE: Record<
  PlannedLevelId,
  Record<DifficultyId, number>
> = {
  'w4-l1': { easy: 0.28, normal: 0.46, hard: 0.287, expert: 0.287 },
  'w4-l2': { easy: 0.19, normal: 0.35, hard: 0.301, expert: 0.333 },
  'w4-l3': { easy: 0.27, normal: 0.38, hard: 0.282, expert: 0.296 },
  'w4-l4': { easy: 0.3, normal: 0.41, hard: 0.28, expert: 0.289 },
  'w4-l5': { easy: 0.24, normal: 0.29, hard: 0.243, expert: 0.257 },
  'w5-l1': { easy: 0.25, normal: 0.4, hard: 0.149, expert: 0.185 },
  'w5-l2': { easy: 0.25, normal: 0.4, hard: 0.378, expert: 0.366 },
  'w5-l3': { easy: 0.25, normal: 0.4, hard: 0.279, expert: 0.281 },
  'w5-l4': { easy: 0.25, normal: 0.4, hard: 0.282, expert: 0.291 },
  'w5-l5': { easy: 0.25, normal: 0.4, hard: 0.387, expert: 0.371 },
  'w6-l1': { easy: 0.25, normal: 0.4, hard: 0.287, expert: 0.276 },
  'w6-l2': { easy: 0.25, normal: 0.4, hard: 0.314, expert: 0.321 },
  'w6-l3': { easy: 0.25, normal: 0.4, hard: 0.488, expert: 0.454 },
  'w6-l4': { easy: 0.25, normal: 0.4, hard: 0.369, expert: 0.346 },
  'w6-l5': { easy: 0.25, normal: 0.4, hard: 0.299, expert: 0.325 },
  'w7-l1': { easy: 0.25, normal: 0.4, hard: 0.423, expert: 0.451 },
  'w7-l2': { easy: 0.25, normal: 0.4, hard: 0.525, expert: 0.531 },
  'w7-l3': { easy: 0.25, normal: 0.4, hard: 0.559, expert: 0.529 },
  'w7-l4': { easy: 0.25, normal: 0.4, hard: 0.225, expert: 0.263 },
  'w7-l5': { easy: 0.25, normal: 0.4, hard: 0.259, expert: 0.276 },
  'w8-l1': { easy: 0.25, normal: 0.4, hard: 0.503, expert: 0.516 },
  'w8-l2': { easy: 0.25, normal: 0.4, hard: 0.342, expert: 0.344 },
  'w8-l3': { easy: 0.25, normal: 0.4, hard: 0.475, expert: 0.494 },
  'w8-l4': { easy: 0.25, normal: 0.4, hard: 0.501, expert: 0.521 },
  'w8-l5': { easy: 0.25, normal: 0.4, hard: 0.292, expert: 0.325 },
};

/** Fix D reach ratio from tools/power-plan/fix.ts. */
export function reachRatio(r: number | undefined): number {
  if (!r || r <= 8.6) return 1;
  const v =
    r <= 11
      ? 0.414 + ((0.581 - 0.414) * (r - 8.6)) / 2.4
      : 0.581 + ((0.581 - 0.414) * (r - 11)) / 2.4;
  return v / 0.414;
}

// S-144: towers built after the Power Plan locked (Dec 9) keep their planned place and planned numbers in the
// Power Plan, so the tower order and every Power Plan number stay as locked. The Flak Cannon is the first,
// the Flamethrower the second (S-152), the Harpoon Gun the third (S-163), the Laser Turret the fourth (S-169), the
// Tide Mortar the fifth (S-183), the Poison Fog the sixth (S-198), the Cryo Cannon the eighth (S-235; the Net Boat was the seventh), the Rocket Launcher the ninth (S-248), the Prism Tower the tenth (S-255).
export const BUILT_AT_PLAN_LOCK: DefenderType[] = ALL_DEFENDER_ORDER.filter(
  (t) => t !== 'flak' && t !== 'flame' && t !== 'harpoon' && t !== 'laser' && t !== 'mortar' && t !== 'fog' && t !== 'net' && t !== 'cryo' && t !== 'rocket' && t !== 'prism' && t !== 'plasma' && t !== 'drone' && t !== 'sonic' && t !== 'radar' && t !== 'missile' && t !== 'orbital' && t !== 'chrono' && t !== 'arclance' && t !== 'gammaray' && t !== 'ion' && t !== 'phasesniper' && t !== 'photon' && t !== 'photonspire' && t !== 'starfall' && t !== 'nova' && t !== 'fortress'
);

/**
 * Builds a fresh Lab-only defender map combining built towers and planned towers
 * (already sized with time-in-reach, never cut again).
 * Never mutates the game's DEFENDERS object.
 * Power Plan step 5 (Dec 9, 2026, S-142): Fix D and Piercing Rail pierceCount 3 now live in the
 * game's own DEFENDERS numbers, so built towers are copied as they are. applyFixD is kept so callers
 * do not change; it no longer cuts anything (cutting again would count D twice).
 */
export function buildPowerPlanDefenders(applyFixD = true): Record<string, SimExtraDefenderDef> {
  const out: Record<string, SimExtraDefenderDef> = {};

  for (const t of BUILT_AT_PLAN_LOCK) {
    const src = DEFENDERS[t];
    const levels = src.levels.map((l) => ({ ...l })) as [
      typeof src.levels[0],
      typeof src.levels[1],
      typeof src.levels[2],
    ];

    const cloneSpec = (sk: 'a' | 'b') => {
      const sp = src.spec[sk];
      return { ...sp, stats: { ...sp.stats } };
    };

    out[t] = {
      ...src,
      levels,
      spec: {
        a: cloneSpec('a'),
        b: cloneSpec('b'),
      },
    };
  }

  // Planned towers are already sized with time-in-reach counted (never apply Fix D again)
  for (const [k, def] of Object.entries(PLANNED_DEFENDERS)) {
    out[k] = {
      ...(def as unknown as SimExtraDefenderDef),
      levels: def.levels.map((l) => ({ ...l })) as [
        SimExtraDefenderDef['levels'][0],
        SimExtraDefenderDef['levels'][1],
        SimExtraDefenderDef['levels'][2],
      ],
      spec: {
        a: { ...def.spec.a, stats: { ...def.spec.a.stats } },
        b: { ...def.spec.b, stats: { ...def.spec.b.stats } },
      },
    };
  }

  return out;
}

const W4_RAW_WAVES: Record<
  PlannedW4LevelId,
  {
    name: string;
    start: number;
    balance: Record<DifficultyId, number>;
    waves: WaveDef[];
  }
> = {
  "w4-l1": {
    "name": "Saltglass Shore",
    "start": 580,
    "waves": [
      {
        "hp": 1.12,
        "groups": [
          {
            "type": "galewraith",
            "count": 5,
            "gap": 2.2
          },
          {
            "type": "shellback",
            "count": 2,
            "gap": 3,
            "delay": 4
          },
          {
            "type": "reefcrab",
            "count": 1,
            "gap": 1,
            "delay": 9
          }
        ]
      },
      {
        "hp": 1.3,
        "groups": [
          {
            "type": "galewraith",
            "count": 6,
            "gap": 1.8
          },
          {
            "type": "wyvern",
            "count": 3,
            "gap": 2,
            "delay": 3
          },
          {
            "type": "reefcrab",
            "count": 2,
            "gap": 2.6,
            "delay": 6
          },
          {
            "type": "gullswarm",
            "count": 3,
            "gap": 0.6,
            "delay": 11
          }
        ]
      },
      {
        "hp": 1.5,
        "groups": [
          {
            "type": "reefcrab",
            "count": 4,
            "gap": 2.4
          },
          {
            "type": "stormhawk",
            "count": 4,
            "gap": 1,
            "delay": 3
          },
          {
            "type": "galewraith",
            "count": 6,
            "gap": 1.5,
            "delay": 5
          },
          {
            "type": "gullswarm",
            "count": 6,
            "gap": 0.5,
            "delay": 10
          }
        ]
      },
      {
        "hp": 1.74,
        "groups": [
          {
            "type": "reefcrab",
            "count": 5,
            "gap": 2.2
          },
          {
            "type": "shellback",
            "count": 3,
            "gap": 2.4,
            "delay": 3
          },
          {
            "type": "wyvern",
            "count": 4,
            "gap": 1.8,
            "delay": 6
          },
          {
            "type": "gullswarm",
            "count": 8,
            "gap": 0.5,
            "delay": 9
          },
          {
            "type": "rimehound",
            "count": 5,
            "gap": 0.7,
            "delay": 13
          }
        ]
      },
      {
        "hp": 2.0,
        "groups": [
          {
            "type": "reefcrab",
            "count": 6,
            "gap": 2
          },
          {
            "type": "icegargoyle",
            "count": 3,
            "gap": 2.2,
            "delay": 3
          },
          {
            "type": "galewraith",
            "count": 8,
            "gap": 1.3,
            "delay": 5
          },
          {
            "type": "gullswarm",
            "count": 10,
            "gap": 0.45,
            "delay": 9
          },
          {
            "type": "cragtroll",
            "count": 3,
            "gap": 2.5,
            "delay": 12
          }
        ]
      },
      {
        "hp": 2.28,
        "groups": [
          {
            "type": "reefcrab",
            "count": 7,
            "gap": 1.8
          },
          {
            "type": "shellback",
            "count": 4,
            "gap": 2.2,
            "delay": 3
          },
          {
            "type": "wyvern",
            "count": 6,
            "gap": 1.5,
            "delay": 6
          },
          {
            "type": "gullswarm",
            "count": 12,
            "gap": 0.4,
            "delay": 9
          },
          {
            "type": "rimehound",
            "count": 8,
            "gap": 0.55,
            "delay": 13
          }
        ]
      },
      {
        "hp": 2.55,
        "groups": [
          {
            "type": "reefcrab",
            "count": 8,
            "gap": 1.6
          },
          {
            "type": "icegargoyle",
            "count": 4,
            "gap": 2,
            "delay": 3
          },
          {
            "type": "galewraith",
            "count": 10,
            "gap": 1.1,
            "delay": 5
          },
          {
            "type": "shellback",
            "count": 5,
            "gap": 2,
            "delay": 8
          },
          {
            "type": "gullswarm",
            "count": 16,
            "gap": 0.35,
            "delay": 14
          }
        ]
      }
    ],
    "balance": {
      "easy": 0.35,
      "normal": 0.45,
      "hard": 0.32,
      "expert": 0.38
    }
  },
  "w4-l2": {
    "name": "The Mirror Shoals",
    "start": 580,
    "waves": [
      {
        "hp": 1.12,
        "groups": [
          {
            "type": "reefcrab",
            "count": 4,
            "gap": 2.4
          },
          {
            "type": "gullswarm",
            "count": 4,
            "gap": 0.6,
            "delay": 4
          },
          {
            "type": "mirrorcrab",
            "count": 1,
            "gap": 1,
            "delay": 9
          }
        ]
      },
      {
        "hp": 1.3,
        "groups": [
          {
            "type": "reefcrab",
            "count": 4,
            "gap": 2.2
          },
          {
            "type": "mirrorcrab",
            "count": 3,
            "gap": 2.4,
            "delay": 3
          },
          {
            "type": "galewraith",
            "count": 5,
            "gap": 1.8,
            "delay": 6
          },
          {
            "type": "deeplurker",
            "count": 1,
            "gap": 1,
            "delay": 11
          }
        ]
      },
      {
        "hp": 1.5,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 5,
            "gap": 2.2
          },
          {
            "type": "gullswarm",
            "count": 8,
            "gap": 0.5,
            "delay": 3
          },
          {
            "type": "shellback",
            "count": 3,
            "gap": 2.4,
            "delay": 6
          },
          {
            "type": "deeplurker",
            "count": 1,
            "gap": 1,
            "delay": 10
          }
        ]
      },
      {
        "hp": 1.74,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 6,
            "gap": 2
          },
          {
            "type": "reefcrab",
            "count": 5,
            "gap": 2,
            "delay": 3
          },
          {
            "type": "wyvern",
            "count": 4,
            "gap": 1.8,
            "delay": 6
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 10
          }
        ]
      },
      {
        "hp": 2.0,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 7,
            "gap": 1.8
          },
          {
            "type": "gullswarm",
            "count": 10,
            "gap": 0.45,
            "delay": 3
          },
          {
            "type": "reefcrab",
            "count": 6,
            "gap": 1.8,
            "delay": 6
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 10
          },
          {
            "type": "rimehound",
            "count": 6,
            "gap": 0.6,
            "delay": 14
          }
        ]
      },
      {
        "hp": 2.28,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 8,
            "gap": 1.6
          },
          {
            "type": "icegargoyle",
            "count": 4,
            "gap": 2,
            "delay": 3
          },
          {
            "type": "reefcrab",
            "count": 7,
            "gap": 1.7,
            "delay": 6
          },
          {
            "type": "deeplurker",
            "count": 3,
            "gap": 3.5,
            "delay": 10
          }
        ]
      },
      {
        "hp": 2.55,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 9,
            "gap": 1.5
          },
          {
            "type": "gullswarm",
            "count": 12,
            "gap": 0.4,
            "delay": 3
          },
          {
            "type": "reefcrab",
            "count": 7,
            "gap": 1.6,
            "delay": 6
          },
          {
            "type": "deeplurker",
            "count": 4,
            "gap": 3,
            "delay": 14
          }
        ]
      }
    ],
    "balance": {
      "easy": 0.35,
      "normal": 0.45,
      "hard": 0.32,
      "expert": 0.38
    }
  },
  "w4-l3": {
    "name": "Siren Reef",
    "start": 580,
    "waves": [
      {
        "hp": 1.12,
        "groups": [
          {
            "type": "reefcrab",
            "count": 4,
            "gap": 2.4
          },
          {
            "type": "mirrorcrab",
            "count": 3,
            "gap": 2.4,
            "delay": 4
          },
          {
            "type": "siren",
            "count": 1,
            "gap": 1,
            "delay": 9
          }
        ]
      },
      {
        "hp": 1.3,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 4,
            "gap": 2.2
          },
          {
            "type": "gullswarm",
            "count": 6,
            "gap": 0.5,
            "delay": 3
          },
          {
            "type": "siren",
            "count": 2,
            "gap": 3,
            "delay": 6
          },
          {
            "type": "tiderunner",
            "count": 3,
            "gap": 0.8,
            "delay": 11
          }
        ]
      },
      {
        "hp": 1.5,
        "groups": [
          {
            "type": "reefcrab",
            "count": 5,
            "gap": 2.2
          },
          {
            "type": "siren",
            "count": 3,
            "gap": 2.6,
            "delay": 3
          },
          {
            "type": "tiderunner",
            "count": 6,
            "gap": 0.6,
            "delay": 7
          },
          {
            "type": "wyvern",
            "count": 3,
            "gap": 2,
            "delay": 10
          }
        ]
      },
      {
        "hp": 1.74,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 6,
            "gap": 2
          },
          {
            "type": "siren",
            "count": 3,
            "gap": 2.4,
            "delay": 3
          },
          {
            "type": "deeplurker",
            "count": 1,
            "gap": 1,
            "delay": 6
          },
          {
            "type": "tiderunner",
            "count": 8,
            "gap": 0.55,
            "delay": 10
          },
          {
            "type": "gullswarm",
            "count": 8,
            "gap": 0.45,
            "delay": 13
          }
        ]
      },
      {
        "hp": 2.0,
        "groups": [
          {
            "type": "reefcrab",
            "count": 7,
            "gap": 1.8
          },
          {
            "type": "siren",
            "count": 4,
            "gap": 2.2,
            "delay": 3
          },
          {
            "type": "icegargoyle",
            "count": 3,
            "gap": 2.2,
            "delay": 6
          },
          {
            "type": "tiderunner",
            "count": 10,
            "gap": 0.5,
            "delay": 10
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 13
          }
        ]
      },
      {
        "hp": 2.28,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 8,
            "gap": 1.6
          },
          {
            "type": "siren",
            "count": 5,
            "gap": 2,
            "delay": 3
          },
          {
            "type": "gullswarm",
            "count": 12,
            "gap": 0.4,
            "delay": 6
          },
          {
            "type": "tiderunner",
            "count": 10,
            "gap": 0.45,
            "delay": 10
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 13
          }
        ]
      },
      {
        "hp": 2.55,
        "groups": [
          {
            "type": "reefcrab",
            "count": 8,
            "gap": 1.6
          },
          {
            "type": "siren",
            "count": 6,
            "gap": 1.8,
            "delay": 3
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 6
          },
          {
            "type": "mirrorcrab",
            "count": 6,
            "gap": 1.6,
            "delay": 9
          },
          {
            "type": "tiderunner",
            "count": 14,
            "gap": 0.4,
            "delay": 14
          }
        ]
      }
    ],
    "balance": {
      "easy": 0.35,
      "normal": 0.45,
      "hard": 0.32,
      "expert": 0.38
    }
  },
  "w4-l4": {
    "name": "Barnacle Wreck",
    "start": 580,
    "waves": [
      {
        "hp": 1.12,
        "groups": [
          {
            "type": "tiderunner",
            "count": 4,
            "gap": 1.0
          },
          {
            "type": "siren",
            "count": 2,
            "gap": 3,
            "delay": 4
          },
          {
            "type": "barnaclebrute",
            "count": 1,
            "gap": 1,
            "delay": 9
          }
        ]
      },
      {
        "hp": 1.3,
        "groups": [
          {
            "type": "reefcrab",
            "count": 5,
            "gap": 2.2
          },
          {
            "type": "jellydrifter",
            "count": 3,
            "gap": 1.8,
            "delay": 3
          },
          {
            "type": "barnaclebrute",
            "count": 2,
            "gap": 3,
            "delay": 7
          },
          {
            "type": "tiderunner",
            "count": 4,
            "gap": 0.7,
            "delay": 11
          }
        ]
      },
      {
        "hp": 1.5,
        "groups": [
          {
            "type": "barnaclebrute",
            "count": 4,
            "gap": 2.6
          },
          {
            "type": "jellydrifter",
            "count": 5,
            "gap": 1.6,
            "delay": 3
          },
          {
            "type": "siren",
            "count": 3,
            "gap": 2.4,
            "delay": 6
          },
          {
            "type": "mirrorcrab",
            "count": 4,
            "gap": 2.2,
            "delay": 9
          }
        ]
      },
      {
        "hp": 1.74,
        "groups": [
          {
            "type": "barnaclebrute",
            "count": 5,
            "gap": 2.4
          },
          {
            "type": "gullswarm",
            "count": 10,
            "gap": 0.45,
            "delay": 3
          },
          {
            "type": "siren",
            "count": 3,
            "gap": 2.2,
            "delay": 6
          },
          {
            "type": "jellydrifter",
            "count": 6,
            "gap": 1.4,
            "delay": 9
          },
          {
            "type": "deeplurker",
            "count": 1,
            "gap": 1,
            "delay": 12
          }
        ]
      },
      {
        "hp": 2.0,
        "groups": [
          {
            "type": "barnaclebrute",
            "count": 6,
            "gap": 2.2
          },
          {
            "type": "jellydrifter",
            "count": 7,
            "gap": 1.3,
            "delay": 3
          },
          {
            "type": "tiderunner",
            "count": 10,
            "gap": 0.5,
            "delay": 6
          },
          {
            "type": "mirrorcrab",
            "count": 6,
            "gap": 1.8,
            "delay": 9
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 12
          }
        ]
      },
      {
        "hp": 2.28,
        "groups": [
          {
            "type": "barnaclebrute",
            "count": 7,
            "gap": 2
          },
          {
            "type": "siren",
            "count": 4,
            "gap": 2,
            "delay": 3
          },
          {
            "type": "jellydrifter",
            "count": 8,
            "gap": 1.2,
            "delay": 6
          },
          {
            "type": "reefcrab",
            "count": 7,
            "gap": 1.7,
            "delay": 9
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 12
          }
        ]
      },
      {
        "hp": 2.55,
        "groups": [
          {
            "type": "jellydrifter",
            "count": 8,
            "gap": 1.2
          },
          {
            "type": "siren",
            "count": 5,
            "gap": 1.8,
            "delay": 3
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 6
          },
          {
            "type": "barnaclebrute",
            "count": 10,
            "gap": 1.4,
            "delay": 12
          }
        ]
      }
    ],
    "balance": {
      "easy": 0.35,
      "normal": 0.45,
      "hard": 0.32,
      "expert": 0.38
    }
  },
  "w4-l5": {
    "name": "The Leviathan Deep",
    "start": 700,
    "waves": [
      {
        "hp": 1.12,
        "groups": [
          {
            "type": "reefcrab",
            "count": 5,
            "gap": 2.2
          },
          {
            "type": "gullswarm",
            "count": 6,
            "gap": 0.5,
            "delay": 4
          },
          {
            "type": "piratewraith",
            "count": 1,
            "gap": 1,
            "delay": 9
          }
        ]
      },
      {
        "hp": 1.3,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 5,
            "gap": 2.2
          },
          {
            "type": "piratewraith",
            "count": 3,
            "gap": 2,
            "delay": 3
          },
          {
            "type": "barnaclebrute",
            "count": 2,
            "gap": 3,
            "delay": 6
          },
          {
            "type": "tiderunner",
            "count": 5,
            "gap": 0.6,
            "delay": 10
          }
        ]
      },
      {
        "hp": 1.5,
        "groups": [
          {
            "type": "barnaclebrute",
            "count": 4,
            "gap": 2.4
          },
          {
            "type": "piratewraith",
            "count": 4,
            "gap": 1.8,
            "delay": 3
          },
          {
            "type": "siren",
            "count": 3,
            "gap": 2.4,
            "delay": 6
          },
          {
            "type": "jellydrifter",
            "count": 5,
            "gap": 1.4,
            "delay": 9
          }
        ]
      },
      {
        "hp": 1.74,
        "groups": [
          {
            "type": "reefcrab",
            "count": 6,
            "gap": 2
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 3
          },
          {
            "type": "piratewraith",
            "count": 5,
            "gap": 1.6,
            "delay": 7
          },
          {
            "type": "tiderunner",
            "count": 8,
            "gap": 0.5,
            "delay": 11
          }
        ]
      },
      {
        "hp": 2.0,
        "groups": [
          {
            "type": "mirrorcrab",
            "count": 7,
            "gap": 1.8
          },
          {
            "type": "barnaclebrute",
            "count": 5,
            "gap": 2.2,
            "delay": 3
          },
          {
            "type": "piratewraith",
            "count": 6,
            "gap": 1.5,
            "delay": 6
          },
          {
            "type": "siren",
            "count": 4,
            "gap": 2,
            "delay": 9
          },
          {
            "type": "gullswarm",
            "count": 12,
            "gap": 0.4,
            "delay": 12
          }
        ]
      },
      {
        "hp": 2.28,
        "groups": [
          {
            "type": "barnaclebrute",
            "count": 6,
            "gap": 2
          },
          {
            "type": "jellydrifter",
            "count": 8,
            "gap": 1.2,
            "delay": 3
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 6
          },
          {
            "type": "piratewraith",
            "count": 7,
            "gap": 1.4,
            "delay": 10
          },
          {
            "type": "tiderunner",
            "count": 10,
            "gap": 0.45,
            "delay": 13
          }
        ]
      },
      {
        "hp": 2.55,
        "groups": [
          {
            "type": "leviathan",
            "count": 1,
            "gap": 1
          },
          {
            "type": "siren",
            "count": 4,
            "gap": 2,
            "delay": 4
          },
          {
            "type": "barnaclebrute",
            "count": 6,
            "gap": 2,
            "delay": 7
          },
          {
            "type": "piratewraith",
            "count": 8,
            "gap": 1.3,
            "delay": 10
          },
          {
            "type": "deeplurker",
            "count": 2,
            "gap": 4,
            "delay": 14
          }
        ]
      }
    ],
    "balance": {
      "easy": 0.35,
      "normal": 0.45,
      "hard": 0.32,
      "expert": 0.38
    }
  }
} as unknown as Record<
  PlannedW4LevelId,
  {
    name: string;
    start: number;
    balance: Record<DifficultyId, number>;
    waves: WaveDef[];
  }
>;

function makeW4Level(
  id: PlannedW4LevelId,
  num: number,
  borrowedFrom: 'w3-l1' | 'w3-l2' | 'w3-l3' | 'w2-l4' | 'w2-l5',
  addedDefenders: PlannedDefenderType[],
  newestTower: PlannedDefenderType
): PlannedLevelConfig {
  const base = LEVELS[borrowedFrom];
  const raw = W4_RAW_WAVES[id];
  return {
    ...base,
    id,
    worldId: 'w4',
    worldName: 'World 4: The Drowned Coast',
    num,
    name: raw.name,
    nextLevelId: undefined,
    borrowedFrom,
    newestTower,
    defenders: [
      ...([
        'archer',
        'spike',
        'golem',
        'frost',
        'ember',
        'tesla',
        'rail',
        'gravity',
        'acid',
        'foam',
        'lens', // S-141: the Sentinel Lens unlocks at W3-L4, so World 4 has it (W4-L5's Pirate Wraiths are camo)
        'flak',
        'flame',
      ] as Array<DefenderType | PlannedDefenderType>),
      ...addedDefenders,
    ],
    startCrystals: raw.start,
    minWaves: 7,
    countScale: undefined,
    wavesByDifficulty: undefined,
    balance: { ...raw.balance },
    lockedSpecs: { harpoon: 'a', laser: 'a', mortar: 'a' },
    economy: {
      readingPayMult: 1.15,
      waveKillCap: 46,
    },
    waves: raw.waves,
  };
}

// --- Worlds 5 to 8 stand-in levels (S-97, from tools/power-plan/power_plan_spec.py) ---

interface W5ToW8Spec {
  id: PlannedW5ToW8LevelId;
  worldId: Exclude<PlannedWorldId, 'w4'>;
  worldNum: number;
  num: number;
  name: string;
  borrowedFrom: 'w3-l1' | 'w3-l2' | 'w3-l3' | 'w2-l4' | 'w2-l5';
  newestTower: PlannedDefenderType;
  targetModelHp: number;
  isBoss?: boolean;
}

const W5_TO_W8_SPECS: readonly W5ToW8Spec[] = [
  // World 5: The Ashfall Caldera (5 distinct built maps)
  { id: 'w5-l1', worldId: 'w5', worldNum: 5, num: 1, name: 'Cinder Gate', borrowedFrom: 'w3-l2', newestTower: 'cryo', targetModelHp: 35116 },
  { id: 'w5-l2', worldId: 'w5', worldNum: 5, num: 2, name: 'Lava Steps', borrowedFrom: 'w3-l3', newestTower: 'rocket', targetModelHp: 34889 },
  { id: 'w5-l3', worldId: 'w5', worldNum: 5, num: 3, name: 'Obsidian Hall', borrowedFrom: 'w2-l5', newestTower: 'prism', targetModelHp: 38771 },
  { id: 'w5-l4', worldId: 'w5', worldNum: 5, num: 4, name: 'Charger Ridge', borrowedFrom: 'w3-l1', newestTower: 'shocktrap', targetModelHp: 43375 },
  { id: 'w5-l5', worldId: 'w5', worldNum: 5, num: 5, name: 'Titan Forge (boss)', borrowedFrom: 'w2-l4', newestTower: 'plasma', targetModelHp: 47919, isBoss: true },
  // World 6: Skyport Zero (5 distinct built maps)
  { id: 'w6-l1', worldId: 'w6', worldNum: 6, num: 1, name: 'Skyport Docks', borrowedFrom: 'w3-l3', newestTower: 'drone', targetModelHp: 49873 },
  { id: 'w6-l2', worldId: 'w6', worldNum: 6, num: 2, name: 'Hangar Nine', borrowedFrom: 'w2-l4', newestTower: 'sonic', targetModelHp: 44101 },
  { id: 'w6-l3', worldId: 'w6', worldNum: 6, num: 3, name: 'Cloud Deck', borrowedFrom: 'w3-l1', newestTower: 'radar', targetModelHp: 36456 },
  { id: 'w6-l4', worldId: 'w6', worldNum: 6, num: 4, name: 'Storm Gantry', borrowedFrom: 'w2-l5', newestTower: 'missile', targetModelHp: 42396 },
  { id: 'w6-l5', worldId: 'w6', worldNum: 6, num: 5, name: 'Overlord Spire (boss)', borrowedFrom: 'w3-l2', newestTower: 'orbital', targetModelHp: 36237, isBoss: true },
  // World 7: The Sunken Vault (5 distinct built maps)
  { id: 'w7-l1', worldId: 'w7', worldNum: 7, num: 1, name: 'Vault Gate', borrowedFrom: 'w2-l5', newestTower: 'chrono', targetModelHp: 45740 },
  { id: 'w7-l2', worldId: 'w7', worldNum: 7, num: 2, name: 'Rune Hall', borrowedFrom: 'w3-l1', newestTower: 'arclance', targetModelHp: 47069 },
  { id: 'w7-l3', worldId: 'w7', worldNum: 7, num: 3, name: 'Gilded Crypt', borrowedFrom: 'w3-l2', newestTower: 'nanite', targetModelHp: 67757 },
  { id: 'w7-l4', worldId: 'w7', worldNum: 7, num: 4, name: 'Shifting Sands', borrowedFrom: 'w2-l4', newestTower: 'ion', targetModelHp: 51920 },
  { id: 'w7-l5', worldId: 'w7', worldNum: 7, num: 5, name: 'Keeper Throne (boss)', borrowedFrom: 'w3-l3', newestTower: 'phasesniper', targetModelHp: 44089, isBoss: true },
  // World 8: The Rift Core (5 distinct built maps)
  { id: 'w8-l1', worldId: 'w8', worldNum: 8, num: 1, name: 'Rift Edge', borrowedFrom: 'w3-l1', newestTower: 'photon', targetModelHp: 60206 },
  { id: 'w8-l2', worldId: 'w8', worldNum: 8, num: 2, name: 'Null Field', borrowedFrom: 'w3-l2', newestTower: 'photonspire', targetModelHp: 67576 },
  { id: 'w8-l3', worldId: 'w8', worldNum: 8, num: 3, name: 'Hydra Pools', borrowedFrom: 'w3-l3', newestTower: 'starfall', targetModelHp: 75524 },
  { id: 'w8-l4', worldId: 'w8', worldNum: 8, num: 4, name: 'Blackout Hollow', borrowedFrom: 'w2-l4', newestTower: 'nova', targetModelHp: 78061 },
  { id: 'w8-l5', worldId: 'w8', worldNum: 8, num: 5, name: 'Heart of the Rift (final boss)', borrowedFrom: 'w2-l5', newestTower: 'fortress', targetModelHp: 68431, isBoss: true },
];

const FULL_PLANNED_TIMELINE: readonly string[] = [
  'w3-l4',
  'w3-l5',
  'w3-l6',
  ...PLANNED_LEVEL_ORDER,
];

// World 1 wave health climb per S-97
const W5_TO_W8_WAVE_HP: readonly number[] = [1.0, 1.18, 1.4, 1.65, 1.95, 2.25, 2.6];
const W5_TO_W8_RAW_WEIGHT: readonly number[] = [0.35, 0.5, 0.65, 0.85, 1.05, 1.2, 1.45];
const W5_TO_W8_EFF_NORM = W5_TO_W8_WAVE_HP.reduce(
  (sum, hp, idx) => sum + hp * W5_TO_W8_RAW_WEIGHT[idx],
  0
);

function getCreatureHp(type: string): number {
  const planned = (PLANNED_CREATURES as Record<string, { hp: number }>)[type];
  if (planned) return planned.hp;
  const built = (CREATURES as Record<string, { hp: number }>)[type];
  return built?.hp ?? 120;
}

function getCreatureGap(type: string): number {
  const hp = getCreatureHp(type);
  if (hp <= 90) return 0.5;
  if (hp <= 220) return 0.9;
  if (hp <= 600) return 1.3;
  return 1.8;
}

function buildW5ToW8Waves(
  spec: W5ToW8Spec,
  recentPool: readonly PlannedCreatureType[]
): { waves: WaveDef[]; nextRecent: PlannedCreatureType[] } {
  const news = PLANNED_CREATURE_ORDER.filter(
    (k) => PLANNED_CREATURES[k].first === spec.id
  );
  const boss = news.find((k) => Boolean(PLANNED_CREATURES[k].isBoss));
  const regs = news.filter((k) => !PLANNED_CREATURES[k].isBoss);

  // Exact mix() weights from tools/power-plan/power_plan_spec.py
  const mixWeights: Record<string, number> = {};
  if (boss) mixWeights[boss] = 0.25;
  for (const r of regs) mixWeights[r] = 0.22;
  const olds = recentPool.filter((k) => !(k in mixWeights)).slice(-4);
  const usedShare = Object.values(mixWeights).reduce((a, b) => a + b, 0);
  const restShare = Math.max(0.1, 1 - usedShare);
  for (const o of olds) {
    mixWeights[o] = (mixWeights[o] || 0) + restShare / Math.max(1, olds.length);
  }

  // Scale total 7-wave effective HP to ~2.0x targetModelHp (matching W4 wave sizing)
  const totalEffHp = spec.targetModelHp * 2.0;

  const makeGroupsFromBudget = (
    types: string[],
    baseBudget: number,
    initialDelay = 0
  ): WaveGroup[] => {
    const valid = types.filter((t) => (mixWeights[t] || 0) > 0);
    if (valid.length === 0 || baseBudget <= 0) return [];
    const wSum = valid.reduce((s, t) => s + (mixWeights[t] || 0), 0) || 1;
    const groups: WaveGroup[] = [];
    let delay = initialDelay;
    for (const t of valid) {
      const share = (mixWeights[t] || 0) / wSum;
      const hp = getCreatureHp(t);
      const count = Math.min(24, Math.max(1, Math.round((baseBudget * share) / hp)));
      const g: WaveGroup = {
        type: t as unknown as CreatureType,
        count,
        gap: getCreatureGap(t),
      };
      if (delay > 0) g.delay = Number(delay.toFixed(1));
      groups.push(g);
      delay += 2.2;
    }
    return groups;
  };

  const waves: WaveDef[] = [];

  for (let wi = 0; wi < 7; wi++) {
    const waveHpMult = W5_TO_W8_WAVE_HP[wi];
    const effBudget =
      (totalEffHp * (W5_TO_W8_RAW_WEIGHT[wi] * waveHpMult)) / W5_TO_W8_EFF_NORM;
    const baseBudget = effBudget / waveHpMult;
    const groups: WaveGroup[] = [];

    if (wi === 0) {
      // Wave 1: olds lead, first new creature scouts alone (count 1)
      const scout = regs[0];
      const scoutHp = scout ? getCreatureHp(scout) : 0;
      const leadOlds = olds.slice(0, 2);
      groups.push(
        ...makeGroupsFromBudget(leadOlds, Math.max(200, baseBudget - scoutHp), 0)
      );
      if (scout) {
        groups.push({
          type: scout as unknown as CreatureType,
          count: 1,
          gap: 1.0,
          delay: groups.length > 0 ? 6.0 : 0,
        });
      }
    } else if (wi === 1) {
      // Wave 2: if a second new regular creature exists, it scouts alone (count 1)
      const scout2 = regs[1];
      const scout2Hp = scout2 ? getCreatureHp(scout2) : 0;
      const wave2Mix = [...olds.slice(-3), ...(regs[0] ? [regs[0]] : [])];
      groups.push(
        ...makeGroupsFromBudget(wave2Mix, Math.max(300, baseBudget - scout2Hp), 0)
      );
      if (scout2) {
        groups.push({
          type: scout2 as unknown as CreatureType,
          count: 1,
          gap: 1.0,
          delay: groups.length > 0 ? 6.0 : 0,
        });
      }
    } else if (wi === 6 && boss) {
      // Wave 7 (boss level): boss leads + escorts from regs and olds
      const bossHp = getCreatureHp(boss);
      groups.push({
        type: boss as unknown as CreatureType,
        count: 1,
        gap: 1.0,
      });
      const escortBudget = Math.max(baseBudget * 0.25, baseBudget - bossHp);
      groups.push(...makeGroupsFromBudget([...regs, ...olds], escortBudget, 2.5));
    } else {
      // Waves 3 to 6 (and Wave 7 on non-boss levels): full creature mix
      groups.push(...makeGroupsFromBudget([...regs, ...olds], baseBudget, 0));
    }

    waves.push({
      hp: waveHpMult,
      groups,
    });
  }

  const nextRecent = [...recentPool, ...regs].slice(-6);
  return { waves, nextRecent };
}

// Fix round 4 (Dec 9, 2026, S-141): W5-L2 Lava Drake x0.6 (Rocket was a must-have), W7-L1 Gunship x0.5 (Chrono Tower),
// W8-L4 Prism Drake 0.5 to 0.35 (Nova).
const S98_WAVE_COUNT_FACTORS: Partial<
  Record<PlannedW5ToW8LevelId, Record<string, number>>
> = {
  'w5-l2': { lavadrake: 0.6 },
  'w7-l1': { gunship: 0.5 },
  'w7-l4': { sandwraith: 0.25, shadowtwin: 0.4, glyphwisp: 0.5 },
  'w8-l1': { sandwraith: 0.4, riftwraith: 0.4, shadowtwin: 0.5, vaultdrake: 0.5 },
  'w8-l2': { riftwraith: 0.5, vaultdrake: 0.5, nullswarm: 0.5 },
  'w8-l3': { riftwraith: 0.35, nullswarm: 0.4, shadelord: 0.7, mirrorknight: 0.7 },
  'w8-l4': { prismdrake: 0.35 },
};

function applyS98WaveFixes(
  levelId: PlannedW5ToW8LevelId,
  waves: WaveDef[]
): WaveDef[] {
  const factors = S98_WAVE_COUNT_FACTORS[levelId];
  if (!factors) return waves;
  return waves.map((wave) => ({
    ...wave,
    groups: wave.groups.map((g) => {
      const typeKey = String(g.type);
      if (levelId === 'w7-l4' && typeKey === 'crystalspider') {
        return {
          ...g,
          type: 'gildedbeetle' as unknown as CreatureType,
          count: Math.max(1, Math.ceil(g.count / 3)),
        };
      }
      const mult = factors[typeKey];
      if (mult !== undefined) {
        return {
          ...g,
          count: Math.max(1, Math.round(g.count * mult)),
        };
      }
      return g;
    }),
  }));
}

function buildW5ToW8Levels(): Record<PlannedW5ToW8LevelId, PlannedLevelConfig> {
  const out = {} as Record<PlannedW5ToW8LevelId, PlannedLevelConfig>;
  // Rolling last 6 non-boss creatures at the end of World 4
  let recent: PlannedCreatureType[] = [
    'deeplurker',
    'siren',
    'tiderunner',
    'barnaclebrute',
    'jellydrifter',
    'piratewraith',
  ];

  for (const spec of W5_TO_W8_SPECS) {
    const base = LEVELS[spec.borrowedFrom];
    const newestIdx = PLANNED_DEFENDER_ORDER.indexOf(spec.newestTower);
    const availablePlanned = PLANNED_DEFENDER_ORDER.slice(0, newestIdx + 1);
    const defenders: Array<DefenderType | PlannedDefenderType> = [
      ...BUILT_AT_PLAN_LOCK,
      ...availablePlanned,
    ];

    // Lock reward specs whose unlock level comes after this level
    const curTimelineIdx = FULL_PLANNED_TIMELINE.indexOf(spec.id);
    const lockedSpecs: Partial<Record<DefenderType | PlannedDefenderType, 'a' | 'b'>> = {};
    for (const defId of availablePlanned) {
      const rw = PLANNED_DEFENDERS[defId].reward;
      if (!rw) continue;
      const unlockIdx = FULL_PLANNED_TIMELINE.indexOf(rw[1]);
      if (unlockIdx >= 0 && curTimelineIdx < unlockIdx) {
        lockedSpecs[defId] = rw[0];
      }
    }

    const readingPayMult = Math.pow(1.15, spec.worldNum - 3);
    const waveKillCap = Math.round(40 * readingPayMult);
    const startCrystals = 520 + 60 * (spec.worldNum - 3) + (spec.isBoss ? 120 : 0);

    const { waves: rawWaves, nextRecent } = buildW5ToW8Waves(spec, recent);
    const waves = applyS98WaveFixes(spec.id, rawWaves);
    recent = nextRecent;

    out[spec.id] = {
      ...base,
      id: spec.id,
      worldId: spec.worldId,
      worldName: PLANNED_WORLDS[spec.worldId].name,
      num: spec.num,
      name: spec.name,
      nextLevelId: undefined,
      borrowedFrom: spec.borrowedFrom,
      newestTower: spec.newestTower,
      defenders,
      startCrystals,
      minWaves: 7,
      countScale: undefined,
      wavesByDifficulty: undefined,
      balance: { ...PLANNED_DEFAULT_BALANCE[spec.id] },
      lockedSpecs,
      economy: {
        readingPayMult,
        waveKillCap,
      },
      waves,
    };
  }

  return out;
}

const W5_TO_W8_LEVELS = buildW5ToW8Levels();

export const PLANNED_LEVELS: Record<PlannedLevelId, PlannedLevelConfig> = {
  'w4-l1': makeW4Level('w4-l1', 1, 'w3-l1', ['harpoon'], 'harpoon'),
  'w4-l2': makeW4Level('w4-l2', 2, 'w3-l2', ['harpoon', 'laser'], 'laser'),
  'w4-l3': makeW4Level('w4-l3', 3, 'w3-l3', ['harpoon', 'laser', 'mortar'], 'mortar'),
  'w4-l4': makeW4Level('w4-l4', 4, 'w2-l4', ['harpoon', 'laser', 'mortar', 'fog'], 'fog'),
  'w4-l5': makeW4Level('w4-l5', 5, 'w2-l5', ['harpoon', 'laser', 'mortar', 'fog', 'net'], 'net'),
  ...W5_TO_W8_LEVELS,
};
