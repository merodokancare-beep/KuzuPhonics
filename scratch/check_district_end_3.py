with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

p = text.find('async loadDistrictAdminDashboard')
p_end = text.find('async loadSuperAdminDashboard')
print(text[p+1700:p_end+200])
