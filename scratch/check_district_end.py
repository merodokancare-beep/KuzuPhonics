with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

p = text.find('async loadDistrictAdminDashboard')
print(text[p+700:p+1700])
