// Lab-only World 4 stand-in levels (Power Plan step 2).
// Mirrors tools/power-plan/w4_patch.py, w4_waves.json, and fix.ts.
// IMPORTANT: Imported ONLY by the Balance Lab and its worker. Never touches game LEVELS or LEVEL_ORDER.

import {
  ALL_DEFENDER_ORDER,
  DEFENDERS,
  DefenderType,
  DifficultyId,
  LevelConfig,
  LEVELS,
  WaveDef,
} from '../../data/level1';
import type { SimExtraDefenderDef } from '../sim';
import { PLANNED_DEFENDERS, PlannedDefenderType } from './plannedDefs';

export type PlannedLevelId = 'w4-l1' | 'w4-l2' | 'w4-l3' | 'w4-l4' | 'w4-l5';

export interface PlannedLevelConfig extends Omit<LevelConfig, 'id' | 'worldId' | 'defenders'> {
  id: PlannedLevelId;
  worldId: 'w4';
  defenders: Array<DefenderType | PlannedDefenderType>;
  borrowedFrom: string;
  newestTower: PlannedDefenderType;
  lockedSpecs: Partial<Record<DefenderType | PlannedDefenderType, 'a' | 'b'>>;
  economy: {
    readingPayMult: number;
    waveKillCap: number;
  };
}

export const PLANNED_LEVEL_ORDER: readonly PlannedLevelId[] = [
  'w4-l1',
  'w4-l2',
  'w4-l3',
  'w4-l4',
  'w4-l5',
] as const;

/** Default starting balance scales (from Dec 5 rerun / size check sweep). */
export const PLANNED_DEFAULT_BALANCE: Record<
  PlannedLevelId,
  Record<DifficultyId, number>
> = {
  "w4-l1": {
    "easy": 0.28,
    "normal": 0.46,
    "hard": 0.306,
    "expert": 0.311
  },
  "w4-l2": {
    "easy": 0.19,
    "normal": 0.35,
    "hard": 0.321,
    "expert": 0.325
  },
  "w4-l3": {
    "easy": 0.27,
    "normal": 0.38,
    "hard": 0.282,
    "expert": 0.285
  },
  "w4-l4": {
    "easy": 0.3,
    "normal": 0.41,
    "hard": 0.289,
    "expert": 0.308
  },
  "w4-l5": {
    "easy": 0.24,
    "normal": 0.29,
    "hard": 0.277,
    "expert": 0.267
  }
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

/**
 * Builds a fresh Lab-only defender map combining built towers (with Fix D applied
 * to towers with range > 8.6, plus Piercing Rail pierceCount 3 per w4_patch.py)
 * and planned towers (already sized with time-in-reach, never cut again).
 * Never mutates the game's DEFENDERS object.
 */
export function buildPowerPlanDefenders(applyFixD = true): Record<string, SimExtraDefenderDef> {
  const out: Record<string, SimExtraDefenderDef> = {};

  for (const t of ALL_DEFENDER_ORDER) {
    const src = DEFENDERS[t];
    const rs = src.levels.map((l) => l.range);
    const levels = src.levels.map((l) => {
      const copy = { ...l };
      if (applyFixD && copy.range && copy.range > 8.6 && copy.dmg != null) {
        copy.dmg = copy.dmg / reachRatio(copy.range);
      }
      return copy;
    }) as [typeof src.levels[0], typeof src.levels[1], typeof src.levels[2]];

    const cloneSpec = (sk: 'a' | 'b') => {
      const sp = src.spec[sk];
      const stats = { ...sp.stats };
      if (applyFixD) {
        const range = stats.range ?? rs[2];
        const f = reachRatio(range);
        if (f > 1) {
          if (stats.dmg != null) stats.dmg = stats.dmg / f;
          if (stats.burnDps != null) stats.burnDps = stats.burnDps / f;
        }
      }
      if (t === 'rail' && sk === 'a' && stats.pierceCount === 4) {
        stats.pierceCount = 3;
      }
      return { ...sp, stats };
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
  PlannedLevelId,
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
  PlannedLevelId,
  {
    name: string;
    start: number;
    balance: Record<DifficultyId, number>;
    waves: WaveDef[];
  }
>;

function makeW4Level(
  id: PlannedLevelId,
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
    defenders: [...["archer", "spike", "golem", "frost", "ember", "tesla", "rail", "gravity", "acid", "foam", "flak", "flame"] as Array<DefenderType | PlannedDefenderType>, ...addedDefenders],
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

export const PLANNED_LEVELS: Record<PlannedLevelId, PlannedLevelConfig> = {
  'w4-l1': makeW4Level('w4-l1', 1, 'w3-l1', ['harpoon'], 'harpoon'),
  'w4-l2': makeW4Level('w4-l2', 2, 'w3-l2', ['harpoon', 'laser'], 'laser'),
  'w4-l3': makeW4Level('w4-l3', 3, 'w3-l3', ['harpoon', 'laser', 'mortar'], 'mortar'),
  'w4-l4': makeW4Level('w4-l4', 4, 'w2-l4', ['harpoon', 'laser', 'mortar', 'fog'], 'fog'),
  'w4-l5': makeW4Level('w4-l5', 5, 'w2-l5', ['harpoon', 'laser', 'mortar', 'fog', 'net'], 'net'),
};
