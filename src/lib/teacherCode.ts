// src/lib/teacherCode.ts  (new file for the Rift Runners Studio build)
//
// The rules for the teacher code, kept in one small file with no imports so they can be tested
// on their own. Nothing here saves, sends, logs or shows a code. The caller (SettingsModal.tsx)
// passes the codes in and gets a plain answer back.
//
// Written and tested by Claude (the director) for task S-122. Copy this file exactly.

/** The starting teacher code. It is public (it is in the game's source). Same value as DEFAULT_SETTINGS.teacherCode. */
export const STARTING_TEACHER_CODE = 'rift2026';

/** A teacher code is 4 to 20 letters or numbers. Capital letters count as different letters. */
export const TEACHER_CODE_PATTERN = /^[A-Za-z0-9]{4,20}$/;

/** The five messages, in the order they are checked. */
export const TEACHER_CODE_MESSAGES = {
  wrongCurrent: 'The current code is not right.',
  badFormat: 'Use 4 to 20 letters or numbers. Capital letters count.',
  startingCode: 'That is the starting code, and it is public. Choose a different one.',
  sameAsCurrent: 'That is the code you already use. Choose a new one.',
  mismatch: 'The two new codes do not match. Type them again.',
} as const;

export const TEACHER_CODE_SUCCESS_MESSAGE =
  'Teacher code changed. It is saved on this device only. Rift Runners cannot show it to you again, so write it down and keep it somewhere safe.';

export type TeacherCodeChangeResult = { ok: true; code: string } | { ok: false; message: string };

/** The code that is really in force: the saved one, or the starting code when nothing valid is saved. */
export function effectiveTeacherCode(savedCode: string | null | undefined): string {
  return savedCode || STARTING_TEACHER_CODE;
}

/** True while this device still uses the starting code (nothing saved, or the starting code itself). */
export function usesStartingCode(savedCode: string | null | undefined): boolean {
  return effectiveTeacherCode(savedCode) === STARTING_TEACHER_CODE;
}

/**
 * Checks a request to change the teacher code. Returns the first problem only, in this order:
 *   1. the current code is not the saved code
 *   2. the new code is not 4 to 20 letters or numbers
 *   3. the new code is the starting code
 *   4. the new code is the code already in use
 *   5. the two new entries differ
 * The current entry is trimmed (the unlock box trims too). The new entries are not trimmed,
 * so a code with a space in it is refused by step 2.
 */
export function checkTeacherCodeChange(
  savedCode: string | null | undefined,
  currentEntry: string,
  newEntry: string,
  newEntryAgain: string
): TeacherCodeChangeResult {
  const inForce = effectiveTeacherCode(savedCode);
  if (currentEntry.trim() !== inForce) {
    return { ok: false, message: TEACHER_CODE_MESSAGES.wrongCurrent };
  }
  if (!TEACHER_CODE_PATTERN.test(newEntry)) {
    return { ok: false, message: TEACHER_CODE_MESSAGES.badFormat };
  }
  if (newEntry === STARTING_TEACHER_CODE) {
    return { ok: false, message: TEACHER_CODE_MESSAGES.startingCode };
  }
  if (newEntry === inForce) {
    return { ok: false, message: TEACHER_CODE_MESSAGES.sameAsCurrent };
  }
  if (newEntry !== newEntryAgain) {
    return { ok: false, message: TEACHER_CODE_MESSAGES.mismatch };
  }
  return { ok: true, code: newEntry };
}

/** The Builder code works only while the starting teacher code is still in place. */
export function builderCodeAllowed(savedCode: string | null | undefined): boolean {
  return usesStartingCode(savedCode);
}

/**
 * Decides what the unlock box does with what was typed.
 *   'builder' : open Builder Mode (only while the starting code is in place)
 *   'teacher' : open Teacher Mode
 *   'wrong'   : show "That code did not work."
 * The entry is trimmed, as the unlock box did before. The Builder code is passed in so this file
 * does not have to know it.
 */
export function unlockResult(
  savedCode: string | null | undefined,
  entry: string,
  builderCode: string
): 'builder' | 'teacher' | 'wrong' {
  const entered = entry.trim();
  if (entered === builderCode && builderCodeAllowed(savedCode)) return 'builder';
  if (entered === effectiveTeacherCode(savedCode)) return 'teacher';
  return 'wrong';
}
