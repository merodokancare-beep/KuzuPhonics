with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

start = text.find('id="loginModal"')
if start != -1:
    print(text[start+1600:start+3600])
