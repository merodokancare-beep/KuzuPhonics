import wave
import numpy as np
import os

with wave.open('scratch/tora_full.wav', 'rb') as wf:
    sr = wf.getframerate()
    full_audio = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16)

letters = "abcdefghijklmnopqrstuvwxyz"
out_dir = r"d:\Bhawani Works\Project All\Mobile APP Development\mobile-app\assets\phonemes"
os.makedirs(out_dir, exist_ok=True)

# For each letter i in 0..25:
# Block is i*10.0 to (i+1)*10.0
# The pure 3 sounds are at approx 1.0s to 5.2s
# The full clip is from 1.0s to 9.6s
for i, char in enumerate(letters):
    block_start = i * 10.0
    # Let's extract from 1.0s to 9.5s (includes /ae/ /ae/ /ae/ AND the word chant)
    start_samp = int((block_start + 1.0) * sr)
    end_samp = int((block_start + 9.5) * sr)
    clip = full_audio[start_samp:end_samp].copy()
    
    # Normalize peak to 28000
    peak = np.max(np.abs(clip))
    if peak > 0:
        clip = (clip.astype(np.float32) * (28000.0 / peak)).astype(np.int16)
        
    out_path = os.path.join(out_dir, f"{char}.wav")
    with wave.open(out_path, 'wb') as out_wf:
        out_wf.setnchannels(1)
        out_wf.setsampwidth(2)
        out_wf.setframerate(sr)
        out_wf.writeframes(clip.tobytes())
        
    # Also save ck as copy of c or k
    if char == 'c':
        ck_path = os.path.join(out_dir, "ck.wav")
        with wave.open(ck_path, 'wb') as out_wf:
            out_wf.setnchannels(1)
            out_wf.setsampwidth(2)
            out_wf.setframerate(sr)
            out_wf.writeframes(clip.tobytes())
            
    # Also save qu as copy of q
    if char == 'q':
        qu_path = os.path.join(out_dir, "qu.wav")
        with wave.open(qu_path, 'wb') as out_wf:
            out_wf.setnchannels(1)
            out_wf.setsampwidth(2)
            out_wf.setframerate(sr)
            out_wf.writeframes(clip.tobytes())
            
    print(f"Extracted {char}.wav from {block_start+1.0:.1f}s to {block_start+9.5:.1f}s (duration: {len(clip)/sr:.2f}s)")

print("\nSuccessfully extracted all 26 core alphabet sounds directly from Tora the Teacher video!")

