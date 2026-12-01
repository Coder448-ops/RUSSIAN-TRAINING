#!/usr/bin/env python3
"""Generate MP3 clips for the Russian/English number player (Piper TTS).

Consumes JSON `[{path, text}]` produced by scripts/list_audio_texts.ts and
writes public/audio/{path} — one model loaded per voice (in-process reuse).

Usage:
    .tts-venv/bin/python scripts/generate_audio.py /tmp/audio_texts.json [--limit N] [--force]

Existing files are skipped unless --force is given (safe to re-run).
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np
import lameenc
from piper import PiperVoice

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / ".tts-models"
OUT_DIR = ROOT / "public" / "audio"

VOICE_MODELS = {
    "irina": ("ru_RU-irina-medium.onnx", "ru_RU-irina-medium.onnx.json"),
    "dmitri": ("ru_RU-dmitri-medium.onnx", "ru_RU-dmitri-medium.onnx.json"),
    "lessac": ("en_US-lessac-medium.onnx", "en_US-lessac-medium.onnx.json"),
}

BITRATE = 48  # kbps (lameenc units) — mono speech sounds clean at 48k


def synthesize_float(voice: PiperVoice, text: str) -> np.ndarray:
    """Run Piper and return one float32 mono array."""
    chunks = []
    for chunk in voice.synthesize(text):
        arr = getattr(chunk, "audio_float_array", None)
        if arr is None:
            raw = getattr(chunk, "audio_bytes", None)
            if raw is None:
                raise RuntimeError(f"Unknown AudioChunk shape: {dir(chunk)}")
            arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        chunks.append(np.asarray(arr, dtype=np.float32))
    if not chunks:
        return np.zeros(0, dtype=np.float32)
    return np.concatenate(chunks)


def trim_tail(audio: np.ndarray, keep_s: float = 0.12) -> np.ndarray:
    """Trim trailing near-silence (keeps concatenation tight but natural)."""
    if audio.size == 0:
        return audio
    thresh = 0.01
    idx = np.where(np.abs(audio) > thresh)[0]
    if idx.size == 0:
        return audio
    end = min(audio.size, idx[-1] + int(keep_s * 22050))  # upper-bound pad
    # exact pad using actual sample rate handled by caller length below
    return audio[: max(idx[-1] + 1, min(audio.size, end))]


def encode_mp3(audio: np.ndarray, sample_rate: int, path: Path) -> None:
    """Encode float32 [-1,1] mono to MP3 via lameenc."""
    if audio.size == 0:
        raise RuntimeError("empty audio")
    # Normalize softly to avoid clipping while keeping level consistent.
    peak = float(np.max(np.abs(audio)))
    if peak > 0:
        audio = audio * min(1.0, 0.95 / peak)
    pcm = (audio * 32767.0).astype(np.int16)

    enc = lameenc.Encoder()
    enc.set_bit_rate(BITRATE)
    enc.set_in_sample_rate(sample_rate)
    enc.set_channels(1)
    enc.set_quality(5)
    data = enc.encode(pcm.tobytes())
    data += enc.flush()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(bytes(data))


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    src = Path(sys.argv[1])
    limit = None
    force = "--force" in sys.argv
    if "--limit" in sys.argv:
        limit = int(sys.argv[sys.argv.index("--limit") + 1])

    entries = json.loads(src.read_text())
    if limit:
        entries = entries[:limit]

    # Group by voice (each path starts with {lang}/{voice}/...).
    by_voice: dict[str, list[dict]] = {}
    for e in entries:
        voice = e["path"].split("/")[1]
        by_voice.setdefault(voice, []).append(e)

    total = len(entries)
    done = 0
    skipped = 0
    t0 = time.time()

    for voice_id, items in by_voice.items():
        model_name, config_name = VOICE_MODELS[voice_id]
        model_path = MODELS_DIR / model_name
        config_path = MODELS_DIR / config_name
        if not model_path.exists():
            print(f"FATAL: missing model {model_path}", file=sys.stderr)
            return 1
        print(f"[{voice_id}] loading {model_name} …", flush=True)
        pv = PiperVoice.load(str(model_path), str(config_path))
        sr = int(getattr(getattr(pv, "config", None), "sample_rate", 22050))
        print(f"[{voice_id}] sample_rate={sr}, {len(items)} clips", flush=True)

        voice_t0 = time.time()
        for i, e in enumerate(items):
            out = OUT_DIR / e["path"]
            if out.exists() and not force:
                skipped += 1
                done += 1
                continue
            audio = synthesize_float(pv, e["text"])
            if audio.size == 0:
                print(f"EMPTY synth: {e['path']} :: {e['text']!r}", file=sys.stderr)
                return 1
            # trim trailing silence proportionally to sample rate
            thresh = 0.01
            idx = np.where(np.abs(audio) > thresh)[0]
            if idx.size:
                pad = int(0.10 * sr)
                audio = audio[: min(audio.size, idx[-1] + pad)]
            encode_mp3(audio, sr, out)
            done += 1
            if done % 200 == 0:
                rate = done / max(time.time() - t0, 0.001)
                eta = (total - done) / max(rate, 0.001)
                print(
                    f"  {done}/{total} ({100 * done / total:.1f}%) "
                    f"skip={skipped} {rate:.1f} clip/s ETA {eta / 60:.1f} min",
                    flush=True,
                )
        v_rate = len(items) / max(time.time() - voice_t0, 0.001)
        print(f"[{voice_id}] done — {v_rate:.2f} clip/s", flush=True)

    elapsed = time.time() - t0
    print(f"FINISHED {done} processed ({skipped} skipped) in {elapsed / 60:.1f} min")
    return 0


if __name__ == "__main__":
    sys.exit(main())
