/**
 * Regression tests for the AI-voice playback engine (src/lib/audio.ts).
 * Runs in Node with a mocked browser (Audio, AudioContext, fetch,
 * speechSynthesis). Run: npx tsx scripts/test_audio.ts
 */

/* ---------- mocks (must exist before modules are imported) ---------- */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const speechCalls: string[] = [];
let cancelCount = 0;
let utteranceCounter = 0;

class MockUtterance {
  text: string;
  lang = '';
  rate = 1;
  pitch = 1;
  voice: unknown = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  id = ++utteranceCounter;
  constructor(t: string) {
    this.text = t;
  }
}

const mockSpeech = {
  speaking: false,
  cancel() {
    cancelCount++;
    mockSpeech.speaking = false;
  },
  speak(u: MockUtterance) {
    speechCalls.push(u.text);
    mockSpeech.speaking = true;
    setTimeout(() => {
      mockSpeech.speaking = false;
      u.onend?.();
    }, 10);
  },
  getVoices: () => [],
};

/* Mock <audio> element */
type SingleBehavior = 'ok' | 'reject' | 'error-then-reject' | 'silent';
let singleBehavior: SingleBehavior = 'ok';
const createdElements: MockAudio[] = [];

class MockAudio {
  url: string;
  playbackRate = 1;
  onplay: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = '';
  paused = false;
  constructor(url: string) {
    this.url = url;
    createdElements.push(this);
  }
  play(): Promise<void> {
    if (singleBehavior === 'reject') return Promise.reject(new Error('autoplay blocked'));
    if (singleBehavior === 'error-then-reject') {
      // Simulate a media error event AND a rejected play() promise.
      this.onerror?.();
      return Promise.reject(new Error('load error'));
    }
    if (singleBehavior === 'silent') return Promise.resolve(); // no events at all
    setTimeout(() => this.onplay?.(), 5);
    setTimeout(() => this.onended?.(), 25);
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

/* Mock Web Audio */
const scheduledSources: MockSourceNode[] = [];

class MockSourceNode {
  buffer: { duration: number } | null = null;
  playbackRate = { value: 1 };
  stopped = false;
  connect() {}
  start() {
    scheduledSources.push(this);
  }
  stop() {
    this.stopped = true;
  }
}

type ResumeMode = 'resolve' | 'hang';
let resumeMode: ResumeMode = 'resolve';
let ctxState: 'running' | 'suspended' = 'running';
let decodeDelayMs = 0;
const decodeCalls: string[] = [];

class MockAudioContext {
  currentTime = 0;
  destination = {};
  // NOTE: no `state` instance field — tests flip the shared `ctxState`
  // directly, so `state` must be a prototype accessor.
  resume(): Promise<void> {
    if (resumeMode === 'hang') return new Promise<never>(() => {});
    ctxState = 'running';
    return Promise.resolve();
  }
  createBufferSource() {
    return new MockSourceNode();
  }
  async decodeAudioData(raw: ArrayBuffer): Promise<{ duration: number }> {
    void raw;
    if (decodeDelayMs) await sleep(decodeDelayMs);
    return { duration: 0.05 };
  }
}
Object.defineProperty(MockAudioContext.prototype, 'state', {
  get() {
    return ctxState;
  },
  set(v: string) {
    ctxState = v as typeof ctxState;
  },
});

/* fetch mock — per-URL delay + success control */
const fetchDelays = new Map<string, number>();
let fetchFailUrls = new Set<string>();
const fetchCalls: string[] = [];

async function mockFetch(url: string): Promise<{ ok: boolean; status: number; arrayBuffer(): Promise<ArrayBuffer> }> {
  fetchCalls.push(url);
  const delay = fetchDelays.get(url) ?? 0;
  if (delay) await sleep(delay);
  if (fetchFailUrls.has(url)) {
    return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
  }
  return {
    ok: true,
    status: 200,
    arrayBuffer: async () => new ArrayBuffer(8),
  };
}

/* Install globals */
const g = globalThis as unknown as Record<string, unknown>;
g.window = {
  AudioContext: MockAudioContext,
  speechSynthesis: mockSpeech,
};
g.Audio = MockAudio;
g.fetch = mockFetch;
g.SpeechSynthesisUtterance = MockUtterance;
g.localStorage = {
  store: new Map<string, string>(),
  getItem(k: string) {
    return this.store.get(k) ?? null;
  },
  setItem(k: string, v: string) {
    this.store.set(k, v);
  },
  removeItem(k: string) {
    this.store.delete(k);
  },
};

/* ---------- import the module under test (after globals) ---------- */

const audio = await import('../src/lib/audio');
const speech = await import('../src/lib/speech');
const { CONTENT } = await import('../src/lib/content');

/* ---------- assertions ---------- */

let failures = 0;
function check(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ok  ${msg}`);
  } else {
    failures++;
    console.error(`  FAIL ${msg}`);
  }
}

/* ===================== scenarios ===================== */

console.log('1) single clip plays and reports start/end');
{
  singleBehavior = 'ok';
  const events: string[] = [];
  audio.playNumber('ru', 47, {
    voice: 'irina',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(80);
  check(events[0] === 'start', `start first (${events.join(',')})`);
  check(events.includes('end') && !events.includes('fallback'), `end without fallback (${events.join(',')})`);
  check(createdElements.at(-1)?.url.includes('/audio/ru/irina/47.mp3'), 'plays irina/47.mp3');
}

console.log('2) blocked autoplay falls back to system speech exactly once');
{
  singleBehavior = 'reject';
  const events: string[] = [];
  const before = speechCalls.length;
  audio.playNumber('ru', 47, {
    voice: 'irina',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(150); // >50ms post-cancel speak tick
  check(events.filter((e) => e === 'start').length === 1, `single start (${events.join(',')})`);
  check(events.includes('fallback'), `fallback fired (${events.join(',')})`);
  check(speechCalls.length === before + 1, `exactly one utterance (got ${speechCalls.length - before})`);
  check(speechCalls.at(-1) === 'сорок семь', `spoke the right text (${speechCalls.at(-1)})`);
}

console.log('3) media error + play rejection do NOT double-fallback');
{
  singleBehavior = 'error-then-reject';
  const events: string[] = [];
  const before = speechCalls.length;
  audio.playNumber('ru', 13, {
    voice: 'irina',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(150);
  check(events.filter((e) => e === 'start').length === 1, `single start (${events.join(',')})`);
  check(speechCalls.length === before + 1, `one utterance despite two errors (got ${speechCalls.length - before})`);
}

console.log('4) multi-part chain schedules and ends');
{
  singleBehavior = 'ok';
  const events: string[] = [];
  const before = scheduledSources.length;
  audio.playNumber('ru', 1234, {
    voice: 'irina',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(300);
  // 1234 RU → fem/1 + scale/tys1 + 234 = 3 clips
  check(events[0] === 'start', `chain start (${events.join(',')})`);
  check(scheduledSources.length - before === 3, `3 sources scheduled (got ${scheduledSources.length - before})`);
  check(events.includes('end') && !events.includes('fallback'), `chain end, no fallback (${events.join(',')})`);
}

console.log('5) STALE RACE: stop() mid-load never starts late audio');
{
  const urlRu = '/audio/ru/irina/11.mp3';
  const urlScale = '/audio/ru/irina/scale/tys1.mp3';
  fetchDelays.set(urlRu, 120);
  const events: string[] = [];
  const sourcesBefore = scheduledSources.length;
  const speechBefore = speechCalls.length;
  audio.playNumber('ru', 11000, {
    voice: 'irina',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(30); // still fetching
  audio.stopNumberAudio(); // question changed
  await sleep(250); // fetch would have completed by now
  check(events.length === 0, `no callbacks from superseded playback (${events.join(',')})`);
  check(scheduledSources.length === sourcesBefore, 'no sources scheduled late');
  check(speechCalls.length === speechBefore, 'no stale fallback speech');
  fetchDelays.delete(urlRu);
  void urlScale;
}

console.log('6) BLOCKED AudioContext falls back instead of hanging silently');
{
  ctxState = 'suspended';
  resumeMode = 'hang';
  const events: string[] = [];
  const speechBefore = speechCalls.length;
  const t0 = Date.now();
  audio.playNumber('ru', 1000, {
    voice: 'irina',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(750); // > RESUME_TIMEOUT_MS
  const elapsed = Date.now() - t0;
  check(events.includes('fallback'), `fallback after blocked resume (${events.join(',')}) elapsed=${elapsed}ms`);
  check(speechCalls.length === speechBefore + 1, 'system speech produced output');
  check(elapsed < 1200, `did not hang (took ${elapsed}ms)`);
  // restore
  resumeMode = 'resolve';
  ctxState = 'running';
}

console.log('7) stopNumberAudio cancels pending/active system speech');
{
  const before = speechCalls.length;
  const cancelsBefore = cancelCount;
  speech.speakText(' тестовый текст ', 'ru-RU', {});
  await sleep(10); // still pending (50ms tick)
  audio.stopNumberAudio();
  await sleep(100);
  check(speechCalls.length === before, 'pending speak was discarded by stop');
  check(cancelCount > cancelsBefore, 'speechSynthesis.cancel was invoked');
}

console.log('8) rate is clamped into 0.5–1.5');
{
  singleBehavior = 'ok';
  audio.playNumber('ru', 5, { voice: 'irina', rate: 9 });
  await sleep(30);
  check(createdElements.at(-1)?.playbackRate === 1, `rate 9 → 1 (got ${createdElements.at(-1)?.playbackRate})`);
  audio.playNumber('ru', 5, { voice: 'irina', rate: 1.25 });
  await sleep(30);
  check(createdElements.at(-1)?.playbackRate === 1.25, `rate 1.25 kept (got ${createdElements.at(-1)?.playbackRate})`);
}

console.log('9) system voice selection + english fallback text');
{
  const before = speechCalls.length;
  const events: string[] = [];
  audio.playNumber('en', 47, {
    voice: 'system',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(120);
  check(speechCalls.at(-1) === 'forty-seven', `en system speech (${speechCalls.at(-1)})`);
  check(events.includes('fallback'), 'system voice reports fallback');
  void CONTENT;
}

console.log('10) end timer does not fire after stop (no ghost onEnd)');
{
  singleBehavior = 'ok';
  const events: string[] = [];
  audio.playNumber('ru', 77, {
    voice: 'irina',
    onStart: () => events.push('start'),
    onEnd: () => events.push('end'),
    onError: () => events.push('error'),
    onFallback: () => events.push('fallback'),
  });
  await sleep(10); // started but not ended (element ends at 25ms)
  audio.stopNumberAudio();
  await sleep(80);
  check(!events.includes('end'), `no ghost end after stop (${events.join(',')})`);
}

/* ---------- summary ---------- */
if (failures === 0) {
  console.log('\nALL AUDIO TESTS PASSED');
} else {
  console.error(`\n${failures} FAILURES`);
  process.exit(1);
}
