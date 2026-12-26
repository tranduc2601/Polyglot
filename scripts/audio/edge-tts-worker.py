import argparse
import asyncio
import hashlib
import json
import math
import os
import random
import subprocess
import sys
import tempfile
import unicodedata
import wave
from array import array
from pathlib import Path

import edge_tts

TICKS_PER_SECOND = 10_000_000.0
DEFAULT_RETRIES = 6
BACKOFF_SECONDS = (2.0, 5.0, 10.0, 18.0, 28.0, 40.0)


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def inspect_wave(path: Path) -> dict:
    try:
        with wave.open(str(path), "rb") as wav:
            frames = wav.getnframes()
            rate = wav.getframerate()
            channels = wav.getnchannels()
            width = wav.getsampwidth()
            data = wav.readframes(frames)
    except (wave.Error, EOFError) as error:
        raise ValueError(f"Invalid WAV: {path.name}") from error
    if (
        channels != 1
        or width != 2
        or rate not in (22050, 24000, 44100)
        or frames < 480
        or len(data) != frames * width
    ):
        raise ValueError(f"Truncated or unsupported WAV: {path.name}")
    samples = array("h", data)
    if sys.byteorder != "little":
        samples.byteswap()
    peak = max(abs(sample) for sample in samples)
    rms = math.sqrt(sum(sample * sample for sample in samples) / frames)
    if peak < 100 or rms < 20:
        raise ValueError(f"Silent WAV: {path.name}")
    return {
        "durationSeconds": round(frames / rate, 4),
        "sampleRate": rate,
        "channels": channels,
        "bytes": path.stat().st_size,
        "sha256": file_sha256(path),
        "peak": int(peak),
        "rms": round(rms, 2),
    }


def convert_mp3_to_wav(mp3_path: Path, wav_path: Path, sample_rate: int) -> None:
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_wav = wav_path.with_name(wav_path.name + ".tmp.wav")
    try:
        proc = subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(mp3_path),
                "-vn",
                "-acodec",
                "pcm_s16le",
                "-ac",
                "1",
                "-ar",
                str(sample_rate),
                str(tmp_wav),
            ],
            capture_output=True,
            text=True,
            timeout=60,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"ffmpeg failed ({proc.returncode}): {proc.stderr.strip()}")
        os.replace(tmp_wav, wav_path)
    finally:
        if tmp_wav.exists():
            tmp_wav.unlink(missing_ok=True)


async def synthesize_once(text: str, voice: str, boundary: str) -> tuple[bytes, list[dict], str]:
    comm = edge_tts.Communicate(text, voice, boundary=boundary)
    audio_parts: list[bytes] = []
    word_events: list[dict] = []
    sentence_events: list[dict] = []
    async for chunk in comm.stream():
        chunk_type = chunk.get("type")
        if chunk_type == "audio":
            data = chunk.get("data")
            if data:
                audio_parts.append(data)
        elif chunk_type == "WordBoundary":
            offset = chunk.get("offset")
            duration = chunk.get("duration")
            token_text = chunk.get("text")
            if isinstance(offset, (int, float)) and isinstance(duration, (int, float)) and isinstance(token_text, str):
                start_sec = round(offset / TICKS_PER_SECOND, 6)
                end_sec = round((offset + max(0, duration)) / TICKS_PER_SECOND, 6)
                word_events.append(
                    {
                        "text": unicodedata.normalize("NFC", token_text),
                        "startSeconds": start_sec,
                        "endSeconds": max(end_sec, round(start_sec + 0.001, 6)),
                    }
                )
        elif chunk_type == "SentenceBoundary":
            offset = chunk.get("offset")
            duration = chunk.get("duration")
            token_text = chunk.get("text")
            if isinstance(offset, (int, float)) and isinstance(duration, (int, float)) and isinstance(token_text, str):
                start_sec = round(offset / TICKS_PER_SECOND, 6)
                end_sec = round((offset + max(0, duration)) / TICKS_PER_SECOND, 6)
                sentence_events.append(
                    {
                        "text": unicodedata.normalize("NFC", token_text),
                        "startSeconds": start_sec,
                        "endSeconds": max(end_sec, round(start_sec + 0.001, 6)),
                    }
                )
    audio_bytes = b"".join(audio_parts)
    if not audio_bytes:
        raise edge_tts.exceptions.NoAudioReceived("Empty audio payload received from edge-tts")
    if word_events:
        return audio_bytes, word_events, "WordBoundary"
    if sentence_events:
        return audio_bytes, sentence_events, "SentenceBoundary"
    return audio_bytes, [], "none"


async def run_synthesis(payload: dict) -> dict:
    raw_text = payload.get("text", "")
    text = unicodedata.normalize("NFC", str(raw_text)).strip()
    voice = str(payload.get("voice", "")).strip()
    out_wav_raw = payload.get("outWav") or payload.get("out_wav")
    out_mp3_raw = payload.get("outMp3") or payload.get("out_mp3")
    sample_rate = int(payload.get("sampleRate") or payload.get("sample_rate") or 24000)
    retries = max(1, int(payload.get("retries", DEFAULT_RETRIES)))
    delay_ms = max(0, int(payload.get("delayMs") if payload.get("delayMs") is not None else payload.get("delay_ms", 1000)))
    boundary = str(payload.get("boundary") or "WordBoundary")

    if not text:
        raise ValueError("Missing non-empty text")
    if not voice:
        raise ValueError("Missing voice")
    if not out_wav_raw:
        raise ValueError("Missing outWav path")
    if sample_rate not in (22050, 24000, 44100):
        raise ValueError(f"Unsupported sampleRate: {sample_rate}")

    wav_path = Path(str(out_wav_raw)).resolve()
    keep_mp3 = bool(out_mp3_raw)
    if keep_mp3:
        mp3_path = Path(str(out_mp3_raw)).resolve()
        mp3_path.parent.mkdir(parents=True, exist_ok=True)
        temp_dir_obj = None
    else:
        temp_dir_obj = tempfile.TemporaryDirectory(prefix="edge_tts_worker_")
        mp3_path = Path(temp_dir_obj.name) / "speech.mp3"

    last_error: Exception | None = None
    attempts_used = 0
    audio_bytes = b""
    boundaries: list[dict] = []
    boundary_mode = "none"

    try:
        for attempt in range(1, retries + 1):
            attempts_used = attempt
            try:
                audio_bytes, boundaries, boundary_mode = await synthesize_once(text, voice, boundary)
                last_error = None
                break
            except Exception as err:
                last_error = err
                if attempt >= retries:
                    break
                base_wait = BACKOFF_SECONDS[min(attempt - 1, len(BACKOFF_SECONDS) - 1)]
                jitter = random.uniform(0.85, 1.15)
                wait_seconds = round(base_wait * jitter, 2)
                sys.stderr.write(
                    f"[edge-tts-worker] retry {attempt}/{retries} ({type(err).__name__}: {err}) sleeping {wait_seconds:.2f}s\n"
                )
                sys.stderr.flush()
                await asyncio.sleep(wait_seconds)

        if last_error is not None:
            raise last_error

        mp3_path.write_bytes(audio_bytes)
        convert_mp3_to_wav(mp3_path, wav_path, sample_rate)
        wav_meta = inspect_wave(wav_path)

        return {
            "wavPath": str(wav_path),
            "durationSeconds": wav_meta["durationSeconds"],
            "sampleRate": wav_meta["sampleRate"],
            "channels": wav_meta["channels"],
            "bytes": wav_meta["bytes"],
            "sha256": wav_meta["sha256"],
            "peak": wav_meta["peak"],
            "rms": wav_meta["rms"],
            "boundaries": boundaries,
            "boundaryMode": boundary_mode,
            "attempts": attempts_used,
        }
    finally:
        if temp_dir_obj is not None:
            temp_dir_obj.cleanup()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Edge TTS worker with WordBoundary capture and WAV validation")
    parser.add_argument("--text", type=str, default=None)
    parser.add_argument("--voice", type=str, default=None)
    parser.add_argument("--out-mp3", type=str, default=None)
    parser.add_argument("--out-wav", type=str, default=None)
    parser.add_argument("--sample-rate", type=int, default=24000)
    parser.add_argument("--retries", type=int, default=DEFAULT_RETRIES)
    parser.add_argument("--delay-ms", type=int, default=1000)
    parser.add_argument("--boundary", type=str, default="WordBoundary")
    parser.add_argument("--stdin-json", action="store_true")
    return parser.parse_args()


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    args = parse_args()
    if args.stdin_json or (args.text is None and not sys.stdin.isatty()):
        raw_stdin = sys.stdin.read()
        if not raw_stdin.strip():
            sys.stderr.write("Empty JSON stdin payload\n")
            return 2
        payload = json.loads(raw_stdin)
    else:
        payload = {
            "text": args.text,
            "voice": args.voice,
            "outMp3": args.out_mp3,
            "outWav": args.out_wav,
            "sampleRate": args.sample_rate,
            "retries": args.retries,
            "delayMs": args.delay_ms,
            "boundary": args.boundary,
        }
    try:
        result = asyncio.run(run_synthesis(payload))
        sys.stdout.write(json.dumps(result, ensure_ascii=False) + "\n")
        return 0
    except Exception as exc:
        sys.stderr.write(json.dumps({"error": str(exc), "type": type(exc).__name__}, ensure_ascii=False) + "\n")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
