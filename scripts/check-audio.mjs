import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const MANIFEST_PATH = path.resolve('public/assets/audio/words/manifest.json');
const SPRITE_PATH = path.resolve('public/assets/audio/words/sprite.mp3');
const IPA_URL =
  'https://raw.githubusercontent.com/jimmaoscott-lang/rift-runners/main/docs/word-ipa.json';

const SAMPLE_RATE = 24000;
const WORD_MIN_PEAK_DB = -6.0;
const SND_MIN_PEAK_DB = -9.0;
const MAX_START_SILENCE_SEC = 0.06;
const TAIL_WINDOW_SEC = 0.05;
const TAIL_QUIET_BELOW_PEAK_DB = 40.0;

function ampToDb(amp) {
  if (amp <= 0) return -120;
  return 20 * Math.log10(amp / 32768);
}

async function loadExpectedKeys() {
  try {
    const res = await fetch(IPA_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Object.keys(data);
  } catch (err) {
    console.warn(`Warning: could not fetch ${IPA_URL} (${err.message}).`);
    return null;
  }
}

function decodeSpritePcm(mp3Path) {
  const raw = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      mp3Path,
      '-f',
      's16le',
      '-acodec',
      'pcm_s16le',
      '-ar',
      String(SAMPLE_RATE),
      '-ac',
      '1',
      'pipe:1',
    ],
    { maxBuffer: 256 * 1024 * 1024 }
  );
  return new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 2));
}

async function main() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error(`Missing manifest: ${MANIFEST_PATH}`);
    process.exit(1);
  }
  if (!fs.existsSync(SPRITE_PATH)) {
    console.error(`Missing sprite: ${SPRITE_PATH}`);
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const en = manifest.en || {};
  const es = manifest.es || {};
  const samples = decodeSpritePcm(SPRITE_PATH);
  const totalDurSec = samples.length / SAMPLE_RATE;

  const problems = [];

  // Exact-span sound aliases registered without duplicate audio (S-102, S-107)
  const SOUND_ALIASES = {
    'snd:tch': 'snd:ch',
    'snd:ff': 'snd:f',
    'snd:ll': 'snd:l',
    'snd:ss': 'snd:s',
    'snd:zz': 'snd:z',
    'snd:sc': 'snd:sk',
    'snd:ce': 'snd:s',
    'snd:ge': 'snd:j',
    'snd:dge': 'snd:j',
  };
  const validAliasKeys = new Set();
  for (const [alias, target] of Object.entries(SOUND_ALIASES)) {
    if (Object.prototype.hasOwnProperty.call(en, alias)) {
      const a = en[alias];
      const t = en[target];
      if (Array.isArray(a) && Array.isArray(t) && a[0] === t[0] && a[1] === t[1]) {
        validAliasKeys.add(alias);
      } else {
        problems.push({ key: alias, reasons: [`alias span does not match ${target}`] });
      }
    }
  }

  // 1. Check all keys from docs/word-ipa.json match manifest.en (plus valid aliases)
  const expectedKeys = await loadExpectedKeys();
  if (expectedKeys) {
    const expectedSet = new Set(expectedKeys);
    for (const key of expectedKeys) {
      if (!Object.prototype.hasOwnProperty.call(en, key)) {
        problems.push({ key, reasons: ['missing from manifest.en'] });
      }
    }
    for (const key of Object.keys(en)) {
      if (!expectedSet.has(key) && !validAliasKeys.has(key)) {
        problems.push({ key, reasons: ['extra key not in docs/word-ipa.json'] });
      }
    }
  }

  // 2. Check overlaps across all non-alias en and es spans
  const allSpans = [
    ...Object.entries(en)
      .filter(([key]) => !validAliasKeys.has(key))
      .map(([key, [start, dur]]) => ({ section: 'en', key, start, end: start + dur })),
    ...Object.entries(es).map(([key, [start, dur]]) => ({ section: 'es', key, start, end: start + dur })),
  ].sort((a, b) => a.start - b.start);

  const overlapKeys = new Set();
  for (let i = 1; i < allSpans.length; i++) {
    const prev = allSpans[i - 1];
    const curr = allSpans[i];
    if (curr.start < prev.end - 0.002) {
      overlapKeys.add(`${curr.section}:${curr.key} overlaps ${prev.section}:${prev.key}`);
    }
  }
  for (const msg of overlapKeys) {
    problems.push({ key: 'OVERLAP', reasons: [msg] });
  }

  // 3. Measure every en clip for peak, start silence, and end quietness
  let checked = 0;
  let minWordPeak = Infinity;
  let minSndPeak = Infinity;
  let maxStartLead = 0;
  let worstTailRel = -Infinity;

  for (const [key, entry] of Object.entries(en)) {
    checked++;
    const isSnd = key.startsWith('snd:');
    const [start, dur] = entry;
    const reasons = [];

    if (!Number.isFinite(start) || !Number.isFinite(dur) || dur <= 0) {
      reasons.push(`invalid timing [${start}, ${dur}]`);
      problems.push({ key, reasons });
      continue;
    }

    const i0 = Math.max(0, Math.round(start * SAMPLE_RATE));
    const i1 = Math.min(samples.length, Math.round((start + dur) * SAMPLE_RATE));
    if (i1 <= i0 || start + dur > totalDurSec + 0.02) {
      reasons.push(`out of bounds [${start.toFixed(3)}..${(start + dur).toFixed(3)}] vs sprite ${totalDurSec.toFixed(3)}s`);
      problems.push({ key, reasons });
      continue;
    }

    let peak = 0;
    for (let i = i0; i < i1; i++) {
      const a = Math.abs(samples[i]);
      if (a > peak) peak = a;
    }
    const peakDb = ampToDb(peak);
    if (isSnd) {
      if (peakDb < minSndPeak) minSndPeak = peakDb;
      if (peakDb < SND_MIN_PEAK_DB) {
        reasons.push(`peak ${peakDb.toFixed(1)} dB (< ${SND_MIN_PEAK_DB} dB)`);
      }
    } else {
      if (peakDb < minWordPeak) minWordPeak = peakDb;
      if (peakDb < WORD_MIN_PEAK_DB) {
        reasons.push(`peak ${peakDb.toFixed(1)} dB (< ${WORD_MIN_PEAK_DB} dB)`);
      }
    }

    // Start silence: time until sample reaches -40 dB below peak (at least -48 dBFS floor)
    const onsetThresh = Math.max(peak * Math.pow(10, -40 / 20), 130);
    let onsetOffset = i1 - i0;
    for (let i = i0; i < i1; i++) {
      if (Math.abs(samples[i]) >= onsetThresh) {
        onsetOffset = i - i0;
        break;
      }
    }
    const startSilenceSec = onsetOffset / SAMPLE_RATE;
    if (startSilenceSec > maxStartLead) maxStartLead = startSilenceSec;
    if (startSilenceSec > MAX_START_SILENCE_SEC) {
      reasons.push(`start silence ${startSilenceSec.toFixed(3)}s (> ${MAX_START_SILENCE_SEC}s)`);
    }

    // Last 0.05s must be at least 40 dB below clip peak
    const tailSamples = Math.min(i1 - i0, Math.round(TAIL_WINDOW_SEC * SAMPLE_RATE));
    let tailPeak = 0;
    for (let i = i1 - tailSamples; i < i1; i++) {
      const a = Math.abs(samples[i]);
      if (a > tailPeak) tailPeak = a;
    }
    const tailRelDb = tailPeak > 0 && peak > 0 ? 20 * Math.log10(tailPeak / peak) : -120;
    if (tailRelDb > worstTailRel) worstTailRel = tailRelDb;
    if (tailRelDb > -TAIL_QUIET_BELOW_PEAK_DB) {
      reasons.push(`end not quiet (last 0.05s at ${tailRelDb.toFixed(1)} dB rel, limit -${TAIL_QUIET_BELOW_PEAK_DB} dB)`);
    }

    if (reasons.length > 0) {
      problems.push({ key, reasons });
    }
  }

  console.log(
    `Checked ${checked} "en" clips in sprite.mp3 (${totalDurSec.toFixed(2)}s, ${(fs.statSync(SPRITE_PATH).size / (1024 * 1024)).toFixed(2)} MB).`
  );
  console.log(
    `Stats: min word peak ${minWordPeak.toFixed(1)} dB | min snd peak ${minSndPeak.toFixed(1)} dB | max start silence ${maxStartLead.toFixed(3)}s | worst tail ${worstTailRel.toFixed(1)} dB rel`
  );

  for (const p of problems) {
    console.log(`FAIL ${p.key}: ${p.reasons.join('; ')}`);
  }

  console.log(`${problems.length} problem clips`);
  if (problems.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
