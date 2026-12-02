with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

p = text.find('async loadSuperAdminDashboard')
pos_stream = text.find('superAdminStateStream', p)
print(text[pos_stream-100:pos_stream+700])
