import av
from PIL import Image
import os

container = av.open('scratch/tora_chant.mp4')
v_stream = container.streams.video[0]
print(f"Video stream: {v_stream.width}x{v_stream.height}, fps={float(v_stream.average_rate)}, frames={v_stream.frames}")

# Sample 1 frame every 4 seconds to inspect what's at what timestamp
os.makedirs("scratch/frames", exist_ok=True)
count = 0
for packet in container.demux(v_stream):
    for frame in packet.decode():
        time_sec = float(frame.pts * v_stream.time_base)
        if time_sec >= count * 5.0 and count < 55:
            img = frame.to_image()
            img.save(f"scratch/frames/frame_{count:02d}_{int(time_sec)}s.jpg")
            count += 1
            if count >= 55:
                break
    if count >= 55:
        break

print(f"Saved {count} sample frames to scratch/frames/")

