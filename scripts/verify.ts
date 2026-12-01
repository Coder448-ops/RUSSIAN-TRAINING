/**
 * Acceptance checks for the UPDATE task. Run: npx tsx scripts/verify.ts
 */
import { makeQuestion, normalize } from '../src/lib/quiz';
import { CONTENT, LANGS } from '../src/lib/content';
import { englishNumber, englishPronunciation } from '../src/lib/english';
import { russianNumber, russianNumberFem, uzbekNumber } from '../src/lib/numbers';
import { defaultProgress } from '../src/lib/storage';
import type { LangId } from '../src/types';

let failures = 0;
function check(cond: boolean, msg: string) {
  if (!cond) {
    failures++;
    console.error(`FAIL: ${msg}`);
  }
}

const progress = defaultProgress();
progress.teacher.unlockedAll = true;
progress.unlocked = ['m1', 'm2', 'm3', 'm4', 'm5'];

/* ---------- English spellings (spec examples) ---------- */
check(englishNumber(1) === 'one', `1 → ${englishNumber(1)}`);
check(englishNumber(13) === 'thirteen', `13 → ${englishNumber(13)}`);
check(englishNumber(25) === 'twenty-five', `25 → ${englishNumber(25)}`);
check(englishNumber(100) === 'one hundred', `100 → ${englishNumber(100)}`);
check(englishNumber(1000) === 'one thousand', `1000 → ${englishNumber(1000)}`);
check(englishNumber(47) === 'forty-seven', `47 → ${englishNumber(47)}`);
check(englishNumber(999) === 'nine hundred ninety-nine', `999 → ${englishNumber(999)}`);
check(englishPronunciation(47).includes('forti'), `en pron 47 → ${englishPronunciation(47)}`);

/* ---------- Russian spot checks ---------- */
check(russianNumber(47) === 'сорок семь', `ru 47 → ${russianNumber(47)}`);
check(russianNumberFem(1) === 'одна', `fem 1 → ${russianNumberFem(1)}`);
check(russianNumberFem(21) === 'двадцать одна', `fem 21 → ${russianNumberFem(21)}`);
check(russianNumberFem(22) === 'двадцать две', `fem 22 → ${russianNumberFem(22)}`);
check(russianNumberFem(11) === 'одиннадцать', `fem 11 → ${russianNumberFem(11)}`);
check(russianNumber(1000) === 'одна тысяча', `ru 1000 → ${russianNumber(1000)}`);
check(russianNumber(12345678) === 'двенадцать миллионов триста сорок пять тысяч шестьсот семьдесят восемь', `ru big → ${russianNumber(12345678)}`);

/* ---------- Uzbek translations ---------- */
check(uzbekNumber(47) === 'qirq yetti', `uz 47 → ${uzbekNumber(47)}`);
check(uzbekNumber(1000) === 'bir ming', `uz 1000 → ${uzbekNumber(1000)}`);

/* ---------- STRICT RANGE: every question inside [min,max] ---------- */
for (const lang of LANGS) {
  for (const [lo, hi] of [
    [21, 45],
    [0, 10],
    [100, 100],
    [999000, 999999],
    [5, 7],
  ] as [number, number][]) {
    for (const mode of ['listen', 'recognize', 'random'] as const) {
      for (let i = 0; i < 120; i++) {
        const q = makeQuestion(lang, mode, progress, ['m1', 'm2', 'm3', 'm4', 'm5'], 'medium', [lo, hi]);
        check(
          q.value >= lo && q.value <= hi,
          `${lang} ${mode} [${lo},${hi}] got ${q.value}`,
        );
        // listen choices must also be in range
        if (q.mode === 'listen') {
          for (const v of q.choiceValues) {
            check(v >= lo && v <= hi, `${lang} listen distractor ${v} outside [${lo},${hi}]`);
          }
          check(q.choiceValues.includes(q.value), 'correct value among choices');
        } else {
          check(q.choices.length >= 1, 'recognize has choices');
          check(
            q.choices.some((c) => normalize(c) === normalize(q.correctText)),
            'correct spelling among choices',
          );
        }
        // spelling must match the language
        const expect = CONTENT[lang].word(q.value);
        check(q.words === expect, `${lang} words ${q.words} !== ${expect}`);
      }
    }
  }
}

/* ---------- Module path (no range): value inside selected module ---------- */
for (const lang of LANGS) {
  for (let i = 0; i < 200; i++) {
    const q = makeQuestion(lang, 'listen', progress, ['m2'], 'easy', null);
    check(q.value >= 11 && q.value <= 20, `${lang} m2 value ${q.value}`);
  }
}

/* ---------- Audio decomposition ↔ generated files ---------- */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
for (const lang of LANGS) {
  const c = CONTENT[lang];
  const voice = c.defaultVoice;
  const samples = [0, 1, 11, 21, 47, 100, 999, 1000, 1001, 1021, 1234, 2000, 12000,
    21000, 100000, 1000000, 1000021, 12345678, 999999999, 5000000001];
  for (const v of samples) {
    const parts = c.parts(v);
    check(parts.length > 0, `${lang} parts for ${v}`);
    for (const p of parts) {
      const f = join(process.cwd(), 'public', 'audio', lang, voice, `${p}.mp3`);
      check(existsSync(f), `missing clip ${f} (value ${v})`);
    }
    // RU feminine before тысяча uses fem clip
    if (lang === 'ru' && v >= 1000 && v < 1000000) {
      const tys = Math.floor((v % 1_000_000) / 1000);
      const fem = tys > 0 && tys % 10 >= 1 && tys % 10 <= 2 && tys % 100 !== 11 && tys % 100 !== 12;
      if (fem) {
        check(parts.includes(`fem/${tys}`), `${lang} ${v} should use fem/${tys}, got ${parts.join('+')}`);
      }
    }
  }
}

/* ---------- Language independence: module sets are distinct content ---------- */
check(CONTENT.ru.modules.length === 5 && CONTENT.en.modules.length === 5, '5 modules each');
check(
  CONTENT.ru.modules[2].numbers[0].words !== CONTENT.en.modules[2].numbers[0].words,
  'ru/en module content differs',
);
check(CONTENT.ru.speechLang === 'ru-RU' && CONTENT.en.speechLang === 'en-US', 'speech tags');

if (failures === 0) {
  console.log('ALL CHECKS PASSED');
} else {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
void (0 as LangId);
