import re

with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

matches = re.findall(r'id="([^"]*verif[^"]*|[^"]*review[^"]*)"', text, re.IGNORECASE)
print("Verification modals/containers:", matches)

# Check how review modal is opened in app.js
with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    app_text = f.read()

funcs = re.findall(r'open\w*Review\w*|open\w*Verif\w*', app_text, re.IGNORECASE)
print("Review functions in app.js:", set(funcs))
