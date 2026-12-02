import os
import av
from PIL import Image

container = av.open('scratch/tora_chant.mp4')
v_stream = container.streams.video[0]

letters = "abcdefghijklmnopqrstuvwxyz"
os.makedirs("scratch/letters_verify", exist_ok=True)

letter_idx = 0
target_time = 5.0 # middle of letter A

for packet in container.demux(v_stream):
    for frame in packet.decode():
        time_sec = float(frame.pts * v_stream.time_base)
        if time_sec >= target_time and letter_idx < len(letters):
            img = frame.to_image()
            char = letters[letter_idx]
            img.save(f"scratch/letters_verify/{letter_idx:02d}_{char}_{time_sec:.1f}s.jpg")
            letter_idx += 1
            target_time = letter_idx * 10.0 + 5.0
            if letter_idx >= len(letters):
                break
    if letter_idx >= len(letters):
        break

print(f"Saved {letter_idx} verification frames for all letters A-Z!")

