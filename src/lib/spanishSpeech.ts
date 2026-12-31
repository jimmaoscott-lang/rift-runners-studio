// S-598 (Claude, Dec 31, 2026): what the Spanish voice says. Copy this file exactly.
// 1. Marks that are only for the eye never reach the voice: "espalda / atrás" is said with a short stop, not "barra",
//    and the hyphen of a word part (-ing, re-) is dropped. The text on the screen does not change.
// 2. A sound tip mixes Spanish with English example words. The Spanish voice reads the Spanish, and each English word
//    plays its own recorded English clip.

/** A Spanish line the way the voice should get it. */
export function spanishSpokenText(text: string): string {
  return String(text || '')
    .replace(/\/([^\s/]+)\//g, '$1') // /ei/ is a sound, not two slashes
    .replace(/\s*\/\s*/g, ', ')
    .replace(/(^|[\s("])-(?=\p{L})/gu, '$1')
    .replace(/(\p{L})-(?=[\s,.;:)"]|$)/gu, '$1');
}

// Every English example word in SPANISH_RULE_TIPS (they stand in quotes there). A new tip with a new English word needs the word here.
const ENGLISH_IN_TIPS = new Set(
  (
    'cat map red pen pig sit top hot cup sun ship rush chip much thin this whip lock black block clap clock frog fresh grab grip ' +
    'spin spot stop step hand sand camp lamp cap cape cake lake tape bit bite bike time kite hop hope home note rope cub cube cute ' +
    'tube rule them theme these sin sing thing bank think sink tank match catch pitch hill well still help gift left next desk mist ' +
    'ice face jump page edge strike spring scratch throne sheep sea rain train day play night boat snow cow down out loud coin boy ' +
    'saw law low haul cause knot wrap moon book new few true cue blue head car farm form corn her burn barn bird turn more store ' +
    'star roar board bard want war word chair cheer care share sheer near dear dare deer set sunset basket robot cabin fly sky why ' +
    'happy table hundred fantastic lion plan plans box boxes landed jumped played jumping stopped stopping hoped hoping hopping ' +
    'telephone telescope automatic autograph photograph photon microscope microchip biology biography geology geography telegraph ' +
    'thermometer speedometer ecology photo graph phone photography technology chemist connect combine inhale import inactive ' +
    'impossible exhale export submarine subway intersect interrupt transport transfer action station tension invasion picture ' +
    'future read readable report construct reject erupt inspect predict subtract inform fair unfair unlock start restart return ' +
    'paid prepaid prevent agree disagree spell misspell fast faster fastest teach teacher quick quickly careful careless painful ' +
    'endless dark darkness pay payment big bigger biggest safe safer safely hopeful happier happily happiness kind old most brave ' +
    'crab drip trip print glad slip smell snap swim skip scan flag twin'
  ).split(' ')
);

// Quoted words that are Spanish in one tip although the same letters are an English word: tip, word, which one (0 is the first).
const SPANISH_HERE: Record<string, number[]> = {
  'oi|coin': [2], // "coin" suena "coin": the last one shows the sound in Spanish letters
  'pl|plan': [0], // "plan" en español
  'ful_less|sin': [0], // -less quiere decir "sin"
};
// Quoted with marks for the beat.
const SAY_AS: Record<string, { word?: string; es?: string }> = {
  'AN-i-mal': { word: 'animal' },
  'a-ni-MAL': { es: 'animal' },
};

export type SpanishSpeechStep = { es: string } | { word: string };

/** The tip as a list of steps for sound.speakSequence: Spanish pieces and English words, in order. */
export function spanishTipSteps(pattern: string, text: string): SpanishSpeechStep[] {
  const steps: SpanishSpeechStep[] = [];
  const seen: Record<string, number> = {};
  let run = '';
  const flush = () => {
    // One sentence at a time: some Chrome voices stop after about 15 seconds of one long line.
    for (const s of run.split(/(?<=[.;])\s+/)) {
      const said = spanishSpokenText(s).replace(/^[\s,.;:)]+|[\s(]+$/g, '');
      if (/\p{L}/u.test(said)) steps.push({ es: said });
    }
    run = '';
  };
  for (const piece of String(text || '').split(/("[^"]+")/)) {
    const quoted = /^"([^"]+)"$/.exec(piece)?.[1];
    if (!quoted) {
      run += piece;
      continue;
    }
    const as = SAY_AS[quoted];
    const word = as?.word ?? quoted.toLowerCase();
    const key = `${pattern}|${word}`;
    const nth = (seen[key] = (seen[key] ?? -1) + 1);
    if (as?.word || (!as && ENGLISH_IN_TIPS.has(word) && !SPANISH_HERE[key]?.includes(nth))) {
      flush();
      steps.push({ word });
    } else {
      run += `"${as?.es ?? quoted}"`;
    }
  }
  flush();
  return steps;
}
