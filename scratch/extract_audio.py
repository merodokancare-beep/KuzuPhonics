import av
import wave
import numpy as np

container = av.open('scratch/tora_chant.mp4')
stream = container.streams.audio[0]
print(f"Decoding {stream.format.name} at {stream.rate}Hz, channels={stream.channels}")

frames = []
for frame in container.decode(stream):
    # frame format is fltp: float in range [-1.0, 1.0]
    arr = frame.to_ndarray()
    frames.append(arr)

all_audio = np.concatenate(frames, axis=1) # shape: (2, N)
# Average channels to mono
mono_float = np.mean(all_audio, axis=0) # float32 in [-1.0, 1.0]
peak = np.max(np.abs(mono_float))
print(f"Decoded {len(mono_float)} samples. Peak amplitude: {peak:.4f}")

# Convert to 16-bit PCM
mono_int16 = np.clip(mono_float * 32767.0, -32768, 32767).astype(np.int16)

with wave.open('scratch/tora_full.wav', 'wb') as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(stream.rate)
    wf.writeframes(mono_int16.tobytes())

print(f"Successfully saved scratch/tora_full.wav! Peak: {np.max(np.abs(mono_int16))}")
