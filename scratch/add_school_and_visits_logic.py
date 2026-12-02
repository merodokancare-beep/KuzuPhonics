with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

# Methods to add to App object
new_methods = """
  // ============================================================================
  // SCHOOL USER / SCHOOL HEAD DASHBOARD LOGIC (IV.a, IV.b)
  // ============================================================================
  async loadSchoolAdminDashboard() {
    const user = this.currentUser;
    if (!user) return;

    try {
      const profileRes = await ApiService.getMySchoolProfile();
      if (profileRes.success) {
        const school = profileRes.school || {};
        const teachers = profileRes.teachers || [];
        const visits = profileRes.recentVisits || [];
        const nominations = profileRes.nominations || [];

        // Update Module Cart Stats
        const tCountPill = document.getElementById('schoolCartTeachersCountPill');
        const tCountStat = document.getElementById('schoolCartTeachersStat');
        if (tCountPill) tCountPill.textContent = `${teachers.length} Active`;
        if (tCountStat) tCountStat.textContent = `${teachers.length} Teachers in Roster`;

        const vCountPill = document.getElementById('schoolCartVisitsCountPill');
        const vCountStat = document.getElementById('schoolCartVisitsStat');
        if (vCountPill) vCountPill.textContent = `${visits.length} Logged`;
        if (vCountStat) vCountStat.textContent = `${visits.length} Inspections Recorded`;

        // Render Teachers Roster in School
        const tContainer = document.getElementById('schoolTeachersListContainer');
        if (tContainer) {
          if (teachers.length === 0) {
            tContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:10px 0;">No teachers registered under this school yet.</div>';
          } else {
            tContainer.innerHTML = `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:10px;">
                ${teachers.map(t => `
                  <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:12px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                      <strong style="color:#F8FAFC; font-size:13px;">👩‍🏫 ${t.name}</strong>
                      <span class="grade-badge" style="background:#2563EB; font-size:10px;">Class ${t.assigned_grade}</span>
                    </div>
                    <div style="font-size:11px; color:#94A3B8; margin-top:4px;">Phone: ${t.phone} • Code: <code>${t.employee_code || 'N/A'}</code></div>
                    <div style="margin-top:6px;">
                      <span class="task-status-pill status-verified" style="font-size:9.5px;">✅ Verified Teacher</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            `;
          }
        }

        // Render Block Officer Visits to this school
        const vContainer = document.getElementById('schoolVisitsListContainer');
        if (vContainer) {
          if (visits.length === 0) {
            vContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:10px 0;">No inspection visits recorded by Block Admin yet.</div>';
          } else {
            vContainer.innerHTML = visits.map(v => `
              <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:14px; margin-bottom:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <div>
                    <strong style="color:#6EE7B7; font-size:13px;">🏫 ${v.block_admin_name || 'Block Coordinator'}</strong>
                    <span style="font-size:11px; color:#94A3B8; margin-left:8px;">Visited on: ${v.visit_date}</span>
                  </div>
                  <span class="task-status-pill ${v.monthly_activity_status === 'COMPLETED' ? 'status-verified' : 'status-assigned'}">
                    ${v.monthly_activity_status === 'COMPLETED' ? '✅ Monthly Activity Completed' : '⏳ In Progress'}
                  </span>
                </div>
                <p style="font-size:12px; color:#E2E8F0; margin:8px 0; line-height:1.45;">
                  <strong>Findings & Experience:</strong> "${v.findings_experience}"
                </p>
                ${v.photos && v.photos.length ? `
                  <div style="display:flex; gap:8px; margin-top:8px;">
                    ${v.photos.map(p => `<img src="${p}" alt="Visit photo" style="width:72px; height:50px; object-fit:cover; border-radius:6px; border:1px solid rgba(255,255,255,0.2);">`).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('');
          }
        }
      }
    } catch (err) {
      console.error('[School Dashboard Error]', err);
    }
  },

  async submitSchoolTeacherNominations() {
    const lkgName = document.getElementById('nomTeacherLkgName')?.value?.trim();
    const lkgPhone = document.getElementById('nomTeacherLkgPhone')?.value?.trim();
    const lkgCode = document.getElementById('nomTeacherLkgCode')?.value?.trim();

    const ukgName = document.getElementById('nomTeacherUkgName')?.value?.trim();
    const ukgPhone = document.getElementById('nomTeacherUkgPhone')?.value?.trim();
    const ukgCode = document.getElementById('nomTeacherUkgCode')?.value?.trim();

    const c1Name = document.getElementById('nomTeacherClass1Name')?.value?.trim();
    const c1Phone = document.getElementById('nomTeacherClass1Phone')?.value?.trim();
    const c1Code = document.getElementById('nomTeacherClass1Code')?.value?.trim();

    if (!lkgName || !ukgName) {
      alert('Please enter at least LKG and UKG nominated teachers.');
      return;
    }

    const nominations = [
      { standard: 'LKG', teacher_name: lkgName, phone: lkgPhone, employee_code: lkgCode, notes: 'Selected for LKG training' },
      { standard: 'UKG', teacher_name: ukgName, phone: ukgPhone, employee_code: ukgCode, notes: 'Selected for UKG training' }
    ];
    if (c1Name) {
      nominations.push({ standard: 'Class I', teacher_name: c1Name, phone: c1Phone, employee_code: c1Code, notes: 'Selected for Class I transition' });
    }

    const res = await ApiService.submitSchoolNominations({ nominations });
    if (res.success) {
      this.showToast('✅ Deputations submitted! Super Admin notified of nominated teachers.');
      await this.loadSchoolAdminDashboard();
    } else {
      alert(res.message || 'Submission failed.');
    }
  },

  // ============================================================================
  // BLOCK ADMIN PERIODICAL VISITS LOGIC (III.a, III.b, III.c)
  // ============================================================================
  toggleBlockVisitForm() {
    const el = document.getElementById('blockVisitFormCollapse');
    if (el) {
      el.style.display = el.style.display === 'none' ? 'block' : 'none';
      if (el.style.display === 'block') {
        const dateInput = document.getElementById('visitFormDate');
        if (dateInput && !dateInput.value) {
          dateInput.value = new Date().toISOString().split('T')[0];
        }
      }
    }
  },

  selectedVisitPhotos: [],

  handleVisitPhotosSelect(event) {
    const files = Array.from(event.target.files || []).slice(0, 2);
    const previewContainer = document.getElementById('visitPhotoPreviews');
    this.selectedVisitPhotos = [];

    if (previewContainer) previewContainer.innerHTML = '';

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target.result;
        this.selectedVisitPhotos.push(url);
        if (previewContainer) {
          const img = document.createElement('img');
          img.src = url;
          img.style.width = '48px';
          img.style.height = '48px';
          img.style.objectFit = 'cover';
          img.style.borderRadius = '6px';
          img.style.border = '1px solid #10B981';
          previewContainer.appendChild(img);
        }
      };
      reader.readAsDataURL(file);
    });
  },

  async submitBlockSchoolVisit() {
    const schoolId = document.getElementById('visitFormSchoolSelect')?.value;
    const visitDate = document.getElementById('visitFormDate')?.value;
    const status = document.getElementById('visitFormActivityStatus')?.value;
    const experience = document.getElementById('visitFormExperience')?.value?.trim();

    if (!schoolId) {
      alert('Please select the school you visited.');
      return;
    }
    if (!experience) {
      alert('Please write your findings and experience upon visiting the school.');
      return;
    }

    const photos = this.selectedVisitPhotos.length ? this.selectedVisitPhotos : ['assets/kids_hero_illustration.jpg'];

    const res = await ApiService.submitSchoolVisit({
      school_id: schoolId,
      visit_date: visitDate || new Date().toISOString().split('T')[0],
      monthly_activity_status: status || 'COMPLETED',
      findings_experience: experience,
      photos
    });

    if (res.success) {
      this.showToast('✅ School visit logged and findings shared with Super Admin & District Directorate!');
      this.toggleBlockVisitForm();
      this.selectedVisitPhotos = [];
      const prev = document.getElementById('visitPhotoPreviews');
      if (prev) prev.innerHTML = '';
      const exp = document.getElementById('visitFormExperience');
      if (exp) exp.value = '';
      await this.loadBlockAdminDashboard();
    } else {
      alert(res.message || 'Logging visit failed.');
    }
  },
"""

# Insert new_methods right before loadBlockAdminDashboard
target_point = 'async loadBlockAdminDashboard() {'
if target_point in text:
    text = text.replace(target_point, new_methods + '\n  ' + target_point)
    print("Added new methods to App")
else:
    print("target_point NOT found")

with open('mobile-app/js/app.js', 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved app.js new methods")
