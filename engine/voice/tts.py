"""Channel-agnostic Gemini 3.8 Flash TTS (+ Edge-TTS fallback) and tonal accent engine.

Can be imported by director scripts (`engine/voice/tts.py`) or run directly to sample a voice:
  python engine/voice/tts.py --sample "பூமி சுத்துறது நின்னா என்ன ஆகும்?" --channel ulagamarivom --out scratch.wav
"""
from __future__ import annotations

import argparse
import array
import asyncio
import base64
import hashlib
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

try:
    import truststore
    truststore.inject_into_ssl()
except ImportError:
    pass

PIPELINE_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_GEMINI_MODEL = "gemini-3.8-flash-tts"
DEFAULT_GEMINI_VOICE = "ta-in-assistant-3"
DEFAULT_GEMINI_STYLE = (
    "Natural conversational spoken Tamil (pechu tamizh) YouTube science host, "
    "warm, crisp articulation, minimal pauses between clauses"
)
DEFAULT_EDGE_VOICE = "ta-IN-PallaviNeural"
GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"


def get_gemini_keys() -> list[str]:
    keys: list[str] = []
    for name in ["GEMINI_API_KEY"] + [f"GEMINI_API_KEY_{i}" for i in range(1, 10)]:
        val = os.environ.get(name, "").strip()
        if val and val not in keys:
            keys.append(val)
    return keys


def extract_audio_b64(payload: dict) -> tuple[str | None, str]:
    """Extract base64 audio data and mime_type from an Interactions API JSON response."""
    for step in payload.get("steps") or []:
        if step.get("type") == "model_output":
            for item in step.get("content") or []:
                if item.get("type") == "audio" and item.get("data"):
                    return item["data"], item.get("mime_type", "audio/wav")
    for item in payload.get("outputs") or []:
        if item.get("type") == "audio" and item.get("data"):
            return item["data"], item.get("mime_type", "audio/wav")
    return None, ""


def synthesize_gemini_wav(
    text: str,
    dest_wav: Path,
    voice: str = DEFAULT_GEMINI_VOICE,
    style: str = DEFAULT_GEMINI_STYLE,
    model: str = DEFAULT_GEMINI_MODEL,
) -> str:
    keys = get_gemini_keys()
    if not keys:
        raise RuntimeError("No GEMINI_API_KEY found in environment.")

    body = json.dumps(
        {
            "model": model,
            "input": [
                {
                    "type": "user_input",
                    "content": [
                        {
                            "type": "text",
                            "text": text,
                            "annotations": [{"type": "speech_metadata", "style": style}],
                        }
                    ],
                }
            ],
            "response_format": {"type": "audio", "mime_type": "audio/wav"},
            "generation_config": {"speech_config": [{"voice": voice}]},
            "store": False,
        }
    ).encode("utf-8")

    last_err: Exception | None = None
    for idx, key in enumerate(keys):
        for attempt in range(3):
            req = urllib.request.Request(
                GEMINI_INTERACTIONS_URL,
                data=body,
                headers={"Content-Type": "application/json", "x-goog-api-key": key},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=60) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                audio_b64, mime_type = extract_audio_b64(data)
                if not audio_b64:
                    raise RuntimeError(f"Gemini TTS response contained no audio payload: {list(data.keys())}")
                raw_bytes = base64.b64decode(audio_b64)
                dest_wav.parent.mkdir(parents=True, exist_ok=True)
                if mime_type.startswith("audio/l16") or raw_bytes[:4] != b"RIFF":
                    with wave.open(str(dest_wav), "wb") as wf:
                        wf.setnchannels(1)
                        wf.setsampwidth(2)
                        wf.setframerate(24000)
                        wf.writeframes(raw_bytes)
                else:
                    dest_wav.write_bytes(raw_bytes)
                return f"gemini:{model}:{voice}"
            except urllib.error.HTTPError as e:
                detail = e.read().decode("utf-8", errors="replace")[:300]
                last_err = RuntimeError(f"Gemini HTTP {e.code} (key #{idx + 1}): {detail}")
                if e.code in (429, 503):
                    if attempt < 2:
                        time.sleep(1.5 * (attempt + 1))
                        continue
                    break
                break
            except Exception as e:
                last_err = e
                if attempt < 1:
                    time.sleep(1.5)
                    continue
                break
        if isinstance(last_err, RuntimeError) and "HTTP 429" not in str(last_err) and "HTTP 503" not in str(last_err):
            break

    raise RuntimeError(f"Gemini TTS failed: {last_err}")


async def synthesize_edge_mp3(
    text: str,
    dest_mp3: Path,
    voice: str = DEFAULT_EDGE_VOICE,
    rate: str = "+4%",
) -> str:
    import edge_tts

    dest_mp3.parent.mkdir(parents=True, exist_ok=True)
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    await communicate.save(str(dest_mp3))
    return f"edge:{voice}:{rate}"


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        text=True,
    ).strip()
    return float(out)


def clean_and_resample(src: Path, dst_wav: Path, sr: int = 48000) -> float:
    """Trim leading/trailing silence gently and convert to 48kHz mono PCM WAV."""
    subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(src),
            "-af",
            "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,"
            "areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06,areverse",
            "-ar",
            str(sr),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(dst_wav),
        ],
        check=True,
    )
    return probe_duration(dst_wav)


def synthesize_line(
    text: str,
    cache_dir: Path,
    engine: str = "auto",
    gemini_voice: str = DEFAULT_GEMINI_VOICE,
    gemini_style: str = DEFAULT_GEMINI_STYLE,
    gemini_model: str = DEFAULT_GEMINI_MODEL,
    edge_voice: str = DEFAULT_EDGE_VOICE,
    edge_rate: str = "+4%",
) -> tuple[Path, str]:
    sig = hashlib.sha256(
        f"{text}|{engine}|{gemini_model}|{gemini_voice}|{gemini_style}|{edge_voice}|{edge_rate}".encode("utf-8")
    ).hexdigest()[:12]
    cleaned_wav = cache_dir / f"line-{sig}-clean.wav"
    meta_file = cache_dir / f"line-{sig}.meta.json"
    if cleaned_wav.exists() and meta_file.exists():
        meta = json.loads(meta_file.read_text(encoding="utf-8"))
        return cleaned_wav, meta["provider"]

    raw_wav = cache_dir / f"line-{sig}-raw.wav"
    raw_mp3 = cache_dir / f"line-{sig}-raw.mp3"
    provider = ""

    if engine in ("auto", "gemini"):
        models_to_try = [gemini_model]
        if gemini_model == "gemini-3.8-flash-tts":
            models_to_try.append("gemini-3.8-flash-lite-tts")
        last_err: Exception | None = None
        for m in models_to_try:
            try:
                provider = synthesize_gemini_wav(
                    text=text,
                    dest_wav=raw_wav,
                    voice=gemini_voice,
                    style=gemini_style,
                    model=m,
                )
                clean_and_resample(raw_wav, cleaned_wav)
                break
            except Exception as err:
                last_err = err
        if not provider:
            if engine == "gemini":
                raise last_err  # type: ignore[misc]
            print(f"[tts] Gemini unavailable ({last_err}); falling back to Edge-TTS.", file=sys.stderr, flush=True)

    if not provider:
        provider = asyncio.run(synthesize_edge_mp3(text=text, dest_mp3=raw_mp3, voice=edge_voice, rate=edge_rate))
        clean_and_resample(raw_mp3, cleaned_wav)

    meta_file.write_text(json.dumps({"provider": provider, "text": text}, ensure_ascii=False, indent=2), encoding="utf-8")
    return cleaned_wav, provider


def write_accents_wav(dest: Path, duration: float, cues: list[dict], sr: int = 48000, bed_style: str = "default") -> None:
    """Synthesize a clean documentary/science BGM bed + visceral transition SFX."""
    total = max(1, round(duration * sr))
    buf = [0.0] * total

    seed = 0x51A9F3B1
    noise_lp1 = 0.0
    noise_lp2 = 0.0

    fade_in_s = 0.08
    fade_out_s = 0.12
    is_calm = bed_style == "calm"
    for n in range(total):
        t = n / sr
        env = 1.0
        if t < fade_in_s:
            env = t / fade_in_s
        elif t > duration - fade_out_s:
            env = max(0.0, (duration - t) / fade_out_s)

        if is_calm:
            swell = 0.65 + 0.35 * math.sin(2.0 * math.pi * 0.14 * t)
            pad = (
                0.008 * math.sin(2.0 * math.pi * 110.0 * t)
                + 0.005 * math.sin(2.0 * math.pi * 164.81 * t + 0.6)
                + 0.004 * math.sin(2.0 * math.pi * 220.0 * t + 1.4)
                + 0.003 * math.sin(2.0 * math.pi * 277.18 * t + 2.1)
            ) * swell
            buf[n] = pad * env
        else:
            beat_phase = (t * 2.0) % 1.0
            pulse = 0.58 + 0.42 * math.exp(-beat_phase * 4.2)
            sub_drone = 0.032 * math.sin(2.0 * math.pi * 55.0 * t) * pulse
            bass_harm = 0.018 * math.sin(2.0 * math.pi * 110.0 * t + 0.4) * pulse
            pad_swell = 0.55 + 0.45 * math.sin(2.0 * math.pi * 0.25 * t - 0.8)
            pad = (
                0.011 * math.sin(2.0 * math.pi * 164.81 * t)
                + 0.008 * math.sin(2.0 * math.pi * 220.0 * t + 1.1)
                + 0.006 * math.sin(2.0 * math.pi * 261.63 * t + 2.0)
            ) * pad_swell
            tick_phase = (t * 4.0) % 1.0
            tick = 0.0
            if tick_phase < 0.016:
                tick = 0.014 * math.sin(2.0 * math.pi * 1850.0 * tick_phase) * math.exp(-tick_phase * 220.0)
            buf[n] = (sub_drone + bass_harm + pad + tick) * env

    for cue in cues:
        ct = float(cue.get("time", 0.0))
        ctype = str(cue.get("type", "measure"))

        if ct > 0.5 and ctype in ("measure", "reveal", "detail"):
            r_start = max(0, round((ct - 0.42) * sr))
            r_end = min(total, round(ct * sr))
            r_len = max(1, r_end - r_start)
            for i in range(r_start, r_end):
                p = (i - r_start) / r_len
                seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
                wn = (seed / 0xFFFFFFFF) * 2.0 - 1.0
                alpha = 0.04 + 0.26 * (p * p)
                noise_lp1 += alpha * (wn - noise_lp1)
                riser_tone = math.sin(2.0 * math.pi * (160.0 + 380.0 * p * p) * ((i - r_start) / sr))
                buf[i] += (0.045 * noise_lp1 + 0.014 * riser_tone) * (p * p)

        s_start = max(0, round(ct * sr))
        s_end = min(total, round((ct + 1.15) * sr))
        phase_acc = 0.0
        for i in range(s_start, s_end):
            x = (i - s_start) / sr
            seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
            wn = (seed / 0xFFFFFFFF) * 2.0 - 1.0
            noise_lp2 += 0.14 * (wn - noise_lp2)
            bp_noise = noise_lp2 - 0.55 * noise_lp1
            noise_lp1 += 0.05 * (wn - noise_lp1)

            if ctype == "hook":
                f_inst = 125.0 * math.exp(-x * 7.5) + 42.0
                phase_acc += 2.0 * math.pi * f_inst / sr
                sub = 0.11 * math.sin(phase_acc) * min(1.0, x * 90.0) * math.exp(-x * 5.2)
                whoosh = 0.055 * bp_noise * math.sin(min(1.0, x / 0.34) * math.pi) if x < 0.34 else 0.0
                buf[i] += sub + whoosh
            elif ctype == "reveal":
                f_inst = 148.0 * math.exp(-x * 5.2) + 36.0
                phase_acc += 2.0 * math.pi * f_inst / sr
                sub = 0.145 * math.sin(phase_acc) * min(1.0, x * 80.0) * math.exp(-x * 3.4)
                whoosh = 0.068 * bp_noise * math.sin(min(1.0, x / 0.42) * math.pi) if x < 0.42 else 0.0
                shimmer = (
                    0.022 * (math.sin(2.0 * math.pi * 523.25 * x) + 0.65 * math.sin(2.0 * math.pi * 783.99 * x))
                    * min(1.0, x * 24.0)
                    * math.exp(-x * 3.6)
                )
                buf[i] += sub + whoosh + shimmer
            elif ctype == "measure":
                whoosh = 0.052 * bp_noise * math.sin(min(1.0, x / 0.36) * math.pi) if x < 0.36 else 0.0
                chime = (
                    0.024 * (math.sin(2.0 * math.pi * 440.0 * x) + 0.55 * math.sin(2.0 * math.pi * 659.25 * x))
                    * min(1.0, x * 50.0)
                    * math.exp(-x * 5.5)
                )
                buf[i] += whoosh + chime
            elif ctype == "fail":
                f_inst = 155.0 * math.exp(-x * 4.5) + 62.0
                phase_acc += 2.0 * math.pi * f_inst / sr
                buzz = (
                    0.085
                    * (math.sin(phase_acc) + 0.45 * math.sin(phase_acc * 1.48))
                    * min(1.0, x * 90.0)
                    * math.exp(-x * 5.8)
                )
                snap = 0.05 * bp_noise * math.exp(-x * 16.0) if x < 0.25 else 0.0
                buf[i] += buzz + snap
            elif ctype == "check":
                note = 0.0
                if x < 0.14:
                    note = 0.048 * math.sin(2.0 * math.pi * 587.33 * x) * min(1.0, x * 80.0) * math.exp(-x * 12.0)
                elif x < 0.48:
                    x2 = x - 0.12
                    note = (
                        0.055
                        * (math.sin(2.0 * math.pi * 880.0 * x2) + 0.4 * math.sin(2.0 * math.pi * 1318.5 * x2))
                        * min(1.0, x2 * 80.0)
                        * math.exp(-x2 * 8.5)
                    )
                buf[i] += note
            else:
                f_inst = 96.0 * math.exp(-x * 6.0) + 48.0
                phase_acc += 2.0 * math.pi * f_inst / sr
                pulse_hit = 0.075 * math.sin(phase_acc) * min(1.0, x * 70.0) * math.exp(-x * 4.5)
                whoosh = 0.042 * bp_noise * math.sin(min(1.0, x / 0.32) * math.pi) if x < 0.32 else 0.0
                buf[i] += pulse_hit + whoosh

    pcm = array.array("h", (max(-32767, min(32767, int(v * 32767.0))) for v in buf))
    dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), "wb") as w:
        w.setparams((1, 2, sr, 0, "NONE", "not compressed"))
        w.writeframes(pcm.tobytes())


def main() -> None:
    parser = argparse.ArgumentParser(description="Shared TTS voice sampler for the 3D animation pipeline")
    parser.add_argument("--sample", required=True, help="Sentence to synthesize")
    parser.add_argument("--out", default="sample-voice.wav", help="Output WAV path")
    parser.add_argument("--channel", default="", help="Channel ID to load channels/<channel>/voice-settings.json")
    parser.add_argument("--settings", default="", help="Explicit path to voice-settings.json")
    parser.add_argument("--engine", choices=["auto", "gemini", "edge"], default="")
    args = parser.parse_args()

    cfg: dict = {}
    if args.settings:
        cfg = json.loads(Path(args.settings).read_text(encoding="utf-8"))
    elif args.channel:
        cfg_path = PIPELINE_ROOT / "channels" / args.channel / "voice-settings.json"
        if not cfg_path.exists():
            raise FileNotFoundError(f"Missing voice settings: {cfg_path}")
        cfg = json.loads(cfg_path.read_text(encoding="utf-8"))

    out_path = Path(args.out).resolve()
    with tempfile.TemporaryDirectory(prefix="pipeline-tts-sample-") as tmp:
        cleaned, provider = synthesize_line(
            text=args.sample.strip(),
            cache_dir=Path(tmp),
            engine=args.engine or cfg.get("engine", "auto"),
            gemini_voice=cfg.get("geminiVoice", DEFAULT_GEMINI_VOICE),
            gemini_style=cfg.get("geminiStyle", DEFAULT_GEMINI_STYLE),
            gemini_model=cfg.get("geminiModel", DEFAULT_GEMINI_MODEL),
            edge_voice=cfg.get("edgeVoice", DEFAULT_EDGE_VOICE),
            edge_rate=cfg.get("rate", "+4%"),
        )
        dur = probe_duration(cleaned)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(cleaned, out_path)
        print(json.dumps({"provider": provider, "duration": round(dur, 3), "path": str(out_path)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
