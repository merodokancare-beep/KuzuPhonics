import av
from PIL import Image
import numpy as np

container = av.open('scratch/tora_chant.mp4')
v_stream = container.streams.video[0]

# Sample every 1.0 second throughout the whole video (262 seconds)
frames_data = []
pts_step = int(1.0 / float(v_stream.time_base))
count = 0
last_sec = -1

for packet in container.demux(v_stream):
    for frame in packet.decode():
        time_sec = float(frame.pts * v_stream.time_base)
        sec_int = int(time_sec)
        if sec_int > last_sec:
            last_sec = sec_int
            # Analyze frame
            img = frame.to_image()
            # Crop where the big letter is (x: 50..250, y: 30..150)
            crop = np.array(img.crop((50, 30, 250, 150)))
            # check variation from white background
            diff_from_white = np.mean(255 - crop)
            frames_data.append((sec_int, diff_from_white))

print(f"Sampled {len(frames_data)} seconds of video")

