"""Join one recording per speaker into a single dialogue, with a start/end time per line.

Each recording holds that speaker's lines in order, separated by pauses of about a second.
Usage: python3 tools/build_audio.py units/<unit> Name=recording.mp3 [Name=recording.mp3 ...]
Writes dialogue.mp3 and times.json in the unit folder. Needs ffmpeg.
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

RATE, GAP, PAUSE, PAD = 44100, 0.9, 0.95, 0.08

def ff(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-y", *map(str, args)], check=True, capture_output=True, text=True).stderr

def split(src, out):
    log = ff("-i", src, "-af", f"silencedetect=noise=-38dB:d={PAUSE}", "-f", "null", "-")
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    level = out / "level.wav"
    ff("-i", src, "-af", "loudnorm=I=-18:TP=-2", "-ar", RATE, "-ac", 1, level)
    clips = []
    for i, (a, b) in enumerate(zip([0.0] + ends, starts + [None])):
        clip = out / f"{i}.wav"
        a = max(0, a - PAD)
        ff("-i", level, "-ss", a, *([] if b is None else ["-to", b + PAD]), clip)
        clips.append(clip)
    return clips

def main():
    unit = Path(sys.argv[1])
    lines = json.loads((unit / "unit.json").read_text())["listen"]["lines"]
    with tempfile.TemporaryDirectory() as tmp:
        clips = {}
        for arg in sys.argv[2:]:
            name, src = arg.split("=", 1)
            out = Path(tmp, name); out.mkdir()
            clips[name] = split(src, out)
            want = sum(l[0] == name for l in lines)
            if len(clips[name]) != want:
                sys.exit(f"{name}: found {len(clips[name])} lines in the recording, the script has {want}")
        gap = Path(tmp, "gap.wav")
        ff("-f", "lavfi", "-i", f"anullsrc=r={RATE}:cl=mono", "-t", GAP, gap)
        times, playlist, t = [], [], 0.0
        for who, *_ in lines:
            clip = clips[who].pop(0)
            size = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clip]))
            times.append([round(t, 2), round(t + size, 2)])
            playlist += [clip, gap]
            t += size + GAP
        (Path(tmp) / "list.txt").write_text("".join(f"file '{p}'\n" for p in playlist[:-1]))
        ff("-f", "concat", "-safe", 0, "-i", Path(tmp, "list.txt"), "-b:a", "96k", unit / "dialogue.mp3")
    (unit / "times.json").write_text(json.dumps(times))
    print(f"{len(times)} lines, {times[-1][1]:.0f} seconds")

main()
