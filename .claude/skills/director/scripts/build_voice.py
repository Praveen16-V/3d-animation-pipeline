"""Build narration + SFX mix from a channel's voice-settings.json (shared multi-channel director tool).

Reads <project>/episode.json -> channel & episode, loads channels/<channel>/voice-settings.json
(unless --settings is passed), synthesizes each line via engine/voice/tts.py, sizes every slot
to speech + breath (no dead gaps), adds the bed + accent cues, and exports:
  out/<channel>/<episode>/audio-v2/mix.wav
  out/<channel>/<episode>/audio-v2/voice.mp3   (lightweight preview audio)
  out/<channel>/<episode>/audio-v2/voice-check.json

Usage:
  python .claude/skills/director/scripts/build_voice.py <project> <narration.json> [--settings path] [--engine auto|gemini|edge] [--no-mp3]

narration.json:
  {"lines": [{"beat": "...", "cue": "hook|measure|reveal|detail",
              "inner": [{"type": "fail|check", "at": 0..1}], "text": "..."}]}
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

PIPE = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(PIPE / "engine" / "voice"))
import tts as T  # noqa: E402


def ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def load_settings(channel: str, explicit_path: str) -> dict:
    if explicit_path:
        p = Path(explicit_path)
        if not p.is_absolute():
            p = (PIPE / p).resolve()
        if not p.exists():
            raise FileNotFoundError(f"Voice settings file not found: {p}")
        return json.loads(p.read_text(encoding="utf-8"))

    p = PIPE / "channels" / channel / "voice-settings.json"
    if not p.exists():
        raise FileNotFoundError(
            f"Missing channel voice settings: {p}\n"
            "Copy channels/_template/voice-settings.json to channels/<channel>/voice-settings.json or pass --settings."
        )
    return json.loads(p.read_text(encoding="utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Build timed narration mix for any pipeline channel.")
    parser.add_argument("project", help="Project folder (e.g. episodes/ulagamarivom/fridge-2)")
    parser.add_argument("narration", help="Path to narration.json relative to project (or absolute)")
    parser.add_argument("--settings", default="", help="Override voice-settings.json path")
    parser.add_argument("--engine", choices=["auto", "gemini", "edge"], default="", help="Override TTS engine")
    parser.add_argument("--no-mp3", action="store_true", help="Skip generating lightweight voice.mp3 for browser preview")
    parser.add_argument("--ref", default="", help=argparse.SUPPRESS)  # legacy no-op flag kept for backward compatibility
    args = parser.parse_args()

    here = (PIPE / args.project).resolve() if not Path(args.project).is_absolute() else Path(args.project).resolve()
    ep_path = here / "episode.json"
    if not ep_path.exists():
        raise FileNotFoundError(f"Missing episode.json in {here}")
    ep = json.loads(ep_path.read_text(encoding="utf-8"))
    channel = ep["channel"]
    episode = ep["episode"]

    narration_path = Path(args.narration)
    if not narration_path.is_absolute():
        narration_path = (here / narration_path).resolve()
    script = json.loads(narration_path.read_text(encoding="utf-8"))

    settings = load_settings(channel, args.settings)
    fps = int(settings.get("fps", 30))
    lead = float(settings.get("leadSeconds", 0.035))
    lead_ms = int(round(lead * 1000))
    breath = float(settings.get("breathSeconds", 0.22))
    tail = float(settings.get("tailSeconds", 0.4))
    lufs = float(settings.get("lufs", -14.5))
    tempo = float(settings.get("speechTempo", 1.0))
    engine = args.engine or str(settings.get("engine", "auto"))
    gemini_model = str(settings.get("geminiModel", T.DEFAULT_GEMINI_MODEL))
    gemini_voice = str(settings.get("geminiVoice", T.DEFAULT_GEMINI_VOICE))
    gemini_style = str(settings.get("geminiStyle", T.DEFAULT_GEMINI_STYLE))
    edge_voice = str(settings.get("edgeVoice", T.DEFAULT_EDGE_VOICE))
    edge_rate = str(settings.get("rate", "+4%"))
    bed_style = str(settings.get("bedStyle", "calm"))

    out = PIPE / "out" / channel / episode / "audio-v2"
    out.mkdir(parents=True, exist_ok=True)

    t = 0.0
    timings, segs, cues = [], [], []
    for i, line in enumerate(script["lines"]):
        wav, provider = T.synthesize_line(
            text=line["text"],
            cache_dir=out,
            engine=engine,
            gemini_voice=gemini_voice,
            gemini_style=gemini_style,
            gemini_model=gemini_model,
            edge_voice=edge_voice,
            edge_rate=edge_rate,
        )
        tw = out / f"tempo-{i}.wav"
        ffmpeg("-i", str(wav), "-af", f"atempo={tempo:.3f}", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(tw))
        speech = T.probe_duration(tw)
        slot = math.ceil((lead + speech + breath) * fps) / fps
        seg = out / f"segment-{i}.wav"
        ffmpeg(
            "-i", str(tw),
            "-af", f"adelay={lead_ms}|{lead_ms},apad",
            "-t", f"{slot:.3f}",
            "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(seg),
        )
        segs.append(f"file 'segment-{i}.wav'")
        timings.append(
            {
                "line": i + 1,
                "beat": line.get("beat", f"line-{i + 1}"),
                "start": round(t, 3),
                "end": round(t + slot, 3),
                "speechSeconds": round(speech, 3),
                "slotSeconds": round(slot, 3),
                "provider": provider,
                "text": line["text"],
            }
        )
        cues.append({"time": round(t, 3), "type": line.get("cue", "measure")})
        for c in line.get("inner", []):
            cues.append({"time": round(t + lead + c["at"] * speech, 3), "type": c["type"]})
        print(json.dumps(timings[-1], ensure_ascii=False), flush=True)
        t += slot

    duration = math.ceil((t + tail) * fps) / fps
    (out / "concat.txt").write_text("\n".join(segs), encoding="utf-8")
    narration = out / "narration.wav"
    ffmpeg(
        "-f", "concat", "-safe", "0", "-i", str(out / "concat.txt"),
        "-af", f"apad,loudnorm=I={lufs:.1f}:TP=-1.5:LRA=7",
        "-t", f"{duration:.3f}", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(narration),
    )
    accents = out / "accents.wav"
    T.write_accents_wav(accents, duration, cues, bed_style=bed_style)
    fade = max(0.0, duration - 0.08)
    mix = out / "mix.wav"
    ffmpeg(
        "-i", str(narration), "-i", str(accents), "-filter_complex",
        f"[0:a][1:a]amix=inputs=2:normalize=0,loudnorm=I={lufs:.1f}:TP=-1.5:LRA=7,alimiter=limit=0.88:level=0,afade=t=out:st={fade:.3f}:d={max(0.05, duration - fade):.3f}",
        "-ar", "48000", "-t", f"{duration:.3f}", "-c:a", "pcm_s16le", str(mix),
    )

    preview_mp3 = out / "voice.mp3"
    if not args.no_mp3:
        ffmpeg("-i", str(mix), "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k", str(preview_mp3))

    words = sum(len(l["text"].split()) for l in script["lines"])
    (out / "voice-check.json").write_text(
        json.dumps(
            {
                "channel": channel,
                "episode": episode,
                "duration": duration,
                "words": words,
                "wordsPerSecond": round(words / duration, 2) if duration > 0 else 0,
                "lines": timings,
                "cues": cues,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print(
        json.dumps(
            {
                "mix": str(mix),
                "previewMp3": str(preview_mp3) if not args.no_mp3 else None,
                "duration": duration,
                "words": words,
                "wordsPerSecond": round(words / duration, 2) if duration > 0 else 0,
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
