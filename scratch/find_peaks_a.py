import wave
import numpy as np

with wave.open('scratch/tora_full.wav', 'rb') as wf:
    sr = wf.getframerate()
    audio = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32)

# Check Letter A (0 to 10s)
a_chunk = audio[0 : int(10.0 * sr)]

# Find the three /ae/ peaks in the first 5 seconds
window = int(0.05 * sr)
energy = [np.mean(np.abs(a_chunk[i:i+window])) for i in range(0, len(a_chunk) - window, window)]

for i, e in enumerate(energy[:100]): # first 5 seconds
    t = i * 0.05
    if e > 1200:
        print(f"Time {t:4.2f}s: Peak energy = {e:.0f}")

