// Saved best-known human or reference plans for Balance Lab Check 21 (S-83).
// Claude populates this list later as levels are verified.

import { DifficultyId, LevelId } from '../data/level1';
import { TowerPlanItem } from './sim';

export interface BestKnownPlan {
  levelId: LevelId;
  difficulty: DifficultyId;
  name: string;
  plan: TowerPlanItem[];
  saveHeroPowers?: boolean;
}

export const BEST_KNOWN_PLANS: BestKnownPlan[] = [];
