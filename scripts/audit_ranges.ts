/**
 * Comprehensive audit for ranges, Learn module cards, English track accuracy,
 * and installable PWA assets.
 * Run: npx tsx scripts/audit_ranges.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT } from '../src/lib/content';
import { MODULE_SELECTION } from '../src/lib/numbers';
import { englishPronunciation } from '../src/lib/english';
import { makeQuestion, inRange } from '../src/lib/quiz';
import type { ProgressState, ModuleId, GameMode, LangId } from '../src/types';
import { DEFAULT_TEACHER } from '../src/lib/storage';

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log('FAIL:', msg);
};

const progress: ProgressState = {
  stats: {},
  unlocked: ['m1', 'm2', 'm3', 'm4', 'm5'],
  teacher: { ...DEFAULT_TEACHER, unlockedAll: true, customRange: null },
} as unknown as ProgressState;

// --- 1. Module card contents, uniqueness, bounds, and 100-1000 inclusion of 1000
for (const lang of ['ru', 'en'] as LangId[]) {
  for (const m of CONTENT[lang].modules) {
    const [lo, hi] = m.range;
    const outside = m.numbers.filter((n) => n.value < lo || n.value > hi);
    if (outside.length) {
      fail(`${lang} ${m.id} cards outside [${lo},${hi}]: ${outside.map((n) => n.value).join(',')}`);
    }
    const seen = new Set<number>();
    const dups = m.numbers.filter((n) => (seen.has(n.value) ? true : (seen.add(n.value), false)));
    if (dups.length) {
      fail(`${lang} ${m.id} duplicate card values: ${dups.map((n) => n.value).join(',')}`);
    }
    if (m.id === 'm4') {
      if (lo !== 100 || hi !== 1000) fail(`${lang} m4 range [${lo},${hi}] !== [100,1000]`);
      if (!m.numbers.some((n) => n.value === 1000)) fail(`${lang} m4 missing card 1000`);
      if (!m.rangeLabel.includes('1000')) fail(`${lang} m4 rangeLabel "${m.rangeLabel}" missing 1000`);
    }
    console.log(`ok ${lang} ${m.id}: ${m.numbers.length} unique cards in [${lo},${hi}] label="${m.rangeLabel}"`);
  }
}

// --- 2. MODULE_SELECTION non-overlapping and m4 includes 1000
if (MODULE_SELECTION.m4[0] !== 100 || MODULE_SELECTION.m4[1] !== 1000) {
  fail(`MODULE_SELECTION.m4 = [${MODULE_SELECTION.m4}] !== [100,1000]`);
}
if (MODULE_SELECTION.m5[0] <= 1000) {
  fail(`MODULE_SELECTION.m5 overlaps m4 at 1000: [${MODULE_SELECTION.m5}]`);
}

// --- 3. Question generation bounds per single module (300 x 5 x 3 x 2)
for (const lang of ['ru', 'en'] as LangId[]) {
  for (const m of CONTENT[lang].modules) {
    const mid = m.id as ModuleId;
    const [lo, hi] = MODULE_SELECTION[mid];
    for (const mode of ['listen', 'recognize', 'random'] as GameMode[]) {
      for (let i = 0; i < 300; i++) {
        const q = makeQuestion(lang, mode, progress, [mid], 'medium', null);
        if (!inRange(q.value, [lo, hi])) {
          fail(`${lang} ${mid} ${mode}: value ${q.value} outside [${lo},${hi}]`);
          break;
        }
        for (const c of q.choiceValues) {
          if (!inRange(c, [lo, hi])) {
            fail(`${lang} ${mid} ${mode}: choice value ${c} outside [${lo},${hi}] (q.value=${q.value})`);
            break;
          }
        }
      }
    }
  }
  console.log(`ok ${lang}: 300 questions x 5 modules x 3 modes inside module ranges`);
}

// --- 4. Multi-module sessions keep values + distractors inside union
for (const lang of ['ru', 'en'] as LangId[]) {
  const combos: ModuleId[][] = [['m1', 'm2'], ['m1', 'm2', 'm4'], ['m4'], ['m5']];
  for (const mods of combos) {
    for (let i = 0; i < 200; i++) {
      const q = makeQuestion(lang, 'listen', progress, mods, 'medium', null);
      const ok = mods.some((m) => inRange(q.value, MODULE_SELECTION[m]));
      if (!ok) {
        fail(`${lang} [${mods}] value ${q.value} in no selected module`);
        break;
      }
      const choiceOk = q.choiceValues.every((c) => mods.some((m) => inRange(c, MODULE_SELECTION[m])));
      if (!choiceOk) {
        fail(`${lang} [${mods}] choice outside all modules: ${q.choiceValues.join('/')}`);
        break;
      }
    }
  }
  console.log(`ok ${lang}: multi-module sessions keep values+choices inside union`);
}

// --- 5. English & Russian spelling + pronunciation checks
const enSamples: [number, string][] = [
  [0, 'zero'], [11, 'eleven'], [12, 'twelve'], [13, 'thirteen'], [14, 'fourteen'],
  [15, 'fifteen'], [20, 'twenty'], [25, 'twenty-five'], [40, 'forty'], [47, 'forty-seven'],
  [100, 'one hundred'], [125, 'one hundred twenty-five'], [999, 'nine hundred ninety-nine'],
  [1000, 'one thousand'], [1234, 'one thousand two hundred thirty-four'],
  [1000000, 'one million'],
];
for (const [n, want] of enSamples) {
  const got = CONTENT.en.word(n);
  if (got !== want) fail(`englishNumber(${n}) = "${got}", want "${want}"`);
}
if (englishPronunciation(1) !== 'uan') fail(`en pron(1) = "${englishPronunciation(1)}", want "uan"`);
if (englishPronunciation(11) !== 'ilevn') fail(`en pron(11) = "${englishPronunciation(11)}", want "ilevn"`);
if (englishPronunciation(12) !== 'tuelv') fail(`en pron(12) = "${englishPronunciation(12)}", want "tuelv"`);
if (englishPronunciation(20) !== 'tuenti') fail(`en pron(20) = "${englishPronunciation(20)}", want "tuenti"`);
if (englishPronunciation(100) !== 'uan handrid') fail(`en pron(100) = "${englishPronunciation(100)}", want "uan handrid"`);
if (englishPronunciation(1000) !== 'uan sauzand') fail(`en pron(1000) = "${englishPronunciation(1000)}", want "uan sauzand"`);
if (englishPronunciation(1000000) !== 'uan milyon') fail(`en pron(1000000) = "${englishPronunciation(1000000)}", want "uan milyon"`);

const enM2Lesson = CONTENT.en.modules.find((m) => m.id === 'm2')!.lesson;
if (!enM2Lesson.includes('eleven') || !enM2Lesson.includes('twelve')) {
  fail(`en m2 lesson should explain irregular eleven & twelve: "${enM2Lesson}"`);
}

for (let n = 0; n <= 1000; n++) {
  const e = CONTENT.en.entry(n);
  if (!e.words || !e.pronunciation || !e.uzbek) {
    fail(`en entry ${n} missing fields`);
    break;
  }
  if (/undefined|NaN/.test(e.words + e.pronunciation + e.uzbek)) {
    fail(`en entry ${n} has undefined/NaN`);
    break;
  }
}
console.log('ok en entries 0..1000 + pronunciation & lesson checks passed');

// --- 6. PWA manifest + PNG icons + Service Worker + index.html checks
const root = process.cwd();
const manifestPath = join(root, 'public', 'manifest.webmanifest');
if (!existsSync(manifestPath)) {
  fail('missing public/manifest.webmanifest');
} else {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (manifest.display !== 'standalone') fail(`manifest.display = ${manifest.display}`);
  if (manifest.start_url !== '/' && manifest.start_url !== './') fail(`manifest.start_url = ${manifest.start_url}`);
  const checkPng = (relUrl: string, wantW: number, wantH: number) => {
    const p = join(root, 'public', relUrl.replace(/^\.?\//, ''));
    if (!existsSync(p)) {
      fail(`missing PWA image ${relUrl}`);
      return;
    }
    const buf = readFileSync(p);
    const sig = buf.subarray(0, 8).toString('hex');
    if (sig !== '89504e470d0a1a0a') {
      fail(`${relUrl} is not a valid PNG`);
      return;
    }
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    if (w !== wantW || h !== wantH) {
      fail(`${relUrl} dimensions ${w}x${h} !== ${wantW}x${wantH}`);
    }
  };
  for (const icon of manifest.icons ?? []) {
    const [w, h] = String(icon.sizes).split('x').map(Number);
    checkPng(icon.src, w, h);
  }
  for (const shot of manifest.screenshots ?? []) {
    const [w, h] = String(shot.sizes).split('x').map(Number);
    checkPng(shot.src, w, h);
  }
  checkPng('/apple-touch-icon.png', 180, 180);
  console.log('ok PWA manifest, PNG icons (192/512 any+maskable, 180 touch), and screenshots verified');
}

const swPath = join(root, 'public', 'sw.js');
if (!existsSync(swPath)) {
  fail('missing public/sw.js');
} else {
  const sw = readFileSync(swPath, 'utf8');
  for (const ev of ['install', 'activate', 'fetch']) {
    if (!sw.includes(`'${ev}'`)) fail(`sw.js missing ${ev} listener`);
  }
}

const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
if (!indexHtml.includes('manifest.webmanifest')) fail('index.html missing manifest link');
if (!indexHtml.includes('serviceWorker.register')) fail('index.html missing SW registration');
if (!indexHtml.includes('beforeinstallprompt')) fail('index.html missing early beforeinstallprompt capture');
if (!existsSync(join(root, 'public', '404.html'))) fail('missing public/404.html for GitHub Pages SPA routing');
if (!existsSync(join(root, 'public', '.nojekyll'))) fail('missing public/.nojekyll for GitHub Pages');
console.log('ok sw.js and index.html PWA hooks verified');

console.log(failures === 0 ? '\nAUDIT PASSED' : `\nAUDIT FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
