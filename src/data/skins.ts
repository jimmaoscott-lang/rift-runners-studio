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
  | 'archer_runeforged'
  // S-590: skin Batch 1.
  | 'archer_nightwatch'
  | 'frost_blackice'
  | 'spike_dragonteeth'
  | 'ember_dragonscale'
  | 'golem_steelgiant'
  | 'gravity_blackhole'
  // S-593: skin Batch 2.
  | 'tesla_stormcell'
  | 'acid_hazard'
  | 'foam_jade'
  | 'lens_dragoneye'
  | 'flak_sandstorm'
  | 'harpoon_sharkbite'
  | 'laser_streetart'
  | 'mortar_kraken'
  // S-596: skin Batch 3.
  | 'cryo_polarnight'
  | 'rocket_raceday'
  | 'prism_stainedglass'
  | 'shocktrap_arcade'
  | 'plasma_solarflare'
  | 'sonic_boombox'
  | 'missile_retrorocket'
  | 'nova_eightball';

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
  // S-590: skin Batch 1 (docs/SHOP-DESIGN.md section 10). Six for sale, and the pictures of the two rare skins.
  { id: 'archer_nightwatch', tower: 'archer', name: 'Night Watch', price: 40, feat: null, picture: '/src/assets/images/skin_archer_tower_nightwatch.jpg' },
  { id: 'frost_blackice', tower: 'frost', name: 'Black Ice', price: 40, feat: null, picture: '/src/assets/images/skin_frost_totem_blackice.jpg' },
  { id: 'spike_dragonteeth', tower: 'spike', name: 'Dragon Teeth', price: 40, feat: null, picture: '/src/assets/images/skin_spike_pit_dragonteeth.jpg' },
  { id: 'ember_dragonscale', tower: 'ember', name: 'Dragon Scale', price: 60, feat: null, picture: '/src/assets/images/skin_ember_cannon_dragonscale.jpg' },
  { id: 'golem_steelgiant', tower: 'golem', name: 'Steel Giant', price: 60, feat: null, picture: '/src/assets/images/skin_stone_golem_steelgiant.jpg' },
  { id: 'gravity_blackhole', tower: 'gravity', name: 'Black Hole', price: 60, feat: null, picture: '/src/assets/images/skin_gravity_snare_blackhole.jpg' },
  // S-593: skin Batch 2 (docs/SHOP-DESIGN.md section 10). Eight for sale, 60 cogs each.
  { id: 'tesla_stormcell', tower: 'tesla', name: 'Storm Cell', price: 60, feat: null, picture: '/src/assets/images/skin_tesla_spire_stormcell.jpg' },
  { id: 'acid_hazard', tower: 'acid', name: 'Hazard', price: 60, feat: null, picture: '/src/assets/images/skin_acid_sprayer_hazard.jpg' },
  { id: 'foam_jade', tower: 'foam', name: 'Jade', price: 60, feat: null, picture: '/src/assets/images/skin_rift_crystal_launcher_jade.jpg' },
  { id: 'lens_dragoneye', tower: 'lens', name: 'Dragon Eye', price: 60, feat: null, picture: '/src/assets/images/skin_sentinel_lens_dragoneye.jpg' },
  { id: 'flak_sandstorm', tower: 'flak', name: 'Sand Storm', price: 60, feat: null, picture: '/src/assets/images/skin_flak_cannon_sandstorm.jpg' },
  { id: 'harpoon_sharkbite', tower: 'harpoon', name: 'Shark Bite', price: 60, feat: null, picture: '/src/assets/images/skin_harpoon_gun_sharkbite.jpg' },
  { id: 'laser_streetart', tower: 'laser', name: 'Street Art', price: 60, feat: null, picture: '/src/assets/images/skin_laser_turret_streetart.jpg' },
  { id: 'mortar_kraken', tower: 'mortar', name: 'Kraken', price: 60, feat: null, picture: '/src/assets/images/skin_tide_mortar_kraken.jpg' },
  // S-596: skin Batch 3 (docs/SHOP-DESIGN.md section 10). Eight for sale: 60 cogs each, Stained Glass 100.
  { id: 'cryo_polarnight', tower: 'cryo', name: 'Polar Night', price: 60, feat: null, picture: '/src/assets/images/skin_cryo_cannon_polarnight.jpg' },
  { id: 'rocket_raceday', tower: 'rocket', name: 'Race Day', price: 60, feat: null, picture: '/src/assets/images/skin_rocket_launcher_raceday.jpg' },
  { id: 'prism_stainedglass', tower: 'prism', name: 'Stained Glass', price: 100, feat: null, picture: '/src/assets/images/skin_prism_tower_stainedglass.jpg' },
  { id: 'shocktrap_arcade', tower: 'shocktrap', name: 'Arcade', price: 60, feat: null, picture: '/src/assets/images/skin_shock_trap_arcade.jpg' },
  { id: 'plasma_solarflare', tower: 'plasma', name: 'Solar Flare', price: 60, feat: null, picture: '/src/assets/images/skin_plasma_cannon_solarflare.jpg' },
  { id: 'sonic_boombox', tower: 'sonic', name: 'Boom Box', price: 60, feat: null, picture: '/src/assets/images/skin_sonic_cannon_boombox.jpg' },
  { id: 'missile_retrorocket', tower: 'missile', name: 'Retro Rocket', price: 60, feat: null, picture: '/src/assets/images/skin_missile_silo_retrorocket.jpg' },
  { id: 'nova_eightball', tower: 'nova', name: 'Eight Ball', price: 60, feat: null, picture: '/src/assets/images/skin_nova_bomb_eightball.jpg' },
  { id: 'ember_wardensiron', tower: 'ember', name: "Warden's Iron", price: null, feat: 'furnace_expert', picture: '/src/assets/images/skin_ember_cannon_wardensiron.jpg' },
  { id: 'archer_runeforged', tower: 'archer', name: 'Runeforged', price: null, feat: 'words_1000', picture: '/src/assets/images/skin_archer_tower_runeforged.jpg' },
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
