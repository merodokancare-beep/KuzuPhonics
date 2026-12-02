import re

with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# ==============================================================================
# 1. UPGRADE DASHBOARD SUPER ADMIN
# Add attractive 6-Module Carts Grid right after apex header notification (line ~1347)
# And add Block Administrator Visits & School Nominations sections
# ==============================================================================
super_module_carts = """
        <!-- ATTRACTIVE 6-MODULE CARTS GRID (SUPER ADMIN STATE APEX) -->
        <div class="module-carts-grid">
          <!-- Cart 1: Hierarchy Masters -->
          <div class="module-cart cart-purple" onclick="document.getElementById('superAdminMastersCmsPanel')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(99,102,241,0.15); color:#818CF8;">🏛️</div>
                <span class="module-cart-status-pill status-active">Master Engine</span>
              </div>
              <div class="module-cart-title">Hierarchy Masters</div>
              <div class="module-cart-desc">Directly register & manage District, Block, School, and Teacher records across all 6 Sikkim districts.</div>
            </div>
            <div class="module-cart-footer">
              <span id="superCartDistCount" class="module-cart-stat">6 Districts • 8 Blocks</span>
              <button class="module-cart-btn">Manage Masters →</button>
            </div>
          </div>

          <!-- Cart 2: Teacher Registrations Approval -->
          <div class="module-cart cart-rose" onclick="document.getElementById('superAdminMasterTeacherApprovalsTab')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(244,63,94,0.15); color:#FB7185;">👥</div>
                <span id="superCartApprovalsPill" class="module-cart-status-pill status-pending">Pending Approval</span>
              </div>
              <div class="module-cart-title">Teacher Approvals</div>
              <div class="module-cart-desc">Approve or reject self-registration requests from teachers with full District, Block & School UDISE verification.</div>
            </div>
            <div class="module-cart-footer">
              <span id="superCartApprovalsCount" class="module-cart-stat">2 Pending Requests</span>
              <button class="module-cart-btn">Review Queue →</button>
            </div>
          </div>

          <!-- Cart 3: Direct Task Allocation Engine -->
          <div class="module-cart cart-cyan" onclick="App.openDirectTaskModal()">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(6,182,212,0.15); color:#38BDF8;">🎯</div>
                <span class="module-cart-status-pill status-active">Direct Dispatch</span>
              </div>
              <div class="module-cart-title">Task Allocation Engine</div>
              <div class="module-cart-desc">Assign activities by standard (LKG, UKG, Class I) directly to registered teachers' mobile feeds statewide.</div>
            </div>
            <div class="module-cart-footer">
              <span class="module-cart-stat">By Standard (LKG/UKG/I)</span>
              <button class="module-cart-btn">➕ Assign Task →</button>
            </div>
          </div>

          <!-- Cart 4: Teacher Activity Verification -->
          <div class="module-cart cart-amber" onclick="document.getElementById('superAdminCompletedActivitiesSection')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(245,158,11,0.15); color:#FBBF24;">📹</div>
                <span class="module-cart-status-pill status-active">View & Verify</span>
              </div>
              <div class="module-cart-title">Activity Verification</div>
              <div class="module-cart-desc">View completed classroom submissions first, identify district/block/school/week, and accept or reject with suggestions.</div>
            </div>
            <div class="module-cart-footer">
              <span id="superCartSubmissionsCount" class="module-cart-stat">Submissions Live</span>
              <button class="module-cart-btn">Review Evidence →</button>
            </div>
          </div>

          <!-- Cart 5: Block Administrator Visits Monitor -->
          <div class="module-cart cart-emerald" onclick="document.getElementById('superAdminVisitsSection')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(16,185,129,0.15); color:#34D399;">🏫</div>
                <span class="module-cart-status-pill status-active">Inspections</span>
              </div>
              <div class="module-cart-title">Block Visits Monitor</div>
              <div class="module-cart-desc">Monitor which Block Administrator visited which school, date of visit, monthly activity status, findings & photos.</div>
            </div>
            <div class="module-cart-footer">
              <span id="superCartVisitsCount" class="module-cart-stat">Field Visits Live</span>
              <button class="module-cart-btn">Inspect Visits →</button>
            </div>
          </div>

          <!-- Cart 6: School Training Nominations -->
          <div class="module-cart" style="border-top-color:#6366F1;" onclick="document.getElementById('superAdminNominationsSection')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(99,102,241,0.15); color:#A5B4FC;">🎓</div>
                <span class="module-cart-status-pill status-active">School Deputations</span>
              </div>
              <div class="module-cart-title">Training Nominations</div>
              <div class="module-cart-desc">Live tracker of teachers nominated by School Heads per standard (LKG, UKG, Class I) to attend training.</div>
            </div>
            <div class="module-cart-footer">
              <span id="superCartNominationsCount" class="module-cart-stat">Nominations Received</span>
              <button class="module-cart-btn">Track Nominations →</button>
            </div>
          </div>
        </div>
"""

# Insert module carts right after apex command center boundary banner in super admin
target_sa_banner = 'You have centralized authority over all 6 districts, all educational blocks, and can <strong>directly dispatch phonics activities</strong> to registered teachers statewide.</p>\n          </div>\n        </div>'
if target_sa_banner in text:
    text = text.replace(target_sa_banner, target_sa_banner + '\n' + super_module_carts)
    print("Added Super Admin Module Carts")
else:
    print("Could not find target_sa_banner")

# Add Block Administrator Visits & School Nominations sections and wrap superAdminStateStream
super_visits_and_nominations = """
        <!-- ========================================================================= -->
        <!-- I.f: BLOCK ADMINISTRATOR PERIODICAL SCHOOL VISITS & FINDINGS MONITOR       -->
        <!-- ========================================================================= -->
        <div id="superAdminVisitsSection" class="card" style="margin-bottom:20px; border-left:4px solid #10B981;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
            <div>
              <span style="font-size:11px; font-weight:800; color:#34D399; text-transform:uppercase; letter-spacing:0.5px;">🏫 I.f FIELD OVERSIGHT</span>
              <h3 style="font-family:'Outfit'; font-size:17px; color:#F8FAFC; margin-top:2px;">Block Administrator School Visits & Findings</h3>
              <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">Track which block administrator visited which school, date of visit, monthly activity check, written findings, and field photos.</p>
            </div>
            <div>
              <span id="superAdminVisitsCountPill" style="background:rgba(16,185,129,0.18); color:#34D399; border:1px solid rgba(16,185,129,0.35); font-size:11px; font-weight:800; padding:4px 10px; border-radius:999px;">
                Field Visits Scanned
              </span>
            </div>
          </div>
          <div id="superAdminVisitsContainer">
            <!-- Populated dynamically via JS -->
          </div>
        </div>

        <!-- ========================================================================= -->
        <!-- IV.b: SCHOOL USER TRAINING NOMINATIONS TRACKER                            -->
        <!-- ========================================================================= -->
        <div id="superAdminNominationsSection" class="card" style="margin-bottom:20px; border-left:4px solid #6366F1;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
            <div>
              <span style="font-size:11px; font-weight:800; color:#818CF8; text-transform:uppercase; letter-spacing:0.5px;">🎓 IV.b INSTITUTIONAL DEPUTATIONS</span>
              <h3 style="font-family:'Outfit'; font-size:17px; color:#F8FAFC; margin-top:2px;">Teachers Deputed for Training by School Heads</h3>
              <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">Real-time feed of teachers selected per standard (LKG, UKG, Class I) by School Heads to attend the DIET Gangtok training center.</p>
            </div>
            <div>
              <button onclick="App.promptSendNominationRequisition()" class="task-action-btn-secondary" style="font-size:11px;">
                🏛️ Dispatch Hierarchy Requisition
              </button>
            </div>
          </div>
          <div id="superAdminNominationsContainer">
            <!-- Populated dynamically via JS -->
          </div>
        </div>
"""

target_sa_stream = '<div id="superAdminStateStream">\n          <!-- Populated dynamically via JS -->\n        </div>'
replacement_sa_stream = """<div id="superAdminCompletedActivitiesSection">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <div>
              <span style="font-size:11px; font-weight:800; color:#FBBF24; text-transform:uppercase; letter-spacing:0.5px;">📹 I.e ACTIVITY COMPLETED REVIEW & VERIFICATION</span>
              <h3 style="font-family:'Outfit'; font-size:17px; color:#F8FAFC; margin-top:2px;">Teacher Activity Completed Submissions</h3>
              <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">View completed activities first, identify teacher's district, block, school & week number. Accept or Reject with specific suggestions.</p>
            </div>
          </div>
          <div id="superAdminStateStream">
            <!-- Populated dynamically via JS -->
          </div>
        </div>
""" + super_visits_and_nominations

if target_sa_stream in text:
    text = text.replace(target_sa_stream, replacement_sa_stream)
    print("Added Super Admin Visits and Nominations sections")
else:
    print("Could not find target_sa_stream")

# ==============================================================================
# 2. UPGRADE DASHBOARD DISTRICT ADMIN
# Add attractive 4-Module Carts Grid + School Periodical Visits Tracker
# ==============================================================================
district_module_carts = """
        <!-- ATTRACTIVE 4-MODULE CARTS GRID (DISTRICT ADMIN) -->
        <div class="module-carts-grid">
          <!-- Cart 1: Blocks in District -->
          <div class="module-cart cart-amber" onclick="document.getElementById('districtBlocksList')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(245,158,11,0.15); color:#FBBF24;">🏢</div>
                <span class="module-cart-status-pill status-active">Hierarchy</span>
              </div>
              <div class="module-cart-title">Educational Blocks</div>
              <div class="module-cart-desc">Monitor all educational blocks under your district hierarchy, block coordinators, and school clusters.</div>
            </div>
            <div class="module-cart-footer">
              <span id="distCartBlocksCount" class="module-cart-stat">Blocks Active</span>
              <button class="module-cart-btn">View Blocks →</button>
            </div>
          </div>

          <!-- Cart 2: Block-wise Schools -->
          <div class="module-cart cart-cyan" onclick="document.getElementById('districtBlocksList')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(6,182,212,0.15); color:#38BDF8;">🏫</div>
                <span class="module-cart-status-pill status-active">Directorate Scope</span>
              </div>
              <div class="module-cart-title">Block-wise Schools</div>
              <div class="module-cart-desc">Access complete directory of primary schools under each block with UDISE codes and student enrolment.</div>
            </div>
            <div class="module-cart-footer">
              <span id="distCartSchoolsCount" class="module-cart-stat">Schools Registered</span>
              <button class="module-cart-btn">View Schools →</button>
            </div>
          </div>

          <!-- Cart 3: School-wise Registered Teachers -->
          <div class="module-cart cart-emerald" onclick="document.getElementById('districtBlocksList')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(16,185,129,0.15); color:#34D399;">👩‍🏫</div>
                <span class="module-cart-status-pill status-active">Staff Roster</span>
              </div>
              <div class="module-cart-title">Registered Teachers</div>
              <div class="module-cart-desc">School-wise list of registered LKG & UKG teachers, employee codes, and DIET training status in the district.</div>
            </div>
            <div class="module-cart-footer">
              <span id="distCartTeachersCount" class="module-cart-stat">Teachers Monitored</span>
              <button class="module-cart-btn">View Teachers →</button>
            </div>
          </div>

          <!-- Cart 4: School Visits Tracker (II.e) -->
          <div class="module-cart cart-purple" onclick="document.getElementById('districtSchoolVisitsCard')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(139,92,246,0.15); color:#C084FC;">📋</div>
                <span id="distCartVisitsPill" class="module-cart-status-pill status-active">Live Tracker</span>
              </div>
              <div class="module-cart-title">School Visits Tracker</div>
              <div class="module-cart-desc">Know instantly whether Block Admin visited schools or not, visit dates, monthly activity check, and school details.</div>
            </div>
            <div class="module-cart-footer">
              <span id="distCartVisitsCoverage" class="module-cart-stat">Visits Synced</span>
              <button class="module-cart-btn">Track Visits →</button>
            </div>
          </div>
        </div>
"""

target_da_banner = 'Horizontal access to peer districts (e.g. Pakyong, Namchi, Gyalshing) is completely isolated to preserve administrative autonomy.</p>\n          </div>\n        </div>'
if target_da_banner in text:
    text = text.replace(target_da_banner, target_da_banner + '\n' + district_module_carts)
    print("Added District Admin Module Carts")
else:
    print("Could not find target_da_banner")

district_visits_tracker_html = """
        <!-- ========================================================================= -->
        <!-- II.e: SCHOOL PERIODICAL VISITS TRACKER (DISTRICT ADMIN)                   -->
        <!-- ========================================================================= -->
        <div id="districtSchoolVisitsCard" class="card" style="margin-bottom:20px; border-left:4px solid #F59E0B;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
            <div>
              <span style="font-size:11px; font-weight:800; color:#FBBF24; text-transform:uppercase; letter-spacing:0.5px;">📋 II.e LIVE SCHOOL VISITS TRACKER</span>
              <h3 style="font-family:'Outfit'; font-size:17px; color:#F8FAFC; margin-top:2px;">Block Periodical Visits to Schools in District</h3>
              <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">Know whether the block user visited the school or not with full details, updated automatically upon submission.</p>
            </div>
            <div>
              <span id="districtVisitsSummaryBadge" style="background:rgba(245,158,11,0.18); color:#FBBF24; border:1px solid rgba(245,158,11,0.35); font-size:11px; font-weight:800; padding:4px 10px; border-radius:999px;">
                Visits Synced
              </span>
            </div>
          </div>
          <div id="districtSchoolVisitsTracker">
            <!-- Populated dynamically via JS -->
          </div>
        </div>
"""

target_da_blocks = '<div id="districtBlocksList">\n          <!-- Populated dynamically via JS -->\n        </div>'
if target_da_blocks in text:
    text = text.replace(target_da_blocks, target_da_blocks + '\n' + district_visits_tracker_html)
    print("Added District School Visits Tracker Card")
else:
    print("Could not find target_da_blocks")

# ==============================================================================
# 3. UPGRADE DASHBOARD BLOCK ADMIN
# Add attractive 3-Module Carts Grid + Log Periodical School Visit Form (III.a, III.b, III.c)
# ==============================================================================
block_module_carts = """
        <!-- ATTRACTIVE 3-MODULE CARTS GRID (BLOCK ADMIN) -->
        <div class="module-carts-grid">
          <!-- Cart 1: Periodical School Visits (III.a, b, c) -->
          <div class="module-cart cart-emerald" onclick="document.getElementById('blockLogVisitCard')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(16,185,129,0.15); color:#34D399;">📋</div>
                <span class="module-cart-status-pill status-active">Core Task</span>
              </div>
              <div class="module-cart-title">Periodical School Visits</div>
              <div class="module-cart-desc">Visit schools periodically, check monthly activity completion, upload max 2 photos, and log written experience.</div>
            </div>
            <div class="module-cart-footer">
              <span id="blockCartVisitsStat" class="module-cart-stat">Visits Recorded</span>
              <button class="module-cart-btn">➕ Log Visit →</button>
            </div>
          </div>

          <!-- Cart 2: Block Schools & Teachers -->
          <div class="module-cart cart-cyan" onclick="document.getElementById('blockSchoolsList')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(6,182,212,0.15); color:#38BDF8;">🏫</div>
                <span class="module-cart-status-pill status-active">Block Cluster</span>
              </div>
              <div class="module-cart-title">Schools & Teachers Roster</div>
              <div class="module-cart-desc">Directory of all schools under your block, teacher enrolments, UDISE codes, and classroom readiness.</div>
            </div>
            <div class="module-cart-footer">
              <span id="blockCartSchoolsStat" class="module-cart-stat">Schools in Block</span>
              <button class="module-cart-btn">View Schools →</button>
            </div>
          </div>

          <!-- Cart 3: Video Verification & Mentoring -->
          <div class="module-cart cart-amber" onclick="document.getElementById('blockVerificationQueueList')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(245,158,11,0.15); color:#FBBF24;">🔍</div>
                <span class="module-cart-status-pill status-active">Mentoring</span>
              </div>
              <div class="module-cart-title">Video Verification Desk</div>
              <div class="module-cart-desc">Review submitted classroom phonics videos, student assessment rubrics, and provide pedagogical mentoring.</div>
            </div>
            <div class="module-cart-footer">
              <span class="module-cart-stat">Pedagogical Rubric</span>
              <button class="module-cart-btn">Review Queue →</button>
            </div>
          </div>
        </div>
"""

target_ba_banner = 'Supervisory authority is strictly bounded to schools physically located within your assigned Educational Block.</p>\n          </div>\n        </div>'
if target_ba_banner in text:
    text = text.replace(target_ba_banner, target_ba_banner + '\n' + block_module_carts)
    print("Added Block Admin Module Carts")
else:
    print("Could not find target_ba_banner")

block_log_visit_form = """
        <!-- ========================================================================= -->
        <!-- III.a, III.b, III.c: LOG PERIODICAL SCHOOL VISIT FORM & RECORD            -->
        <!-- ========================================================================= -->
        <div id="blockLogVisitCard" class="card" style="margin-bottom:20px; border-left:4px solid #10B981;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
            <div>
              <span style="font-size:11px; font-weight:800; color:#34D399; text-transform:uppercase; letter-spacing:0.5px;">📋 III. PERIODICAL SCHOOL INSPECTION</span>
              <h3 style="font-family:'Outfit'; font-size:17px; color:#F8FAFC; margin-top:2px;">Log School Visit & Monthly Activity Record</h3>
              <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">Record how many schools visited, verify monthly activity completion, upload max 2 photos, and document your visit experience.</p>
            </div>
            <button onclick="App.toggleBlockVisitForm()" class="task-action-btn-primary" style="background:linear-gradient(135deg, #10B981, #059669); font-size:12px;">
              ➕ Open Visit Logger Form
            </button>
          </div>

          <!-- Embedded Logger Form (collapsible) -->
          <div id="blockVisitFormCollapse" style="display:none; background:rgba(15,23,42,0.6); border:1px solid rgba(16,185,129,0.3); border-radius:12px; padding:16px; margin-bottom:16px;">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#C7D2FE; display:block; margin-bottom:4px;">1. Select School Visited *</label>
                <select id="visitFormSchoolSelect" class="form-input" style="height:36px; font-size:12px;">
                  <!-- Populated dynamically via JS -->
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#C7D2FE; display:block; margin-bottom:4px;">2. Date of Visit *</label>
                <input id="visitFormDate" type="date" class="form-input" style="height:36px; font-size:12px;">
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#C7D2FE; display:block; margin-bottom:4px;">3. Monthly Activity Completed? *</label>
                <select id="visitFormActivityStatus" class="form-input" style="height:36px; font-size:12px;">
                  <option value="COMPLETED">✅ COMPLETED (Activities On Schedule)</option>
                  <option value="IN_PROGRESS">⏳ IN PROGRESS (Partially Done)</option>
                  <option value="NEEDS_SUPPORT">⚠️ NEEDS SUPPORT (Assistance Required)</option>
                </select>
              </div>
            </div>

            <div style="margin-bottom:12px;">
              <label style="font-size:11.5px; font-weight:700; color:#C7D2FE; display:block; margin-bottom:4px;">
                4. Written Experience & Findings Upon Visiting the School *
              </label>
              <textarea id="visitFormExperience" class="form-textarea" style="height:76px; font-size:12px;" placeholder="Describe classroom engagement, teacher articulation, zero-schwa clarity, student phonics responses, and TLM usage during your visit..."></textarea>
            </div>

            <!-- Photos upload (max 2) -->
            <div style="margin-bottom:14px;">
              <label style="font-size:11.5px; font-weight:700; color:#C7D2FE; display:block; margin-bottom:4px;">
                5. Upload Visit Photos (Max 2 Photos)
              </label>
              <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                <input type="file" id="visitPhotoInput" accept="image/*" multiple onchange="App.handleVisitPhotosSelect(event)" style="display:none;">
                <button type="button" onclick="document.getElementById('visitPhotoInput').click()" class="task-action-btn-secondary" style="font-size:11px;">
                  📷 Choose Photos (Max 2)
                </button>
                <div id="visitPhotoPreviews" style="display:flex; gap:8px;">
                  <!-- Thumbnail previews -->
                </div>
              </div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button onclick="App.toggleBlockVisitForm()" class="task-action-btn-secondary">Cancel</button>
              <button onclick="App.submitBlockSchoolVisit()" class="task-action-btn-primary" style="background:linear-gradient(135deg, #10B981, #059669); font-size:12px; padding:7px 18px;">
                💾 Submit School Visit Record →
              </button>
            </div>
          </div>

          <!-- Logged Visits Record for this Block -->
          <div id="blockAdminVisitsContainer">
            <!-- Populated dynamically via JS -->
          </div>
        </div>
"""

target_ba_schools = '<div id="blockSchoolsList">\n          <!-- Populated dynamically via JS -->\n        </div>'
if target_ba_schools in text:
    text = text.replace(target_ba_schools, target_ba_schools + '\n' + block_log_visit_form)
    print("Added Block School Visit Logger Form Card")
else:
    print("Could not find target_ba_schools")

# ==============================================================================
# 4. UPGRADE DASHBOARD TEACHER
# Add attractive 4-Module Carts Grid + Revision Requested alert banner
# ==============================================================================
teacher_module_carts = """
        <!-- REVISION REQUESTED NOTIFICATION BANNER (V.c Re-perform Task Workflow) -->
        <div id="teacherRevisionAlertBanner" style="display:none; background:linear-gradient(135deg, rgba(239,68,68,0.22) 0%, rgba(185,28,28,0.3) 100%); border:1.5px solid #EF4444; border-radius:12px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px;">
            <div style="display:flex; gap:12px; align-items:flex-start;">
              <div style="font-size:24px;">⚠️</div>
              <div>
                <strong style="color:#FCA5A5; font-size:14px; font-family:'Outfit';">Task Revision Requested by Admin</strong>
                <p id="teacherRevisionSuggestionText" style="font-size:12px; color:#FEE2E2; margin-top:3px;">
                  The reviewing administrator reviewed your previous submission and requested you to reperform the activity.
                </p>
              </div>
            </div>
            <button id="teacherReperformTaskBtn" class="task-action-btn-primary" style="background:linear-gradient(135deg, #EF4444, #DC2626); font-size:11.5px;">
              🔄 Re-perform & Resubmit Task →
            </button>
          </div>
        </div>

        <!-- ATTRACTIVE 4-MODULE CARTS GRID (TEACHER) -->
        <div class="module-carts-grid">
          <!-- Cart 1: Monthly/Weekly Assigned Activity -->
          <div class="module-cart cart-emerald" onclick="document.getElementById('taskListContainer')?.scrollIntoView({behavior:'smooth'})">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(16,185,129,0.15); color:#34D399;">📋</div>
                <span class="module-cart-status-pill status-active">Weekly Task</span>
              </div>
              <div class="module-cart-title">Assigned Phonics Activities</div>
              <div class="module-cart-desc">View monthly & weekly phonics tasks hosted by Super Admin for your assigned standard. Conduct drills and mark completed.</div>
            </div>
            <div class="module-cart-footer">
              <span id="teacherCartTasksCount" class="module-cart-stat">Tasks Active</span>
              <button class="module-cart-btn">My Activities →</button>
            </div>
          </div>

          <!-- Cart 2: Student Ability Register (V.d) -->
          <div class="module-cart cart-purple" onclick="App.openStudentRosterModal()">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(139,92,246,0.15); color:#C084FC;">👶</div>
                <span class="module-cart-status-pill status-active">NCF-FS / HPC</span>
              </div>
              <div class="module-cart-title">Student Ability Register</div>
              <div class="module-cart-desc">Register classroom students and categorize their phonics ability: Beginner, Developing, or Proficient for Sikkim HPC cards.</div>
            </div>
            <div class="module-cart-footer">
              <span id="teacherCartStudentsCount" class="module-cart-stat">Students Roster</span>
              <button class="module-cart-btn">Assess Students →</button>
            </div>
          </div>

          <!-- Cart 3: Daily 15-Minute Phonics Drill -->
          <div class="module-cart cart-amber" onclick="App.showDrillTimer()">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(245,158,11,0.15); color:#FBBF24;">⏱️</div>
                <span class="module-cart-status-pill status-active">Daily Mandate</span>
              </div>
              <div class="module-cart-title">15-Min Phonics Drill Timer</div>
              <div class="module-cart-desc">Interactive circular drill timer with pure sound articulation prompts, snow leopard mascot gestures, and zero-schwa cues.</div>
            </div>
            <div class="module-cart-footer">
              <span class="module-cart-stat">15 Mins / Day</span>
              <button class="module-cart-btn">Start Timer →</button>
            </div>
          </div>

          <!-- Cart 4: 44 Phonemes Studio Reference -->
          <div class="module-cart cart-cyan" onclick="App.showPhonicsView()">
            <div>
              <div class="module-cart-header">
                <div class="module-cart-icon-wrapper" style="background:rgba(6,182,212,0.15); color:#38BDF8;">🔊</div>
                <span class="module-cart-status-pill status-active">44 Sounds</span>
              </div>
              <div class="module-cart-title">44 Phonemes Soundboard</div>
              <div class="module-cart-desc">Instant authentic British English acoustic pronunciation clips for all short vowels, long vowels, digraphs, and blends.</div>
            </div>
            <div class="module-cart-footer">
              <span class="module-cart-stat">All 44 Sounds</span>
              <button class="module-cart-btn">Open Soundboard →</button>
            </div>
          </div>
        </div>
"""

target_t_actions = '<div id="teacherPendingApprovalBanner"'
if target_t_actions in text:
    text = text.replace(target_t_actions, teacher_module_carts + '\n        <div id="teacherPendingApprovalBanner"')
    print("Added Teacher Module Carts")
else:
    print("Could not find target_t_actions")

with open('mobile-app/index.html', 'w', encoding='utf-8') as f:
    f.write(text)

print("HTML Upgrade script executed successfully!")
