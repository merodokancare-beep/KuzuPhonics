import re

with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Find login modal
start = text.find('id="loginModal"')
if start != -1:
    print(text[start:start+1800])
else:
    print("loginModal not found")
