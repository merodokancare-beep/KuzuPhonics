import re

with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

dashboards = re.findall(r'id="(dashboard-[^"]+)"', text)
print("Dashboards found in index.html:", dashboards)

# Check login modal role buttons
quick_logins = re.findall(r'quickLogin\([^\)]+\)', text)
print("Quick logins found:", quick_logins)
