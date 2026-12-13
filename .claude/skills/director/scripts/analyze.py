"""Measure light, colour and shot length of videos (30 fps) or a folder of frames.
usage: python analyze.py video.mp4 ...   |   python analyze.py --frames <dir> <fps>
"""
import json, sys, glob
import cv2, numpy as np


def frame_stats(bgr):
    small = cv2.resize(bgr, (180, 320), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    b, g, r = small[..., 0], small[..., 1], small[..., 2]
    L = 0.2126 * r + 0.7152 * g + 0.0722 * b
    hsv = cv2.cvtColor((small * 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    S = hsv[..., 1] / 255.0
    lo, hi = np.percentile(L, 25), np.percentile(L, 75)
    sh, hl = L <= lo, L >= hi
    return {
        "luma": float(L.mean()), "contrast": float(L.std()),
        "crushed": float((L < 0.06).mean()), "clipped": float((L > 0.96).mean()),
        "sat": float(S.mean()),
        "shadowBlueMinusRed": float((b[sh] - r[sh]).mean()),      # > 0 = cool shadows
        "highlightRedMinusBlue": float((r[hl] - b[hl]).mean()),   # > 0 = warm highlights
        "shadowLuma": float(L[sh].mean()), "highlightLuma": float(L[hl].mean()),
    }, small


def palette(samples, k=8):
    px = np.concatenate([s.reshape(-1, 3) for s in samples])[::7]
    _, lab, cen = cv2.kmeans(px.astype(np.float32), k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5), 3, cv2.KMEANS_PP_CENTERS)
    cnt = np.bincount(lab.ravel(), minlength=k) / len(lab)
    order = np.argsort(-cnt)
    return [("#%02x%02x%02x" % tuple(int(c * 255) for c in cen[i][::-1]), round(float(cnt[i]) * 100)) for i in order]


def summarize(name, frames, fps):
    stats, smalls, prev, cuts = [], [], None, []
    for i, f in enumerate(frames):
        s, small = frame_stats(f)
        stats.append(s)
        if i % max(1, int(fps // 2)) == 0: smalls.append(small)
        h = cv2.calcHist([cv2.cvtColor((small * 255).astype(np.uint8), cv2.COLOR_BGR2HSV)], [0, 1], None, [16, 8], [0, 180, 0, 256]); cv2.normalize(h, h)
        if prev is not None and cv2.compareHist(prev, h, cv2.HISTCMP_CORREL) < 0.55: cuts.append(i / fps)
        prev = h
    keys = stats[0].keys()
    avg = {k: round(float(np.mean([s[k] for s in stats])), 3) for k in keys}
    edges = [0.0] + cuts + [len(frames) / fps]
    shots = np.diff(edges)
    return {"name": name, "seconds": round(len(frames) / fps, 1), **avg,
            "lumaP10": round(float(np.percentile([s["luma"] for s in stats], 10)), 3),
            "lumaP90": round(float(np.percentile([s["luma"] for s in stats], 90)), 3),
            "cuts": len(cuts), "medianShot": round(float(np.median(shots)), 2), "longestShot": round(float(shots.max()), 2),
            "palette": palette(smalls)}


def read_video(path):
    cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS) or 30; out = []
    while True:
        ok, f = cap.read()
        if not ok: break
        out.append(f)
    return out, fps


if __name__ == "__main__":
    res = []
    if sys.argv[1] == "--frames":
        files = sorted(glob.glob(sys.argv[2] + "/*.jpg"))
        res.append(summarize(sys.argv[2], [cv2.imread(f) for f in files], float(sys.argv[3])))
    else:
        for p in sys.argv[1:]:
            fr, fps = read_video(p); res.append(summarize(p, fr, fps))
    print(json.dumps(res, indent=1))
