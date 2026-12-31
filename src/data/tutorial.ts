export type TutorialBattlefieldTarget =
  | 'spawn'
  | 'anchor'
  | 'anchor-health'
  | 'open-ground'
  | 'trail'
  | 'placed-archer';

export type TutorialTargetSpec =
  | { kind: 'dom'; target: string }
  | { kind: 'battlefield'; target: TutorialBattlefieldTarget };

export type TutorialAdvanceRule =
  | 'next'
  | 'wordForged'
  | 'archerSelected'
  | 'defenderPlaced'
  | 'spikePlacedOrNext'
  | 'popupThenNext'
  | 'waveSent';

export interface TutorialStep {
  id: string;
  number: number;
  audioId: string;
  primaryTarget: TutorialTargetSpec;
  /** Optional second target used during two-part steps (e.g. step 9 Spike Pit -> trail). */
  secondaryTarget?: TutorialTargetSpec;
  en: string;
  es: string;
  /** Used instead of en and es while Tap only mode is on. The step then has no narration. */
  tapOnlyEn?: string;
  tapOnlyEs?: string;
  advance: TutorialAdvanceRule;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'tut-01',
    number: 1,
    audioId: 'tut.01',
    primaryTarget: { kind: 'battlefield', target: 'spawn' },
    en: 'Welcome, Runner. Creatures come out of the rift right here.',
    es: 'Bienvenido, Corredor. Las criaturas salen de la grieta justo aquí.',
    advance: 'next',
  },
  {
    id: 'tut-02',
    number: 2,
    audioId: 'tut.02',
    primaryTarget: { kind: 'battlefield', target: 'anchor' },
    en: 'They follow the trail to your Rift Anchor. Do not let them reach it.',
    es: 'Siguen el camino hasta tu Ancla de la Grieta. No dejes que lleguen.',
    advance: 'next',
  },
  {
    id: 'tut-03',
    number: 3,
    audioId: 'tut.03',
    primaryTarget: { kind: 'battlefield', target: 'anchor-health' },
    en: "This shows your Anchor's health. If it hits zero, you lose the level.",
    es: 'Esto muestra la salud de tu Ancla. Si llega a cero, pierdes el nivel.',
    advance: 'next',
  },
  {
    id: 'tut-04',
    number: 4,
    audioId: 'tut.04',
    primaryTarget: { kind: 'dom', target: 'crystals' },
    en: 'These are your crystals. You spend them to build defenders.',
    es: 'Estos son tus cristales. Los usas para construir defensores.',
    advance: 'next',
  },
  {
    id: 'tut-05',
    number: 5,
    audioId: 'tut.05',
    primaryTarget: { kind: 'dom', target: 'forge' },
    en: 'This is the Rune Forge. Read words here to earn crystals.',
    es: 'Esta es la Forja de Runas. Lee palabras aquí para ganar cristales.',
    advance: 'next',
  },
  {
    id: 'tut-06',
    number: 6,
    audioId: 'tut.06',
    primaryTarget: { kind: 'dom', target: 'forge-controls' },
    en: 'Press Say It and read the word out loud. Or tap each sound, then press Forge.',
    es: 'Presiona Say It y lee la palabra en voz alta. O toca cada sonido y luego presiona Forge.',
    tapOnlyEn: 'Read the word. Tap the sound that matches it, then press Forge.',
    tapOnlyEs: 'Lee la palabra. Toca el sonido que coincide y luego presiona Forge.',
    advance: 'wordForged',
  },
  {
    id: 'tut-07',
    number: 7,
    audioId: 'tut.07',
    primaryTarget: { kind: 'dom', target: 'def-archer' },
    en: 'Nice reading! Now tap the Archer Tower.',
    es: '¡Buena lectura! Ahora toca la Torre de Arqueros.',
    advance: 'archerSelected',
  },
  {
    id: 'tut-08',
    number: 8,
    audioId: 'tut.08',
    primaryTarget: { kind: 'battlefield', target: 'open-ground' },
    en: 'Tap open ground beside the trail. Green means you can build there.',
    es: 'Toca el terreno libre junto al camino. Verde significa que puedes construir ahí.',
    advance: 'defenderPlaced',
  },
  {
    id: 'tut-09',
    number: 9,
    audioId: 'tut.09',
    primaryTarget: { kind: 'dom', target: 'def-spike' },
    secondaryTarget: { kind: 'battlefield', target: 'trail' },
    en: 'Spike Pits go on the trail. Tap Spike Pit, then tap the trail.',
    es: 'Las trampas de púas van en el camino. Toca Spike Pit y luego toca el camino.',
    advance: 'spikePlacedOrNext',
  },
  {
    id: 'tut-10',
    number: 10,
    audioId: 'tut.10',
    primaryTarget: { kind: 'battlefield', target: 'placed-archer' },
    secondaryTarget: { kind: 'dom', target: 'defender-popup' },
    en: 'Tap your Archer Tower. Later, when you have more crystals, you can make it stronger here. You can also sell it to build somewhere else.',
    es: 'Toca tu Torre de Arqueros. Más tarde, cuando tengas más cristales, puedes hacerla más fuerte aquí. También puedes venderla para construir en otro lugar.',
    advance: 'popupThenNext',
  },
  {
    id: 'tut-11',
    number: 11,
    audioId: 'tut.11',
    primaryTarget: { kind: 'dom', target: 'defender-bar' },
    en: 'More defenders are here. Each one is good against different creatures.',
    es: 'Aquí hay más defensores. Cada uno es bueno contra criaturas diferentes.',
    advance: 'next',
  },
  {
    id: 'tut-12',
    number: 12,
    audioId: 'tut.12',
    primaryTarget: { kind: 'dom', target: 'intel-button' },
    en: 'Tap Intel to see the creatures in this level and what beats them.',
    es: 'Toca Intel para ver las criaturas de este nivel y qué las vence.',
    advance: 'next',
  },
  {
    id: 'tut-13',
    number: 13,
    audioId: 'tut.13',
    primaryTarget: { kind: 'dom', target: 'locks' },
    en: 'Read words right to fill the Rift Locks. Full locks open the final wave.',
    es: 'Lee bien las palabras para llenar los Candados de la Grieta. Los candados llenos abren la Oleada Final.',
    advance: 'next',
  },
  {
    id: 'tut-14',
    number: 14,
    audioId: 'tut.14',
    primaryTarget: { kind: 'dom', target: 'hero-powers' },
    en: 'When these glow, tap them for a big boost.',
    es: 'Cuando brillen, tócalos para un gran impulso.',
    advance: 'next',
  },
  {
    id: 'tut-15',
    number: 15,
    audioId: 'tut.15',
    primaryTarget: { kind: 'dom', target: 'forge' },
    en: 'Keep reading to earn more crystals. The first wave comes after a few more words. You can also tap the wave button when you are ready.',
    es: 'Sigue leyendo para ganar más cristales. La primera oleada llega después de unas palabras más. También puedes tocar el botón de oleada cuando estés listo.',
    advance: 'next',
  },
];
