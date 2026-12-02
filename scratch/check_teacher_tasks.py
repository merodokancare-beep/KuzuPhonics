with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

p = text.find('async renderTeacherTasks()')
print(text[p+100:p+700])
