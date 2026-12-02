import re

with open('scratch/tora_sub.en.vtt', 'r', encoding='utf-8') as f:
    text = f.read()

# Parse cue blocks
cues = re.findall(r'(\d\d:\d\d:\d\d\.\d\d\d)\s*-->\s*(\d\d:\d\d:\d\d\.\d\d\d).*?\n(.*?)(?=\n\n|\Z)', text, re.DOTALL)
print(f"Found {len(cues)} cues:")
for start, end, content in cues:
    lines = " ".join([l.strip() for l in content.split('\n') if l.strip()])
    print(f"{start} -> {end} | {lines}")

