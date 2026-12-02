import wave
import numpy as np

with wave.open('scratch/tora_a_full.wav', 'rb') as wf:
    sr = wf.getframerate()
    audio = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32)

# Calculate RMS in 100ms windows
window = int(0.1 * sr)
rms = [np.sqrt(np.mean(audio[i:i+window]**2)) for i in range(0, len(audio) - window, window)]
for sec_idx, val in enumerate(rms):
    time = sec_idx * 0.1
    bars = "#" * int(val / 300)
    if sec_idx % 5 == 0:
        print(f"{time:4.1f}s | {bars}")

