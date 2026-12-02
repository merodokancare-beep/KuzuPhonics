import wave
import numpy as np

for name in ['s', 'a', 't', 'p', 'm', 'y']:
    p = f"mobile-app/assets/phonemes/{name}.wav"
    with wave.open(p, 'rb') as w:
        frames = w.readframes(w.getnframes())
        samples = np.frombuffer(frames, dtype=np.int16)
        print(f"{name:2s}: len={len(samples)}, max={np.max(samples)}, min={np.min(samples)}, mean={np.mean(samples):.1f}, std={np.std(samples):.1f}")

