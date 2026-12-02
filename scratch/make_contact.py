import os
from PIL import Image

# Save side-by-side or contact sheet of frames
frames_to_check = ['time_0.5s.jpg', 'time_2.0s.jpg', 'time_3.5s.jpg', 'time_5.0s.jpg', 'time_6.5s.jpg', 'time_8.0s.jpg']
images = [Image.open(os.path.join('scratch/frames_a', f)) for f in frames_to_check]

w, h = images[0].size
contact = Image.new('RGB', (w * 2, h * 3))
for i, img in enumerate(images):
    r = i // 2
    c = i % 2
    contact.paste(img, (c * w, r * h))

contact.save('scratch/contact_a.jpg')
print("Saved scratch/contact_a.jpg")

