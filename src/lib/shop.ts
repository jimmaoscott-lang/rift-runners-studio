// S-213 (Claude, Dec 13, 2026): skin shop logic (docs/SHOP-DESIGN.md in the director's repo).
// Cogs, back pay, buying, using a skin, rare feats and saving. Logic only; the screens are AI Studio's.
// Saved under its own key, apart from progress, so a shop problem can never touch level progress.
// Device only: nothing is sent anywhere. Do not change without Claude.
import { DIFFICULTY_ORDER, LEVELS, type DefenderType, type DifficultyId, type LevelId } from '../data/level1';
import { RARE_FEATS, SKINS, SKINS_BY_ID, type SkinDef, type SkinId } from '../data/skins';

export const SHOP_STORAGE_KEY = 'rift_runners_shop_v1';

export type LevelDifficultyWins = Record<string, Partial<Record<DifficultyId, number>>> | undefined;

export interface ShopState {
  v: 1;
  cogs: number;
  /** True once the one-time back pay for wins saved before the shop has run on this device. */
  backPayDone: boolean;
  /** First wins already paid, as "levelId:difficulty". */
  paidWins: string[];
  /** Skins this device owns (bought or earned). Standard looks are always owned and never listed. */
  owned: SkinId[];
  /** The skin each tower uses. A tower not listed uses its Standard look. */
  equipped: Partial<Record<DefenderType, SkinId>>;
  /** Rare skins earned (also in owned). */
  rareEarned: SkinId[];
  /** Words read in all battles on this device, any try. Keeps counting after the battle list trims to 20. */
  wordsRead: number;
}

export const FIRST_WIN_COGS: Record<DifficultyId, number> = { easy: 10, normal: 15, hard: 20, expert: 25 };
export const REPEAT_WIN_COGS = 3;
export const BONUS_MIN_WORDS = 10;
export const BONUS_HIGH = { atLeast: 0.9, cogs: 10 } as const;
export const BONUS_MID = { atLeast: 0.75, cogs: 5 } as const;

export const DIFFICULTY_NAMES: Record<DifficultyId, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard', expert: 'Expert' };

/** Words the student sees. AI Studio may choose where they show and how they look, not the words. */
export const SHOP_TEXT = {
  title: 'Skins',
  moreSoon: 'More skins open as you meet new towers.',
  standard: 'Standard',
  rare: 'Rare',
  buy: 'Buy',
  use: 'Use',
  inUse: 'In use',
  yes: 'Yes',
  no: 'No',
  tryAny: 'Try any skin',
  teacherSetting: 'Skin shop',
} as const;

export function emptyShop(): ShopState {
  return { v: 1, cogs: 0, backPayDone: false, paidWins: [], owned: [], equipped: {}, rareEarned: [], wordsRead: 0 };
}

const isSkinId = (x: unknown): x is SkinId => typeof x === 'string' && x in SKINS_BY_ID;
const nonNegInt = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);

/** Reads a saved shop and drops anything that does not fit, so a damaged save never breaks the game. */
export function parseShop(raw: unknown): ShopState {
  const s = emptyShop();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Record<string, unknown>;
  s.cogs = nonNegInt(r.cogs);
  s.backPayDone = r.backPayDone === true;
  s.paidWins = Array.isArray(r.paidWins) ? [...new Set(r.paidWins.filter((x): x is string => typeof x === 'string'))] : [];
  s.owned = Array.isArray(r.owned) ? [...new Set(r.owned.filter(isSkinId))] : [];
  s.rareEarned = Array.isArray(r.rareEarned) ? [...new Set(r.rareEarned.filter(isSkinId))] : [];
  for (const id of s.rareEarned) if (!s.owned.includes(id)) s.owned.push(id);
  if (r.equipped && typeof r.equipped === 'object') {
    for (const [tower, id] of Object.entries(r.equipped as Record<string, unknown>)) {
      if (isSkinId(id) && SKINS_BY_ID[id].tower === tower && s.owned.includes(id)) {
        s.equipped[tower as DefenderType] = id;
      }
    }
  }
  s.wordsRead = nonNegInt(r.wordsRead);
  return s;
}

export function loadShop(): ShopState {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SHOP_STORAGE_KEY) : null;
    return raw ? parseShop(JSON.parse(raw)) : emptyShop();
  } catch {
    return emptyShop();
  }
}

export function saveShop(state: ShopState): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the shop keeps working for this visit.
  }
}

const winKey = (levelId: string, d: DifficultyId) => `${levelId}:${d}`;
const isCampaignLevel = (levelId: string) => !!LEVELS[levelId as LevelId] && !LEVELS[levelId as LevelId].isPlacement;

// ---------- Rare feats ----------

export interface FeatProgress {
  done: number;
  of: number;
  complete: boolean;
  /** For example "World 4 on Expert: 3 of 5" or "Words read: 240 of 1,000". */
  text: string;
}

const fmt = (n: number) => n.toLocaleString('en-US');

export function featProgress(skin: SkinDef, state: ShopState, wins: LevelDifficultyWins): FeatProgress | null {
  if (!skin.feat) return null;
  const f = RARE_FEATS[skin.feat];
  let done = 0;
  let of = 0;
  if (f.levels) {
    of = f.levels.length;
    done = f.levels.filter((id) => (wins?.[id]?.expert ?? 0) > 0).length;
  } else if (f.words) {
    of = f.words;
    done = Math.min(state.wordsRead, f.words);
  }
  return { done, of, complete: done >= of, text: `${f.progressLabel}: ${fmt(done)} of ${fmt(of)}` };
}

/** Adds any rare skin whose feat is now complete. Returns the new state and the skins just earned. */
export function checkRareFeats(state: ShopState, wins: LevelDifficultyWins): { state: ShopState; earned: SkinId[] } {
  const earned: SkinId[] = [];
  for (const skin of SKINS) {
    if (!skin.feat || state.rareEarned.includes(skin.id)) continue;
    if (featProgress(skin, state, wins)?.complete) earned.push(skin.id);
  }
  if (!earned.length) return { state, earned };
  return {
    state: {
      ...state,
      rareEarned: [...state.rareEarned, ...earned],
      owned: [...state.owned, ...earned.filter((id) => !state.owned.includes(id))],
    },
    earned,
  };
}

// ---------- Earning cogs ----------

/** One time per device: every level and difficulty already won pays its base amount (no bonus). */
export function applyBackPay(state: ShopState, wins: LevelDifficultyWins): { state: ShopState; paid: number } {
  if (state.backPayDone) return { state, paid: 0 };
  const paidWins = [...state.paidWins];
  let paid = 0;
  for (const [levelId, byDiff] of Object.entries(wins || {})) {
    if (!isCampaignLevel(levelId)) continue;
    for (const d of DIFFICULTY_ORDER) {
      if ((byDiff?.[d] ?? 0) > 0 && !paidWins.includes(winKey(levelId, d))) {
        paidWins.push(winKey(levelId, d));
        paid += FIRST_WIN_COGS[d];
      }
    }
  }
  return { state: { ...state, cogs: state.cogs + paid, paidWins, backPayDone: true }, paid };
}

/** Call once when the game loads (before the title screen shows cogs): back pay, then rare feats from saved wins. */
export function startShop(state: ShopState, wins: LevelDifficultyWins): { state: ShopState; backPay: number; earned: SkinId[] } {
  const bp = applyBackPay(state, wins);
  const rf = checkRareFeats(bp.state, wins);
  return { state: rf.state, backPay: bp.paid, earned: rf.earned };
}

export function readRightBonus(words: number, firstTry: number): number {
  if (!(words >= BONUS_MIN_WORDS)) return 0;
  const share = Math.max(0, firstTry) / words;
  if (share >= BONUS_HIGH.atLeast) return BONUS_HIGH.cogs;
  if (share >= BONUS_MID.atLeast) return BONUS_MID.cogs;
  return 0;
}

export interface CogAward {
  total: number;
  base: number;
  bonus: number;
  repeat: boolean;
  difficulty: DifficultyId;
}

export interface BattleEnd {
  levelId: string;
  /** The difficulty the win is saved under (the lowest used in the battle, S-172). */
  difficulty: DifficultyId;
  win: boolean;
  /** Words read in the battle, any try (forgeStats.forged). */
  words: number;
  /** Words right on the first try (forgeStats.firstTry). */
  firstTry: number;
}

/**
 * Call once per battle end, after progress is saved, with the saved levelDifficultyStars (which already hold this win).
 * Every battle adds its words to the words-read count. Only a campaign win pays cogs; Basic Training never pays.
 * Returns the new state, the award (null when nothing is paid) and any rare skins just earned.
 */
export function recordBattleEnd(
  state: ShopState,
  battle: BattleEnd,
  winsAfter: LevelDifficultyWins
): { state: ShopState; award: CogAward | null; earned: SkinId[] } {
  let next: ShopState = { ...state, wordsRead: state.wordsRead + nonNegInt(battle.words) };
  let award: CogAward | null = null;
  if (battle.win && isCampaignLevel(battle.levelId) && DIFFICULTY_ORDER.includes(battle.difficulty)) {
    const key = winKey(battle.levelId, battle.difficulty);
    if (next.paidWins.includes(key)) {
      award = { total: REPEAT_WIN_COGS, base: REPEAT_WIN_COGS, bonus: 0, repeat: true, difficulty: battle.difficulty };
    } else {
      const base = FIRST_WIN_COGS[battle.difficulty];
      const bonus = readRightBonus(battle.words, battle.firstTry);
      award = { total: base + bonus, base, bonus, repeat: false, difficulty: battle.difficulty };
      next = { ...next, paidWins: [...next.paidWins, key] };
    }
    next = { ...next, cogs: next.cogs + award.total };
  }
  const rf = checkRareFeats(next, winsAfter);
  return { state: rf.state, award, earned: rf.earned };
}

/** The Level Report line, for example "+20 cogs (15 Normal win, 5 read-right bonus)". */
export function cogLine(award: CogAward | null): string {
  if (!award) return '';
  if (award.repeat) return `+${award.total} cogs (repeat win)`;
  const win = `${award.base} ${DIFFICULTY_NAMES[award.difficulty]} win`;
  return award.bonus > 0 ? `+${award.total} cogs (${win}, ${award.bonus} read-right bonus)` : `+${award.total} cogs (${win})`;
}

/** The banner when a rare skin is earned. Only for skins with a picture (the shop hides the rest). */
export function rareBannerText(id: SkinId): string {
  return `Rare skin earned: ${SKINS_BY_ID[id].name}. Use it in the Skins shop.`;
}

export function shownRareBanners(earned: SkinId[]): SkinId[] {
  return earned.filter((id) => !!SKINS_BY_ID[id].picture);
}

// ---------- The shop screen ----------

/** Towers the student has met: every tower in the loadout of a level they can play. */
export function metTowers(unlockedLevelIds: Iterable<string>): DefenderType[] {
  const met = new Set<DefenderType>();
  for (const id of unlockedLevelIds) {
    const lv = LEVELS[id as LevelId];
    if (lv && !lv.isPlacement) for (const t of lv.defenders || []) met.add(t);
  }
  return [...met];
}

/** Skins the shop shows for one tower (only skins with a picture). The Standard card is always shown first, apart from these. */
export function skinsForTower(tower: DefenderType): SkinDef[] {
  return SKINS.filter((s) => s.tower === tower && !!s.picture);
}

/** Towers that get a section in the shop: met towers that have at least one skin with a picture, in loadout order. */
export function shopTowers(unlockedLevelIds: Iterable<string>): DefenderType[] {
  return metTowers(unlockedLevelIds).filter((t) => skinsForTower(t).length > 0);
}

export type CardButton =
  | { kind: 'in_use' }
  | { kind: 'use' }
  | { kind: 'buy'; price: number }
  | { kind: 'short'; price: number; need: number }
  | { kind: 'rare_locked' };

/** What the one button on a card shows. skin null means the tower's Standard card. */
export function cardButton(state: ShopState, tower: DefenderType, skin: SkinDef | null, teacherTryAny = false): CardButton {
  const eq = state.equipped[tower];
  const eqShows = !!eq && (state.owned.includes(eq) || teacherTryAny);
  const inUse = skin ? eqShows && eq === skin.id : !eqShows;
  if (inUse) return { kind: 'in_use' };
  if (!skin || state.owned.includes(skin.id) || teacherTryAny) return { kind: 'use' };
  if (skin.price == null) return { kind: 'rare_locked' };
  return state.cogs >= skin.price ? { kind: 'buy', price: skin.price } : { kind: 'short', price: skin.price, need: skin.price - state.cogs };
}

/** Button words, for example "Buy", "Use", "In use". The short case reads "Need 12 more cogs". */
export function cardButtonText(b: CardButton): string {
  switch (b.kind) {
    case 'in_use': return SHOP_TEXT.inUse;
    case 'use': return SHOP_TEXT.use;
    case 'buy': return SHOP_TEXT.buy;
    case 'short': return `Need ${b.need} more cogs`;
    case 'rare_locked': return SHOP_TEXT.rare;
  }
}

/** Price line on a card: "60 cogs", or "Rare" for a rare skin. */
export function priceText(skin: SkinDef): string {
  return skin.price == null ? SHOP_TEXT.rare : `${skin.price} cogs`;
}

/** The question before buying: "Buy Glacier for 60 cogs?" */
export function buyQuestion(skin: SkinDef): string {
  return `Buy ${skin.name} for ${skin.price} cogs?`;
}

/** What the card's speaker button reads aloud. */
export function cardSpeech(skin: SkinDef | null, state: ShopState, wins: LevelDifficultyWins): string {
  if (!skin) return `${SHOP_TEXT.standard}.`;
  if (skin.price != null) return `${skin.name}. ${skin.price} cogs.`;
  const f = skin.feat ? RARE_FEATS[skin.feat] : null;
  const p = featProgress(skin, state, wins);
  return `${skin.name}. Rare. ${f ? f.text : ''}${p ? ` ${p.text}.` : ''}`.trim();
}

/** Buys a skin. Returns null (nothing changes) when it is rare, already owned, or the cogs are short. */
export function buySkin(state: ShopState, id: SkinId): ShopState | null {
  const skin = SKINS_BY_ID[id];
  if (!skin || skin.price == null || state.owned.includes(id) || state.cogs < skin.price) return null;
  return { ...state, cogs: state.cogs - skin.price, owned: [...state.owned, id] };
}

/**
 * Uses a skin on its tower (id null puts the Standard look back).
 * Returns null when the skin is not owned, unless Teacher Mode's Try any skin is on.
 */
export function equipSkin(state: ShopState, tower: DefenderType, id: SkinId | null, teacherTryAny = false): ShopState | null {
  const equipped = { ...state.equipped };
  if (id === null) {
    delete equipped[tower];
    return { ...state, equipped };
  }
  const skin = SKINS_BY_ID[id];
  if (!skin || skin.tower !== tower || !skin.picture) return null;
  if (!state.owned.includes(id) && !teacherTryAny) return null;
  equipped[tower] = id;
  return { ...state, equipped };
}

/**
 * The picture a tower uses in battle: its skin's picture, or null for the Standard sprite.
 * A skin tried in Teacher Mode but not owned shows only while Try any skin is on.
 * With the Skin shop setting off, every tower uses its Standard sprite.
 */
export function towerSkinPicture(state: ShopState, tower: DefenderType, opts: { shopOn: boolean; teacherTryAny: boolean }): string | null {
  if (!opts.shopOn) return null;
  const id = state.equipped[tower];
  if (!id) return null;
  const skin = SKINS_BY_ID[id];
  if (!skin?.picture) return null;
  if (!state.owned.includes(id) && !opts.teacherTryAny) return null;
  return skin.picture;
}

// ---------- Wiring helpers (the two calls App.tsx makes) ----------

export interface BattleShopResult {
  award: CogAward | null;
  /** Rare skins earned this battle that have a picture (show the banner for these). */
  banners: SkinId[];
  /** Cogs after this battle. */
  cogs: number;
}

let lastBattle: BattleShopResult | null = null;

/** Once when the game loads: back pay and rare feats from saved wins. Safe to call more than once. */
export function startShopOnLoad(wins: LevelDifficultyWins): ShopState {
  const r = startShop(loadShop(), wins);
  saveShop(r.state);
  return r.state;
}

/** Once at each battle end: words read, cogs for a win, rare feats. The Level Report reads the result with lastBattleShopResult(). */
export function finishBattleShop(battle: BattleEnd, winsAfter: LevelDifficultyWins): BattleShopResult {
  const r = recordBattleEnd(loadShop(), battle, winsAfter);
  saveShop(r.state);
  lastBattle = { award: r.award, banners: shownRareBanners(r.earned), cogs: r.state.cogs };
  return lastBattle;
}

/** The last battle's shop result, for the Level Report line and the rare banner. null before any battle this visit. */
export function lastBattleShopResult(): BattleShopResult | null {
  return lastBattle;
}
