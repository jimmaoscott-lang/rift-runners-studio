// First-launch language question (S-129, prewritten by Claude, DESIGN.md section 8.1, Dec 7 decisions).
// Copy this file exactly. Do not retype, reorder or rename anything.
//
// Every student sees one short question the first time the game opens on a device (and once on
// devices that already have saved progress, since no one was asked before). The answer is saved
// on the device. "Yes" turns on the Spanish help preset (all five switches). "No thanks" and
// closing the question change nothing, so a support a teacher already turned on stays on.
// Each switch stays separate in the Spanish help panel afterward.

import { GameSettings } from './metrics';

export const LANGUAGE_QUESTION_TEXT = {
  en: 'Want Spanish help? You can change this any time.',
  es: '¿Quieres ayuda en español? Puedes cambiarlo cuando quieras.',
  yes: 'Yes, Spanish help',
  yesEs: 'Sí, ayuda en español',
  no: 'No thanks',
  noEs: 'No, gracias',
} as const;

// The neutral name for the preset, used on every student screen in place of "ELL".
export const SPANISH_HELP_NAME = { en: 'Spanish help', es: 'Ayuda en español' } as const;

export function shouldAskLanguage(settings: GameSettings): boolean {
  return settings.languageAsked !== true;
}

// Returns the new settings after the student answers. wantsSpanish null means the student
// closed the question without choosing: it is not asked again and nothing else changes.
export function applyLanguageAnswer(settings: GameSettings, wantsSpanish: boolean | null): GameSettings {
  if (wantsSpanish === true) {
    return {
      ...settings,
      languageAsked: true,
      spanish: true,
      spanishL1Voice: true,
      slowBlendAudio: true,
      spanishRules: true,
      spanishCaptions: true,
    };
  }
  return { ...settings, languageAsked: true };
}
