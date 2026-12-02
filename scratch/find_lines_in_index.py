with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

lines = text.splitlines()
targets = ['dashboard-super-admin', 'dashboard-district-admin', 'dashboard-block-admin', 'dashboard-teacher', 'id="loginModal"']
for t in targets:
    for i, l in enumerate(lines):
        if t in l:
            print(f'{t} -> Line {i+1}')
            break
