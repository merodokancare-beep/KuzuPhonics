import os
from PIL import Image
import numpy as np

for f in sorted(os.listdir('scratch/frames_a')):
    if f.endswith('.jpg'):
        img = Image.open(os.path.join('scratch/frames_a', f))
        arr = np.array(img)
        # In the screenshot, /ae/ /ae/ /ae/ is at the bottom left:
        # Box approx y: 220..310, x: 20..320
        crop = arr[220:310, 20:320]
        # Text is black on white background
        black_pixels = np.sum((crop[:, :, 0] < 50) & (crop[:, :, 1] < 50) & (crop[:, :, 2] < 50))
        print(f"{f}: black pixels in IPA box = {black_pixels}")

