import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';

// S-337: word clips live in more than one sound file ("packs"), listed in the same order as WORD_PACKS in
// src/lib/audio.ts. The AI Studio sync stops carrying a sound file past about 33 MB, so a pack is closed
// before it gets there: a closed pack must stay exactly as it is on GitHub, and new clips go in the last pack.
const PACKS = [
  {
    dir: 'words',
    closed: { bytes: 33162477, sha256: '7935828b0108e52549410ffd7cbce4cafe59f39f5caa41f7b7b158956213f2d2' },
  },
  {
    dir: 'words2',
    closed: { bytes: 20016237, sha256: '607b156a8c7b516ddd55ff9aae1491c6a761ac1c74057b0cad2bbb3a02057bd8' },
  },
  { dir: 'words3' },
];
const OPEN_PACK_LIMIT_BYTES = 20 * 1024 * 1024; // past this, close the pack and start the next one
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

// The game plays a clip from its own few frames only when the file has this layout (S-336):
// an Info frame with an encoder tag, then frames of 192 bytes, 24,000 Hz, 64 kbps, mono, no padding.
function layoutProblem(buf) {
  let p = 0;
  if (buf.length >= 10 && buf.toString('latin1', 0, 3) === 'ID3') {
    p = 10 + (((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f)) + (buf[5] & 0x10 ? 10 : 0);
  }
  const frameAt = (o) => {
    if (o + 4 > buf.length || buf[o] !== 0xff || (buf[o + 1] & 0xe0) !== 0xe0) return null;
    return { version: (buf[o + 1] >> 3) & 3, layer: (buf[o + 1] >> 1) & 3, kbpsIdx: buf[o + 2] >> 4, rateIdx: (buf[o + 2] >> 2) & 3, padding: (buf[o + 2] >> 1) & 1, mono: (buf[o + 3] >> 6) === 3 };
  };
  const want = (f) => f && f.version === 2 && f.layer === 1 && f.kbpsIdx === 8 && f.rateIdx === 1 && f.mono && !f.padding;
  const info = frameAt(p);
  if (!want(info)) return 'the first frame is not 24,000 Hz, 64 kbps, mono MP3';
  const head = buf.toString('latin1', p, p + 192);
  if (!head.includes('Info')) return 'no Info frame (constant bit rate); a VBR file cannot be played in pieces';
  if (!/LAME|Lavf|Lavc/.test(head)) return 'no encoder tag in the Info frame';
  const dataStart = p + 192;
  if (!want(frameAt(dataStart))) return 'the first sound frame is not 192 bytes at 24,000 Hz, 64 kbps, mono';
  if ((buf.length - dataStart) % 192 !== 0) return 'the file is not a whole number of 192-byte frames';
  return null;
}

async function main() {
  const problems = [];
  const packs = [];

  for (const pack of PACKS) {
    const manifestPath = path.resolve(`public/assets/audio/${pack.dir}/manifest.json`);
    const spritePath = path.resolve(`public/assets/audio/${pack.dir}/sprite.mp3`);
    if (!fs.existsSync(manifestPath) || !fs.existsSync(spritePath)) {
      problems.push({ key: pack.dir, reasons: [`missing ${fs.existsSync(manifestPath) ? spritePath : manifestPath}`] });
      continue;
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const bytes = fs.readFileSync(spritePath);
    const wantSprite = `/assets/audio/${pack.dir}/sprite.mp3`;
    if (manifest.sprite !== wantSprite) {
      problems.push({ key: pack.dir, reasons: [`manifest "sprite" must be "${wantSprite}"`] });
    }
    if (pack.closed) {
      const sha = crypto.createHash('sha256').update(bytes).digest('hex');
      if (bytes.length !== pack.closed.bytes || sha !== pack.closed.sha256) {
        problems.push({
          key: pack.dir,
          reasons: [
            `${pack.dir}/sprite.mp3 is closed and must stay exactly ${pack.closed.bytes} bytes (sha256 ${pack.closed.sha256.slice(0, 12)}...); it is ${bytes.length} bytes (sha256 ${sha.slice(0, 12)}...). Add new clips to the last pack only.`,
          ],
        });
      }
    } else if (bytes.length > OPEN_PACK_LIMIT_BYTES) {
      problems.push({
        key: pack.dir,
        reasons: [`${pack.dir}/sprite.mp3 is ${bytes.length} bytes, over ${OPEN_PACK_LIMIT_BYTES}; ask Claude to start the next pack`],
      });
    }
    const layout = layoutProblem(bytes);
    if (layout) problems.push({ key: pack.dir, reasons: [`${pack.dir}/sprite.mp3: ${layout}`] });
    packs.push({ ...pack, manifest, en: manifest.en || {}, es: manifest.es || {}, spritePath, size: bytes.length });
  }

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
  for (const pack of packs) {
    const en = pack.en;
    for (const [alias, target] of Object.entries(SOUND_ALIASES)) {
      if (Object.prototype.hasOwnProperty.call(en, alias)) {
        const a = en[alias];
        const t = en[target];
        if (Array.isArray(a) && Array.isArray(t) && a[0] === t[0] && a[1] === t[1]) {
          validAliasKeys.add(alias);
        } else {
          problems.push({ key: alias, reasons: [`alias span does not match ${target} in ${pack.dir}`] });
        }
      }
    }
  }

  // Each clip lives in exactly one pack. A clip recorded again moves to the newest pack and leaves the old one.
  const owner = new Map();
  for (const pack of packs) {
    for (const key of Object.keys(pack.en)) {
      if (owner.has(key)) {
        problems.push({ key, reasons: [`in both ${owner.get(key)} and ${pack.dir}: remove it from public/assets/audio/${owner.get(key)}/manifest.json`] });
      }
      owner.set(key, pack.dir);
    }
  }

  // 1. Check all keys from docs/word-ipa.json are in a pack (plus valid aliases)
  const expectedKeys = await loadExpectedKeys();
  if (expectedKeys) {
    const expectedSet = new Set(expectedKeys);
    for (const key of expectedKeys) {
      if (!owner.has(key)) {
        problems.push({ key, reasons: ['missing from every words manifest'] });
      }
    }
    for (const key of owner.keys()) {
      if (!expectedSet.has(key) && !validAliasKeys.has(key)) {
        problems.push({ key, reasons: ['extra key not in docs/word-ipa.json'] });
      }
    }
  }

  let checked = 0;
  let minWordPeak = Infinity;
  let minSndPeak = Infinity;
  let maxStartLead = 0;
  let worstTailRel = -Infinity;
  const summary = [];

  for (const pack of packs) {
    const { en, es } = pack;
    const samples = decodeSpritePcm(pack.spritePath);
    const totalDurSec = samples.length / SAMPLE_RATE;

    // 2. Check overlaps across all non-alias en and es spans of this pack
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
        overlapKeys.add(`${pack.dir} ${curr.section}:${curr.key} overlaps ${prev.section}:${prev.key}`);
      }
    }
    for (const msg of overlapKeys) {
      problems.push({ key: 'OVERLAP', reasons: [msg] });
    }

    // 3. Measure every en clip for peak, start silence, and end quietness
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
        reasons.push(`out of bounds [${start.toFixed(3)}..${(start + dur).toFixed(3)}] vs ${pack.dir} sprite ${totalDurSec.toFixed(3)}s`);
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
    summary.push(
      `${pack.dir}/sprite.mp3: ${Object.keys(en).length} "en" clips, ${totalDurSec.toFixed(2)}s, ${pack.size} bytes (${(pack.size / (1024 * 1024)).toFixed(2)} MB)${pack.closed ? ', closed' : ''}`
    );
  }

  console.log(`Checked ${checked} "en" clips in ${packs.length} words packs.`);
  for (const line of summary) console.log(line);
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
