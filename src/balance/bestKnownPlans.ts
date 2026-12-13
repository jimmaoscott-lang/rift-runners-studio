// Saved best-known human or reference plans for Balance Lab Check 21 (S-83).
// Claude populates this list later as levels are verified.

import { DifficultyId, LevelId } from '../data/level1';
import { TowerPlanItem, TowerUpgradeStep } from './sim';

export interface BestKnownPlan {
  levelId: LevelId;
  difficulty: DifficultyId;
  name: string;
  plan: TowerPlanItem[];
  saveHeroPowers?: boolean;
}

// S-210: Mr. Scott's Expert win on The Leviathan Deep (Dec 13, dial 174, the same as health 0.20, Anchor 9 of 20).
// Wave 1: two Harpoons west; a Laser, two Harpoons and the Sentinel Lens east (one Lens, east road only: the Pirate
// Wraiths use only the east road). Wave 2: a west Laser. Then upgrades, the Harpoons nearest the Anchor first.
// Two Frost Totems and a Tide Mortar late (he bought them before Wave 9 and the Final Wave; the Lab's game is shorter,
// so they come before Waves 7 and 8). Spots are read off his screenshots and checked legal by the Lab.
const W4L5_UP = (lv2: number, lv3: number, specWave?: number): TowerUpgradeStep[] => [
  { level: 2, buyBeforeWave: lv2 },
  { level: 3, buyBeforeWave: lv3 },
  ...(specWave ? [{ spec: 'b' as const, buyBeforeWave: specWave }] : []),
];

export const BEST_KNOWN_PLANS: BestKnownPlan[] = [
  {
    levelId: 'w4-l5',
    difficulty: 'expert',
    name: "Mr. Scott's Expert win (Dec 13)",
    plan: [
      { type: 'harpoon', position: { u: 0.1875, v: 0.4812 }, buyBeforeWave: 1, upgrades: W4L5_UP(4, 5, 6) },
      { type: 'harpoon', position: { u: 0.3619, v: 0.469 }, buyBeforeWave: 1, upgrades: W4L5_UP(3, 4, 5) },
      { type: 'laser', position: { u: 0.8067, v: 0.514 }, buyBeforeWave: 1, upgrades: W4L5_UP(5, 6, 7) },
      { type: 'harpoon', position: { u: 0.6359, v: 0.5298 }, buyBeforeWave: 1, upgrades: W4L5_UP(3, 4, 5) },
      { type: 'harpoon', position: { u: 0.7272, v: 0.508 }, buyBeforeWave: 1, upgrades: W4L5_UP(4, 5, 6) },
      { type: 'lens', position: { u: 0.8067, v: 0.4022 }, buyBeforeWave: 1, upgrades: W4L5_UP(6, 7) },
      { type: 'laser', position: { u: 0.2747, v: 0.4447 }, buyBeforeWave: 2, upgrades: W4L5_UP(5, 6, 7) },
      { type: 'frost', position: { u: 0.2747, v: 0.3414 }, buyBeforeWave: 7, upgrades: [] },
      { type: 'frost', position: { u: 0.78, v: 0.355 }, buyBeforeWave: 7, upgrades: [] },
      { type: 'mortar', position: { u: 0.53, v: 0.34 }, buyBeforeWave: 8, upgrades: [] },
    ],
  },
];
