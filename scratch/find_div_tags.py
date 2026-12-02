import re

with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

for m in re.finditer(r'<div id="(districtBlocksList|blockSchoolsList)"[^>]*>', text):
    start = m.start()
    line = text[:start].count('\n') + 1
    print(f"{m.group(1)} tag at line {line}:")
    print(text[start:start+120])
    print('---')
