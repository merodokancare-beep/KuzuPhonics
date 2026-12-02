with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. District
p1 = text.find('async loadDistrictAdminDashboard')
if p1 != -1:
    print("loadDistrictAdminDashboard snippet:")
    print(text[p1:p1+800])
    print('---')

# 2. Super
p2 = text.find('async loadSuperAdminDashboard')
if p2 != -1:
    print("loadSuperAdminDashboard snippet:")
    print(text[p2+700:p2+1500])
    print('---')

# 3. Teacher tasks
p3 = text.find('async renderTeacherTasks()')
if p3 != -1:
    print("renderTeacherTasks snippet:")
    print(text[p3:p3+600])
    print('---')
