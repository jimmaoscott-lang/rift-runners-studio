import { DefenderType, LevelId } from '../data/level1';
import { assetUrl } from '../lib/assetUrl';

export type SpriteKey =
  | 'archer'
  | 'spike'
  | 'golem'
  | 'frost'
  | 'ember'
  | 'tesla'
  | 'rail'
  | 'gravity'
  | 'acid'
  | 'foam'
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
  | 'drone_bay'
  | 'skyglider'
  | 'hoverbot'
  | 'sonic'
  | 'jettrooper'
  | 'riotmech'
  | 'radar'
  | 'cloudray'
  | 'stormmech'
  | 'missile'
  | 'airship'
  | 'gundrone'
  | 'orbital'
  | 'gunship'
  | 'overlord'
  | 'chrono'
  | 'vaultguardian'
  | 'tombswarm'
  | 'arclance'
  | 'runegolem'
  | 'glyphwisp'
  | 'gammaray'
  | 'ion'
  | 'sandwraith'
  | 'shadowtwin'
  | 'phasesniper'
  | 'vaultdrake'
  | 'vaultkeeper'
  | 'photon'
  | 'riftwraith'
  | 'voidhulk'
  | 'photonspire'
  | 'nullswarm'
  | 'mirrorknight'
  | 'starfall'
  | 'rifthydra'
  | 'shadelord'
  | 'nova'
  | 'gloommoth'
  | 'prismdrake'
  | 'fortress'
  | 'riftchampion'
  | 'heartrift'
  | 'gildedbeetle'
  | 'crystalspider'
  | 'ashtitan'
  | 'fireelemental'
  | 'thornback'
  | 'wisp'
  | 'bramble'
  | 'bat'
  | 'splitter'
  | 'brute'
  | 'thornking'
  | 'cinderimp'
  | 'shieldbearer'
  | 'shrieker'
  | 'weaver'
  | 'ironwarden'
  | 'galewraith'
  | 'cragtroll'
  | 'shellback'
  | 'rimehound'
  | 'wyvern'
  | 'miststalker'
  | 'avalancheram'
  | 'stormhawk'
  | 'icegargoyle'
  | 'frostwitch'
  | 'frostwyrm'
  | 'reefcrab'
  | 'gullswarm'
  | 'mirrorcrab'
  | 'deeplurker'
  | 'siren'
  | 'tiderunner'
  | 'barnaclebrute'
  | 'jellydrifter'
  | 'eelstrike'
  | 'piratewraith'
  | 'leviathan'
  | 'magmaslug'
  | 'ashimp'
  | 'lavadrake'
  | 'cinderswarm'
  | 'obsidianknight'
  | 'smokephantom'
  | 'rockcharger'
  | 'emberhound'
  | 'warden';

export interface SpriteAsset {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dataUrl: string;
}

export interface GameSpriteBank {
  map: HTMLImageElement;
  maps: Record<LevelId, HTMLImageElement>;
  sprites: Record<SpriteKey, SpriteAsset>;
}

export const MAP_IMAGE_URL = '/src/assets/images/map_thornwood_edge_1795459979542.jpg';

export const MAP_URLS: Record<LevelId, string> = {
  placement: '/src/assets/images/map_basic_training_1795737203102.jpg',
  'w1-l1': '/src/assets/images/map_thornwood_edge_1795459979542.jpg',
  'w1-l2': '/src/assets/images/map_bramble_crossing_1795467449380.jpg',
  'w1-l3': '/src/assets/images/map_hollow_bridge_1795470435009.jpg',
  'w1-l4': '/src/assets/images/map_sunless_ruins_1795470434690.jpg',
  'w1-l5': '/src/assets/images/map_thornking_heart_1795470435461.jpg',
  'w2-l1': '/src/assets/images/map_w2_l1_ashgate_1795525102099.jpg',
  'w2-l2': '/src/assets/images/map_w2_l2_smelter_causeway_1795606908338.jpg',
  'w2-l3': '/src/assets/images/map_w2_l3_ironrift_crossing_1795608963074.jpg',
  'w2-l4': '/src/assets/images/map_w2_l4_crucible_bastion_1795713145019.jpg',
  'w2-l5': '/src/assets/images/map_w2_l5_furnace_core_1795713148001.jpg',
  'w3-l1': '/src/assets/images/map_w3_l1_dawnbreak_terrace_1795720704325.jpg',
  'w3-l2': '/src/assets/images/map_w3_l2_stonewatch_pass_1796265861378.jpg',
  'w3-l3': '/src/assets/images/map_w3_l3_skyreach_bridge_1796326740614.jpg',
  'w3-l4': '/src/assets/images/map_w3_l4_mistveil_gorge_1796678816761.jpg',
  'w3-l5': '/src/assets/images/map_w3_l5_silver_crown_1796817551972.jpg',
  'w3-l6': '/src/assets/images/map_w3_l6_stormspire_keep_1796879487496.jpg',
  'w4-l1': '/src/assets/images/map_w4_l1_stormy_1797355900286.jpg',
  'w4-l2': '/src/assets/images/map_w4_l2_stormy_1797355868316.jpg',
  'w4-l3': '/src/assets/images/map_w4_l3_stormy_1797355869878.jpg',
  'w4-l4': '/src/assets/images/map_w4_l4_stormy_1797355871745.jpg',
  'w4-l5': '/src/assets/images/map_w4_l5_stormy_1797355872297.jpg',
  'w5-l1': '/src/assets/images/map_w5_l1_cinder_gate_1797305116088.jpg', // S-237: Cinder Gate's own painting
  'w5-l2': '/src/assets/images/map_w5_l2_lava_steps_1797363845398.jpg', // S-249: Lava Steps' own painting
  'w5-l3': '/src/assets/images/map_w5_l3_obsidian_hall_1797435344191.jpg', // S-256: Obsidian Hall's own painting
  'w5-l4': '/src/assets/images/map_w5_l4_charger_ridge_1797475931697.jpg', // S-270: Charger Ridge's own painting
  'w5-l5': '/src/assets/images/map_w5_l5_titan_forge_1797526636604.jpg', // S-280: Titan Forge's own painting
  'w6-l1': '/src/assets/images/map_w6_l1_skyport_docks_1797555230096.jpg', // S-291
  'w6-l2': '/src/assets/images/map_w6_l2_hangar_nine_1797714623253.jpg', // S-307
  'w6-l3': '/src/assets/images/map_w6_l3_cloud_deck_1797725024372.jpg', // S-317
  'w6-l4': '/src/assets/images/map_w6_l4_storm_gantry_1797795462228.jpg', // S-331
  'w6-l5': '/src/assets/images/map_w6_l5_overlord_spire_1797947591203.jpg', // S-363
  'w7-l1': '/src/assets/images/map_w7_l1_vault_gate_1797957830090.jpg', // S-374
  'w7-l2': '/src/assets/images/map_w7_l2_rune_hall_1797982119678.jpg', // S-387
  'w7-l3': '/src/assets/images/map_w7_l3_gilded_crypt_1798047647733.jpg', // S-401
  'w7-l4': '/src/assets/images/map_w7_l4_shifting_sands_1798099627608.jpg', // S-421
  'w7-l5': '/src/assets/images/map_w7_l5_keeper_throne_1798154550000.jpg', // S-438
  'w8-l1': '/src/assets/images/map_w8_l1_rift_edge_1798226082343.jpg', // S-453
  'w8-l2': '/src/assets/images/map_w8_l2_null_field_1798314298586.jpg', // S-470
  'w8-l3': '/src/assets/images/map_w8_l3_hydra_pools_1798349751704.jpg', // S-484
  'w8-l4': '/src/assets/images/map_w8_l4_blackout_hollow_1798404605990.jpg', // S-506
  'w8-l5': '/src/assets/images/map_w8_l5_heart_of_the_rift_1798502161231.jpg', // S-527
};

export const SPRITE_URLS: Record<SpriteKey, string> = {
  archer: '/src/assets/images/sprite_archer_tower_1795459978495.jpg',
  spike: '/src/assets/images/sprite_spike_pit_1795459979609.jpg',
  golem: '/src/assets/images/sprite_stone_golem_1795459980272.jpg',
  frost: '/src/assets/images/sprite_frost_totem_1795459978997.jpg',
  ember: '/src/assets/images/sprite_ember_cannon_1795467448994.jpg',
  tesla: '/src/assets/images/sprite_tesla_spire_1795474930821.jpg',
  rail: '/src/assets/images/sprite_rail_turret_1795606909483.jpg',
  gravity: '/src/assets/images/sprite_gravity_snare_1795713153066.jpg',
  acid: '/src/assets/images/sprite_acid_sprayer_1796266374674.jpg',
  foam: '/src/assets/images/sprite_rift_crystal_launcher_1796407869317.jpg',
  lens: '/src/assets/images/sprite_sentinel_lens_1796656766483.jpg',
  flak: '/src/assets/images/sprite_flak_cannon_1796658262190.jpg',
  flame: '/src/assets/images/sprite_flamethrower_1796667916928.jpg',
  harpoon: '/src/assets/images/sprite_harpoon_gun_1796921119202.jpg',
  laser: '/src/assets/images/sprite_laser_turret_1796956696480.jpg',
  mortar: '/src/assets/images/sprite_tide_mortar_1797046500113.jpg',
  fog: '/src/assets/images/sprite_poison_fog_1797128165989.jpg',
  net: '/src/assets/images/sprite_net_boat_1797142475609.jpg',
  cryo: '/src/assets/images/sprite_cryo_cannon_1797305271622.jpg',
  rocket: '/src/assets/images/sprite_rocket_launcher_1797364207663.jpg',
  prism: '/src/assets/images/sprite_prism_tower_1797435515243.jpg',
  plasma: '/src/assets/images/sprite_plasma_cannon_1797526724037.jpg', // S-279
  drone: '/src/assets/images/sprite_drone_bay_1797556112105.jpg', // S-290
  drone_bay: '/src/assets/images/sprite_drone_bay_open.jpg', // S-294: map-only open bay (no painted drones)
  skyglider: '/src/assets/images/sprite_sky_glider_1797556244181.jpg',
  hoverbot: '/src/assets/images/sprite_hover_bot_1797556363695.jpg',
  sonic: '/src/assets/images/sprite_sonic_cannon_1797714828016.jpg', // S-306
  jettrooper: '/src/assets/images/sprite_jet_trooper_1797714912478.jpg',
  riotmech: '/src/assets/images/sprite_riot_mech_1797714983074.jpg',
  radar: '/src/assets/images/sprite_radar_tower_1797726016668.jpg', // S-316
  cloudray: '/src/assets/images/sprite_cloud_ray_1797726443490.jpg',
  stormmech: '/src/assets/images/sprite_storm_mech_1797726560912.jpg',
  missile: '/src/assets/images/sprite_missile_silo_1797795611966.jpg', // S-330
  airship: '/src/assets/images/sprite_airship_1797795752833.jpg',
  gundrone: '/src/assets/images/sprite_gun_drone_1797795899870.jpg', // the Hornet Drone
  orbital: '/src/assets/images/sprite_orbital_laser_1797947532316.jpg', // S-362
  gunship: '/src/assets/images/sprite_escort_gunship_1797947531530.jpg',
  overlord: '/src/assets/images/sprite_skyport_overlord_1797947532384.jpg',
  chrono: '/src/assets/images/sprite_chrono_tower_1797956967631.jpg', // S-373
  vaultguardian: '/src/assets/images/sprite_vault_guardian_1797956975732.jpg',
  tombswarm: '/src/assets/images/sprite_tomb_swarm_1797956969337.jpg',
  arclance: '/src/assets/images/sprite_arc_lance_1798032594380.jpg', // S-386
  runegolem: '/src/assets/images/sprite_rune_golem_1798032839329.jpg', // S-386
  glyphwisp: '/src/assets/images/sprite_glyph_wisp_1798033017423.jpg', // S-386
  gammaray: '/src/assets/images/sprite_gamma_ray_1798047890041.jpg', // S-400
  gildedbeetle: '/src/assets/images/sprite_gilded_beetle_1798048031098.jpg', // S-400
  crystalspider: '/src/assets/images/sprite_crystal_spider_1798048180983.jpg', // S-400
  ion: '/src/assets/images/sprite_ion_beam_1798129726230.jpg', // S-420
  sandwraith: '/src/assets/images/sprite_sand_wraith_1798130108097.jpg', // S-420
  shadowtwin: '/src/assets/images/sprite_shadow_twin_1798130221897.jpg', // S-420
  phasesniper: '/src/assets/images/sprite_phase_sniper_1798206562168.jpg', // S-437
  vaultdrake: '/src/assets/images/sprite_vault_drake_1798206722286.jpg', // S-437
  vaultkeeper: '/src/assets/images/sprite_vault_keeper_1798206912226.jpg', // S-437
  photon: '/src/assets/images/sprite_photon_cannon_1798226651233.jpg', // S-452
  riftwraith: '/src/assets/images/sprite_rift_wraith_1798226765276.jpg', // S-452
  voidhulk: '/src/assets/images/sprite_void_hulk_1798226902733.jpg', // S-452
  photonspire: '/src/assets/images/sprite_photon_spire_1798314556808.jpg', // S-469
  nullswarm: '/src/assets/images/sprite_null_swarm_1798314681570.jpg', // S-469
  mirrorknight: '/src/assets/images/sprite_mirror_knight_1798314786137.jpg', // S-469
  starfall: '/src/assets/images/sprite_starfall_array_1798351321044.jpg', // S-483
  rifthydra: '/src/assets/images/sprite_rift_hydra_1798350593989.jpg', // S-483
  shadelord: '/src/assets/images/sprite_shade_lord_1798350759774.jpg', // S-483
  nova: '/src/assets/images/sprite_nova_bomb_1798404861982.jpg', // S-505
  gloommoth: '/src/assets/images/sprite_gloom_moth_1798404982204.jpg', // S-505
  prismdrake: '/src/assets/images/sprite_prism_drake_1798405163249.jpg', // S-505
  fortress: '/src/assets/images/sprite_photon_fortress_1798502295624.jpg', // S-526
  riftchampion: '/src/assets/images/sprite_rift_champion_1798502549541.jpg', // S-526
  heartrift: '/src/assets/images/sprite_rift_behemoth_1798512013508.jpg', // S-526
  ashtitan: '/src/assets/images/sprite_ash_titan_1797526822645.jpg',
  fireelemental: '/src/assets/images/sprite_fire_elemental_1797526916910.jpg',
  shocktrap: '/src/assets/images/sprite_shock_trap_1797476106988.jpg',
  thornback: '/src/assets/images/sprite_thornback_1795459978268.jpg',
  wisp: '/src/assets/images/sprite_rift_wisp_1795459979373.jpg',
  bramble: '/src/assets/images/sprite_bramble_stalker_1795467449198.jpg',
  bat: '/src/assets/images/sprite_rift_bat_1795470435199.jpg',
  splitter: '/src/assets/images/sprite_rift_splitter_1795470433781.jpg',
  brute: '/src/assets/images/sprite_ironbark_brute_1795470435150.jpg',
  thornking: '/src/assets/images/sprite_thornking_boss_1795470435149.jpg',
  cinderimp: '/src/assets/images/sprite_cinder_imp_1795525101831.jpg',
  shieldbearer: '/src/assets/images/sprite_shieldbearer_1795606908368.jpg',
  shrieker: '/src/assets/images/sprite_rift_shrieker_1795608970938.jpg',
  weaver: '/src/assets/images/sprite_forge_weaver_1795713147323.jpg',
  ironwarden: '/src/assets/images/sprite_iron_warden_boss_1795713149232.jpg',
  galewraith: '/src/assets/images/sprite_gale_wraith_1795720707207.jpg',
  cragtroll: '/src/assets/images/sprite_crag_troll_1796267020232.jpg',
  shellback: '/src/assets/images/sprite_granite_shellback_1796267020985.jpg',
  rimehound: '/src/assets/images/sprite_rime_hound_1796328151556.jpg',
  wyvern: '/src/assets/images/sprite_spire_wyvern_1796328151220.jpg',
  miststalker: '/src/assets/images/sprite_mist_stalker_1796657011789.jpg',
  avalancheram: '/src/assets/images/sprite_avalanche_ram_1796657260204.jpg',
  stormhawk: '/src/assets/images/sprite_storm_hawk_1796658353099.jpg',
  icegargoyle: '/src/assets/images/sprite_ice_gargoyle_1796658468606.jpg',
  frostwitch: '/src/assets/images/sprite_frost_witch_1796668130445.jpg',
  frostwyrm: '/src/assets/images/sprite_frostfang_wyrm_boss_1796913510250.jpg',
  reefcrab: '/src/assets/images/sprite_reef_crab_1796921121809.jpg',
  gullswarm: '/src/assets/images/sprite_gull_swarm_1796921123206.jpg',
  mirrorcrab: '/src/assets/images/sprite_mirror_crab_1796956833380.jpg',
  deeplurker: '/src/assets/images/sprite_deep_lurker_1796956922219.jpg',
  siren: '/src/assets/images/sprite_siren_1797046591219.jpg',
  tiderunner: '/src/assets/images/sprite_tide_runner_1797046663491.jpg',
  barnaclebrute: '/src/assets/images/sprite_barnacle_brute_1797128299965.jpg',
  jellydrifter: '/src/assets/images/sprite_jelly_drifter_1797128447318.jpg',
  eelstrike: '/src/assets/images/sprite_eel_strike_1797142577956.jpg',
  piratewraith: '/src/assets/images/sprite_pirate_wraith_1797142666980.jpg',
  leviathan: '/src/assets/images/sprite_leviathan_boss_1797142791869.jpg',
  magmaslug: '/src/assets/images/sprite_magma_slug_1797305456277.jpg',
  ashimp: '/src/assets/images/sprite_ash_imp_1797305663455.jpg',
  lavadrake: '/src/assets/images/sprite_lava_drake_1797364416877.jpg',
  cinderswarm: '/src/assets/images/sprite_spark_mite_1797365397994.jpg',
  obsidianknight: '/src/assets/images/sprite_obsidian_knight_1797436005229.jpg',
  smokephantom: '/src/assets/images/sprite_smoke_shade_1797436651442.jpg',
  rockcharger: '/src/assets/images/sprite_rock_charger_1797476193174.jpg',
  emberhound: '/src/assets/images/sprite_ember_hound_1797513833295.jpg',
  warden: '/src/assets/images/sprite_rift_warden_1795459980237.jpg',
};

function loadImageOnce(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = assetUrl(url);
  });
}

// S-343: a picture that fails to load (a dropped request on school Wi-Fi) is tried two more times.
function loadImage(url: string): Promise<HTMLImageElement> {
  const attempt = (left: number): Promise<HTMLImageElement> =>
    loadImageOnce(url).catch((err) => {
      if (left <= 0) throw err;
      return new Promise<void>((r) => setTimeout(r, 700)).then(() => attempt(left - 1));
    });
  return attempt(2);
}

/**
 * Removes the pure white studio background around an ink-outlined illustrated sprite
 * using 4-edge BFS flood fill so interior white/cyan highlights remain 100% intact,
 * applies a soft 1px anti-aliased edge de-fringe, and trims transparent margins.
 */
/** S-282: white gaps closed in by a creature's own arm or weapon, which the border flood fill cannot reach.
 *  Each point is [across, down] as a share of the picture, inside the gap. */
const SPRITE_HOLES: Partial<Record<SpriteKey, [number, number][]>> = {
  ashtitan: [[0.4004, 0.543]],
  // S-362: the six gaps between the Orbital Laser's struts.
  orbital: [[0.4372, 0.2274], [0.5612, 0.2275], [0.3359, 0.2783], [0.6622, 0.2781], [0.4149, 0.5303], [0.5832, 0.5342]],
  // S-394: under the Rune Golem's two arms; inside the Arc Lance's fork and beside its two lower rings.
  runegolem: [[0.313, 0.51], [0.675, 0.563]],
  arclance: [[0.84, 0.14], [0.49, 0.428], [0.401, 0.463]],
  // S-373: the ten gaps in the Chrono Tower's gears and beside its hourglass.
  chrono: [[0.4577, 0.2006], [0.5423, 0.2006], [0.3417, 0.3542], [0.6834, 0.3762], [0.3041, 0.3856], [0.6928, 0.4201], [0.2978, 0.4263], [0.7085, 0.5078], [0.3103, 0.558], [0.6771, 0.5674]],
  // S-441: inside the Phase Sniper's fork; beside the Vault Keeper's left arm, and inside his key ring; by the Vault Drake's legs.
  phasesniper: [[0.469, 0.44]],
  vaultkeeper: [[0.29, 0.46], [0.896, 0.619], [0.887, 0.766]],
  vaultdrake: [[0.678, 0.699]],
  // S-491: between the Rift Hydra's necks, and behind its front leg.
  rifthydra: [[0.678, 0.222], [0.513, 0.316], [0.451, 0.775]],
  // S-526: between the Rift Champion's body and its staff; between the Heart's front and back legs.
  riftchampion: [[0.643, 0.546]],
  heartrift: [[0.469, 0.828]],
};

function cutoutWhiteBackground(img: HTMLImageElement, maxDim = 320, holes: [number, number][] = []): SpriteAsset {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas: work, width: w, height: h, dataUrl: '' };
  }
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;
  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isNearWhite = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    // Pure or near-white neutral pixels outside the dark ink outline
    return minC >= 220 && maxC - minC <= 28;
  };

  const enqueue = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isNearWhite(idx)) {
      bgMask[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  // Seed flood fill from all 4 outer borders
  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  // S-282: also seed the listed closed-in gaps
  for (const [u, v] of holes) {
    enqueue(Math.round(v * (h - 1)) * w + Math.round(u * (w - 1)));
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(idx - 1);
    if (x < w - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - w);
    if (y < h - 1) enqueue(idx + w);
  }

  // Clear exterior background pixels
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // 2-pass gentle edge feather & white-matte decontamination on border pixels adjacent to transparency
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (bgMask[idx]) continue;
        const o = idx * 4;
        if (data[o + 3] === 0) continue;

        const touchesBg =
          bgMask[idx - 1] ||
          bgMask[idx + 1] ||
          bgMask[idx - w] ||
          bgMask[idx + w];

        if (!touchesBg) continue;

        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const lum = (r + g + b) / 3;

        if (lum > 185 && maxC - minC < 36) {
          // Softly blend residual anti-aliased white halo into transparent
          const factor = Math.max(0, Math.min(1, (242 - lum) / 68));
          data[o + 3] = Math.round(data[o + 3] * factor);
          // De-matte RGB slightly toward dark ink
          data[o] = Math.max(0, Math.round(r * 0.72));
          data[o + 1] = Math.max(0, Math.round(g * 0.72));
          data[o + 2] = Math.max(0, Math.round(b * 0.74));
          if (data[o + 3] < 24) {
            data[o + 3] = 0;
            bgMask[idx] = 1;
          }
        } else if (minC > 140 && pass === 0) {
          // Subtle darkening of light edge fringes
          data[o] = Math.round(r * 0.9);
          data[o + 1] = Math.round(g * 0.9);
          data[o + 2] = Math.round(b * 0.9);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Compute tight non-transparent bounding box
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { canvas: work, width: w, height: h, dataUrl: work.toDataURL('image/png') };
  }

  const pad = 2;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

  const trimmed = document.createElement('canvas');
  trimmed.width = sw;
  trimmed.height = sh;
  const tctx = trimmed.getContext('2d');
  if (tctx) {
    tctx.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
  }

  let dataUrl = '';
  try {
    dataUrl = trimmed.toDataURL('image/png');
  } catch {
    dataUrl = '';
  }

  return {
    canvas: trimmed,
    width: sw,
    height: sh,
    dataUrl,
  };
}

let cachedPromise: Promise<GameSpriteBank> | null = null;

export function loadGameSprites(): Promise<GameSpriteBank> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    const mapIds = Object.keys(MAP_URLS) as LevelId[];
    const spriteKeys = Object.keys(SPRITE_URLS) as SpriteKey[];
    const [mapImgs, spriteImgs] = await Promise.all([
      Promise.all(mapIds.map((id) => loadImage(MAP_URLS[id]))),
      Promise.all(spriteKeys.map((k) => loadImage(SPRITE_URLS[k]))),
    ]);

    const maps = {} as Record<LevelId, HTMLImageElement>;
    mapIds.forEach((id, idx) => {
      maps[id] = mapImgs[idx];
    });

    const sprites = {} as Record<SpriteKey, SpriteAsset>;
    spriteKeys.forEach((k, idx) => {
      sprites[k] = cutoutWhiteBackground(spriteImgs[idx], 340, SPRITE_HOLES[k]);
    });

    return {
      map: maps['w1-l1'],
      maps,
      sprites,
    };
  })();
  // S-343: a failed load is not remembered, so the next battle tries again.
  const started = cachedPromise;
  started.catch(() => {
    if (cachedPromise === started) cachedPromise = null;
  });
  return cachedPromise;
}

const skinSpriteCache = new Map<string, Promise<SpriteAsset | null>>();

/** S-590: white gaps closed in by a skin picture's own parts, by a piece of the file name. Same form as SPRITE_HOLES.
 *  Measured on the pictures by Claude (tools/skins-sheet/gaps.py in the director's repo). */
const SKIN_HOLES: Record<string, [number, number][]> = {
  // Under the golem's right arm.
  skin_stone_golem_steelgiant: [[0.3186, 0.4985]],
  skin_stone_golem_abyssal: [[0.3186, 0.4985]],
  // Behind the two wisps beside the Black Ice crystal.
  skin_frost_totem_blackice: [[0.6342, 0.3894], [0.3776, 0.4336]],
  // Between the Molten Core's tanks, hoses and funnel.
  skin_flamethrower_molten: [[0.3451, 0.2979], [0.6578, 0.292], [0.59, 0.4189], [0.413, 0.4218], [0.649, 0.4867], [0.354, 0.4897], [0.3776, 0.5723], [0.6224, 0.5693]],
  // S-593. Between the rings of the Tesla Spire's coil (all three Tesla skins).
  skin_tesla_spire_stormcell: [[0.4484, 0.3392], [0.5516, 0.3392], [0.4454, 0.4071], [0.5575, 0.4071], [0.4366, 0.4808], [0.5634, 0.4808]],
  skin_tesla_spire_glacier: [[0.4484, 0.3392], [0.5516, 0.3392], [0.4454, 0.4071], [0.5575, 0.4071], [0.4366, 0.4808], [0.5634, 0.4808]],
  skin_tesla_spire_riftshadow: [[0.4484, 0.3392], [0.5516, 0.3392], [0.4454, 0.4071], [0.5575, 0.4071], [0.4366, 0.4808], [0.5634, 0.4808]],
  // Behind the Hazard sprayer's pipes; beside the Dragon Eye's two arms; under the Kraken mortar's barrel; between the Sand Storm's barrels.
  skin_acid_sprayer_hazard: [[0.3156, 0.4454], [0.6844, 0.4012], [0.6962, 0.5192]],
  skin_sentinel_lens_dragoneye: [[0.2478, 0.5634], [0.7522, 0.5634]],
  skin_tide_mortar_kraken: [[0.3953, 0.5162], [0.528, 0.5782]],
  skin_flak_cannon_sandstorm: [[0.5015, 0.1799]],
  // S-596. Inside the Boom Box's sound rings; under the Race Day launcher's pod; between the Polar Night's tank and body; beside the Stained Glass crystal.
  skin_sonic_cannon_boombox: [[0.5015, 0.1534], [0.5015, 0.2124]],
  skin_rocket_launcher_raceday: [[0.5015, 0.528]],
  skin_cryo_cannon_polarnight: [[0.6431, 0.5015]],
  skin_prism_tower_stainedglass: [[0.4218, 0.2861], [0.5782, 0.2861]],
};

function skinHoles(url: string): [number, number][] {
  const key = Object.keys(SKIN_HOLES).find((k) => url.includes(k));
  return key ? SKIN_HOLES[key] : [];
}

export function loadSkinSpriteAsset(url: string): Promise<SpriteAsset | null> {
  const existing = skinSpriteCache.get(url);
  if (existing) return existing;
  const promise = loadImage(url)
    .then((img) => cutoutWhiteBackground(img, 340, skinHoles(url)))
    .catch(() => {
      skinSpriteCache.delete(url);
      return null;
    });
  skinSpriteCache.set(url, promise);
  return promise;
}

export async function loadBattleSkinOverrides(
  overrides: Partial<Record<DefenderType, string>>
): Promise<Partial<Record<DefenderType, SpriteAsset>>> {
  const entries = Object.entries(overrides).filter(
    (entry): entry is [DefenderType, string] => typeof entry[1] === 'string' && entry[1].length > 0
  );
  if (entries.length === 0) return {};
  const loaded = await Promise.all(entries.map(([, url]) => loadSkinSpriteAsset(url)));
  const out: Partial<Record<DefenderType, SpriteAsset>> = {};
  entries.forEach(([tower], idx) => {
    const asset = loaded[idx];
    if (asset) out[tower] = asset;
  });
  return out;
}
