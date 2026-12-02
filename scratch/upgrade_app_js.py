with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Update dispatcher in renderUserDashboard
target_dispatcher = """      document.getElementById('dashboard-block-admin')?.classList.add('active');
      await this.loadBlockAdminDashboard();
    } else {
      // TEACHER (Prominent Role)"""

replacement_dispatcher = """      document.getElementById('dashboard-block-admin')?.classList.add('active');
      await this.loadBlockAdminDashboard();
    } else if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') {
      this.activeDashboard = 'school';
      const schoolName = user.school?.name || 'Government Primary School Deorali';
      const udise = user.school?.udise_code || '11010100101';
      const blockName = user.block?.name || 'Gangtok Block';
      const distName = user.district?.name || 'Gangtok District';

      if (headerSub) headerSub.textContent = `${schoolName} • Headmaster Console`;
      if (gradeBadge) gradeBadge.style.display = 'none';
      if (notifBtn) notifBtn.style.display = 'inline-flex';
      if (adminScopeBadge) {
        adminScopeBadge.style.display = 'inline-block';
        adminScopeBadge.textContent = `🏫 ${schoolName.slice(0, 14)}...`;
      }

      const sHead = document.getElementById('schoolUserPersonName');
      const sDet = document.getElementById('schoolUserSchoolDetails');
      const sInst = document.getElementById('schoolUserInstVal');
      const sBlk = document.getElementById('schoolUserBlockVal');
      const sDst = document.getElementById('schoolUserDistVal');

      if (sHead) sHead.textContent = user.full_name || 'School Headmaster';
      if (sDet) sDet.textContent = `${schoolName} (UDISE: ${udise}) • ${blockName}, ${distName}`;
      if (sInst) sInst.textContent = `${schoolName} (${udise})`;
      if (sBlk) sBlk.textContent = blockName;
      if (sDst) sDst.textContent = distName;

      document.getElementById('dashboard-school-admin')?.classList.add('active');
      await this.loadSchoolAdminDashboard();
    } else {
      // TEACHER (Prominent Role)"""

if target_dispatcher in text:
    text = text.replace(target_dispatcher, replacement_dispatcher)
    print("Dispatcher updated with SCHOOL_USER role")
else:
    print("target_dispatcher NOT found")

with open('mobile-app/js/app.js', 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved app.js dispatcher update")
