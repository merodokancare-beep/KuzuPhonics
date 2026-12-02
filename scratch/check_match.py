import os
from PIL import Image
import numpy as np

for f in sorted(os.listdir('scratch/frames_a')):
    if f.endswith('.jpg'):
        img = Image.open(f"scratch/frames_a/{f}")
        arr = np.array(img)
        # The user's screenshot has white background on the left and Tora on the right
        # Check mean brightness of the left half:
        left_mean = np.mean(arr[:, :320, :])
        print(f"{f}: left mean brightness = {left_mean:.1f}")

