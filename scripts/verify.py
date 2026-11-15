#!/usr/bin/env python3
"""verify.py — verify a finished Editorial Essay Collage mp4 before reporting.
Checks: ffprobe duration/resolution/fps; loudness (~-16 LUFS); voiceover
present by cross-correlation vs the VO file (target corr > 0.3); rendered key
frames vs the approved storyboard panels (mean abs diff).

Usage:
  python3 scripts/verify.py --final final.mp4 --vo vo-final.mp3 \\
      --duration 60 --panels storyboard \\
      --keys 3.53:1,22.39:3,41.59:5,50.06:6 \\
      --xcorr 1.0:beat1,33.0:beat5

  --final     the delivered mp4 (required)
  --vo        the voiceover mp3 the piece was built against (required)
  --duration  expected duration in seconds (default: 60)
  --panels    storyboard dir holding panel-N.png (default: storyboard;
              skip the key-frame check with --panels "")
  --keys      comma list of t:panel — frame at time t must match panel-N
              (default: the hawala demo's four key times)
  --xcorr     comma list of t:label — VO correlation windows (default:
              1.0:beat1,33.0:beat5)
  --loudness  target integrated loudness in LUFS (default: -16)
"""
import argparse
import json
import re
import subprocess
import sys

import numpy as np


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def ffprobe(path):
    r = run(["ffprobe", "-v", "error", "-show_entries",
             "format=duration,size",
             "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,channels,sample_rate",
             "-of", "json", path])
    return json.loads(r.stdout)


def extract_audio_mono(path, t0, dur, sr=22050):
    """Decode a window of audio to float mono samples via ffmpeg raw output.
    Input-side -ss: output-side -ss seeks to the wrong position in this
    environment, so it is never used for measurements."""
    cmd = ["ffmpeg", "-v", "error", "-ss", str(t0), "-i", path,
           "-t", str(dur), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg audio extract failed for {path}: {r.stderr[:400]}")
    return np.frombuffer(r.stdout, dtype=np.float32)


def xcorr(a, b):
    """Max normalized cross-correlation of a against b (same length), over lags -0.5..+0.5s."""
    a = a - a.mean()
    b = b - b.mean()
    n = min(len(a), len(b))
    a, b = a[:n], b[:n]
    na, nb = np.linalg.norm(a), np.linalg.norm(b)
    if na == 0 or nb == 0:
        return 0.0, 0
    c = np.correlate(a, b, mode="full") / (na * nb)
    mid = len(c) // 2
    half = 11025
    seg = c[mid - half:mid + half + 1]
    k = int(np.argmax(seg))
    return float(seg[k]), k - half


def frame_png_bytes(path, t):
    """Extract one frame (input-side -ss) as PNG bytes."""
    cmd = ["ffmpeg", "-v", "error", "-ss", str(t), "-i", path,
           "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(f"frame extract failed {path}@{t}: {r.stderr[:400]}")
    return r.stdout


def png_to_gray_arr(png_bytes, w=320, h=180):
    """Decode PNG to a downscaled float grayscale array (via ffmpeg rawvideo)."""
    cmd = ["ffmpeg", "-v", "error", "-i", "pipe:0", "-vf", f"scale={w}:{h}",
           "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    r = subprocess.run(cmd, input=png_bytes, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(f"png decode failed: {r.stderr[:400]}")
    return np.frombuffer(r.stdout, dtype=np.uint8).reshape(h, w).astype(np.float32)


def parse_pairs(s):
    out = []
    for part in s.split(","):
        part = part.strip()
        if not part:
            continue
        t, label = part.split(":")
        out.append((float(t), label))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--final", required=True)
    ap.add_argument("--vo", required=True)
    ap.add_argument("--duration", type=float, default=60.0)
    ap.add_argument("--panels", default="storyboard")
    ap.add_argument("--keys", default="3.53:1,22.39:3,41.59:5,50.06:6")
    ap.add_argument("--xcorr", default="1.0:beat1,33.0:beat5")
    ap.add_argument("--loudness", type=float, default=-16.0)
    args = ap.parse_args()

    ok = True

    # --- 1. container / streams ---
    info = ffprobe(args.final)
    dur = float(info["format"]["duration"])
    v = [s for s in info["streams"] if s["codec_type"] == "video"][0]
    a = [s for s in info["streams"] if s["codec_type"] == "audio"][0]
    print(f"duration={dur:.3f}s size={int(info['format']['size'])} bytes")
    print(f"video: {v['codec_name']} {v['width']}x{v['height']} fps={v['r_frame_rate']} "
          f"audio: {a['codec_name']} ch={a['channels']} sr={a['sample_rate']}")
    if abs(dur - args.duration) > 0.15:
        print(f"FAIL: duration not ~{args.duration}s"); ok = False
    if (v["width"], v["height"]) != (1280, 720):
        print("FAIL: not 1280x720"); ok = False
    if v["r_frame_rate"] != "30/1":
        print("FAIL: fps not 30"); ok = False

    # --- 2. loudness (measure mode) ---
    r = run(["ffmpeg", "-i", args.final, "-af",
             f"loudnorm=I={args.loudness}:TP=-1.5:LRA=11:print_format=json",
             "-f", "null", "-"])
    m = re.search(r'\{\s*"input_i".*?\n\}', r.stderr, re.S)
    if not m:
        print("FAIL: no loudnorm JSON in output"); ok = False
    else:
        meas = json.loads(m.group(0))
        print(f"loudness: input_i={meas.get('input_i')} LUFS input_tp={meas.get('input_tp')} "
              f"input_lra={meas.get('input_lra')} target_offset={meas.get('target_offset')}")
        if meas.get("input_i") is not None and abs(float(meas["input_i"]) - args.loudness) > 1.5:
            print(f"WARN: loudness off target by >1.5 LU")

    # --- 3. VO cross-correlation (windows where the VO is speaking) ---
    # volumedetect alone is misleading — correlation against the known VO is
    # the check that the narration actually survived the mix.
    for (t0, label) in parse_pairs(args.xcorr):
        ref = extract_audio_mono(args.vo, t0, 2.0)
        got = extract_audio_mono(args.final, t0, 2.0)
        c, lag = xcorr(got, ref)
        print(f"VO xcorr {label} t={t0}s: corr={c:.3f} lag={lag} samples ({lag / 22050 * 1000:.0f} ms)")
        if c < 0.3:
            print(f"FAIL: VO correlation < 0.3 in {label}"); ok = False

    # --- 4. key frames vs approved storyboard panels ---
    if args.panels:
        for (t, panel) in parse_pairs(args.keys):
            got = png_to_gray_arr(frame_png_bytes(args.final, t))
            ref_path = f"{args.panels}/panel-{panel}.png"
            with open(ref_path, "rb") as f:
                ref = png_to_gray_arr(f.read())
            mad = float(np.mean(np.abs(got - ref)))
            print(f"key frame t={t}s vs panel-{panel}.png: mean abs diff={mad:.2f} (of 255)")
            if mad > 5:
                print(f"FAIL: key frame t={t} differs from approved panel {panel}"); ok = False

    print("VERIFY " + ("PASS" if ok else "FAIL"))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
