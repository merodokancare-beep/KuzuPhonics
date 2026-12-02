school_admin_section = """
      <!-- ========================================================= -->
      <!-- DASHBOARD: SCHOOL USER / SCHOOL HEAD DASHBOARD            -->
      <!-- ========================================================= -->
      <section id="dashboard-school-admin" class="view-section">

        <!-- CLEAN UNIFIED SCHOOL HEAD IDENTITY & SCOPED ACCESS CARD -->
        <div class="user-access-overview-card theme-school" style="border-left: 4px solid #38BDF8;">
          <div class="user-identity-header">
            <div class="user-identity-left">
              <div class="user-role-avatar-badge school" style="background:rgba(56,189,248,0.2); color:#38BDF8; font-size:22px; width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; border:1px solid rgba(56,189,248,0.4);">🏫</div>
              <div class="user-title-block">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="grade-badge" style="background:#0284C7; font-size:10.5px; padding:2px 9px;">School Head / Principal</span>
                  <span class="access-tag-badge allowed">✓ Institutional Authority</span>
                  <span style="font-size:10.5px; font-weight:800; color:#38BDF8; background:rgba(56,189,248,0.18); padding:2px 8px; border-radius:999px;">SCHOOL LEVEL SCOPE</span>
                </div>
                <h2 id="schoolUserPersonName" style="font-family:'Outfit'; font-size:20px; font-weight:800; color:#F8FAFC; margin-top:4px;">Shri B. K. Gurung (Headmaster)</h2>
                <p id="schoolUserSchoolDetails" style="font-size:12px; color:#BAE6FD; margin-top:2px;">Government Primary School Deorali (UDISE: 11010100101) • Gangtok Block, Gangtok District</p>
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <button onclick="App.openUserAccessModal()" class="task-action-btn-secondary" title="View Full Access & Permissions">
                🔑 My Access & Scope
              </button>
            </div>
          </div>

          <!-- Jurisdictional Details Box -->
          <div class="scoped-jurisdiction-box">
            <div class="jurisdiction-grid">
              <div class="jurisdiction-item">
                <span class="label">School Institution</span>
                <span id="schoolUserInstVal" class="value">GPS Deorali (UDISE: 11010100101)</span>
              </div>
              <div class="jurisdiction-item">
                <span class="label">Assigned Block</span>
                <span id="schoolUserBlockVal" class="value">Gangtok Block</span>
              </div>
              <div class="jurisdiction-item">
                <span class="label">District Directorate</span>
                <span id="schoolUserDistVal" class="value">Gangtok District</span>
              </div>
              <div class="jurisdiction-item">
                <span class="label">Governing Mandate</span>
                <span class="value">DIET Gangtok Phonics Rollout & Training Selection</span>
              </div>
            </div>
          </div>

          <!-- Capabilities Badges -->
          <div class="access-capabilities-strip">
            <span style="font-size:10.5px; color:#94A3B8; font-weight:800;">YOUR ACCESS PERMISSIONS:</span>
            <span class="access-tag-badge allowed">✓ Teacher Training Selection & Deputation</span>
            <span class="access-tag-badge allowed">✓ School Teachers Roster Management</span>
            <span class="access-tag-badge allowed">✓ Phonics Activity Completion Oversight</span>
            <span class="access-tag-badge allowed">✓ View Block Officer Inspection Logs</span>
            <span class="access-tag-badge restricted">🔒 School Boundary (Isolated to your school)</span>
          </div>
        </div>

        <!-- ATTRACTIVE MODULE CARTS GRID FOR SCHOOL HEAD -->
        <div class="module-carts-grid">
          <!-- Cart 1: Training Deputation & Selection -->
          <div class="module-cart cart-cyan" onclick="document.getElementById('schoolTrainingNominationCard')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(56,189,248,0.15); color:#38BDF8;">🎓</div>
                <span class="module-cart-status-pill status-active">REQUISITION OPEN</span>
              </div>
              <div class="module-cart-title">Teacher Training Selection</div>
              <div class="module-cart-desc">Select and depute teachers of each standard (LKG, UKG, Class I) to attend the DIET Gangtok master training center. Super Admin receives your deputations instantly.</div>
            </div>
            <div class="module-cart-footer">
              <span class="module-cart-stat">1 Teacher / Standard</span>
              <button class="module-cart-btn">Select Teachers →</button>
            </div>
          </div>

          <!-- Cart 2: School Teachers Roster -->
          <div class="module-cart cart-emerald" onclick="document.getElementById('schoolTeachersCard')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(16,185,129,0.15); color:#34D399;">👩‍🏫</div>
                <span id="schoolCartTeachersCountPill" class="module-cart-status-pill status-active">Registered</span>
              </div>
              <div class="module-cart-title">School Teachers Roster</div>
              <div class="module-cart-desc">View all teachers registered under your school UDISE code, their assigned standards, employee codes, and DIET training verification badges.</div>
            </div>
            <div class="module-cart-footer">
              <span id="schoolCartTeachersStat" class="module-cart-stat">2 Teachers Enrolled</span>
              <button class="module-cart-btn">View Roster →</button>
            </div>
          </div>

          <!-- Cart 3: Phonics Activity Progress -->
          <div class="module-cart cart-purple" onclick="document.getElementById('schoolProgressCard')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(139,92,246,0.15); color:#C084FC;">📈</div>
                <span class="module-cart-status-pill">July–Nov Syllabus</span>
              </div>
              <div class="module-cart-title">Phonics Activity Progress</div>
              <div class="module-cart-desc">Track completion of weekly 15-minute phonics classroom drills, student observation rubrics, and video submissions across LKG & UKG.</div>
            </div>
            <div class="module-cart-footer">
              <span class="module-cart-stat">9 Curricular Modules</span>
              <button class="module-cart-btn">View Progress →</button>
            </div>
          </div>

          <!-- Cart 4: Block Officer School Visits -->
          <div class="module-cart cart-amber" onclick="document.getElementById('schoolVisitsCard')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(245,158,11,0.15); color:#FBBF24;">📋</div>
                <span id="schoolCartVisitsCountPill" class="module-cart-status-pill status-active">Inspections</span>
              </div>
              <div class="module-cart-title">Block Officer Visits Record</div>
              <div class="module-cart-desc">Review records of periodical visits made by the Block Admin to your school, including monthly activity checks, written observations, and photos.</div>
            </div>
            <div class="module-cart-footer">
              <span id="schoolCartVisitsStat" class="module-cart-stat">Inspections Logged</span>
              <button class="module-cart-btn">View Visits →</button>
            </div>
          </div>
        </div>

        <!-- TRAINING NOMINATION & TEACHER SELECTION CARD (IV.a & IV.b) -->
        <div id="schoolTrainingNominationCard" class="action-center-container" style="margin-bottom:20px; border-left:4px solid #38BDF8;">
          <div class="action-center-header">
            <div>
              <span style="font-size:11px; font-weight:800; color:#38BDF8; text-transform:uppercase; letter-spacing:0.5px;">🎓 MANDATORY INSTITUTIONAL DEPUTATION</span>
              <h3 style="font-family:'Outfit'; font-size:17px; color:#F8FAFC; margin-top:2px;">Select Teachers of Said Standard for Training</h3>
              <p style="font-size:12px; color:#CBD5E1; margin-top:2px;">
                As soon as your school receives training information, select which teacher is going for training from each standard (LKG, UKG, Class I). <strong>Super Admin will immediately see in their dashboard which teacher is coming for training.</strong>
              </p>
            </div>
            <div>
              <span style="background:rgba(56,189,248,0.2); color:#38BDF8; border:1px solid rgba(56,189,248,0.4); font-size:11px; font-weight:800; padding:4px 10px; border-radius:999px;">
                Apex Sync Active
              </span>
            </div>
          </div>

          <div style="background:rgba(15,23,42,0.6); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:16px; margin-top:14px;">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:14px;">
              <!-- Standard LKG Deputation -->
              <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(59,130,246,0.3); border-radius:10px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <strong style="font-size:13px; color:#93C5FD;">👶 Lower Kindergarten (LKG)</strong>
                  <span style="font-size:10px; font-weight:700; background:rgba(59,130,246,0.2); color:#60A5FA; padding:2px 6px; border-radius:4px;">1 Teacher</span>
                </div>
                <div style="margin-bottom:8px;">
                  <label style="font-size:11px; color:#94A3B8; display:block; margin-bottom:3px;">Teacher Name for LKG *</label>
                  <input id="nomTeacherLkgName" class="form-input" style="height:34px; font-size:12px;" placeholder="e.g. Ms. Anjali Rai" value="Ms. Anjali Rai">
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <div>
                    <label style="font-size:10.5px; color:#94A3B8; display:block; margin-bottom:3px;">Phone *</label>
                    <input id="nomTeacherLkgPhone" class="form-input" style="height:32px; font-size:11px;" placeholder="9800000004" value="9800000004">
                  </div>
                  <div>
                    <label style="font-size:10.5px; color:#94A3B8; display:block; margin-bottom:3px;">Employee Code</label>
                    <input id="nomTeacherLkgCode" class="form-input" style="height:32px; font-size:11px;" placeholder="SKM-EMP-4444" value="SKM-EMP-4444">
                  </div>
                </div>
              </div>

              <!-- Standard UKG Deputation -->
              <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <strong style="font-size:13px; color:#6EE7B7;">🧒 Upper Kindergarten (UKG)</strong>
                  <span style="font-size:10px; font-weight:700; background:rgba(16,185,129,0.2); color:#34D399; padding:2px 6px; border-radius:4px;">1 Teacher</span>
                </div>
                <div style="margin-bottom:8px;">
                  <label style="font-size:11px; color:#94A3B8; display:block; margin-bottom:3px;">Teacher Name for UKG *</label>
                  <input id="nomTeacherUkgName" class="form-input" style="height:34px; font-size:12px;" placeholder="e.g. Mr. Pemba Sherpa" value="Mr. Pemba Sherpa">
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <div>
                    <label style="font-size:10.5px; color:#94A3B8; display:block; margin-bottom:3px;">Phone *</label>
                    <input id="nomTeacherUkgPhone" class="form-input" style="height:32px; font-size:11px;" placeholder="9800000005" value="9800000005">
                  </div>
                  <div>
                    <label style="font-size:10.5px; color:#94A3B8; display:block; margin-bottom:3px;">Employee Code</label>
                    <input id="nomTeacherUkgCode" class="form-input" style="height:32px; font-size:11px;" placeholder="SKM-EMP-5555" value="SKM-EMP-5555">
                  </div>
                </div>
              </div>

              <!-- Standard Class I Deputation -->
              <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(139,92,246,0.3); border-radius:10px; padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                  <strong style="font-size:13px; color:#C4B5FD;">🎒 Class I (Grade 1)</strong>
                  <span style="font-size:10px; font-weight:700; background:rgba(139,92,246,0.2); color:#A78BFA; padding:2px 6px; border-radius:4px;">1 Teacher</span>
                </div>
                <div style="margin-bottom:8px;">
                  <label style="font-size:11px; color:#94A3B8; display:block; margin-bottom:3px;">Teacher Name for Class I *</label>
                  <input id="nomTeacherClass1Name" class="form-input" style="height:34px; font-size:12px;" placeholder="e.g. Ms. Tshering Yangzom" value="Ms. Tshering Yangzom">
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <div>
                    <label style="font-size:10.5px; color:#94A3B8; display:block; margin-bottom:3px;">Phone *</label>
                    <input id="nomTeacherClass1Phone" class="form-input" style="height:32px; font-size:11px;" placeholder="9800000018" value="9800000018">
                  </div>
                  <div>
                    <label style="font-size:10.5px; color:#94A3B8; display:block; margin-bottom:3px;">Employee Code</label>
                    <input id="nomTeacherClass1Code" class="form-input" style="height:32px; font-size:11px;" placeholder="SKM-EMP-8818" value="SKM-EMP-8818">
                  </div>
                </div>
              </div>
            </div>

            <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <span style="font-size:11.5px; color:#94A3B8;">
                ℹ️ Super Admin will be notified in real-time as soon as you submit these teacher deputations.
              </span>
              <button onclick="App.submitSchoolTeacherNominations()" class="task-action-btn-primary" style="background:linear-gradient(135deg, #0284C7, #0369A1); padding:8px 18px; font-size:12px;">
                📤 Submit Teacher Nominations to Super Admin →
              </button>
            </div>
          </div>
        </div>

        <!-- SCHOOL REGISTERED TEACHERS ROSTER -->
        <div id="schoolTeachersCard" class="card" style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <div>
              <h3 style="font-family:'Outfit'; font-size:16px; color:#F8FAFC;">👩‍🏫 Registered Teachers in this School</h3>
              <p style="font-size:11.5px; color:var(--text-muted);">Teachers linked to your school UDISE code and enrolled in Kuzu Phonics activities.</p>
            </div>
            <button onclick="App.openRegisterTeacherForSchool()" class="task-action-btn-secondary" style="font-size:11px;">
              ➕ Register New Teacher
            </button>
          </div>
          <div id="schoolTeachersListContainer">
            <!-- Populated dynamically via JS -->
          </div>
        </div>

        <!-- BLOCK OFFICER PERIODICAL VISITS TO THIS SCHOOL -->
        <div id="schoolVisitsCard" class="card" style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <div>
              <h3 style="font-family:'Outfit'; font-size:16px; color:#F8FAFC;">📋 Block Officer Periodical School Visits Log</h3>
              <p style="font-size:11.5px; color:var(--text-muted);">Inspection records, findings, and photos logged by Block Administration.</p>
            </div>
          </div>
          <div id="schoolVisitsListContainer">
            <!-- Populated dynamically via JS -->
          </div>
        </div>

      </section>
"""

with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

target = '<!-- DASHBOARD 2: BLOCK ADMIN DASHBOARD (BLOCK-SCOPED)         -->'
if target in text:
    parts = text.split(target)
    new_text = parts[0] + school_admin_section + '      ' + target + parts[1]
    with open('mobile-app/index.html', 'w', encoding='utf-8') as f:
        f.write(new_text)
    print("Successfully inserted dashboard-school-admin into index.html")
else:
    print("Target not found in index.html")
