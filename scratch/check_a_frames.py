import av
from PIL import Image
import os

container = av.open('scratch/tora_chant.mp4')
v_stream = container.streams.video[0]

os.makedirs("scratch/frames_a", exist_ok=True)
count = 0
time_sec = 0.0
for packet in container.demux(v_stream):
    for frame in packet.decode():
        time_sec = float(frame.pts * v_stream.time_base)
        if time_sec > 12.0:
            break
        # Save every 0.5s for the first 12s
        if time_sec >= count * 0.5:
            img = frame.to_image()
            img.save(f"scratch/frames_a/time_{time_sec:.1f}s.jpg")
            count += 1
    if time_sec > 12.0:
        break

print(f"Saved {count} frames for A")
