// S-213 (Claude, Dec 13, 2026): the skin catalog (docs/SHOP-DESIGN.md in the director's repo).
// Data only. Skins change pictures only: the battle engine, the Balance Lab and the robot never read this file.
// The shop screen's look is AI Studio's. Names, prices and feats here were set by Claude and Mr. Scott; do not change without Claude.
import type { DefenderType, LevelId } from './level1';

export type SkinId =
  | 'tesla_glacier'
  | 'flame_molten'
  | 'rail_neon'
  | 'golem_abyssal'
  | 'rail_gold'
  | 'tesla_riftshadow'
  | 'ember_wardensiron'
  | 'archer_runeforged';

export type RareFeatId = 'world4_expert' | 'furnace_expert' | 'words_1000';

export interface SkinDef {
  id: SkinId;
  tower: DefenderType;
  name: string;
  /** Cogs to buy it. null for a rare skin (never sold). */
  price: number | null;
  /** Set for a rare skin: the feat that earns it. */
  feat: RareFeatId | null;
  /** Picture path in the same form as SPRITE_URLS. null while the art is not made yet: the shop hides the card. */
  picture: string | null;
}

export const SKINS: SkinDef[] = [
  { id: 'tesla_glacier', tower: 'tesla', name: 'Glacier', price: 60, feat: null, picture: '/src/assets/images/skin_tesla_spire_glacier.jpg' },
  { id: 'flame_molten', tower: 'flame', name: 'Molten Core', price: 60, feat: null, picture: '/src/assets/images/skin_flamethrower_molten.jpg' },
  { id: 'rail_neon', tower: 'rail', name: 'Neon Circuit', price: 60, feat: null, picture: '/src/assets/images/skin_rail_turret_neon.jpg' },
  { id: 'golem_abyssal', tower: 'golem', name: 'Abyssal', price: 60, feat: null, picture: '/src/assets/images/skin_stone_golem_abyssal.jpg' },
  { id: 'rail_gold', tower: 'rail', name: 'Royal Gold', price: 100, feat: null, picture: '/src/assets/images/skin_rail_turret_gold.jpg' },
  { id: 'tesla_riftshadow', tower: 'tesla', name: 'Rift Shadow', price: null, feat: 'world4_expert', picture: '/src/assets/images/skin_tesla_spire_riftshadow.jpg' },
  { id: 'ember_wardensiron', tower: 'ember', name: "Warden's Iron", price: null, feat: 'furnace_expert', picture: null },
  { id: 'archer_runeforged', tower: 'archer', name: 'Runeforged', price: null, feat: 'words_1000', picture: null },
];

export const SKINS_BY_ID: Record<SkinId, SkinDef> = Object.fromEntries(SKINS.map((s) => [s.id, s])) as Record<SkinId, SkinDef>;

export interface RareFeatDef {
  id: RareFeatId;
  /** The words on the card under the skin name. */
  text: string;
  /** Short label before the progress count, for example "World 4 on Expert: 3 of 5". */
  progressLabel: string;
  /** For level feats: the levels that must be won on Expert. */
  levels?: LevelId[];
  /** For the words feat: how many words. */
  words?: number;
}

export const RARE_FEATS: Record<RareFeatId, RareFeatDef> = {
  world4_expert: {
    id: 'world4_expert',
    text: 'Win every World 4 level on Expert, boss included.',
    progressLabel: 'World 4 on Expert',
    levels: ['w4-l1', 'w4-l2', 'w4-l3', 'w4-l4', 'w4-l5'],
  },
  furnace_expert: {
    id: 'furnace_expert',
    text: 'Win The Furnace Core on Expert.',
    progressLabel: 'The Furnace Core on Expert',
    levels: ['w2-l5'],
  },
  words_1000: {
    id: 'words_1000',
    text: 'Read 1,000 words in battles.',
    progressLabel: 'Words read',
    words: 1000,
  },
};
