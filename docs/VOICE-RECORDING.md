# Word Clip Recording Process (S-354 Voice Breakthrough)

This guide records the repeatable workflow from S-354 that produced clean Leda clips for hard made-up words and close sound-alikes (`onergy`, `crundofesp`, `crandofesp`, `crunlofesp`) using only Flash, Lite, and Live audio models (zero Pro API calls).

## Why This Works

Standard text-to-speech (`gemini-3.8-flash-lite-tts` and `gemini-3.8-flash-tts`) works well on straightforward phonetic spellings such as `KRUN-low-fesp`, yet it tends to auto-correct made-up words that look close to real English words (`ON-er-jee` became `"energy"`) or blur unfamiliar syllable joins (`KRUN-doe-fesp`, `KRAN-doe-fesp`).

Switching difficult words to `gemini-4-live` with voice `Leda` solved both issues:

1. The user message still contains ONLY the hyphenated phonetic spelling from the prompt (for example `ON-er-jee`, `KRUN-doe-fesp`, `KRAN-doe-fesp`), never the game's key spelling.
2. The `systemInstruction` coaches exact vowel and consonant sounds using familiar rhyme words and IPA cues (for example, short o as in `"on and off"` `/ɑn/`, rhymes with `"ran"` `/kræn/`, crisp `d` + long `o` like `"doe"`/`"toe"` `/doʊ/`).
3. Every take is checked blindly by a separate listening model before packing, so a bad take is caught and retried before touching `words3/sprite.mp3`.

## Step-by-Step Workflow

### Step 1. Try Standard TTS First (Fast Path)

Call `gemini-3.8-flash-lite-tts` on `apiVersion: "v1beta"` with `voice: "Leda"`, `language: "en-US"`, and `response_format: { type: "audio" }`. Pass ONLY the `"Say this"` phonetic string in the text input, with `speech_metadata.style` requesting clear American English, one single word at normal speed, with no pause in the middle.

If the blind listening check passes cleanly (as `KRUN-low-fesp` did on try 1), keep that take.

### Step 2. Record Tricky Words with `gemini-4-live` + Vowel Coaching

For any word where standard TTS auto-corrects to a real word or blurs a syllable, connect to `gemini-4-live` (`apiVersion: "v1beta"`) with `responseModalities: [Modality.AUDIO]` and `prebuiltVoiceConfig: { voiceName: "Leda" }` (or another clear voice if all words on one card switch together per `BUILD.md`).

- Put the syllable coaching in `systemInstruction` using rhyme words and IPA from the prompt's `"Must sound like"` column.
- Send ONLY the exact `"Say this"` text in `sendClientContent` (never the key spelling).
- Collect the returned 24,000 Hz, mono, 16-bit little-endian PCM chunks and wrap them in a standard 44-byte WAV header.

```js
import { GoogleGenAI, Modality } from '@google/genai';

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Send ONLY the phonetic "Say this" string as the user turn,
// and coach vowel/consonant quality in systemInstruction.
const session = await audioAi.live.connect({
  model: 'gemini-4-live',
  config: {
    responseModalities: [Modality.AUDIO],
    speechConfig: {
      voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Leda' } },
    },
    systemInstruction:
      'You are an American English phonics voice actor. Speak ONLY the single made-up word provided by the user at normal speed with no pause in the middle. Capital letters mark the stressed syllable. Pronounce ON with the open short-o vowel as in "on and off" (/ɑn/), then "er", then "jee". Do not say "energy" or "oh". Say nothing else.',
  },
  callbacks: { /* collect inlineData PCM chunks until turnComplete */ },
});

session.sendClientContent({
  turns: [{ role: 'user', parts: [{ text: 'ON-er-jee' }] }],
  turnComplete: true,
});
```

### Step 3. Run a Blind Listening Check

Send each candidate WAV to `gemini-3.5-flash-lite` via `ai.interactions.create` (`store: false`) WITHOUT giving the model the target word or key spelling. Ask for:

1. Phonetic spelling of what it hears
2. IPA transcription
3. Per-syllable vowel, consonant, and pause notes

Reject any take that lands in the prompt's `"Must NOT sound like"` column or has an awkward mid-word pause, and record again. (Optional: `gemini-3.5-transcribe` can be run as a second blind ASR check while within its daily free-tier quota.)

```js
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const check = await ai.interactions.create({
  model: 'gemini-3.5-flash-lite',
  input: [
    { type: 'audio', data: wavBase64, mime_type: 'audio/wav' },
    {
      type: 'text',
      text: 'Listen carefully to this single spoken word (it may be a made-up word). Write down ONLY: 1) phonetic spelling, 2) IPA, 3) brief note on each syllable vowel/consonant and any pause.',
    },
  ],
  store: false,
});
```

### Step 4. Clean and Normalize Each Passing WAV

Decode each passing take to 24,000 Hz mono 16-bit PCM with `ffmpeg`, then apply uniform cleanup:

- Normalize word peak to `-3.0 dB` (keeps final MP3 peaks around `-2.8` to `-3.5 dB`, safely above the `-6.0 dB` floor).
- Find speech onset (`-42 dB` below peak) and speech end (`-48 dB` below peak).
- Keep `15 ms` of leading silence with a `4 ms` fade-in (onset starts within `0.03 s` without clipping initial consonants).
- Keep `35 ms` of post-roll with a `20 ms` fade-out, followed by `140 ms` of exact digital silence (meets the `0.12 s` quiet tail rule and `-40 dB rel` end check).

### Step 5. Append Raw MP3 Frames to `words3/sprite.mp3`

Never modify `public/assets/audio/words/sprite.mp3` (closed at 33,162,477 bytes) or `public/assets/audio/words2/sprite.mp3` (closed at 20,016,237 bytes).

- Join the cleaned PCM clips with `0.24 s` (`5,760` samples, 10 MP3 frames) of digital silence before the first new clip and between each clip.
- Encode with `ffmpeg` to raw 192-byte CBR frames at 24,000 Hz, mono, 64 kbps, with no extra header or bit reservoir:
  `-c:a libmp3lame -b:a 64k -ar 24000 -ac 1 -reservoir 0 -write_xing 0 -id3v2_version 0 -f mp3`
- Append those raw 192-byte frames directly onto the end of `public/assets/audio/words3/sprite.mp3`, preserving every existing frame byte-for-byte.
- Update only the `frames` and `bytes` counters in the existing `Info` frame header and keep LAME `enc_padding` at `0`.

### Step 6. Measure Exact Manifest Spans from the Final Sprite and Verify

- Decode the updated `public/assets/audio/words3/sprite.mp3` with `ffmpeg` to 24,000 Hz mono PCM (the exact same decode path used by `scripts/check-audio.mjs`).
- Locate each appended clip's true onset (`-40 dB` below peak) and speech end (`-45 dB` below peak), then record `[start, duration]` in `public/assets/audio/words3/manifest.json` starting `0.018 s` before onset and ending `0.130 s` after speech end.
- Remove any temporary scratch folder under `/tmp/`, then run:
  - `npm run check:audio` (confirm `words/` stays closed at 33,162,477 bytes and `words2/` at 20,016,237 bytes, `words3` has the exact expected clip count, and none of the new keys appear on any `FAIL` line)
  - `npm run lint`
  - `npm run build`
