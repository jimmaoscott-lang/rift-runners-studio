// S-149 (Claude, Dec 10, 2026): the Rift Seal. A boss level's final read: a short decodable passage the student
// reads once the Rift Locks are full and the planned waves but one are done. Finishing it makes the next wave the
// Final Wave. Crystals only: the Seal never changes the fight. The pay matches the Balance Lab rule
// (src/balance/readingExtras.ts, S-124: SEAL_WORD_EQ word reads, once), so the Lab and the game agree.
// The passages, checks and choices are Claude's (docs/W3-ORDERS-AND-SEAL.md section 3, 0 flags on
// tools/word_plan/check_passages.py). Do not change them without Claude.
import { FORGE_CONFIG, LevelConfig, LevelId } from './level1';
import { SEAL_LEVEL_IDS, SEAL_WORD_EQ } from '../balance/readingExtras';
import { BattleOrderToken, readingPayScale } from './battleOrders';

/** Teacher setting (an IEP accommodation): how long the Seal passage is. The pay is the same at every length. */
export type SealLength = 'short' | 'normal' | 'long';
export const SEAL_LENGTHS: readonly SealLength[] = ['short', 'normal', 'long'];
export const DEFAULT_SEAL_LENGTH: SealLength = 'normal';

/** The tap path's check: sentence number `sentence` (0-based) comes back with `key` hidden and three choices. */
export interface SealCheck {
  sentence: number;
  /** The hidden word (lower case; its first match in the sentence is hidden). */
  key: string;
  /** The two wrong choices. Never words of that sentence. */
  others: [string, string];
}

export interface RiftSealPassage {
  id: string;
  title: string;
  /** One entry per sentence, exactly as the student reads it. Read aloud one sentence at a time. */
  sentences: Record<SealLength, string[]>;
  /**
   * Checks for the tap path. S-414 (Claude, Dec 24): all three choices fit the whole sentence, so only a student who
   * read the passage knows the word. The key is never in the title (it stays on screen) or in an earlier question's
   * sentence, and shows once in its own. Do not change them without Claude.
   */
  checks: Record<SealLength, SealCheck[]>;
}

// World 3, Stormspire Keep: "The Rift Froze" (Mr. Scott's pick, Dec 6; "at the gate" since the W3-L6 brief).
// Short 19 words, normal 40, long 59. One-syllable words only, no endings, silent e in 25 to 42% of the words.
const THE_RIFT_FROZE: RiftSealPassage = {
  id: 'w3-seal-rift-froze',
  title: 'The Rift Froze',
  sentences: {
    short: [
      'The rift spun like a white flame.',
      'Then it froze and broke like thin ice.',
      'The pass was safe.',
    ],
    normal: [
      'The last troll fell at the gate.',
      'We ran up the ridge, where the rift spun like a white flame.',
      'We held the line, and the flame shrank.',
      'The rift froze, then broke like thin ice.',
      'The pass was safe.',
    ],
    long: [
      'The last troll fell at the gate.',
      'We ran up the ridge to the top of the pass, where the rift spun in the mist like a white flame.',
      'Cold smoke rose off the stone.',
      'We held the line, and the flame shrank.',
      'The rift froze, then broke like thin ice.',
      'The pass was safe, and we went home.',
    ],
  },
  checks: {
    short: [
      { sentence: 0, key: 'white', others: ['red', 'big'] },
      { sentence: 1, key: 'ice', others: ['glass', 'stone'] },
      { sentence: 2, key: 'pass', others: ['gate', 'bridge'] },
    ],
    normal: [
      { sentence: 0, key: 'gate', others: ['bridge', 'cliff'] },
      { sentence: 1, key: 'white', others: ['red', 'big'] },
      { sentence: 4, key: 'pass', others: ['bridge', 'camp'] },
    ],
    long: [
      { sentence: 0, key: 'gate', others: ['bridge', 'cliff'] },
      { sentence: 2, key: 'stone', others: ['lake', 'ridge'] },
      { sentence: 4, key: 'ice', others: ['glass', 'stone'] },
      { sentence: 5, key: 'pass', others: ['bridge', 'camp'] },
    ],
  },
};

// World 4, The Leviathan Deep: "The Deep Went Still" (Claude, Dec 13; S-202). Short 26 words, normal 61, long 89.
// One-syllable words only, no endings (World 4 patterns and heart words). Text: docs/W4-L5-ORDERS-AND-SEAL.md.
const THE_DEEP_WENT_STILL: RiftSealPassage = {
  id: 'w4-seal-deep-still',
  title: 'The Deep Went Still',
  sentences: {
    short: [
      'The sea beast rose from the deep.',
      'The net boat threw a net, and it sank.',
      'The rift shut with a boom.',
      'The sea went still.',
    ],
    normal: [
      'The last wave broke on the reef.',
      'Then the sea beast rose from the deep.',
      'The dead crew flew at us with a howl.',
      'We held the line by the bell.',
      'The net boat threw a net, and the beast sank down.',
      'The rift shook, then shut with a boom.',
      'The sea went still, and dawn came up on the coast.',
    ],
    long: [
      'The last wave broke on the reef.',
      'Then the sea beast rose from the deep, big like a ship.',
      'Foam flew up, and the day went gray.',
      'A cold wind blew, and the dead crew flew at us with a howl.',
      'A bright beam shot out in the gloom.',
      'We held the line by the bell.',
      'The net boat threw a net, and the beast sank down.',
      'The rift shook, then shut with a boom.',
      'The sea went still, and dawn came up on the coast.',
      'We went home.',
    ],
  },
  checks: {
    short: [
      { sentence: 0, key: 'beast', others: ['mist', 'snake'] },
      { sentence: 1, key: 'sank', others: ['held', 'hit'] },
      { sentence: 2, key: 'boom', others: ['hiss', 'flash'] },
    ],
    normal: [
      { sentence: 0, key: 'wave', others: ['boat', 'raft'] },
      { sentence: 3, key: 'bell', others: ['reef', 'road'] },
      { sentence: 5, key: 'boom', others: ['crack', 'flash'] },
    ],
    long: [
      { sentence: 0, key: 'wave', others: ['boat', 'raft'] },
      { sentence: 1, key: 'ship', others: ['whale', 'hill'] },
      { sentence: 5, key: 'bell', others: ['reef', 'road'] },
      { sentence: 7, key: 'boom', others: ['crack', 'flash'] },
    ],
  },
};

// S-277 (Claude, Dec 17): the World 5 Seal. Text source: docs/W5-L5-ORDERS-AND-SEAL.md section 4.
const THE_FORGE_WENT_DARK: RiftSealPassage = {
  id: 'w5-seal-forge-dark',
  title: 'The Forge Went Dark',
  sentences: {
    short: [
      'The forge lord rose from the heart of the forge.',
      'We hit it with frost and the sun torch.',
      'It fell with a roar, and the rift shut.',
      'The forge went dark.',
    ],
    normal: [
      'The last wave came down the road.',
      'Then the forge lord rose from the heart of the forge.',
      'It let out a roar, and a blaze burst out at us.',
      'We held the flare by the cliff.',
      'We hit the lord with frost and the sun torch, and it fell.',
      'The rift shook, then shut with a crack.',
      'The forge went dark, and the ash fell like snow.',
    ],
    long: [
      'The last wave came down the road.',
      'Then the forge lord rose from the heart of the forge, big like a hill.',
      'It let out a roar, and the smoke went red.',
      'A blaze burst out at us, then one more.',
      'We kept the frost near the road, and the blaze fell back.',
      'We held the flare by the cliff.',
      'We hit the lord with frost and the sun torch, and it fell.',
      'The rift shook, then shut with a crack.',
      'The forge went dark, and the ash fell like snow.',
      'We went home at dawn.',
    ],
  },
  checks: {
    short: [
      { sentence: 0, key: 'heart', others: ['mouth', 'floor'] },
      { sentence: 1, key: 'torch', others: ['beam', 'light'] },
      { sentence: 2, key: 'roar', others: ['crash', 'hiss'] },
    ],
    normal: [
      { sentence: 1, key: 'heart', others: ['mouth', 'floor'] },
      { sentence: 3, key: 'flare', others: ['line', 'gate'] },
      { sentence: 5, key: 'crack', others: ['boom', 'hiss'] },
    ],
    long: [
      { sentence: 1, key: 'hill', others: ['house', 'ship'] },
      { sentence: 5, key: 'flare', others: ['line', 'gate'] },
      { sentence: 7, key: 'crack', others: ['boom', 'hiss'] },
      { sentence: 9, key: 'dawn', others: ['night', 'last'] },
    ],
  },
};

// S-360 (Claude, Dec 22): the World 6 Seal. Text source: docs/W6-L5-ORDERS-AND-SEAL.md section 4.
const THE_FORTRESS_WENT_DARK: RiftSealPassage = {
  id: 'w6-seal-fortress-dark',
  title: 'The Fortress Went Dark',
  sentences: {
    short: [
      'The overlord came out of the fortress.',
      'An escort flew next to it, and a swarm came behind it.',
      'The sky beam hit the shell, and the shell broke.',
      'The overlord fell, and the rift shut.',
      'The fortress went dark.',
    ],
    normal: [
      'The last wave came down the road.',
      'Then the overlord came out of the gate, huge and slow.',
      'It had a shell, but the sky beam cut through it.',
      'The overlord was hurt, and it sent an escort at us.',
      'We held the beacon at the foot of the fortress.',
      'The silo and the beam hit the overlord, and it fell.',
      'The rift shook, then shut with a crack.',
      'The fortress went dark, and the sun came out.',
    ],
    long: [
      'The last wave came down the road from the fortress.',
      'Then the overlord came out of the gate, huge and slow, with a coat of metal.',
      'A swarm came right behind it.',
      'It had a shell, but the sky beam cut through it.',
      'The overlord was hurt, and it sent an escort at us, then one more.',
      'The hornet came to jam a cannon, but we kept the silo far back.',
      'We held the beacon at the foot of the fortress.',
      'The silo and the beam hit the overlord, and it fell.',
      'The rift shook, then shut with a crack.',
      'The fortress went dark, and the sky was quiet at last.',
    ],
  },
  checks: {
    short: [
      { sentence: 1, key: 'swarm', others: ['tank', 'hornet'] },
      { sentence: 2, key: 'sky', others: ['sun', 'light'] },
      { sentence: 3, key: 'fell', others: ['fled', 'hid'] },
    ],
    normal: [
      { sentence: 1, key: 'gate', others: ['rift', 'sky'] },
      { sentence: 3, key: 'escort', others: ['airship', 'insect'] },
      { sentence: 6, key: 'crack', others: ['boom', 'hiss'] },
    ],
    long: [
      { sentence: 1, key: 'gate', others: ['rift', 'sky'] },
      { sentence: 5, key: 'cannon', others: ['radar', 'robot'] },
      { sentence: 6, key: 'foot', others: ['top', 'back'] },
      { sentence: 9, key: 'quiet', others: ['clear', 'bright'] },
    ],
  },
};

// S-435 (Claude, Dec 24): the World 7 Seal. Text source: docs/W7-L5-ORDERS-AND-SEAL.md section 4.
const THE_LAST_THRONE: RiftSealPassage = {
  id: 'w7-seal-last-throne',
  title: 'The Last Throne',
  sentences: {
    short: [
      'The keeper stepped down from the throne.',
      'Drakes dropped from the darkness behind it.',
      'We hurt the keeper, and it suddenly turned to sand.',
      'The ion beam made it solid again.',
      'One last shot cracked the shell, and the keeper fell.',
      'The rift shut, and the vault was quiet at last.',
    ],
    normal: [
      'The last wave marched down the long stretch of road.',
      'Then the keeper stepped down from the throne, huge and slow in a coat of gold.',
      'Drakes dropped from the darkness right behind it.',
      'We hurt the keeper, and it suddenly turned to sand.',
      'Shots and blasts went right past it.',
      'The ion beam made it solid again, and each cannon hit it.',
      'The sniper broke the shell with one remarkable shot.',
      'The keeper fell, and the rift shut with a boom.',
      'The vault was quiet at last, and the throne was empty.',
    ],
    long: [
      'We had planned for this fight in each level of the vault.',
      'The last wave marched down the long stretch of road.',
      'Then the keeper stepped down from the throne, huge and slow in a coat of gold.',
      'Drakes dropped from the darkness right behind it.',
      'A hidden twin tried to slip past, but the sniper spotted it instantly.',
      'We hurt the keeper, and it suddenly turned to sand.',
      'Shots and blasts went right past it.',
      'The ion beam made it solid again, and each cannon hit it.',
      'The sniper broke the shell with one remarkable shot.',
      'The keeper fell, and the rift shut with a boom.',
      'The vault was quiet at last, and the throne was empty.',
      'It was an unexpected end to a long adventure.',
    ],
  },
  checks: {
    short: [
      { sentence: 1, key: 'darkness', others: ['rift', 'sky'] },
      { sentence: 3, key: 'solid', others: ['slow', 'weak'] },
      { sentence: 5, key: 'quiet', others: ['safe', 'dark'] },
    ],
    normal: [
      { sentence: 1, key: 'gold', others: ['sand', 'stone'] },
      { sentence: 4, key: 'past', others: ['over', 'off'] },
      { sentence: 7, key: 'boom', others: ['crack', 'hiss'] },
    ],
    long: [
      { sentence: 0, key: 'planned', others: ['waited', 'hoped'] },
      { sentence: 4, key: 'twin', others: ['wisp', 'drake'] },
      { sentence: 8, key: 'remarkable', others: ['powerful', 'perfect'] },
      { sentence: 11, key: 'adventure', others: ['battle', 'fight'] },
    ],
  },
};

// S-524 (Claude, Dec 29): the last Seal. Text source: docs/W8-L5-ORDERS.md.
const THE_LAST_RIFT: RiftSealPassage = {
  id: 'w8-seal-last-rift',
  title: 'The Last Rift',
  sentences: {
    short: [
      'Two rifts glowed at the edge of the core.',
      'Then the heart of the rift came up out of the darkness of the pit.',
      'It was completely dark, with one bright crack down the middle.',
      'One blast of photon light hit the crack, and the heart broke like glass.',
      'The rifts went dark, and the long road was quiet at last.',
    ],
    normal: [
      'We came to the core before sunrise, and no one spoke.',
      'Two rifts glowed at the edge, one in the west and one in the east.',
      'Between them lay a pit so deep that no rope could reach the bottom.',
      'All day the swarms came down the road, and all day the towers held.',
      'Then the ground shook, and the heart of the rift came up out of the pit.',
      'It was completely dark, with one bright crack down the middle.',
      'One blast of photon light hit the crack, and the heart broke like glass.',
      'The rifts went dark, and the long road was quiet at last.',
    ],
    long: [
      'We came to the core before sunrise, and no one spoke.',
      'Two rifts glowed at the edge, one in the west and one in the east.',
      'Between them lay a pit so deep that no rope could reach the bottom.',
      'All day the swarms came down the road, and all day the towers held.',
      'Then the ground shook, and the heart of the rift came up out of the pit.',
      'It was completely dark, with one bright crack down the middle.',
      'When a shot hurt it, champions marched out to protect it.',
      'One blast of photon light hit the crack, and the heart broke like glass.',
      'The rifts went dark, and the long road was quiet at last.',
      'Then the telegraph began to click.',
      'It had just three words for us: "Come home, runners."',
      'The sun came up on a quiet world, and we took the long road back.',
    ],
  },
  checks: {
    short: [
      { sentence: 0, key: 'edge', others: ['top', 'end'] },
      { sentence: 1, key: 'darkness', others: ['ground', 'mist'] },
      { sentence: 3, key: 'glass', others: ['stone', 'ice'] },
    ],
    normal: [
      { sentence: 0, key: 'sunrise', others: ['sunset', 'midnight'] },
      { sentence: 3, key: 'held', others: ['fell', 'hummed'] },
      { sentence: 5, key: 'bright', others: ['wide', 'jagged'] },
      { sentence: 7, key: 'quiet', others: ['safe', 'empty'] },
    ],
    long: [
      { sentence: 0, key: 'spoke', others: ['slept', 'moved'] },
      { sentence: 3, key: 'towers', others: ['scouts', 'traps'] },
      { sentence: 6, key: 'protect', others: ['rescue', 'follow'] },
      { sentence: 9, key: 'telegraph', others: ['microphone', 'radar'] },
      { sentence: 11, key: 'back', others: ['north', 'inland'] },
    ],
  },
};

/** Which passage a boss level's Seal uses. A level with no entry has no Seal. */
export const RIFT_SEALS: Partial<Record<LevelId, RiftSealPassage>> = {
  'w3-l6': THE_RIFT_FROZE,
  'w4-l5': THE_DEEP_WENT_STILL,
  'w5-l5': THE_FORGE_WENT_DARK,
  'w6-l5': THE_FORTRESS_WENT_DARK,
  'w7-l5': THE_LAST_THRONE,
  'w8-l5': THE_LAST_RIFT,
};

export function getRiftSeal(level: LevelConfig): RiftSealPassage | null {
  if (!SEAL_LEVEL_IDS.includes(String(level.id))) return null;
  return RIFT_SEALS[level.id] ?? null;
}

export function asSealLength(value: unknown): SealLength {
  return value === 'short' || value === 'long' ? value : DEFAULT_SEAL_LENGTH;
}

export function sealSentences(seal: RiftSealPassage, length: SealLength): string[] {
  return seal.sentences[asSealLength(length)];
}

/** The lower-case words of a sentence, in reading order (the words the read-aloud check scores). */
export function sealWords(sentence: string): string[] {
  return (sentence.toLowerCase().match(/[a-z]+/g) || []) as string[];
}

export function sealWordCount(seal: RiftSealPassage, length: SealLength): number {
  return sealSentences(seal, length).reduce((n, s) => n + sealWords(s).length, 0);
}

/**
 * Splits a sentence into words (each can be tapped to hear) and the text between them, the same shape battle
 * orders use. With `hiddenKey`, that word's first match is marked hidden (the tap path's check).
 */
export function sealTokens(sentence: string, hiddenKey?: string): BattleOrderToken[] {
  const out: BattleOrderToken[] = [];
  let hiddenDone = false;
  const re = /([A-Za-z]+)|([^A-Za-z]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sentence))) {
    if (m[1]) {
      const word = m[1].toLowerCase();
      const hidden = !hiddenDone && hiddenKey !== undefined && word === hiddenKey;
      if (hidden) hiddenDone = true;
      out.push({ text: m[1], word, hidden });
    } else {
      out.push({ text: m[2], word: null, hidden: false });
    }
  }
  return out;
}

/** Picks the tap path's check for this read, at random. */
export function pickSealCheck(
  seal: RiftSealPassage,
  length: SealLength,
  rand: () => number = Math.random
): SealCheck {
  const list = seal.checks[asSealLength(length)];
  return list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
}

/** The three choices in a random order (the key and the two others). */
export function sealCheckChoices(check: SealCheck, rand: () => number = Math.random): string[] {
  const c = [check.key, ...check.others];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rand() * (i + 1)));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** A Seal read aloud with at least this share of its words right is a full read. */
export const SEAL_FULL_SHARE = 0.75;

export type SealResult = 'full' | 'help';

/** Read aloud: full pay at 75% of the words right or more, the help share under that. */
export function sealReadResult(wordsRight: number, wordsTotal: number): SealResult {
  if (wordsTotal <= 0) return 'help';
  return wordsRight / wordsTotal >= SEAL_FULL_SHARE ? 'full' : 'help';
}

/** Tap path: the right word on the first pick is a full read; a wrong pick pays the help share. */
export function sealTapResult(firstPickRight: boolean): SealResult {
  return firstPickRight ? 'full' : 'help';
}

/**
 * S-299 (Claude, Dec 19, 2026): the stronger tap check. The tap path asks every check of the passage's length, in
 * reading order (short 3, normal 3, long 4), one at a time, instead of one pick. A blind guess of one in three on
 * each question is right on enough of them only about 26% of the time (2 of 3) or 11% (3 of 4), against 33% for the
 * single pick this replaces.
 */
export function sealCheckSet(seal: RiftSealPassage, length: SealLength): SealCheck[] {
  return seal.checks[asSealLength(length)].slice().sort((a, b) => a.sentence - b.sentence);
}

/** How many questions must be right on the first pick for a full read: 2 of 3, 3 of 4 (never fewer than 1). */
export function sealTapNeeded(total: number): number {
  if (total <= 1) return 1;
  return Math.ceil((total * 2) / 3);
}

/** Tap path with several questions: enough first picks right is a full read; fewer pays the help share. */
export function sealTapSetResult(firstPicksRight: number, total: number): SealResult {
  return firstPicksRight >= sealTapNeeded(total) ? 'full' : 'help';
}

/**
 * Crystals for the Seal, paid once a battle: SEAL_WORD_EQ word reads (World 3: 5 words, so 90 read aloud and
 * 60 on the tap path; the help share pays 18). readAloud = the passage was read on the mic.
 * "Read it again" pays nothing: call this only for the first finished read of a battle.
 */
export function sealPay(level: LevelConfig, readAloud: boolean, result: SealResult): number {
  const worldNum = Number(String(level.worldId).replace('w', '')) || 1;
  const eq = SEAL_WORD_EQ[worldNum] ?? 10;
  const base =
    result === 'full'
      ? readAloud
        ? FORGE_CONFIG.speak
        : FORGE_CONFIG.real
      : FORGE_CONFIG.real * FORGE_CONFIG.helpShare;
  return Math.round(eq * base * readingPayScale(level));
}

/**
 * Is the Seal waiting to be read? True on a Seal level once every Rift Lock is full and all planned waves but
 * the last are done (wave + 1 >= minWaves), in a calm moment (never during a wave, never in a Bonus Surge),
 * until the Seal is finished. The same test the Lab uses to pay the Seal (locks ready and next wave >= minWaves).
 */
export function riftSealDue(
  level: LevelConfig,
  state: { phase: string; wave: number; locksReady: boolean; bonusActive: boolean },
  sealDone: boolean
): boolean {
  if (sealDone || !getRiftSeal(level)) return false;
  if (state.bonusActive || !state.locksReady) return false;
  if (state.phase !== 'build' && state.phase !== 'between') return false;
  return state.wave + 1 >= level.minWaves;
}
