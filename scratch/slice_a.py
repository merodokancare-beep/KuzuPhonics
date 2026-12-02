import wave
import numpy as np

with wave.open('scratch/tora_full.wav', 'rb') as wf:
    sr = wf.getframerate()
    nframes = wf.getnframes()
    data = np.frombuffer(wf.readframes(nframes), dtype=np.int16)

# Slice 0.0s to 8.5s for letter A
start_sample = int(0.0 * sr)
end_sample = int(9.0 * sr)
a_audio = data[start_sample:end_sample]

with wave.open('scratch/tora_a.wav', 'wb') as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(sr)
    wf.writeframes(a_audio.tobytes())

print(f"Saved scratch/tora_a.wav ({len(a_audio) / sr:.2f}s)")

