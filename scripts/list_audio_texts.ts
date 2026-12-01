/**
 * Enumerates every pre-generated audio clip the app can request and prints
 * JSON `[{ path, text }]` for scripts/generate_audio.py.
 *
 * The paths are derived from the SAME `CONTENT[lang].parts()` logic the
 * player uses, so the generator and the app can never drift apart.
 *
 * Run:  npx tsx scripts/list_audio_texts.ts > /tmp/audio_texts.json
 */
import { CONTENT, LANGS } from '../src/lib/content';
import { russianNumberFem } from '../src/lib/numbers';

interface AudioEntry {
  path: string; // relative to public/audio/, always .mp3
  text: string;
}

const RU_SCALE_TEXTS: Record<string, string> = {
  tys1: 'тысяча',
  tys2: 'тысячи',
  tys3: 'тысяч',
  mil1: 'миллион',
  mil2: 'миллиона',
  mil3: 'миллионов',
  bil1: 'миллиард',
  bil2: 'миллиарда',
  bil3: 'миллиардов',
};

const EN_SCALE_TEXTS: Record<string, string> = {
  s1: 'thousand',
  s2: 'million',
  s3: 'billion',
};

function needsFem(n: number): boolean {
  return n > 0 && n % 10 >= 1 && n % 10 <= 2 && n % 100 !== 11 && n % 100 !== 12;
}

const entries: AudioEntry[] = [];

for (const lang of LANGS) {
  const content = CONTENT[lang];
  const voices = content.voices.filter((v) => v.ai).map((v) => v.id);

  for (const voice of voices) {
    // 1) Base clips: every value 0..999 (words change only at these boundaries).
    for (let n = 0; n <= 999; n++) {
      entries.push({ path: `${lang}/${voice}/${n}.mp3`, text: content.word(n) });
    }

    if (lang === 'ru') {
      // 2) Feminine forms used before «тысяча»: «одна», «двадцать две», …
      for (let n = 1; n <= 999; n++) {
        if (needsFem(n)) {
          entries.push({ path: `${lang}/${voice}/fem/${n}.mp3`, text: russianNumberFem(n) });
        }
      }
      // 3) Scale words (gender/number agreement handled by clip choice).
      for (const [key, text] of Object.entries(RU_SCALE_TEXTS)) {
        entries.push({ path: `${lang}/${voice}/scale/${key}.mp3`, text });
      }
    } else {
      // English scale words (invariant).
      for (const [key, text] of Object.entries(EN_SCALE_TEXTS)) {
        entries.push({ path: `${lang}/${voice}/scale/${key}.mp3`, text });
      }
    }
  }
}

// Sanity: the player's decomposition must only reference generated clips.
const produced = new Set(entries.map((e) => e.path));
const probes: number[] = [];
for (let v = 0; v <= 999; v++) probes.push(v);
for (let v = 1000; v <= 20000; v += 13) probes.push(v);
probes.push(
  45678, 123456, 999999, 1_000_000, 1_000_021, 2_000_000, 12_345_678,
  999_999_999, 1_000_000_000, 123_456_789, 5_000_000_001, 999_999_999_999,
);
let checked = 0;
for (const lang of LANGS) {
  const content = CONTENT[lang];
  const voice = content.defaultVoice;
  for (const v of probes) {
    for (const part of content.parts(v)) {
      const p = `${lang}/${voice}/${part}.mp3`;
      if (!produced.has(p)) {
        console.error(`MISSING clip for ${lang} ${v}: ${p}`);
        process.exit(1);
      }
      checked++;
    }
  }
}
console.error(`OK: ${entries.length} clips to generate, ${checked} part references verified.`);

process.stdout.write(JSON.stringify(entries));
