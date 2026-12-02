import wave
import numpy as np

with wave.open('scratch/tora_full.wav', 'rb') as wf:
    sr = wf.getframerate()
    data = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16)

# Letter A is from 0 to 10s
# Let's save:
# 1. 0s to 10s (full letter A chant)
# 2. 0s to 5.5s (just the 3 pure sounds: /ae/ /ae/ /ae/)
# 3. 4.5s to 9.5s (apple chant)
def save_wav(name, start_s, end_s):
    start = int(start_s * sr)
    end = int(end_s * sr)
    sub = data[start:end]
    with wave.open(f'scratch/{name}.wav', 'wb') as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(sr)
        out.writeframes(sub.tobytes())
    print(f"Saved scratch/{name}.wav ({len(sub)/sr:.2f}s)")

save_wav("tora_a_full", 0.0, 10.0)
save_wav("tora_a_pure3", 0.0, 5.0)
save_wav("tora_s_full", 180.0, 190.0)
save_wav("tora_s_pure3", 180.0, 185.0)
save_wav("tora_b_full", 10.0, 20.0)
save_wav("tora_b_pure3", 10.0, 15.0)

