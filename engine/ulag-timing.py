"""Estimate caption boundaries within each recorded line using local energy dips."""
from pathlib import Path
import json, wave, unicodedata
import numpy as np

base = Path(__file__).resolve().parents[1]
for ep in ('ep29-bus-rebuild', 'ep30-guardrail-rebuild'):
    folder = base/'out'/'ulagamarivom'/ep/'audio-v2'
    timing = json.loads((folder/'voice-check.json').read_text(encoding='utf8'))
    for i, line in enumerate(timing['lines']):
        with wave.open(str(folder/f'tempo-{i}.wav')) as f:
            raw = np.frombuffer(f.readframes(f.getnframes()), dtype='<i2').astype(float)
            step = f.getframerate() // 100
        energy = np.sqrt(np.mean(raw[:len(raw)//step*step].reshape(-1,step)**2,axis=1))
        energy = np.clip(energy/max(1,np.percentile(energy,80)),0,1)
        progress = np.cumsum(energy*.65+.35)
        words = line['text'].split()
        weights = [1.7+sum(unicodedata.category(c).startswith('L') for c in w)+
                   (1 if w[-1] in '.,?!…' else 0) for w in words]
        starts = [0]
        for target in np.cumsum(weights)[:-1]/sum(weights):
            ideal = np.searchsorted(progress,target*progress[-1])
            candidates = np.arange(max(starts[-1]+7,ideal-13),min(ideal+14,len(energy)))
            if not len(candidates):
                starts.append(starts[-1]+7)
                continue
            costs = energy[candidates]+((candidates-ideal)/13)**2
            starts.append(int(candidates[costs.argmin()]))
        line['starts'] = [round(s*.01+.035,3) for s in starts]
        assert line['starts'][-1]<line['speechSeconds']
    print(ep,timing['duration'],set(l['provider'] for l in timing['lines']))
    (base/'episodes'/'ulagamarivom'/ep/'timing.json').write_text(
        json.dumps(timing,ensure_ascii=False,indent=2),encoding='utf8')
