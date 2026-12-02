with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Insert Block Admin Module Carts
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
              <div class="module-cart-desc">Visit schools periodically, verify monthly activity completion, upload max 2 photos, and log written experience.</div>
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

target_ba_banner = 'Submissions and schools from adjacent blocks (e.g. Khamdong, Namchi) are isolated to protect administrative integrity.</p>\n          </div>\n        </div>'
if target_ba_banner in text:
    text = text.replace(target_ba_banner, target_ba_banner + '\n' + block_module_carts)
    print("Added Block Admin Module Carts")
else:
    print("target_ba_banner NOT found")

# 2. Insert Block Log Visit Form Card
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

target_ba_schools = '<div id="blockSchoolsList" style="margin-bottom:20px;">\n          <!-- Populated dynamically via JS -->\n        </div>'
if target_ba_schools in text:
    text = text.replace(target_ba_schools, target_ba_schools + '\n' + block_log_visit_form)
    print("Added Block Log Visit Form")
else:
    print("target_ba_schools NOT found")

# 3. Insert District Admin Visits Tracker Card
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

target_da_blocks = '<div id="districtBlocksList" style="margin-bottom:20px;">\n          <!-- Populated dynamically via JS -->\n        </div>'
if target_da_blocks in text:
    text = text.replace(target_da_blocks, target_da_blocks + '\n' + district_visits_tracker_html)
    print("Added District Visits Tracker Card")
else:
    print("target_da_blocks NOT found")

with open('mobile-app/index.html', 'w', encoding='utf-8') as f:
    f.write(text)

print("Finished HTML upgrades successfully!")
