import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  RotateCcw,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { getPatternRule, PatternKey } from '../data/level1';
import { sound } from '../lib/audio';
import { ListenResult, normalizePatternKey, speech } from '../lib/speech';
import { allFits, FIT_READINGS, fitLabel, fitState, removeFit, saveFit, type VoiceFit } from '../lib/voiceFits'; // S-602

interface VoiceCheckProfile {
  label: string;
  soundTile: string;
  anchor: string;
  contrast: string;
  contrastPattern: string;
  tip: string;
  swapHint?: string;
}

const VOICE_CHECK_PROFILES: Record<string, VoiceCheckProfile> = {
  a: {
    label: 'Short a',
    soundTile: 'a',
    anchor: 'cat',
    contrast: 'cut',
    contrastPattern: 'u',
    tip: 'Drop your jaw wide and keep the front of your tongue low for a crisp "a" sound.',
  },
  e: {
    label: 'Short e',
    soundTile: 'e',
    anchor: 'red',
    contrast: 'rid',
    contrastPattern: 'i',
    tip: 'Open your mouth halfway and relax your lips so the "e" stays clear and steady.',
  },
  i: {
    label: 'Short i',
    soundTile: 'i',
    anchor: 'pig',
    contrast: 'peg',
    contrastPattern: 'e',
    tip: 'Keep the sound quick and relaxed near the front of your mouth, without stretching it long.',
  },
  o: {
    label: 'Short o',
    soundTile: 'o',
    anchor: 'top',
    contrast: 'tap',
    contrastPattern: 'a',
    tip: 'Open wide and pull the sound toward the back of your mouth for a clean "ah" vowel.',
  },
  u: {
    label: 'Short u',
    soundTile: 'u',
    anchor: 'cup',
    contrast: 'cop',
    contrastPattern: 'o',
    tip: 'Keep your mouth relaxed in the middle for a short, quick "uh" sound.',
  },
  sh: {
    label: 'sh Sound',
    soundTile: 'sh',
    anchor: 'ship',
    contrast: 'chip',
    contrastPattern: 'ch',
    tip: 'Round your lips slightly and let one smooth, steady stream of air flow out.',
    swapHint: 'Keep the air smooth from the start without tapping your tongue first.',
  },
  ch: {
    label: 'ch Sound',
    soundTile: 'ch',
    anchor: 'chip',
    contrast: 'ship',
    contrastPattern: 'sh',
    tip: 'Touch your tongue behind your top teeth, then release a sharp, crisp burst of air.',
    swapHint: 'Give the start a firm tongue tap so it pops sharply instead of gliding.',
  },
  th: {
    label: 'th Sound',
    soundTile: 'th',
    anchor: 'thin',
    contrast: 'tin',
    contrastPattern: 't',
    tip: 'Rest the tip of your tongue gently between your teeth and blow steady air past it.',
    swapHint: 'Let your tongue peek slightly between your teeth so it stays airy.',
  },
  wh: {
    label: 'wh Sound',
    soundTile: 'wh',
    anchor: 'whip',
    contrast: 'rip',
    contrastPattern: 'r',
    tip: 'Round your lips tight like a small circle, then glide smoothly into the vowel.',
  },
  ck: {
    label: '-ck Sound',
    soundTile: 'ck',
    anchor: 'lock',
    contrast: 'log',
    contrastPattern: 'g',
    tip: 'Finish with a quick, unvoiced pop from the back of your tongue so the ending stays crisp.',
    swapHint: 'Keep the final "k" sharp and unvoiced instead of humming through it.',
  },
  bl: {
    label: 'bl Blend',
    soundTile: 'bl',
    anchor: 'black',
    contrast: 'back',
    contrastPattern: 'b',
    tip: 'Pop the "b" with your lips and glide straight into "l" by lifting your tongue tip behind your top teeth.',
    swapHint: 'Make sure both the "b" and the "l" come through before the vowel.',
  },
  cl: {
    label: 'cl Blend',
    soundTile: 'cl',
    anchor: 'clap',
    contrast: 'cap',
    contrastPattern: 'c',
    tip: 'Tap a crisp "k" sound at the back of your mouth and slide smoothly into "l" with your tongue tip up.',
    swapHint: 'Let the "l" follow right after "c" so both sounds stay clear.',
  },
  fr: {
    label: 'fr Blend',
    soundTile: 'fr',
    anchor: 'frog',
    contrast: 'fog',
    contrastPattern: 'f',
    tip: 'Blow a quick "f" across your bottom lip and pull your tongue slightly back into a smooth "r".',
    swapHint: 'Keep the "r" gliding right after "f" without rounding into a "w".',
  },
  gr: {
    label: 'gr Blend',
    soundTile: 'gr',
    anchor: 'grab',
    contrast: 'gab',
    contrastPattern: 'g',
    tip: 'Start with a voiced "g" in the back of your mouth and slide directly into a smooth "r".',
    swapHint: 'Keep both the "g" and the "r" steady before moving into the vowel.',
  },
  sp: {
    label: 'sp Blend',
    soundTile: 'sp',
    anchor: 'spin',
    contrast: 'pin',
    contrastPattern: 'p',
    tip: 'Start with a crisp "s" hiss right before popping your lips for "p", with no vowel sound in front.',
    swapHint: 'Keep the "s" audible right at the start before the "p".',
  },
  st: {
    label: 'st Blend',
    soundTile: 'st',
    anchor: 'stop',
    contrast: 'top',
    contrastPattern: 't',
    tip: 'Hiss a clear "s" and tap your tongue directly into "t" so both sounds ring cleanly.',
    swapHint: 'Let the "s" and "t" flow together cleanly before the vowel.',
  },
  nd: {
    label: '-nd Blend',
    soundTile: 'nd',
    anchor: 'hand',
    contrast: 'had',
    contrastPattern: 'd',
    tip: 'Hum the "n" briefly at the end of the vowel and finish with a clean "d" tap.',
    swapHint: 'Make sure both the humming "n" and the final "d" come through.',
  },
  mp: {
    label: '-mp Blend',
    soundTile: 'mp',
    anchor: 'camp',
    contrast: 'cap',
    contrastPattern: 'p',
    tip: 'Close your lips on "m" and pop them open with a crisp "p" at the end.',
    swapHint: 'Close into "m" before releasing the final "p" burst.',
  },
  a_e: {
    label: 'Long a (a_e)',
    soundTile: 'a_e',
    anchor: 'cape',
    contrast: 'cap',
    contrastPattern: 'a',
    tip: 'Let the silent e make the vowel say its long name, "ay", smoothly before the final consonant.',
    swapHint: 'Stretch the vowel to say its name ("ay") instead of the short "a" sound.',
  },
  i_e: {
    label: 'Long i (i_e)',
    soundTile: 'i_e',
    anchor: 'bite',
    contrast: 'bit',
    contrastPattern: 'i',
    tip: 'Let the silent e make the vowel say its long name, "eye", clearly before the final consonant.',
    swapHint: 'Glide the vowel up to its name ("eye") instead of stopping on short "i".',
  },
  o_e: {
    label: 'Long o (o_e)',
    soundTile: 'o_e',
    anchor: 'hope',
    contrast: 'hop',
    contrastPattern: 'o',
    tip: 'Let the silent e make the vowel say its long name, "oh", and round your lips as you say it.',
    swapHint: 'Round the vowel into its name ("oh") instead of the short "o" in hop.',
  },
  u_e: {
    label: 'Long u (u_e)',
    soundTile: 'u_e',
    anchor: 'cube',
    contrast: 'cub',
    contrastPattern: 'u',
    tip: 'Let the silent e make the u say its long name, "you", or "oo" like in rule. Round your lips.',
    swapHint: 'Say "you" or "oo" instead of the short "u" in cub.',
  },
  e_e: {
    label: 'Long e (e_e)',
    soundTile: 'e_e',
    anchor: 'theme',
    contrast: 'them',
    contrastPattern: 'e',
    tip: 'Let the silent e make the e say its long name, "ee". Smile as you say it.',
    swapHint: 'Stretch the vowel into "ee" instead of the short "e" in them.',
  },
  ng: {
    label: '-ng Sound',
    soundTile: 'ng',
    anchor: 'sing',
    contrast: 'sin',
    contrastPattern: 'n',
    tip: 'Let the sound hum in the back of your mouth and your nose. Keep the tip of your tongue down.',
    swapHint: 'Finish with the back-of-the-mouth hum of sing, so it does not turn into the n of sin.',
  },
  nk: {
    label: '-nk Sound',
    soundTile: 'nk',
    anchor: 'think',
    contrast: 'thing',
    contrastPattern: 'g',
    tip: 'Hum the ng in the back of your mouth, then pop a quick k.',
    swapHint: 'Finish with a crisp k after the hum, so think does not turn into thing.',
  },
  tch: {
    label: '-tch Sound',
    soundTile: 'tch',
    anchor: 'match',
    contrast: 'mash',
    contrastPattern: 'sh',
    tip: 'Start with a quick t pop and slide into a crisp ch.',
    swapHint: 'Finish with the crisp ch of chip, so match does not turn into mash.',
  },
  floss: {
    label: 'Double Ending',
    soundTile: 'll',
    anchor: 'hill',
    contrast: 'hit',
    contrastPattern: 't',
    tip: 'Say the last sound one time and hold it a moment so it rings clear.',
    swapHint: 'Keep the last l, s or f clear before you stop.',
  },
  lp: {
    label: '-lp Blend',
    soundTile: 'lp',
    anchor: 'help',
    contrast: 'hell',
    contrastPattern: 'l',
    tip: 'Hold the l, then close your lips for a clean p.',
    swapHint: 'Close your lips on the p at the end.',
  },
  ft: {
    label: '-ft Blend',
    soundTile: 'ft',
    anchor: 'left',
    contrast: 'let',
    contrastPattern: 't',
    tip: 'Let the f hiss, then tap a clean t.',
    swapHint: 'Make sure both the f and the t come through.',
  },
  xt: {
    label: '-xt Blend',
    soundTile: 'xt',
    anchor: 'next',
    contrast: 'net',
    contrastPattern: 't',
    tip: 'Say k, s and t quickly with no vowel between them.',
    swapHint: 'Make sure the k, the s and the t all come through.',
  },
  sk_end: {
    label: '-sk Blend',
    soundTile: 'sk',
    anchor: 'desk',
    contrast: 'deck',
    contrastPattern: 'ck',
    tip: 'Hiss the s, then finish with a dry k.',
    swapHint: 'Hiss the s before the k so desk does not turn into deck.',
  },
  st_end: {
    label: '-st Blend',
    soundTile: 'st',
    anchor: 'mist',
    contrast: 'miss',
    contrastPattern: 's',
    tip: 'Hiss the s, then tap a clean t.',
    swapHint: 'Tap the t after the s so mist does not turn into miss.',
  },
  soft_c: {
    label: 'Soft c Sound',
    soundTile: 'ce',
    anchor: 'face',
    contrast: 'fake',
    contrastPattern: 'k',
    tip: 'Say the s sound. A c before e, i or y does not say k.',
    swapHint: 'Hiss the s of sun, so face does not turn into fake.',
  },
  soft_g: {
    label: 'Soft g Sound',
    soundTile: 'ge',
    anchor: 'huge',
    contrast: 'hug',
    contrastPattern: 'g',
    tip: 'Say the j sound of jump. A g before e does not say g.',
    swapHint: 'Finish with the j of jump, so huge does not turn into hug.',
  },
  blend3: {
    label: 'Three-Letter Blend',
    soundTile: 'str',
    anchor: 'string',
    contrast: 'sting',
    contrastPattern: 'r',
    tip: 'Say all three sounds with no vowel between them: s, t, r.',
    swapHint: 'Keep the r in there, so string does not turn into sting.',
  },
  long_closed: {
    label: 'Long Vowel, No e',
    soundTile: 'i',
    anchor: 'kind',
    contrast: 'kin',
    contrastPattern: 'd',
    tip: 'The vowel says its name. Finish with the n and the d.',
    swapHint: 'Say the name of the vowel and finish the d, so kind does not turn into kin.',
  },
  ee: {
    label: 'Long e Team (ee)',
    soundTile: 'ee',
    anchor: 'sleep',
    contrast: 'slip',
    contrastPattern: 'i',
    tip: 'Say the name of the letter e. Smile a little and hold it: eee.',
    swapHint: 'Stretch the long e, so sleep does not turn into slip.',
  },
  ea: {
    label: 'Long e Team (ea)',
    soundTile: 'ea',
    anchor: 'heat',
    contrast: 'hit',
    contrastPattern: 'i',
    tip: 'Say the name of the letter e. You do not hear the a.',
    swapHint: 'Stretch the long e, so heat does not turn into hit.',
  },
  ai: {
    label: 'Long a Team (ai)',
    soundTile: 'ai',
    anchor: 'pain',
    contrast: 'pan',
    contrastPattern: 'a',
    tip: 'Say the name of the letter a. You do not hear the i.',
    swapHint: 'Say the long a, so pain does not turn into pan.',
  },
  ay: {
    label: 'Long a Team (ay)',
    soundTile: 'ay',
    anchor: 'tray',
    contrast: 'trap',
    contrastPattern: 'a',
    tip: 'Say the name of the letter a at the end of the word.',
    swapHint: 'Say the long a and stop, so tray does not turn into trap.',
  },
  igh: {
    label: 'Long i Team (igh)',
    soundTile: 'igh',
    anchor: 'night',
    contrast: 'nit',
    contrastPattern: 'i',
    tip: 'Say the name of the letter i. You do not hear the g or the h.',
    swapHint: 'Say the long i, so night does not turn into nit.',
  },
  oa: {
    label: 'Long o Team (oa)',
    soundTile: 'oa',
    anchor: 'coat',
    contrast: 'cot',
    contrastPattern: 'o',
    tip: 'Say the name of the letter o. Round your lips. You do not hear the a.',
    swapHint: 'Say the long o, so coat does not turn into cot.',
  },
  ow: {
    label: 'Two Sounds Team (ow)',
    soundTile: 'ow',
    anchor: 'snow',
    contrast: 'down',
    contrastPattern: 'ou',
    tip: 'ow says long o in snow and ow in down. Say the sound the word needs.',
    swapHint: 'Pick the ow sound that makes a real word: snow, down.',
  },
  ou: {
    label: 'ow Sound Team (ou)',
    soundTile: 'ou',
    anchor: 'loud',
    contrast: 'load',
    contrastPattern: 'oa',
    tip: 'Open your mouth wide, then round your lips: ow, like in out.',
    swapHint: 'Say ow, so loud does not turn into load.',
  },
  // S-175: oi and oy, aw and au.
  oi: {
    label: 'oi Sound Team (oi)',
    soundTile: 'oi',
    anchor: 'coin',
    contrast: 'cone',
    contrastPattern: 'o_e',
    tip: 'Start with your lips round, then slide to a smile: oi, like in coin.',
    swapHint: 'Slide to the smile, so coin does not turn into cone.',
  },
  oy: {
    label: 'oi Sound Team (oy)',
    soundTile: 'oy',
    anchor: 'toy',
    contrast: 'toe',
    contrastPattern: 'o_e',
    tip: 'Start with your lips round, then slide to a smile: oi, like in boy.',
    swapHint: 'Slide to the smile, so toy does not turn into toe.',
  },
  aw: {
    label: 'aw Sound Team (aw)',
    soundTile: 'aw',
    anchor: 'saw',
    contrast: 'say',
    contrastPattern: 'ay',
    tip: 'Open your mouth and keep it still: aw, like in saw.',
    swapHint: 'Keep your mouth open and still, so saw does not turn into say.',
  },
  au: {
    label: 'aw Sound Team (au)',
    soundTile: 'au',
    anchor: 'haul',
    contrast: 'howl',
    contrastPattern: 'ou',
    tip: 'Open your mouth and keep it still: aw, like in haul.',
    swapHint: 'Keep your mouth still, so haul does not turn into howl.',
  },
  // S-186: oo, ew, ue, and ea as in head.
  oo: {
    label: 'Two Sounds Team (oo)',
    soundTile: 'oo',
    anchor: 'boot',
    contrast: 'boat',
    contrastPattern: 'oa',
    tip: 'oo says oo in moon and a short oo in book. Round your lips. Do not say long o.',
    swapHint: 'Keep your lips small and round, so boot does not turn into boat.',
  },
  ew: {
    label: 'oo Sound Team (ew)',
    soundTile: 'ew',
    anchor: 'grew',
    contrast: 'grow',
    contrastPattern: 'oa',
    tip: 'Round your lips small and tight: oo, like in new.',
    swapHint: 'Keep your lips tight, so grew does not turn into grow.',
  },
  ue: {
    label: 'oo Sound Team (ue)',
    soundTile: 'ue',
    anchor: 'blue',
    contrast: 'blow',
    contrastPattern: 'oa',
    tip: 'Round your lips small and tight: oo, like in true.',
    swapHint: 'Keep your lips tight, so blue does not turn into blow.',
  },
  ea_short: {
    label: 'Short e (ea)',
    soundTile: 'e',
    anchor: 'head',
    contrast: 'heed',
    contrastPattern: 'ee',
    tip: 'Here ea says short e. Open your mouth a little: e, like in head.',
    swapHint: 'Say the short e, so head does not turn into heed.',
  },
  // S-233: ar and or.
  ar: {
    label: 'Vowel with r (ar)',
    soundTile: 'ar',
    anchor: 'farm',
    contrast: 'form',
    contrastPattern: 'or',
    tip: 'Open your mouth wide, then pull your tongue back for the r: ar, like in car.',
    swapHint: 'Keep your mouth open wide, so farm does not turn into form.',
  },
  or: {
    label: 'Vowel with r (or)',
    soundTile: 'or',
    anchor: 'form',
    contrast: 'farm',
    contrastPattern: 'ar',
    tip: 'Round your lips, then pull your tongue back for the r: or, like in corn.',
    swapHint: 'Keep your lips round, so form does not turn into farm.',
  },
  // S-246: er, ir and ur.
  er: {
    label: 'Vowel with r (er)',
    soundTile: 'er',
    anchor: 'fern',
    contrast: 'farm',
    contrastPattern: 'ar',
    tip: 'Keep your mouth almost closed and pull your tongue back: er, like in her.',
    swapHint: 'Keep your mouth small, so fern does not turn into farm.',
  },
  ir: {
    label: 'Vowel with r (ir)',
    soundTile: 'ir',
    anchor: 'firm',
    contrast: 'farm',
    contrastPattern: 'ar',
    tip: 'Keep your mouth almost closed and pull your tongue back: ir, like in bird.',
    swapHint: 'Keep your mouth small, so firm does not turn into farm.',
  },
  ur: {
    label: 'Vowel with r (ur)',
    soundTile: 'ur',
    anchor: 'burn',
    contrast: 'barn',
    contrastPattern: 'ar',
    tip: 'Keep your mouth almost closed and pull your tongue back: ur, like in turn.',
    swapHint: 'Keep your mouth small, so burn does not turn into barn.',
  },
  // S-253: ore, oar and the w rule.
  ore: {
    label: 'ore',
    soundTile: 'ore',
    anchor: 'store',
    contrast: 'star',
    contrastPattern: 'ar',
    tip: 'Round your lips and pull your tongue back: ore, like in more.',
    swapHint: 'Keep your lips round, so store does not turn into star.',
  },
  oar: {
    label: 'oar',
    soundTile: 'oar',
    anchor: 'board',
    contrast: 'bard',
    contrastPattern: 'ar',
    tip: 'Round your lips and pull your tongue back: oar, like in roar.',
    swapHint: 'Keep your lips round, so board does not turn into bard.',
  },
  w_rule: {
    label: 'The w rule',
    soundTile: 'w',
    anchor: 'wash',
    contrast: 'cash',
    contrastPattern: 'a',
    tip: 'After w, the a in wash sounds like the o in hot.',
    swapHint: 'Open your mouth wide for wash. In cash, smile.',
  },
  // S-266: air, are, ear and eer. The two sounds are one mouth shape apart: air opens a little, ear smiles.
  air: {
    label: 'air',
    soundTile: 'air',
    anchor: 'chair',
    contrast: 'cheer',
    contrastPattern: 'eer',
    tip: 'Open your mouth a little: air, like in chair. Do not smile.',
    swapHint: 'Keep your mouth open a little, so chair does not turn into cheer.',
  },
  are: {
    label: 'are',
    soundTile: 'are',
    anchor: 'share',
    contrast: 'sheer',
    contrastPattern: 'eer',
    tip: 'Open your mouth a little: are, like in care. The e is silent.',
    swapHint: 'Keep your mouth open a little, so share does not turn into sheer.',
  },
  ear: {
    label: 'ear',
    soundTile: 'ear',
    anchor: 'dear',
    contrast: 'dare',
    contrastPattern: 'are',
    tip: 'Smile a little and pull your lips back: ear, like in near.',
    swapHint: 'Smile a little, so dear does not turn into dare.',
  },
  eer: {
    label: 'eer',
    soundTile: 'eer',
    anchor: 'cheer',
    contrast: 'chair',
    contrastPattern: 'air',
    tip: 'Smile a little and pull your lips back: eer, like in deer.',
    swapHint: 'Smile a little, so cheer does not turn into chair.',
  },
};

function getProfile(pattern: PatternKey): VoiceCheckProfile {
  const key = normalizePatternKey(pattern);
  if (VOICE_CHECK_PROFILES[key]) return VOICE_CHECK_PROFILES[key];
  const rule = getPatternRule(pattern);
  return {
    label: rule.label,
    soundTile: rule.shortLabel || key || pattern,
    anchor: rule.word,
    contrast: '',
    contrastPattern: '',
    tip: 'Listen to the sound and anchor word once, then read the anchor word at a steady pace.',
  };
}

/** S-602: what the game says after a reading. It never claims to have heard a word it was only told to expect. */
function coachLine(res: ListenResult, targetWord: string, count: number): string {
  if (res.outcome === 'match') {
    return res.diagnostic?.usedProfile
      ? `"${targetWord}" passed with your voice fit.`
      : `Yes. "${targetWord}" passed. You are ready to jump back in.`;
  }
  if (res.outcome === 'down') {
    return res.reason || 'Your microphone is unavailable right now. Listen & Pick works for every word.';
  }
  if (res.outcome === 'again') {
    return 'The audio checker hiccuped on that clip. Press the mic and try once more.';
  }
  if (res.outcome === 'nothing' || res.diagnostic?.kind === 'quiet') {
    return 'The mic barely picked up your voice. Lean a bit closer and read at a steady, normal volume.';
  }
  const m = res.miss;
  if (!m || m.kind === 'far') {
    return `The ${m?.where || 'start'} of "${targetWord}" did not match. Listen to "${targetWord}", then try again.`;
  }
  if (fitState(m.key) === 'off') {
    return `Your teacher turned off this voice fit (${fitLabel(m.key)}). Listen to "${targetWord}", then try again.`;
  }
  const more = FIT_READINGS - count;
  const close =
    m.kind === 'sound'
      ? `Close. One sound was different (${fitLabel(m.key)}), and the rest was right.`
      : 'Your sounds were right, but the mic had trouble with them.';
  if (more <= 0) return `${close} You said it the same way ${FIT_READINGS} times. If this is how you talk, you can save it below.`;
  return `${close} Listen to "${targetWord}", then say it again. If this is how you talk, say it the same way ${more} more ${more === 1 ? 'time' : 'times'} to save it.`;
}

interface QuickVoiceCheckModalProps {
  pattern: PatternKey;
  missedWord?: string;
  source?: 'forge' | 'settings';
  onSwitchToTap?: () => void;
  onGraceChange?: (pattern: PatternKey, enabled: boolean) => void;
  onClose: (passedOrCalibrated: boolean) => void;
}

export const QuickVoiceCheckModal: React.FC<QuickVoiceCheckModalProps> = ({
  pattern,
  missedWord,
  source = 'forge',
  onSwitchToTap,
  onGraceChange,
  onClose,
}) => {
  const profile = getProfile(pattern);
  const targetWord = missedWord || profile.anchor;

  const [listening, setListening] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [passed, setPassed] = useState(false);
  // S-602: the same kind of close reading, counted in a row. A different reading starts the count again.
  const [same, setSame] = useState<{ key: string; count: number }>({ key: '', count: 0 });
  const [fits, setFits] = useState<VoiceFit[]>(() => allFits());
  const [savedNow, setSavedNow] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string>('');
  const [coachText, setCoachText] = useState<string>(`Listen to "${targetWord}", then say it into the mic.`);

  const listeningRef = useRef(false);
  listeningRef.current = listening;
  const closeStateRef = useRef({ passed, savedNow, onClose });
  closeStateRef.current = { passed, savedNow, onClose };

  // Unmount-only cleanup so toggling `listening` never cancels an active recording
  useEffect(() => {
    return () => {
      sound.stopSpeaking();
      speech.stop();
    };
  }, []);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !listeningRef.current) {
        ev.preventDefault();
        sound.stopSpeaking();
        const s = closeStateRef.current;
        s.onClose(s.passed || s.savedNow);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleRecordWord = async () => {
    if (listening) {
      speech.submitNow();
      return;
    }
    sound.stopSpeaking();
    sound.duck(2);
    setListening(true);
    setMicReady(false);
    setMicLevel(0);
    setCoachText('Opening mic...');

    const res = await speech.listen(
      { w: targetWord, kind: 'real', pattern },
      {
        onReady: () => {
          setMicReady(true);
          setCoachText(`Speak now: say "${targetWord}". Tap again when done.`);
        },
        onLevel: (lvl) => setMicLevel(lvl),
      }
    );

    sound.duck(0);
    setListening(false);
    setMicReady(false);
    setMicLevel(0);

    let count = same.count;
    if (res.outcome === 'match') {
      sound.sfx('hit');
      setPassed(true);
      count = 0;
      setSame({ key: '', count: 0 });
    } else if (res.outcome === 'miss') {
      sound.sfx('soft');
      setPassed(false);
      const key = res.miss && res.miss.kind !== 'far' && fitState(res.miss.key) !== 'off' ? res.miss.key : '';
      count = key ? (key === same.key ? same.count + 1 : 1) : 0;
      setSame({ key, count });
    }
    setCoachText(coachLine(res, targetWord, count));
  };

  const canSave = same.key !== '' && same.count >= FIT_READINGS;

  const handleSave = () => {
    if (!canSave) return;
    if (!saveFit(same.key, targetWord)) {
      sound.sfx('soft');
      setCoachText('That voice fit cannot be saved on this word. Use Listen & Pick, and tell your teacher.');
      setSame({ key: '', count: 0 });
      return;
    }
    sound.sfx('hit');
    setFits(allFits());
    setSavedNow(true);
    setSavedBanner(`Saved: ${fitLabel(same.key)}. The game still checks every other sound. Your teacher can see this.`);
    setCoachText(`Say "${targetWord}" once more to hear it pass.`);
    setSame({ key: '', count: 0 });
    onGraceChange?.(pattern, true);
  };

  const handleRemove = (key: string) => {
    sound.sfx('tap');
    removeFit(key);
    setFits(allFits());
    setSavedBanner('');
    onGraceChange?.(pattern, false);
  };

  const close = () => {
    sound.stopSpeaking();
    onClose(passed || savedNow);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-voice-check-title"
        className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-cyan-500/45 bg-[#101729] p-4 md:p-5 shadow-2xl text-slate-100"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="quick-voice-check-title"
                className="font-display text-base md:text-lg font-bold tracking-wider text-cyan-300"
              >
                Quick Sound Check
              </h2>
              <span className="rounded-md border border-amber-400/60 bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-200">
                {profile.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-300 leading-snug">
              Checks how the mic hears you. If your accent or your speech makes one sound different, the game can learn it.
            </p>
          </div>
          <button
            type="button"
            disabled={listening}
            onClick={close}
            aria-label="Close Quick Sound Check"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {savedBanner && (
          <div
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-400/65 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-100"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span className="font-medium leading-snug">{savedBanner}</span>
          </div>
        )}

        {/* Listen */}
        <div className="mt-3 rounded-xl border border-slate-700/80 bg-slate-900/70 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={listening}
              onClick={() => sound.speakPhoneme(profile.soundTile)}
              className="flex h-12 min-w-14 items-center justify-center gap-1.5 rounded-xl border-2 border-amber-400/75 bg-amber-500/15 px-3 font-reading text-xl font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer disabled:opacity-50"
              title="Hear the pure sound"
            >
              <Volume2 className="h-4 w-4 text-amber-300" />
              <span>{profile.soundTile}</span>
            </button>

            <button
              type="button"
              disabled={listening}
              onClick={() => sound.speakWord(targetWord)}
              className="flex h-12 items-center gap-2 rounded-xl border-2 border-cyan-400 bg-cyan-500/20 px-3.5 font-reading text-xl font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
              title="Hear the target word"
            >
              <Volume2 className="h-4 w-4 text-cyan-300" />
              <span>{targetWord}</span>
            </button>

            {profile.contrast && (
              <button
                type="button"
                disabled={listening}
                onClick={() => sound.speakWord(profile.contrast)}
                className="flex h-12 items-center gap-1.5 rounded-xl border-2 border-slate-700 bg-slate-800/90 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400 cursor-pointer disabled:opacity-50"
                title="Compare with a nearby sound"
              >
                <Volume2 className="h-3.5 w-3.5 text-slate-400" />
                <span>Compare:</span>
                <span className="font-reading text-base font-bold text-slate-100">{profile.contrast}</span>
              </button>
            )}
          </div>

          <p className="text-center text-xs leading-snug text-slate-300">{profile.tip}</p>
        </div>

        {/* Say it */}
        <div className="mt-3 space-y-2.5">
          <button
            type="button"
            data-testid="voice-check-say"
            onClick={handleRecordWord}
            className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 px-4 py-2.5 text-sm font-extrabold tracking-wide transition-colors cursor-pointer shadow-lg ${
              listening
                ? 'border-rose-300 bg-rose-600 text-white'
                : passed
                ? 'border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-500'
                : 'border-cyan-300/80 bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              {passed && !listening ? <CheckCircle2 className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>
                {listening
                  ? micReady
                    ? `LISTENING FOR "${targetWord.toUpperCase()}" (TAP TO SEND)`
                    : 'STARTING MIC...'
                  : passed
                  ? `SAY "${targetWord.toUpperCase()}" AGAIN`
                  : `SAY "${targetWord.toUpperCase()}"`}
              </span>
            </div>

            {listening && (
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-rose-950/70">
                <div
                  className="h-full bg-amber-300 transition-[width] duration-75"
                  style={{ width: `${Math.max(6, Math.round(micLevel * 100))}%` }}
                />
              </div>
            )}
          </button>

          <div
            role="status"
            data-testid="voice-check-coach"
            className={`rounded-xl border px-3 py-2 text-sm leading-snug ${
              passed
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
                : 'border-slate-700 bg-slate-900/80 text-slate-200'
            }`}
          >
            <p className="font-medium">{coachText}</p>
          </div>
        </div>

        {/* S-602: save, only after the same close reading three times in a row */}
        {canSave && !listening && (
          <button
            type="button"
            data-testid="voice-fit-save"
            onClick={handleSave}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-emerald-400/70 bg-emerald-500/20 px-3 py-2.5 text-sm font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Save my voice fit: {fitLabel(same.key)}</span>
          </button>
        )}

        {/* The student's own fits */}
        {fits.length > 0 && (
          <div data-testid="voice-fit-list" className="mt-3 space-y-1.5 rounded-xl border border-purple-500/40 bg-[#171233] p-3">
            <div className="text-xs font-bold text-purple-100">My voice fits</div>
            {fits.map((f) => (
              <div key={f.key} className="flex items-center justify-between gap-3 text-xs text-slate-200">
                <span>
                  {fitLabel(f.key)}
                  {f.state === 'off' && <span className="text-slate-400"> (turned off by your teacher)</span>}
                </span>
                {f.state !== 'off' && (
                  <button
                    type="button"
                    disabled={listening}
                    onClick={() => handleRemove(f.key)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-rose-400 hover:text-white cursor-pointer disabled:opacity-40"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-800">
          {source === 'forge' && onSwitchToTap ? (
            <button
              type="button"
              disabled={listening}
              onClick={() => {
                sound.sfx('tap');
                onSwitchToTap();
              }}
              className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400 hover:text-white cursor-pointer disabled:opacity-40"
            >
              Use Listen &amp; Pick for now
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">Voice fits go with your runner code on this computer.</span>
          )}

          <button
            type="button"
            disabled={listening}
            onClick={() => {
              if (source === 'settings') sound.sfx('select');
              close();
            }}
            className="rounded-lg bg-cyan-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer disabled:opacity-40"
          >
            {source === 'settings' ? 'Done' : 'Done: try the word again'}
          </button>
        </div>
      </div>
    </div>
  );
};
