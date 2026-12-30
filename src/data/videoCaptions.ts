// S-557 (Claude, Dec 29, 2026): the words spoken in the boss win videos, with the times they are on the screen (seconds).
// The words are Mr. Scott's. Do not edit the text or the times here; a new video needs new times from Claude.
// A video with no entry has no spoken words and shows no captions.
export interface VideoCaption {
  from: number;
  to: number;
  en: string;
  es: string;
}

export const VIDEO_CAPTION_SPEAKER = 'The Rift Warden';

export const VIDEO_CAPTIONS: Partial<Record<string, VideoCaption[]>> = {
  '/assets/video/w8-boss-victory.mp4': [
    {
      from: 31.1,
      to: 35.4,
      en: 'You did it. Every rift is sealed, and the world is safe.',
      es: 'Lo lograste. Cada grieta está sellada y el mundo está a salvo.',
    },
    {
      from: 35.4,
      to: 41.6,
      en: 'You fought with courage, and you became a stronger, braver reader.',
      es: 'Luchaste con valor, y ahora lees con más fuerza y valentía.',
    },
    { from: 42.5, to: 43.8, en: 'Welcome home, Runner.', es: 'Bienvenido a casa, Corredor.' },
  ],
};

/** The caption that is on the screen at this time of this video, or null. */
export function captionAt(src: string, seconds: number): VideoCaption | null {
  return VIDEO_CAPTIONS[src]?.find((c) => seconds >= c.from && seconds < c.to) ?? null;
}
