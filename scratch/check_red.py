import os
from PIL import Image
import numpy as np

for f in sorted(os.listdir('scratch/frames')):
    if f.endswith('.jpg'):
        img = Image.open(f"scratch/frames/{f}")
        # Crop the letter area (left half, top half)
        crop = img.crop((40, 20, 240, 160))
        arr = np.array(crop)
        # Check red pixel ratio (the letters A, B, C are bright red in the video!)
        red_mask = (arr[:, :, 0] > 180) & (arr[:, :, 1] < 100) & (arr[:, :, 2] < 100)
        red_count = np.sum(red_mask)
        print(f"{f}: red pixels = {red_count}")

