import wave
import numpy as np

with wave.open('scratch/tora_full.wav', 'rb') as wf:
    sr = wf.getframerate()
    audio = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16)

# Slice 1.2s to 9.5s: has /ae/ /ae/ /ae/ ... apple!
s_start = int(1.2 * sr)
s_end = int(9.6 * sr)
a_clip = audio[s_start:s_end].copy()

# Normalize
peak = np.max(np.abs(a_clip))
a_clip = (a_clip.astype(np.float32) * (28000.0 / peak)).astype(np.int16)

with wave.open('scratch/tora_a_final.wav', 'wb') as out:
    out.setnchannels(1)
    out.setsampwidth(2)
    out.setframerate(sr)
    out.writeframes(a_clip.tobytes())

print(f"Saved scratch/tora_a_final.wav ({len(a_clip)/sr:.2f}s, peak={np.max(np.abs(a_clip))})")

