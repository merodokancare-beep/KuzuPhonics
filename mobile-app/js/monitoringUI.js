// ==============================================================================
// KUZU PHONICS: CLIENT FUNCTIONAL EXPECTATIONS MONITORING UI MODULE
// Implements 33-Block DIET State Dashboard, Block 8-Point Checklist & Monthly
// Reports, School Head Monthly Review / Observations / Fortnightly Discussions,
// Teacher Weekly Activity Calendar, and Two-Way Challenge Handholding Tracker.
// Keeps District Admin dashboard 100% intact.
// ==============================================================================

const MonitoringUI = {
  _stateDashboardCache: null,
  _teacherWeeklyDraft: [
    { key: 'listening', label: 'Listening and sound discrimination', status: 'COMPLETED' },
    { key: 'rhyming', label: 'Rhyming activities', status: 'COMPLETED' },
    { key: 'letter_sound', label: 'Letter sound activities', status: 'PENDING' },
    { key: 'blending', label: 'Blending and segmenting', status: 'PENDING' },
    { key: 'revision', label: 'Revision through games and activities', status: 'PENDING' }
  ],
  _schoolHeadEvidencePhotos: [],

  _esc(str) {
    if (this.escapeHtml) return this.escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  _statusBadge(status) {
    const s = String(status || 'PENDING').toUpperCase();
    if (s === 'COMPLETED' || s === 'RESOLVED' || s === 'YES') {
      return `<span style="background:rgba(16,185,129,0.2); color:#34D399; border:1px solid rgba(16,185,129,0.45); padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:800;">● ${this._esc(s)}</span>`;
    }
    if (s === 'PARTIAL' || s === 'PARTIALLY' || s === 'PARTIALLY COMPLETED' || s === 'IN_PROGRESS') {
      return `<span style="background:rgba(245,158,11,0.2); color:#FBBF24; border:1px solid rgba(245,158,11,0.45); padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:800;">◐ ${this._esc(s)}</span>`;
    }
    return `<span style="background:rgba(239,68,68,0.2); color:#F87171; border:1px solid rgba(239,68,68,0.45); padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:800;">○ ${this._esc(s)}</span>`;
  },

  // ============================================================================
  // 1. MASTER USER (DIET LEVEL) — STATE IMPLEMENTATION DASHBOARD (33 BLOCKS)
  // ============================================================================
  onStateDashboardFilterChange(changedField = '') {
    const resetEl = (id) => {
      const el = document.getElementById(id);
      if (el) el.value = 'all';
    };
    if (changedField === 'diet') {
      resetEl('sdFilterDistrict');
      resetEl('sdFilterBlock');
      resetEl('sdFilterSchool');
    } else if (changedField === 'district') {
      resetEl('sdFilterBlock');
      resetEl('sdFilterSchool');
    } else if (changedField === 'block') {
      resetEl('sdFilterSchool');
    }
    this.loadMasterStateDashboard();
  },

  async loadMasterStateDashboard() {
    const filters = {
      diet: document.getElementById('sdFilterDiet')?.value || 'all',
      district_id: document.getElementById('sdFilterDistrict')?.value || 'all',
      block_id: document.getElementById('sdFilterBlock')?.value || 'all',
      school_id: document.getElementById('sdFilterSchool')?.value || 'all',
      grade: document.getElementById('sdFilterGrade')?.value || 'all',
      month: document.getElementById('sdFilterMonth')?.value || 'all'
    };

    const data = await ApiService.getStateMonitoringDashboard(filters);
    if (!data || !data.success) return;
    this._stateDashboardCache = data;
    const applied = data.appliedFilters || filters;

    // Populate the 6 cascading filter dropdowns with authoritative filtered options
    const populateSelect = (id, items, defaultLabel, valueKey, textKey, targetValue) => {
      const el = document.getElementById(id);
      if (!el) return;
      const desired = targetValue ?? el.value ?? 'all';
      el.innerHTML = `<option value="all">${defaultLabel}</option>` + (items || []).map(it => {
        const val = typeof it === 'string' ? it : it[valueKey];
        const lbl = typeof it === 'string' ? it : it[textKey];
        return `<option value="${this._esc(val)}">${this._esc(lbl)}</option>`;
      }).join('');
      if ([...el.options].some(o => o.value === String(desired))) {
        el.value = String(desired);
      } else {
        el.value = 'all';
      }
    };

    if (data.filters) {
      const distCount = (data.filters.districts || []).length;
      const blkCount = (data.filters.blocks || []).length;
      const schCount = (data.filters.schools || []).length;
      populateSelect('sdFilterDiet', data.filters.diets, 'All DIETs (Statewide)', null, null, applied.diet);
      populateSelect('sdFilterDistrict', data.filters.districts, `All ${distCount} District${distCount === 1 ? '' : 's'}`, 'id', 'name', applied.district_id);
      populateSelect('sdFilterBlock', data.filters.blocks, `All ${blkCount} Block${blkCount === 1 ? '' : 's'}`, 'id', 'name', applied.block_id);
      populateSelect('sdFilterSchool', data.filters.schools, `All ${schCount} School${schCount === 1 ? '' : 's'}`, 'id', 'name', applied.school_id);
      populateSelect('sdFilterGrade', data.filters.grades, 'All Grades (Nursery/LKG/UKG)', null, null, applied.grade);
      populateSelect('sdFilterMonth', data.filters.months, 'All Months', null, null, applied.month);
    }

    // Update top 4 headline KPIs
    const s = data.summary || {};
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const totalBlocks = s.totalBlocks ?? 33;
    const blocksReporting = s.blocksReporting ?? 0;
    const challengesOpen = s.challengesRequiringSupport ?? 0;

    setTxt('sdKpiTotalBlocks', totalBlocks);
    setTxt('sdKpiBlocksReporting', `${blocksReporting}/${totalBlocks}`);
    setTxt('sdKpiSchoolVisits', s.schoolVisitsThisMonth ?? 0);
    setTxt('sdKpiChallengesOpen', challengesOpen);
    setTxt('superMetricBlocks', totalBlocks);

    // Sync Super Admin Sidebar, Sub-Tab & Overview Launcher badges
    const chBadge = document.getElementById('saDockBadgeChallenges');
    if (chBadge) {
      chBadge.textContent = challengesOpen;
      chBadge.classList.toggle('badge-hot', challengesOpen > 0);
    }
    const monChBadge = document.getElementById('saMonChallengesBadge');
    if (monChBadge) {
      monChBadge.textContent = challengesOpen;
      monChBadge.classList.toggle('badge-hot', challengesOpen > 0);
    }
    setTxt('superCartMonitoringPill', `${blocksReporting}/${totalBlocks} Reporting`);
    setTxt('superCartMonitoringCount', `${blocksReporting}/${totalBlocks} Blocks Active • ${challengesOpen} Challenge${challengesOpen === 1 ? '' : 's'}`);

    const activeFilterCount = Object.values(applied).filter(v => v && v !== 'all').length;
    setTxt('sdActiveFilterCount', activeFilterCount > 0 ? `${activeFilterCount} Active` : 'All');

    if (typeof this.renderSuperAdminPriorityQueue === 'function') {
      this.renderSuperAdminPriorityQueue();
    }

    // Render 5 Monthly Implementation Progress Bars
    const m = data.monthlyStatus || {};
    const bars = [
      { label: 'Teachers completing prescribed activities', pct: m.teachersCompletingActivitiesPct || 0, color: '#10B981' },
      { label: 'School Heads conducting classroom observations', pct: m.headsConductingObservationsPct || 0, color: '#38BDF8' },
      { label: 'School Heads conducting fortnightly discussions', pct: m.headsConductingDiscussionsPct || 0, color: '#A78BFA' },
      { label: 'Blocks submitting monthly reports', pct: m.blocksSubmittingReportsPct || 0, color: '#F59E0B' },
      { label: 'Teachers uploading learning evidence', pct: m.teachersUploadingEvidencePct || 0, color: '#EC4899' }
    ];
    const barsEl = document.getElementById('sdMonthlyBarsContainer');
    if (barsEl) {
      barsEl.innerHTML = bars.map(b => {
        const barColor = b.pct >= 75 ? '#10B981' : (b.pct >= 40 ? '#F59E0B' : '#EF4444');
        return `
          <div style="margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
              <span style="color:#E2E8F0; font-weight:600;">${this._esc(b.label)}</span>
              <strong style="color:${barColor};">${b.pct}%</strong>
            </div>
            <div style="height:8px; background:rgba(148,163,184,0.18); border-radius:999px; overflow:hidden;">
              <div style="width:${b.pct}%; height:100%; background:${barColor}; border-radius:999px; transition:width 0.4s ease;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Automatic Pending Reminders
    const remEl = document.getElementById('sdPendingReminders');
    if (remEl) {
      const rems = data.pendingReminders || [];
      remEl.innerHTML = rems.length
        ? rems.map(r => `<div style="background:rgba(245,158,11,0.14); border:1px solid rgba(245,158,11,0.35); border-radius:8px; padding:8px 12px; font-size:11.5px; color:#FDE68A;">⏰ ${this._esc(r.text)}</div>`).join('')
        : `<div style="background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.35); border-radius:8px; padding:8px 12px; font-size:11.5px; color:#6EE7B7;">✅ All monitored blocks and schools are up to date for this filter.</div>`;
    }

    // 33-Block Consolidated Table
    const blkTableEl = document.getElementById('sdBlocksSummaryBody');
    if (blkTableEl) {
      const rows = data.blockWiseSummary || [];
      blkTableEl.innerHTML = rows.map(b => `
        <tr style="border-bottom:1px solid rgba(148,163,184,0.12);">
          <td style="padding:8px; font-weight:700; color:#F8FAFC;">${this._esc(b.blockName)} <span style="font-size:10px; color:#94A3B8;">(${this._esc(b.blockCode)})</span></td>
          <td style="padding:8px; color:#CBD5E1;">${this._esc(b.districtName)}</td>
          <td style="padding:8px; color:#93C5FD; font-size:11px;">${this._esc(b.dietName)}</td>
          <td style="padding:8px; text-align:center; color:#F8FAFC;">${b.visitsCount}</td>
          <td style="padding:8px; text-align:center; color:#38BDF8;">${b.schoolHeadObservations}</td>
          <td style="padding:8px; text-align:center; color:#C084FC;">${b.fortnightlyDiscussions}</td>
          <td style="padding:8px; text-align:center;">${b.monthlyReportSubmitted ? '✅ Yes' : '⏳ Pending'}</td>
          <td style="padding:8px; text-align:center; color:${b.openChallengesCount > 0 ? '#FCA5A5' : '#6EE7B7'}; font-weight:700;">${b.openChallengesCount}</td>
          <td style="padding:8px; text-align:center;">${this._statusBadge(b.status)}</td>
        </tr>
      `).join('');
    }

    // Render Challenges & Academic Handholding Desk (Master User)
    this.renderChallengesList('sdChallengesList', data.challenges || [], true);

    // Render School Head Reviews & Block Consolidated Reports summary for Master User
    const reviewsEl = document.getElementById('sdSchoolAndBlockReportsList');
    if (reviewsEl) {
      const bReports = (data.blockReports || []).slice(0, 6);
      const sReviews = (data.schoolReviews || []).slice(0, 6);
      let html = '';
      if (bReports.length) {
        html += `<div style="margin-bottom:10px;"><strong style="font-size:12px; color:#34D399;">📦 Block Consolidated Monthly Reports (${bReports.length})</strong></div>`;
        html += bReports.map(r => `
          <div style="background:rgba(15,23,42,0.65); border:1px solid rgba(16,185,129,0.28); border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:12px;">
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
              <strong style="color:#F8FAFC;">${this._esc(r.block_name)} • ${this._esc(r.month)}</strong>
              <span style="color:#6EE7B7; font-size:11px;">${r.total_visits_in_month} visits • ${r.schools_covered} schools</span>
            </div>
            <p style="color:#CBD5E1; margin-top:4px;"><strong>Observations:</strong> ${this._esc(r.key_observations)}</p>
            <p style="color:#93C5FD; margin-top:2px;"><strong>Handholding:</strong> ${this._esc(r.academic_handholding_summary || '—')}</p>
            <p style="color:#FDE68A; margin-top:2px;"><strong>Recommendations:</strong> ${this._esc(r.recommendations || '—')}</p>
          </div>
        `).join('');
      }
      if (sReviews.length) {
        html += `<div style="margin:12px 0 8px;"><strong style="font-size:12px; color:#38BDF8;">🏫 School Head Observations & Fortnightly Discussions (${sReviews.length})</strong></div>`;
        html += sReviews.map(r => `
          <div style="background:rgba(15,23,42,0.65); border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:12px;">
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
              <strong style="color:#F8FAFC;">${this._esc(r.school_name)} • ${this._esc(r.month)}</strong>
              <span style="color:#7DD3FC; font-size:11px;">👁️ ${r.classroom_observations_count} Observations • 💬 ${r.fortnightly_discussions_count} Discussions</span>
            </div>
            <p style="color:#CBD5E1; margin-top:4px;"><strong>Fortnightly Discussion Points:</strong> ${this._esc(r.fortnightly_discussion_notes || '—')}</p>
            <p style="color:#FCA5A5; margin-top:2px;"><strong>Support Needed:</strong> ${this._esc(r.support_required || 'None')}</p>
          </div>
        `).join('');
      }
      reviewsEl.innerHTML = html || `<p style="font-size:12px; color:#94A3B8;">No consolidated reports match the selected filter yet.</p>`;
    }
  },

  resetStateDashboardFilters() {
    ['sdFilterDiet', 'sdFilterDistrict', 'sdFilterBlock', 'sdFilterSchool', 'sdFilterGrade', 'sdFilterMonth'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = 'all';
    });
    this.loadMasterStateDashboard();
  },

  async export33BlockProgressCsv() {
    try {
      await ApiService.download33BlockProgressCsv();
      this.showToast('📥 33-Block Consolidated Progress CSV downloaded!');
    } catch (err) {
      alert('Failed to download progress CSV report.');
    }
  },

  printStateProgressPdf() {
    const data = this._stateDashboardCache;
    if (!data) {
      window.print();
      return;
    }
    const s = data.summary || {};
    const m = data.monthlyStatus || {};
    const rowsHtml = (data.blockWiseSummary || []).map(b => `
      <tr>
        <td>${this._esc(b.blockName)}</td>
        <td>${this._esc(b.districtName)}</td>
        <td>${this._esc(b.dietName)}</td>
        <td>${b.visitsCount}</td>
        <td>${b.schoolHeadObservations}</td>
        <td>${b.fortnightlyDiscussions}</td>
        <td>${b.monthlyReportSubmitted ? 'Yes' : 'Pending'}</td>
        <td>${b.openChallengesCount}</td>
        <td>${this._esc(b.status)}</td>
      </tr>
    `).join('');
    const w = window.open('', '_blank', 'width=1000,height=750');
    if (!w) { window.print(); return; }
    w.document.write(`<!DOCTYPE html><html><head><title>Kuzu Phonics State Progress Report</title><style>
      body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}
      h1{margin:0 0 4px;font-size:20px} .sub{color:#475569;margin-bottom:16px;font-size:13px}
      .kpis{display:flex;gap:12px;margin-bottom:16px} .kpi{flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:10px}
      table{width:100%;border-collapse:collapse;font-size:12px;margin-top:12px}
      th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left} th{background:#f1f5f9}
    </style></head><body>
      <h1>Kuzu Phonics — Statewide Implementation Progress Report (DIET Gangtok, Govt. of Sikkim)</h1>
      <div class="sub">Generated on ${new Date().toLocaleString()} • Covers all ${s.totalBlocks} Blocks</div>
      <div class="kpis">
        <div class="kpi"><strong>Total Blocks:</strong> ${s.totalBlocks}</div>
        <div class="kpi"><strong>Blocks Reporting:</strong> ${s.blocksReporting}/${s.totalBlocks}</div>
        <div class="kpi"><strong>School Visits:</strong> ${s.schoolVisitsThisMonth}</div>
        <div class="kpi"><strong>Open Challenges:</strong> ${s.challengesRequiringSupport}</div>
      </div>
      <p style="font-size:12px;"><strong>Monthly Status:</strong> Teachers Activities: ${m.teachersCompletingActivitiesPct}% | Head Observations: ${m.headsConductingObservationsPct}% | Fortnightly Discussions: ${m.headsConductingDiscussionsPct}% | Block Reports: ${m.blocksSubmittingReportsPct}% | Learning Evidence: ${m.teachersUploadingEvidencePct}%</p>
      <table><thead><tr><th>Block</th><th>District</th><th>DIET</th><th>Visits</th><th>Head Obs.</th><th>Discussions</th><th>Monthly Report</th><th>Open Challenges</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <script>window.onload=function(){window.print();}</script>
    </body></html>`);
    w.document.close();
  },

  // ============================================================================
  // 2. SHARED TWO-WAY CHALLENGES & ACADEMIC SUPPORT RENDERER
  // ============================================================================
  renderChallengesList(containerId, challenges, canRespond = false) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!challenges || !challenges.length) {
      el.innerHTML = `<p style="font-size:12px; color:#94A3B8;">No challenges logged in this scope yet.</p>`;
      return;
    }

    el.innerHTML = challenges.map(c => {
      const responsesHtml = (c.responses || []).map(r => `
        <div style="margin-top:6px; padding:7px 10px; background:rgba(16,185,129,0.12); border-left:3px solid #10B981; border-radius:6px; font-size:11.5px;">
          <strong style="color:#6EE7B7;">🤝 ${this._esc(r.responder_name)} (${this._esc(r.responder_role)}):</strong>
          <span style="color:#E2E8F0;"> ${this._esc(r.feedback_text)}</span>
        </div>
      `).join('');

      const respondBox = canRespond && c.status !== 'RESOLVED' ? `
        <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
          <input id="chgReply_${this._esc(c.id)}" type="text" class="form-input" style="flex:1; min-width:180px; height:32px; font-size:11.5px;" placeholder="Write academic handholding feedback or resolution...">
          <button onclick="App.submitChallengeResponse('${this._esc(c.id)}', 'IN_PROGRESS')" class="task-action-btn-secondary" style="font-size:11px; padding:4px 10px;">💬 Respond</button>
          <button onclick="App.submitChallengeResponse('${this._esc(c.id)}', 'RESOLVED')" class="task-action-btn-primary" style="background:linear-gradient(135deg,#10B981,#059669); font-size:11px; padding:4px 10px;">✅ Mark Resolved</button>
        </div>
      ` : '';

      return `
        <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(148,163,184,0.2); border-radius:10px; padding:12px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
            <strong style="font-size:12.5px; color:#F8FAFC;">${this._esc(c.category)} — ${this._esc(c.school_name || c.block_name || 'Sikkim')}</strong>
            ${this._statusBadge(c.status)}
          </div>
          <div style="font-size:11px; color:#94A3B8; margin-bottom:5px;">
            Reported by ${this._esc(c.reported_by_name)} (${this._esc(c.reported_by_role)}) • ${this._esc(c.block_name || '')} • ${this._esc(c.month || '')}
          </div>
          <p style="font-size:12px; color:#E2E8F0; margin-bottom:3px;"><strong>Challenge:</strong> ${this._esc(c.challenge_text)}</p>
          <p style="font-size:11.5px; color:#FDE68A;"><strong>Support Requested:</strong> ${this._esc(c.support_required || '—')}</p>
          ${responsesHtml}
          ${respondBox}
        </div>
      `;
    }).join('');
  },

  async submitChallengeResponse(challengeId, status) {
    const input = document.getElementById(`chgReply_${challengeId}`);
    const text = input?.value?.trim();
    if (!text) {
      alert('Please enter your academic support feedback or follow-up action.');
      return;
    }
    const res = await ApiService.respondToChallenge(challengeId, text, status);
    if (res.success) {
      this.showToast(`✅ ${res.message}`);
      if (this.currentUser?.role === 'SUPER_ADMIN') await this.loadMasterStateDashboard();
      if (this.currentUser?.role === 'BLOCK_ADMIN') await this.loadBlockMonitoringExtras();
    } else {
      alert(res.message || 'Could not record response.');
    }
  },

  // ============================================================================
  // 3. TEACHER — MY ACTIVITY CALENDAR (WEEKLY 5-ACTIVITY CHECKLIST & CHALLENGES)
  // ============================================================================
  async loadTeacherActivityCalendar(fromFilterChange = false) {
    const gradeEl = document.getElementById('teacherCalGrade');
    if (!fromFilterChange && gradeEl && this.currentUser?.assigned_grade && this.currentUser.assigned_grade !== 'NONE') {
      gradeEl.value = this.currentUser.assigned_grade;
    }
    const data = await ApiService.getTeacherCalendar();
    const monthVal = document.getElementById('teacherCalMonth')?.value || 'March 2027';
    const weekVal = document.getElementById('teacherCalWeek')?.value || 'Week 1';
    const gradeVal = (document.getElementById('teacherCalGrade')?.value || 'LKG').toUpperCase();

    const chEl = document.getElementById('teacherCalChallenges');
    const supEl = document.getElementById('teacherCalSupport');
    const monChk = document.getElementById('teacherCalMonthlyDone');
    const refWorkedEl = document.getElementById('teacherCalRefWorked');
    const refSupportEl = document.getElementById('teacherCalRefSupport');

    const match = (data.checklists || []).find(
      c => c.month === monthVal && c.week_label === weekVal && String(c.grade || '').toUpperCase() === gradeVal
    );
    if (match && Array.isArray(match.activities) && match.activities.length) {
      this._teacherWeeklyDraft = match.activities.map(a => ({ ...a }));
      if (chEl) chEl.value = match.challenges || '';
      if (supEl) supEl.value = match.support_required || '';
      if (monChk) monChk.checked = Boolean(match.monthly_completed);
      if (refWorkedEl) refWorkedEl.value = match.reflection_worked_well || '';
      if (refSupportEl) refSupportEl.value = match.reflection_needs_support || '';
      this._savedUkgReadiness = Array.isArray(match.ukg_readiness_checked) ? match.ukg_readiness_checked : [];
    } else {
      const defaults = Array.isArray(data.defaultActivities) && data.defaultActivities.length
        ? data.defaultActivities
        : [
            { key: 'listening', label: 'Listening and sound discrimination', status: 'PENDING' },
            { key: 'rhyming', label: 'Rhyming activities', status: 'PENDING' },
            { key: 'letter_sound', label: 'Letter sound activities', status: 'PENDING' },
            { key: 'blending', label: 'Blending and segmenting', status: 'PENDING' },
            { key: 'revision', label: 'Revision through games and activities', status: 'PENDING' }
          ];
      this._teacherWeeklyDraft = defaults.map(a => ({ ...a, status: 'PENDING' }));
      if (chEl) chEl.value = '';
      if (supEl) supEl.value = '';
      if (monChk) monChk.checked = false;
      if (refWorkedEl) refWorkedEl.value = '';
      if (refSupportEl) refSupportEl.value = '';
      this._savedUkgReadiness = [];
    }
    this.renderTeacherWeeklyActivities();
    await this.renderTeacherCalendarGuideBanner(gradeVal, monthVal, weekVal);

    // Load Teacher's reported challenges & mentor responses
    const chData = await ApiService.getChallenges();
    this.renderChallengesList('teacherChallengesFeed', chData.challenges || [], false);
  },

  async ensureTeachersGuidesLoaded() {
    if (this._teachersGuides2027) return this._teachersGuides2027;
    const res = await ApiService.getTeachersGuide();
    if (res && res.success && res.guides) {
      this._teachersGuides2027 = res.guides;
    }
    return this._teachersGuides2027 || null;
  },

  async renderTeacherCalendarGuideBanner(gradeVal, monthVal, weekVal) {
    const guides = await this.ensureTeachersGuidesLoaded();
    const gKey = ['NURSERY', 'LKG', 'UKG'].includes(gradeVal) ? gradeVal : 'LKG';
    const guide = guides?.[gKey];
    const titleEl = document.getElementById('teacherCalGuideTitle');
    const metaEl = document.getElementById('teacherCalGuideMeta');
    const ukgBox = document.getElementById('teacherUkgReadinessBox');
    const ukgList = document.getElementById('teacherUkgReadinessList');

    if (guide && titleEl && metaEl) {
      const monthUpper = String(monthVal || '').split(' ')[0].toUpperCase();
      const mod = (guide.modules || []).find(m => String(m.month_name || '').toUpperCase() === monthUpper);
      const weekStep = mod?.weekly_routine?.find(w => w.week === weekVal) || {
        focus: weekVal === 'Week 1' ? 'Introduce' : (weekVal === 'Week 2' ? 'Practice' : (weekVal === 'Week 3' ? 'Repeat & Reinforce' : 'Revise & Observe')),
        detail: '10–15 minutes daily playful phonics activities.'
      };

      titleEl.textContent = mod
        ? `${gKey === 'NURSERY' ? 'Nursery' : 'Class ' + gKey} • ${monthVal}: ${mod.theme_name}`
        : `${gKey === 'NURSERY' ? 'Nursery' : 'Class ' + gKey} • ${monthVal} (Official 2027 Guide)`;

      const showcasePill = mod?.parent_showcase
        ? `<div style="margin-top:4px; color:#FBCFE8; font-weight:700;">🎉 ${this._esc(mod.parent_showcase)}</div>`
        : '';
      metaEl.innerHTML = `
        <div><strong>${this._esc(weekVal)} Routine (${this._esc(weekStep.focus)}):</strong> ${this._esc(weekStep.detail)}</div>
        ${mod?.tlm ? `<div style="margin-top:2px; color:#A7F3D0;"><strong>🧰 TLM:</strong> ${this._esc(mod.tlm)}</div>` : ''}
        ${showcasePill}
      `;
    }

    // Show UKG 10-Point Readiness Checklist automatically for UKG March 2027
    if (ukgBox && ukgList) {
      const isUkgMarch = gKey === 'UKG' && String(monthVal || '').toLowerCase().startsWith('march');
      const items = guide?.readiness_checklist_10 || [];
      if (isUkgMarch && items.length) {
        const savedSet = new Set(this._savedUkgReadiness || []);
        ukgBox.style.display = 'block';
        ukgList.innerHTML = items.map((item, idx) => `
          <label style="display:flex; align-items:flex-start; gap:6px; cursor:pointer; background:rgba(15,23,42,0.55); padding:6px 8px; border-radius:6px;">
            <input type="checkbox" class="ukg-readiness-chk" value="${idx}" ${savedSet.has(idx) ? 'checked' : ''} style="margin-top:2px;">
            <span>${idx + 1}. ${this._esc(item)}</span>
          </label>
        `).join('');
      } else {
        ukgBox.style.display = 'none';
      }
    }

    // Also keep the Student Submission Modal's Grade Observation Rubric synchronized
    this.updateSubmissionGradeRubricGuide(gKey);
  },

  async updateSubmissionGradeRubricGuide(gradeKey = null) {
    const el = document.getElementById('submissionGradeRubricGuide');
    if (!el) return;
    const guides = await this.ensureTeachersGuidesLoaded();
    const g = (gradeKey || this.activeGrade || this.currentUser?.assigned_grade || 'LKG').toUpperCase();
    const rubric = guides?.[g]?.observation_rubric || guides?.LKG?.observation_rubric;
    if (!rubric) return;
    el.innerHTML = `
      <div style="font-weight:800; color:#7DD3FC; margin-bottom:4px;">📋 Official 2027 ${g === 'NURSERY' ? 'Nursery' : 'Class ' + g} Simple Observation Checklist (No Formal Exam)</div>
      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:4px;">
        ${(rubric.skills || []).map(s => `<span style="background:rgba(15,23,42,0.75); border:1px solid rgba(56,189,248,0.35); padding:2px 8px; border-radius:999px; font-size:10.5px; color:#E0F2FE;">✓ ${this._esc(s.label)}</span>`).join('')}
      </div>
      <div style="font-size:10.5px; color:#94A3B8;">${this._esc(rubric.note || '')}</div>
    `;
  },

  openCurrentGradeCalendarGuide() {
    const g = (document.getElementById('teacherCalGrade')?.value || this.activeGrade || 'LKG').toUpperCase();
    this.roadmapGradeFilter = ['NURSERY', 'LKG', 'UKG'].includes(g) ? g : 'LKG';
    if (this.navigateTo) this.navigateTo('roadmap');
  },

  openCalendarPosterModal(posterSrc, titleText) {
    const img = document.getElementById('calendarPosterImg');
    const title = document.getElementById('calendarPosterTitle');
    if (img) img.src = posterSrc;
    if (title) title.textContent = titleText || '📅 Official 2027 Kuzu Phonics Calendar';
    document.getElementById('calendarPosterModal')?.classList.add('active');
  },

  closeCalendarPosterModal() {
    document.getElementById('calendarPosterModal')?.classList.remove('active');
  },

  async render2027TeachersGuideHero(gradeFilter = 'LKG') {
    const heroEl = document.getElementById('roadmapTeachersGuideHero');
    if (!heroEl) return;
    const guides = await this.ensureTeachersGuidesLoaded();
    if (!guides) return;

    if (gradeFilter === 'ALL') {
      heroEl.innerHTML = `
        <div class="card" style="border-left:4px solid #38BDF8; padding:14px;">
          <strong style="font-size:13.5px; color:#F8FAFC; display:block; margin-bottom:8px;">📅 Official 2027 Kuzu Phonics Calendars (Tap any Poster to View Full-Screen)</strong>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
            ${['NURSERY', 'LKG', 'UKG'].map(g => {
              const gd = guides[g];
              return `
                <div onclick="App.openCalendarPosterModal('${this._esc(gd.calendar_poster)}', '${this._esc(gd.title)}')" style="cursor:pointer; background:rgba(15,23,42,0.75); border:1px solid rgba(56,189,248,0.35); border-radius:10px; padding:8px; text-align:center;">
                  <img src="${this._esc(gd.calendar_poster)}" alt="${this._esc(g)} Calendar 2027" style="width:100%; height:145px; object-fit:cover; object-position:top; border-radius:6px; margin-bottom:6px;">
                  <strong style="font-size:12px; color:#7DD3FC;">🔍 ${g === 'NURSERY' ? 'Nursery' : 'Class ' + g} Calendar 2027</strong>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
      return;
    }

    const g = guides[gradeFilter] || guides.LKG;
    const bridgeHtml = Array.isArray(g.ukg_march_bridge_weeks) && g.ukg_march_bridge_weeks.length
      ? `<div style="margin-top:10px; background:rgba(124,58,237,0.12); border:1px solid rgba(167,139,250,0.38); border-radius:10px; padding:10px 12px;">
           <strong style="font-size:12px; color:#DDD6FE; display:block; margin-bottom:6px;">🌉 UKG March 2027: 4-Week Phonics Readiness Bridge (Revision of Nursery &amp; LKG)</strong>
           <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px;">
             ${g.ukg_march_bridge_weeks.map(w => `
               <div style="background:rgba(15,23,42,0.7); border-radius:8px; padding:8px; font-size:11px; color:#CBD5E1;">
                 <strong style="color:#C4B5FD;">${this._esc(w.week)}: ${this._esc(w.area)}</strong>
                 <div style="margin-top:3px;">${(w.activities || []).slice(0, 3).map(a => `• ${this._esc(a)}`).join('<br>')}</div>
                 ${w.youtube_url ? `<a href="${this._esc(w.youtube_url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin-top:4px; color:#FCA5A5; font-weight:700; text-decoration:none;">▶ ${this._esc(w.youtube_label)}</a>` : ''}
               </div>
             `).join('')}
           </div>
         </div>`
      : '';

    const rubric = g.observation_rubric || {};
    heroEl.innerHTML = `
      <div class="card" style="border-left:4px solid #38BDF8; padding:14px;">
        <div style="display:grid; grid-template-columns:minmax(150px, 210px) 1fr; gap:14px; align-items:start;">
          <div onclick="App.openCalendarPosterModal('${this._esc(g.calendar_poster)}', '${this._esc(g.title)}')" style="cursor:pointer; text-align:center;">
            <img src="${this._esc(g.calendar_poster)}" alt="${this._esc(g.title)}" style="width:100%; border-radius:10px; border:1.5px solid rgba(56,189,248,0.45); box-shadow:0 6px 18px rgba(0,0,0,0.35);">
            <div style="margin-top:5px; font-size:11px; font-weight:800; color:#7DD3FC;">🔍 Tap Poster to Zoom Full-Screen</div>
          </div>
          <div>
            <span style="font-size:10.5px; font-weight:800; color:#38BDF8; text-transform:uppercase;">📖 OFFICIAL DIET GANGTOK MONTHLY TEACHER'S GUIDE</span>
            <h4 style="font-family:'Outfit'; font-size:16px; color:#F8FAFC; margin:2px 0 6px;">${this._esc(g.title)}</h4>
            <p style="font-size:11.5px; color:#CBD5E1; line-height:1.45; margin-bottom:6px;"><strong>Purpose:</strong> ${this._esc(g.purpose)}</p>
            <p style="font-size:11.5px; color:#A7F3D0; line-height:1.45; margin-bottom:8px;"><strong>Role of Teacher:</strong> ${this._esc(g.role_of_teacher)}</p>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:8px;">
              <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:8px 10px; font-size:11px; color:#E2E8F0;">
                <strong style="color:#FDE047; display:block; margin-bottom:4px;">💡 How to Use This Planner (${this._esc(g.daily_duration)})</strong>
                ${(g.how_to_use || []).map(tip => `<div style="margin-bottom:2px;">• ${this._esc(tip)}</div>`).join('')}
              </div>
              <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:8px 10px; font-size:11px; color:#E2E8F0;">
                <strong style="color:#6EE7B7; display:block; margin-bottom:4px;">🎯 Expected Outcomes &amp; Parent Showcases</strong>
                ${(g.expected_outcomes || []).map(o => `<div style="margin-bottom:2px;">✓ ${this._esc(o)}</div>`).join('')}
                <div style="margin-top:6px; border-top:1px solid rgba(255,255,255,0.08); padding-top:4px; color:#FBCFE8;">
                  ${(g.parent_showcases || []).map(ps => `<div>🎉 <strong>${this._esc(ps.title)}</strong></div>`).join('')}
                </div>
              </div>
            </div>
            <div style="margin-top:8px; background:rgba(15,23,42,0.7); border:1px solid rgba(56,189,248,0.28); border-radius:8px; padding:8px 10px; font-size:11px; color:#E0F2FE;">
              <strong style="color:#7DD3FC;">📋 Simple Observation Checklist (B / D / P — No Formal Exams):</strong>
              <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:4px;">
                ${(rubric.skills || []).map(sk => `<span style="background:rgba(56,189,248,0.16); padding:2px 8px; border-radius:999px; font-size:10.5px;">${this._esc(sk.label)}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>
        ${bridgeHtml}
      </div>
    `;
  },

  setTeacherActivityStatus(index, status) {
    if (!this._teacherWeeklyDraft[index]) return;
    this._teacherWeeklyDraft[index].status = status;
    this.renderTeacherWeeklyActivities();
  },

  renderTeacherWeeklyActivities() {
    const listEl = document.getElementById('teacherCalActivitiesList');
    const barEl = document.getElementById('teacherCalProgressBar');
    const pctEl = document.getElementById('teacherCalProgressPct');
    const cntEl = document.getElementById('teacherCalCompletedLabel');
    if (!listEl) return;

    const total = this._teacherWeeklyDraft.length || 5;
    const completed = this._teacherWeeklyDraft.filter(a => a.status === 'COMPLETED').length;
    const partial = this._teacherWeeklyDraft.filter(a => a.status === 'PARTIAL').length;
    const pct = Math.round(((completed + partial * 0.5) / total) * 100);
    const barColor = pct >= 80 ? '#10B981' : (pct >= 40 ? '#F59E0B' : '#EF4444');

    if (barEl) { barEl.style.width = `${pct}%`; barEl.style.background = barColor; }
    if (pctEl) { pctEl.textContent = `${pct}%`; pctEl.style.color = barColor; }
    if (cntEl) cntEl.textContent = `${completed} of ${total} activities completed${partial ? ` (${partial} partial)` : ''}`;

    const pillBtn = (idx, st, label, activeBg) => {
      const active = this._teacherWeeklyDraft[idx].status === st;
      return `<button type="button" onclick="App.setTeacherActivityStatus(${idx}, '${st}')" style="padding:4px 9px; border-radius:999px; font-size:10.5px; font-weight:800; cursor:pointer; border:1px solid ${active ? activeBg : 'rgba(148,163,184,0.28)'}; background:${active ? activeBg : 'transparent'}; color:${active ? '#0F172A' : '#CBD5E1'};">${label}</button>`;
    };

    listEl.innerHTML = this._teacherWeeklyDraft.map((act, idx) => `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:9px 12px; background:rgba(15,23,42,0.65); border:1px solid rgba(148,163,184,0.18); border-radius:10px; margin-bottom:7px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:14px;">${act.status === 'COMPLETED' ? '✅' : (act.status === 'PARTIAL' ? '◐' : '⬜')}</span>
          <span style="font-size:12.5px; font-weight:600; color:#F8FAFC;">${this._esc(act.label)}</span>
        </div>
        <div style="display:flex; gap:5px;">
          ${pillBtn(idx, 'COMPLETED', 'Completed', '#34D399')}
          ${pillBtn(idx, 'PARTIAL', 'Partial', '#FBBF24')}
          ${pillBtn(idx, 'PENDING', 'Pending', '#F87171')}
        </div>
      </div>
    `).join('');
  },

  async saveTeacherWeeklyCalendar() {
    const ukgChecks = [...document.querySelectorAll('.ukg-readiness-chk:checked')].map(el => Number(el.value));
    const payload = {
      grade: document.getElementById('teacherCalGrade')?.value || this.currentUser?.assigned_grade || 'LKG',
      month: document.getElementById('teacherCalMonth')?.value || 'March 2027',
      week_label: document.getElementById('teacherCalWeek')?.value || 'Week 1',
      activities: this._teacherWeeklyDraft,
      monthly_completed: Boolean(document.getElementById('teacherCalMonthlyDone')?.checked),
      challenges: document.getElementById('teacherCalChallenges')?.value?.trim() || '',
      support_required: document.getElementById('teacherCalSupport')?.value?.trim() || '',
      reflection_worked_well: document.getElementById('teacherCalRefWorked')?.value?.trim() || '',
      reflection_needs_support: document.getElementById('teacherCalRefSupport')?.value?.trim() || '',
      ukg_readiness_checked: ukgChecks
    };
    const res = await ApiService.saveTeacherCalendar(payload);
    if (res.success) {
      this.showToast(`✅ ${res.message}`);
      await this.loadTeacherActivityCalendar();
    } else {
      alert(res.message || 'Could not save weekly activity calendar.');
    }
  },

  // ============================================================================
  // 4. SCHOOL HEAD — MONTHLY CHECKLIST, OBSERVATIONS, DISCUSSIONS & FEEDBACK
  // ============================================================================
  async loadSchoolHeadMonitoringExtras() {
    const [revData, evData, chData] = await Promise.all([
      ApiService.getSchoolHeadReviews(),
      ApiService.getSchoolTeacherEvidence(),
      ApiService.getChallenges()
    ]);

    // Populate Teacher Progress & Evidence Review cards (Nursery / LKG / UKG)
    const evEl = document.getElementById('schoolTeacherEvidenceList');
    if (evEl) {
      const teachers = evData.teachers || [];
      evEl.innerHTML = teachers.length ? teachers.map(t => `
        <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(56,189,248,0.25); border-radius:10px; padding:12px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <div>
              <strong style="color:#F8FAFC; font-size:13px;">👩‍🏫 ${this._esc(t.full_name)}</strong>
              <span style="margin-left:6px; font-size:10.5px; font-weight:800; color:#38BDF8; background:rgba(56,189,248,0.18); padding:2px 8px; border-radius:999px;">${this._esc(t.assigned_grade)}</span>
            </div>
            ${this._statusBadge(t.status)}
          </div>
          <div style="font-size:11.5px; color:#CBD5E1; margin-top:6px;">
            📅 Weekly Calendar: <strong>${this._esc(t.weeklyActivitiesDone)} (${t.weeklyCompletionPct}%)</strong> (${this._esc(t.latestMonth)}) • 📹 Uploads: <strong>${t.submissionsCount}</strong>
          </div>
          ${t.latestNotes ? `<p style="font-size:11.5px; color:#94A3B8; margin-top:4px;">Latest Note: "${this._esc(t.latestNotes)}"</p>` : ''}
          <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
            <input id="shFeedback_${this._esc(t.id)}" type="text" class="form-input" style="flex:1; min-width:180px; height:32px; font-size:11.5px;" placeholder="Provide constructive academic feedback to ${this._esc(t.full_name)}...">
            <button onclick="App.submitSchoolHeadTeacherFeedback('${this._esc(t.id)}')" class="task-action-btn-primary" style="font-size:11px; padding:4px 12px;">🌟 Send Feedback</button>
          </div>
        </div>
      `).join('') : `<p style="font-size:12px; color:#94A3B8;">No teachers mapped to this school yet.</p>`;
    }

    // Show submitted School Head Monthly Reviews history
    const histEl = document.getElementById('schoolHeadReviewsHistory');
    if (histEl) {
      const reviews = revData.reviews || [];
      histEl.innerHTML = reviews.length ? reviews.map(r => `
        <div style="background:rgba(15,23,42,0.65); border:1px solid rgba(16,185,129,0.28); border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:12px;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
            <strong style="color:#F8FAFC;">📅 ${this._esc(r.month)} Review</strong>
            <span style="color:#6EE7B7; font-size:11px;">👁️ ${r.classroom_observations_count} Observations • 💬 ${r.fortnightly_discussions_count} Fortnightly Discussions</span>
          </div>
          <p style="color:#CBD5E1; margin-top:4px;"><strong>Discussion Dates & Key Points:</strong> ${this._esc(r.fortnightly_dates || '—')} — ${this._esc(r.fortnightly_discussion_notes || '—')}</p>
          <p style="color:#93C5FD; margin-top:2px;"><strong>Academic Support Provided:</strong> ${this._esc(r.academic_support_provided || '—')}</p>
          <p style="color:#FDE68A; margin-top:2px;"><strong>Support Needed from Block/DIET:</strong> ${this._esc(r.support_required || 'None')}</p>
        </div>
      `).join('') : `<p style="font-size:12px; color:#94A3B8;">No monthly review submitted yet.</p>`;
    }

    this.renderChallengesList('schoolHeadChallengesList', chData.challenges || [], true);
  },

  async handleSchoolHeadPhotosSelect(event) {
    const files = Array.from(event.target.files || []).slice(0, 3);
    const preview = document.getElementById('shPhotoPreviews');
    this._schoolHeadEvidencePhotos = [];
    if (preview) preview.innerHTML = '';

    for (const file of files) {
      const formData = new FormData();
      formData.append('media', file);
      try {
        const res = await fetch(`${API_BASE_URL}/submissions/upload-media`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${OfflineStore.getToken() || ''}` },
          body: formData
        });
        const data = await res.json();
        if (data.success && data.media?.url) {
          this._schoolHeadEvidencePhotos.push(data.media.url);
          if (preview) {
            preview.innerHTML += `<img src="${this._esc(data.media.url)}" alt="Observation Photo" style="width:46px; height:46px; object-fit:cover; border-radius:6px; border:1px solid #38BDF8;">`;
          }
        }
      } catch (_) {}
    }
    if (this._schoolHeadEvidencePhotos.length) {
      this.showToast(`📸 Uploaded ${this._schoolHeadEvidencePhotos.length} observation photo(s).`);
    }
  },

  async submitSchoolHeadMonthlyReview() {
    const payload = {
      month: document.getElementById('shReviewMonth')?.value || 'December 2026',
      classroom_observations_count: Number(document.getElementById('shObservationsCount')?.value) || 0,
      fortnightly_discussions_count: Number(document.getElementById('shDiscussionsCount')?.value) || 0,
      fortnightly_dates: document.getElementById('shDiscussionDates')?.value?.trim() || '',
      fortnightly_discussion_notes: document.getElementById('shDiscussionNotes')?.value?.trim() || '',
      reviewed_weekly_activities: Boolean(document.getElementById('shChkWeekly')?.checked),
      reviewed_monthly_completion: Boolean(document.getElementById('shChkMonthly')?.checked),
      reviewed_learning_progress: Boolean(document.getElementById('shChkProgress')?.checked),
      provided_academic_feedback: Boolean(document.getElementById('shChkFeedback')?.checked),
      reviewed_photos_videos: Boolean(document.getElementById('shChkMedia')?.checked),
      challenges_faced: document.getElementById('shChallengesFaced')?.value?.trim() || '',
      academic_support_provided: document.getElementById('shAcademicSupport')?.value?.trim() || '',
      support_required: document.getElementById('shSupportRequired')?.value?.trim() || '',
      evidence_photos: this._schoolHeadEvidencePhotos
    };

    const res = await ApiService.saveSchoolHeadReview(payload);
    if (res.success) {
      this.showToast(`✅ ${res.message}`);
      await this.loadSchoolHeadMonitoringExtras();
    } else {
      alert(res.message || 'Could not save School Head monthly review.');
    }
  },

  async submitSchoolHeadTeacherFeedback(teacherId) {
    const input = document.getElementById(`shFeedback_${teacherId}`);
    const text = input?.value?.trim();
    if (!text) {
      alert('Please write academic feedback for the teacher first.');
      return;
    }
    const res = await ApiService.sendTeacherAcademicFeedback(teacherId, text);
    if (res.success) {
      if (input) input.value = '';
      this.showToast(`🌟 ${res.message}`);
      await this.loadSchoolHeadMonitoringExtras();
    } else {
      alert(res.message || 'Could not send feedback.');
    }
  },

  // ============================================================================
  // 5. BLOCK-LEVEL USER (AEOs/CRCCs) — 8-POINT VISIT CHECKLIST, SCHOOL HEAD
  //    RECORDS, MONTHLY BLOCK REPORT TO DIET & CHALLENGE FOLLOW-UP
  // ============================================================================
  getBlockChecklist8Values() {
    const keys = [
      'activities_regular', 'calendar_aligned', 'tlm_utilized', 'children_participating',
      'progress_records', 'head_observations', 'fortnightly_discussions', 'evidence_uploaded'
    ];
    const result = {};
    keys.forEach(k => {
      const checked = document.querySelector(`input[name="vc8_${k}"]:checked`);
      result[k] = checked ? checked.value : 'YES';
    });
    return result;
  },

  async loadBlockMonitoringExtras() {
    const [reviewsData, reportsData, chData] = await Promise.all([
      ApiService.getSchoolHeadReviews(),
      ApiService.getBlockMonthlyReports(),
      ApiService.getChallenges()
    ]);

    // Show School Head Checklists submitted within this Block
    const shEl = document.getElementById('blockSchoolHeadReviewsList');
    if (shEl) {
      const reviews = reviewsData.reviews || [];
      shEl.innerHTML = reviews.length ? reviews.map(r => `
        <div style="background:rgba(15,23,42,0.65); border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:12px;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
            <strong style="color:#F8FAFC;">🏫 ${this._esc(r.school_name)} (${this._esc(r.month)})</strong>
            <span style="color:#7DD3FC; font-size:11px;">👁️ ${r.classroom_observations_count} Obs • 💬 ${r.fortnightly_discussions_count} Discussions</span>
          </div>
          <p style="color:#CBD5E1; margin-top:4px;"><strong>Fortnightly Notes:</strong> ${this._esc(r.fortnightly_discussion_notes || '—')}</p>
          <p style="color:#FDE68A; margin-top:2px;"><strong>Support Needed:</strong> ${this._esc(r.support_required || 'None')}</p>
        </div>
      `).join('') : `<p style="font-size:12px; color:#94A3B8;">No School Head monthly checklists submitted in your Block yet.</p>`;
    }

    // Show past Block Consolidated Monthly Reports
    const repEl = document.getElementById('blockMonthlyReportsHistory');
    if (repEl) {
      const reports = reportsData.reports || [];
      repEl.innerHTML = reports.length ? reports.map(r => `
        <div style="background:rgba(15,23,42,0.65); border:1px solid rgba(16,185,129,0.28); border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:12px;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
            <strong style="color:#6EE7B7;">📦 ${this._esc(r.month)} Report Submitted</strong>
            <span style="color:#94A3B8; font-size:11px;">${r.total_visits_in_month} visits • ${r.schools_covered} schools</span>
          </div>
          <p style="color:#E2E8F0; margin-top:4px;">${this._esc(r.key_observations)}</p>
        </div>
      `).join('') : `<p style="font-size:12px; color:#94A3B8;">No monthly report submitted to DIET yet.</p>`;
    }

    this.renderChallengesList('blockChallengesFollowupList', chData.challenges || [], true);
  },

  async submitBlockMonthlyReportToDiet() {
    const obs = document.getElementById('bmrObservations')?.value?.trim();
    if (!obs) {
      alert('Please enter consolidated key observations before submitting to DIET Master User.');
      return;
    }
    const payload = {
      month: document.getElementById('bmrMonth')?.value || 'December 2026',
      key_observations: obs,
      academic_handholding_summary: document.getElementById('bmrHandholding')?.value?.trim() || '',
      unresolved_challenges: document.getElementById('bmrChallenges')?.value?.trim() || '',
      recommendations: document.getElementById('bmrRecommendations')?.value?.trim() || ''
    };
    const res = await ApiService.submitBlockMonthlyReport(payload);
    if (res.success) {
      this.showToast(`✅ ${res.message}`);
      await this.loadBlockMonitoringExtras();
    } else {
      alert(res.message || 'Could not submit monthly report.');
    }
  },

  // ============================================================================
  // 6. DISTRICT ADMIN & BLOCK ADMIN — SCOPED BLOCK & SCHOOL ONBOARDING
  // ============================================================================
  toggleDistrictAddBlockForm(forceOpen = null) {
    const box = document.getElementById('districtAddBlockCollapse');
    if (!box) return;
    if (forceOpen === true) {
      box.style.display = 'block';
    } else if (forceOpen === false) {
      box.style.display = 'none';
    } else {
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
    if (box.style.display === 'block') {
      const schBox = document.getElementById('districtAddSchoolCollapse');
      const usrBox = document.getElementById('districtAddUserCollapse');
      if (schBox) schBox.style.display = 'none';
      if (usrBox) usrBox.style.display = 'none';
    }
  },

  async submitDistrictNewBlock() {
    const nameEl = document.getElementById('distNewBlockName');
    const codeEl = document.getElementById('distNewBlockCode');
    const blockName = nameEl?.value?.trim();
    const blockCode = codeEl?.value?.trim();

    if (!blockName) {
      alert('Please enter the new Educational Block name.');
      return;
    }

    const districtId = this.currentUser?.district?.id || this.currentUser?.district_id;
    const res = await ApiService.createDistrictBlock({
      name: blockName,
      code: blockCode || undefined,
      district_id: districtId
    });

    if (res && res.success) {
      try { localStorage.removeItem('kuzu_master_blocks'); } catch (_) {}
      if (nameEl) nameEl.value = '';
      if (codeEl) codeEl.value = '';
      const box = document.getElementById('districtAddBlockCollapse');
      if (box) box.style.display = 'none';
      this.showToast(`✅ ${res.message}`);
      if (this.loadDistrictAdminDashboard) {
        await this.loadDistrictAdminDashboard();
      }
    } else {
      alert((res && res.message) || 'Could not create block.');
    }
  },

  toggleBlockAddSchoolForm(forceOpen = null) {
    const box = document.getElementById('blockAddSchoolCollapse');
    if (!box) return;
    if (forceOpen === true) {
      box.style.display = 'block';
    } else if (forceOpen === false) {
      box.style.display = 'none';
    } else {
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
    if (box.style.display === 'block') {
      const usrBox = document.getElementById('blockAddUserCollapse');
      if (usrBox) usrBox.style.display = 'none';
    }
  },

  async submitBlockNewSchool() {
    const nameEl = document.getElementById('blockNewSchoolName');
    const udiseEl = document.getElementById('blockNewSchoolUdise');
    const catEl = document.getElementById('blockNewSchoolCategory');

    const schoolName = nameEl?.value?.trim();
    const udiseCode = udiseEl?.value?.trim();
    const category = catEl?.value || 'Government Primary School';
    const blockId = this.currentUser?.block?.id || this.currentUser?.block_id;

    if (!schoolName || !udiseCode) {
      alert('Please enter both School Name and UDISE Code.');
      return;
    }
    if (!blockId) {
      alert('Block jurisdiction not found for your account. Please sign in again.');
      return;
    }

    const res = await ApiService.createScopedSchool({
      name: schoolName,
      udise_code: udiseCode,
      block_id: Number(blockId),
      category
    });

    if (res && res.success) {
      try { localStorage.removeItem('kuzu_master_schools'); } catch (_) {}
      if (nameEl) nameEl.value = '';
      if (udiseEl) udiseEl.value = '';
      this.toggleBlockAddSchoolForm(false);
      this.showToast(`✅ ${res.message}`);
      if (this.loadBlockAdminDashboard) {
        await this.loadBlockAdminDashboard();
      }
    } else {
      alert((res && res.message) || 'Could not add school.');
    }
  },

  toggleDistrictAddSchoolForm(forceOpen = null) {
    const box = document.getElementById('districtAddSchoolCollapse');
    if (!box) return;
    if (forceOpen === true) {
      box.style.display = 'block';
    } else if (forceOpen === false) {
      box.style.display = 'none';
    } else {
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
    if (box.style.display === 'block') {
      const blkBox = document.getElementById('districtAddBlockCollapse');
      const usrBox = document.getElementById('districtAddUserCollapse');
      if (blkBox) blkBox.style.display = 'none';
      if (usrBox) usrBox.style.display = 'none';
      this.populateDistrictSchoolBlockDropdown();
    }
  },

  async populateDistrictSchoolBlockDropdown() {
    const sel = document.getElementById('distNewSchoolBlock');
    const usrBlkSel = document.getElementById('distNewUserBlock');
    const hierRes = await ApiService.getScopedHierarchy();
    const blocks = hierRes?.district?.blocks || [];
    this._districtScopedBlocks = blocks;

    const fillBlocks = (el) => {
      if (!el) return;
      if (!blocks.length) {
        el.innerHTML = '<option value="">No blocks found in your district</option>';
        return;
      }
      const prev = el.value;
      el.innerHTML = blocks.map(b => `<option value="${b.id}">${this._esc(b.name)} (${this._esc(b.code || '')})</option>`).join('');
      if (prev && blocks.some(b => String(b.id) === String(prev))) {
        el.value = prev;
      }
    };

    fillBlocks(sel);
    fillBlocks(usrBlkSel);
    this.onDistrictNewUserBlockChange();

    // Also refresh live District KPI counters
    const totalSchools = blocks.reduce((acc, b) => acc + (b.schools?.length || 0), 0);
    const totalTeachers = blocks.reduce((acc, b) => acc + (b.schools || []).reduce((sAcc, s) => sAcc + (s.teachers?.length || 0), 0), 0);
    const mBlk = document.getElementById('distMetricBlocks');
    const mSch = document.getElementById('distMetricSchools');
    const mTch = document.getElementById('distMetricTeachers');
    if (mBlk) mBlk.textContent = blocks.length;
    if (mSch) mSch.textContent = totalSchools;
    if (mTch) mTch.textContent = totalTeachers;
  },

  // ============================================================================
  // 6B. BLOCK ADMIN & DISTRICT ADMIN — SCOPED USER CREATION
  // ============================================================================
  toggleBlockAddUserForm(forceOpen = null) {
    const box = document.getElementById('blockAddUserCollapse');
    if (!box) return;
    if (forceOpen === true) {
      box.style.display = 'block';
    } else if (forceOpen === false) {
      box.style.display = 'none';
    } else {
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
    if (box.style.display === 'block') {
      const schBox = document.getElementById('blockAddSchoolCollapse');
      if (schBox) schBox.style.display = 'none';
      this.populateBlockUserSchoolDropdown();
      this.onBlockNewUserRoleChange();
    }
  },

  async populateBlockUserSchoolDropdown() {
    const sel = document.getElementById('blockNewUserSchool');
    if (!sel) return;
    const hierRes = await ApiService.getScopedHierarchy();
    const schools = hierRes?.block?.schools || [];
    if (!schools.length) {
      sel.innerHTML = '<option value="">No schools in your block yet — add a school first</option>';
      return;
    }
    const prev = sel.value;
    sel.innerHTML = schools.map(s => `<option value="${s.id}">${this._esc(s.name)} (${this._esc(s.udise_code || '')})</option>`).join('');
    if (prev && schools.some(s => String(s.id) === String(prev))) {
      sel.value = prev;
    }
  },

  onBlockNewUserRoleChange() {
    const role = document.getElementById('blockNewUserRole')?.value || 'SCHOOL_USER';
    const gradeWrap = document.getElementById('blockNewUserGradeWrap');
    if (gradeWrap) gradeWrap.style.display = role === 'TEACHER' ? 'block' : 'none';
  },

  async submitBlockNewUser() {
    const role = document.getElementById('blockNewUserRole')?.value || 'SCHOOL_USER';
    const schoolId = document.getElementById('blockNewUserSchool')?.value;
    const fullName = document.getElementById('blockNewUserName')?.value?.trim();
    const phone = document.getElementById('blockNewUserPhone')?.value?.trim();
    const email = document.getElementById('blockNewUserEmail')?.value?.trim();
    const assignedGrade = role === 'TEACHER' ? (document.getElementById('blockNewUserGrade')?.value || 'LKG') : 'NONE';
    const password = document.getElementById('blockNewUserPassword')?.value || '';
    const resultEl = document.getElementById('blockNewUserResult');

    if (!fullName || !phone || !schoolId) {
      alert('Please select a School in your block and enter Full Name and 10-digit Mobile Number.');
      return;
    }

    const res = await ApiService.createScopedUser({
      full_name: fullName,
      phone,
      email: email || undefined,
      password: password || undefined,
      role,
      assigned_grade: assignedGrade,
      school_id: Number(schoolId)
    });

    if (res && res.success) {
      ['blockNewUserName', 'blockNewUserPhone', 'blockNewUserEmail', 'blockNewUserPassword'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      if (resultEl) {
        const createdEmail = res.user?.email || email || '';
        const pwdLine = res.temporaryPassword
          ? `<br><strong>Temporary Password:</strong> <code style="background:rgba(0,0,0,0.35); padding:2px 6px; border-radius:4px; color:#FDE047;">${this._esc(res.temporaryPassword)}</code> <em>(Share with user — they can change it via 🔒 Password after login)</em>`
          : '<br><em>User can now sign in with the password you set and change it anytime via 🔒 Password.</em>';
        resultEl.style.display = 'block';
        resultEl.innerHTML = `✅ <strong>${this._esc(res.message)}</strong><br><strong>Login Email:</strong> <code>${this._esc(createdEmail)}</code> • <strong>Role:</strong> ${this._esc(role)}${pwdLine}`;
      }
      this.showToast(`✅ ${res.message}`);
      if (this.loadBlockAdminDashboard) {
        await this.loadBlockAdminDashboard();
      }
    } else {
      alert((res && res.message) || 'Could not create user.');
    }
  },

  toggleDistrictAddUserForm(forceOpen = null) {
    const box = document.getElementById('districtAddUserCollapse');
    if (!box) return;
    if (forceOpen === true) {
      box.style.display = 'block';
    } else if (forceOpen === false) {
      box.style.display = 'none';
    } else {
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
    if (box.style.display === 'block') {
      const blkBox = document.getElementById('districtAddBlockCollapse');
      const schBox = document.getElementById('districtAddSchoolCollapse');
      if (blkBox) blkBox.style.display = 'none';
      if (schBox) schBox.style.display = 'none';
      this.populateDistrictSchoolBlockDropdown();
      this.onDistrictNewUserRoleChange();
    }
  },

  onDistrictNewUserRoleChange() {
    const role = document.getElementById('distNewUserRole')?.value || 'BLOCK_ADMIN';
    const schWrap = document.getElementById('distNewUserSchoolWrap');
    const gradeWrap = document.getElementById('distNewUserGradeWrap');
    if (schWrap) schWrap.style.display = (role === 'SCHOOL_USER' || role === 'TEACHER') ? 'block' : 'none';
    if (gradeWrap) gradeWrap.style.display = role === 'TEACHER' ? 'block' : 'none';
    this.onDistrictNewUserBlockChange();
  },

  onDistrictNewUserBlockChange() {
    const blkId = document.getElementById('distNewUserBlock')?.value;
    const schSel = document.getElementById('distNewUserSchool');
    if (!schSel) return;
    const blocks = this._districtScopedBlocks || [];
    const blk = blocks.find(b => String(b.id) === String(blkId));
    const schools = blk?.schools || [];
    if (!schools.length) {
      schSel.innerHTML = '<option value="">No schools in selected block yet</option>';
      return;
    }
    const prev = schSel.value;
    schSel.innerHTML = schools.map(s => `<option value="${s.id}">${this._esc(s.name)} (${this._esc(s.udise_code || '')})</option>`).join('');
    if (prev && schools.some(s => String(s.id) === String(prev))) {
      schSel.value = prev;
    }
  },

  async submitDistrictNewUser() {
    const role = document.getElementById('distNewUserRole')?.value || 'BLOCK_ADMIN';
    const blockId = document.getElementById('distNewUserBlock')?.value;
    const schoolId = document.getElementById('distNewUserSchool')?.value;
    const fullName = document.getElementById('distNewUserName')?.value?.trim();
    const phone = document.getElementById('distNewUserPhone')?.value?.trim();
    const email = document.getElementById('distNewUserEmail')?.value?.trim();
    const assignedGrade = role === 'TEACHER' ? (document.getElementById('distNewUserGrade')?.value || 'LKG') : 'NONE';
    const password = document.getElementById('distNewUserPassword')?.value || '';
    const resultEl = document.getElementById('distNewUserResult');

    if (!fullName || !phone || !blockId) {
      alert('Please select a Block and enter Full Name and 10-digit Mobile Number.');
      return;
    }
    if ((role === 'SCHOOL_USER' || role === 'TEACHER') && !schoolId) {
      alert('Please select a School inside the chosen Block for this School Head / Teacher.');
      return;
    }

    const res = await ApiService.createScopedUser({
      full_name: fullName,
      phone,
      email: email || undefined,
      password: password || undefined,
      role,
      assigned_grade: assignedGrade,
      block_id: Number(blockId),
      school_id: (role === 'SCHOOL_USER' || role === 'TEACHER') ? Number(schoolId) : null
    });

    if (res && res.success) {
      ['distNewUserName', 'distNewUserPhone', 'distNewUserEmail', 'distNewUserPassword'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      if (resultEl) {
        const createdEmail = res.user?.email || email || '';
        const pwdLine = res.temporaryPassword
          ? `<br><strong>Temporary Password:</strong> <code style="background:rgba(0,0,0,0.35); padding:2px 6px; border-radius:4px; color:#FDE047;">${this._esc(res.temporaryPassword)}</code> <em>(Share with user — they can change it via 🔒 Password after login)</em>`
          : '<br><em>User can now sign in with the password you set and change it anytime via 🔒 Password.</em>';
        resultEl.style.display = 'block';
        resultEl.innerHTML = `✅ <strong>${this._esc(res.message)}</strong><br><strong>Login Email:</strong> <code>${this._esc(createdEmail)}</code> • <strong>Role:</strong> ${this._esc(role)}${pwdLine}`;
      }
      this.showToast(`✅ ${res.message}`);
      if (this.loadDistrictAdminDashboard) {
        await this.loadDistrictAdminDashboard();
      }
    } else {
      alert((res && res.message) || 'Could not create user.');
    }
  },

  async submitDistrictNewSchool() {
    const blkEl = document.getElementById('distNewSchoolBlock');
    const nameEl = document.getElementById('distNewSchoolName');
    const udiseEl = document.getElementById('distNewSchoolUdise');
    const catEl = document.getElementById('distNewSchoolCategory');

    const blockId = blkEl?.value;
    const schoolName = nameEl?.value?.trim();
    const udiseCode = udiseEl?.value?.trim();
    const category = catEl?.value || 'Government Primary School';

    if (!blockId || !schoolName || !udiseCode) {
      alert('Please select a Block and enter both School Name and UDISE Code.');
      return;
    }

    const res = await ApiService.createScopedSchool({
      name: schoolName,
      udise_code: udiseCode,
      block_id: Number(blockId),
      category
    });

    if (res && res.success) {
      try { localStorage.removeItem('kuzu_master_schools'); } catch (_) {}
      if (nameEl) nameEl.value = '';
      if (udiseEl) udiseEl.value = '';
      this.toggleDistrictAddSchoolForm(false);
      this.showToast(`✅ ${res.message}`);
      if (this.loadDistrictAdminDashboard) {
        await this.loadDistrictAdminDashboard();
      }
    } else {
      alert((res && res.message) || 'Could not add school.');
    }
  },

  // ============================================================================
  // 7. CHANGE PASSWORD MODAL (AVAILABLE TO ALL LOGGED-IN ROLES)
  // ============================================================================
  openChangePasswordModal() {
    if (!this.currentUser) {
      this.showToast('Please sign in first to change your password.');
      this.showLoginModal();
      return;
    }
    const summaryEl = document.getElementById('cpUserSummary');
    if (summaryEl) {
      const name = this.currentUser.full_name || 'Authenticated User';
      const email = this.currentUser.email || this.currentUser.phone || '';
      summaryEl.textContent = `${name} (${this.currentUser.role})${email ? ' • ' + email : ''}`;
    }
    ['cpCurrentPassword', 'cpNewPassword', 'cpConfirmPassword'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.value = '';
        el.type = 'password';
      }
    });
    const fb = document.getElementById('cpFeedbackBox');
    if (fb) {
      fb.style.display = 'none';
      fb.textContent = '';
    }
    document.getElementById('changePasswordModal')?.classList.add('active');
    setTimeout(() => document.getElementById('cpCurrentPassword')?.focus(), 80);
  },

  closeChangePasswordModal() {
    document.getElementById('changePasswordModal')?.classList.remove('active');
  },

  togglePasswordFieldVisibility(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
      input.type = 'text';
      if (btnEl) btnEl.textContent = '🙈';
    } else {
      input.type = 'password';
      if (btnEl) btnEl.textContent = '👁️';
    }
  },

  async submitChangePassword() {
    const currEl = document.getElementById('cpCurrentPassword');
    const newEl = document.getElementById('cpNewPassword');
    const confEl = document.getElementById('cpConfirmPassword');
    const fb = document.getElementById('cpFeedbackBox');
    const submitBtn = document.getElementById('cpSubmitBtn');

    const showFeedback = (msg, isSuccess = false) => {
      if (!fb) return;
      fb.style.display = 'block';
      fb.style.background = isSuccess ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.16)';
      fb.style.border = isSuccess ? '1px solid rgba(16,185,129,0.45)' : '1px solid rgba(239,68,68,0.45)';
      fb.style.color = isSuccess ? '#6EE7B7' : '#FCA5A5';
      fb.textContent = msg;
    };

    const currentPassword = currEl?.value || '';
    const newPassword = newEl?.value || '';
    const confirmPassword = confEl?.value || '';

    if (!currentPassword || !newPassword || !confirmPassword) {
      showFeedback('Please fill in all three password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showFeedback('New Password and Confirm New Password do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      showFeedback('New password must be different from your current password.');
      return;
    }
    if (
      newPassword.length < 8 ||
      newPassword.length > 128 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9]/.test(newPassword)
    ) {
      showFeedback('Password must be 8+ characters with uppercase, lowercase, a number, and a special character.');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '⏳ Updating...';
    }

    try {
      const res = await ApiService.changePassword(currentPassword, newPassword);
      if (res && res.success) {
        if (res.token && this.currentUser) {
          OfflineStore.setUser(this.currentUser, res.token);
        }
        showFeedback('✅ Password updated successfully! Your session remains active with a fresh secure token.', true);
        this.showToast('🔐 Password updated securely! Use your new password next time you sign in.');
        setTimeout(() => this.closeChangePasswordModal(), 1200);
      } else {
        showFeedback((res && res.message) || 'Could not update password. Please verify your current password.');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '🔐 Update Password';
      }
    }
  },

  // ============================================================================
  // 8. EDIT MY PROFILE MODAL (CHANGE DISPLAY NAME & MOBILE — ALL ROLES)
  // ============================================================================
  openEditProfileModal() {
    if (!this.currentUser) {
      this.showToast('Please sign in first to edit your profile.');
      this.showLoginModal();
      return;
    }
    const u = this.currentUser;
    const summaryEl = document.getElementById('epUserSummary');
    const emailEl = document.getElementById('epEmailReadonly');
    const roleEl = document.getElementById('epRoleReadonly');
    const nameEl = document.getElementById('epFullName');
    const phoneEl = document.getElementById('epPhone');
    const fb = document.getElementById('epFeedbackBox');

    if (summaryEl) summaryEl.textContent = `${u.full_name || 'User'} • Self-Service Profile Settings`;
    if (emailEl) emailEl.textContent = u.email || '—';
    if (roleEl) roleEl.textContent = u.role || '—';
    if (nameEl) nameEl.value = u.full_name || '';
    if (phoneEl) phoneEl.value = u.phone || '';
    if (fb) {
      fb.style.display = 'none';
      fb.textContent = '';
    }

    document.getElementById('editProfileModal')?.classList.add('active');
    setTimeout(() => nameEl?.focus(), 80);
  },

  closeEditProfileModal() {
    document.getElementById('editProfileModal')?.classList.remove('active');
  },

  async submitEditProfile() {
    const nameEl = document.getElementById('epFullName');
    const phoneEl = document.getElementById('epPhone');
    const fb = document.getElementById('epFeedbackBox');
    const submitBtn = document.getElementById('epSubmitBtn');

    const showFeedback = (msg, isSuccess = false) => {
      if (!fb) return;
      fb.style.display = 'block';
      fb.style.background = isSuccess ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.16)';
      fb.style.border = isSuccess ? '1px solid rgba(16,185,129,0.45)' : '1px solid rgba(239,68,68,0.45)';
      fb.style.color = isSuccess ? '#6EE7B7' : '#FCA5A5';
      fb.textContent = msg;
    };

    const fullName = nameEl?.value?.trim() || '';
    const phone = phoneEl?.value?.trim() || '';

    if (fullName.length < 2 || fullName.length > 120) {
      showFeedback('Please enter a valid full name (2 to 120 characters).');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '⏳ Saving...';
    }

    try {
      const res = await ApiService.updateMyProfile({
        full_name: fullName,
        phone: phone || undefined
      });
      if (res && res.success && res.user) {
        this.currentUser = res.user;
        OfflineStore.setUser(res.user, OfflineStore.getToken());
        showFeedback('✅ Profile name updated successfully!', true);
        this.showToast(`✅ Name updated to "${res.user.full_name}"`);
        if (this.renderUserDashboard) {
          await this.renderUserDashboard(false);
        }
        setTimeout(() => this.closeEditProfileModal(), 900);
      } else {
        showFeedback((res && res.message) || 'Could not update profile. Please try again.');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '💾 Save Profile';
      }
    }
  },

  // ============================================================================
  // 9. UNIFIED CLEAN SIDEBAR WORKSPACE CONTROLLER (TEACHER, SCHOOL, BLOCK, DISTRICT)
  // Mirrors Super Admin's collapsible left sidebar + focused panes architecture
  // ============================================================================
  switchRoleSection(roleKey, paneKey = 'overview') {
    const labelsMap = {
      teacher: {
        overview: 'Home Overview',
        tasks: 'Assigned Tasks',
        calendar: 'Weekly Calendar & 2027 Guide',
        phonemes: '44 Phonemes & Song'
      },
      school: {
        overview: 'Home Overview',
        review: 'Monthly Academic Review',
        teachers: 'Teachers & Feedback',
        nominations: 'Training Nominations'
      },
      block: {
        overview: 'Home Overview',
        schools: 'Schools & Users',
        visits: 'School Visits',
        queue: 'Video Verification Queue',
        reports: 'Monthly Report & Reviews'
      },
      district: {
        overview: 'Home Overview',
        governance: 'Blocks, Schools & Users',
        visits: 'Live School Visits',
        submissions: 'Verification Stream'
      }
    };

    const ws = document.getElementById(`${roleKey}WorkspaceLayout`);
    if (!ws) return;

    ws.querySelectorAll('.sa-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`${roleKey}-pane-${paneKey}`)?.classList.add('active');

    ws.querySelectorAll('.sa-nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`${roleKey}dock-${paneKey}`)?.classList.add('active');

    const titleEl = document.getElementById(`${roleKey}ActiveSectionTitle`);
    if (titleEl) {
      titleEl.textContent = (labelsMap[roleKey] && labelsMap[roleKey][paneKey]) || 'Workspace';
    }

    this.closeRoleDrawer(roleKey);
    const mainCol = ws.querySelector('.sa-main');
    if (mainCol && typeof mainCol.scrollIntoView === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  goToRoleTarget(roleKey, paneKey, targetId = '') {
    this.switchRoleSection(roleKey, paneKey);
    if (targetId) {
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  },

  toggleRoleSidebar(roleKey) {
    const ws = document.getElementById(`${roleKey}WorkspaceLayout`);
    const icon = document.getElementById(`${roleKey}SidebarCollapseIcon`);
    if (!ws) return;
    const collapsed = ws.classList.toggle('sidebar-collapsed');
    if (icon) icon.textContent = collapsed ? '›' : '‹';
  },

  openRoleDrawer(roleKey) {
    document.getElementById(`${roleKey}Sidebar`)?.classList.add('drawer-open');
    document.getElementById(`${roleKey}DrawerBackdrop`)?.classList.add('active');
  },

  closeRoleDrawer(roleKey) {
    document.getElementById(`${roleKey}Sidebar`)?.classList.remove('drawer-open');
    document.getElementById(`${roleKey}DrawerBackdrop`)?.classList.remove('active');
  }
};

// Safely extend App and hook into existing dashboard lifecycles without breaking any existing logic
(function attachMonitoringExtensions() {
  if (typeof App === 'undefined') return;

  const origLoadSuper = App.loadSuperAdminDashboard?.bind(App);
  const origLoadDistrict = App.loadDistrictAdminDashboard?.bind(App);
  const origLoadBlock = App.loadBlockAdminDashboard?.bind(App);
  const origLoadSchool = App.loadSchoolAdminDashboard?.bind(App);
  const origLoadTeacher = App.loadTeacherDashboard?.bind(App);

  Object.assign(App, MonitoringUI);

  if (origLoadSuper) {
    App.loadSuperAdminDashboard = async function () {
      await origLoadSuper();
      await this.loadMasterStateDashboard();
    };
  }

  if (origLoadDistrict) {
    App.loadDistrictAdminDashboard = async function () {
      await origLoadDistrict();
      await this.populateDistrictSchoolBlockDropdown();
    };
  }

  if (origLoadBlock) {
    App.loadBlockAdminDashboard = async function () {
      await origLoadBlock();
      await this.populateBlockUserSchoolDropdown();
      await this.loadBlockMonitoringExtras();
    };
  }

  if (origLoadSchool) {
    App.loadSchoolAdminDashboard = async function () {
      await origLoadSchool();
      await this.loadSchoolHeadMonitoringExtras();
    };
  }

  if (origLoadTeacher) {
    App.loadTeacherDashboard = async function () {
      await origLoadTeacher();
      await this.loadTeacherActivityCalendar();
    };
  }

  // Enhance submitBlockSchoolVisit to include the 8-Point Checklist, Purpose, Challenges, Support & Follow-up
  // Supports both creating a new visit log and updating an existing visit log when App.editingVisitId is set
  App.submitBlockSchoolVisit = async function () {
    const schoolId = document.getElementById('visitFormSchoolSelect')?.value;
    const visitDate = document.getElementById('visitFormDate')?.value;
    const visitPurpose = document.getElementById('visitFormPurpose')?.value?.trim() || 'Monthly Kuzu Phonics Academic Monitoring & Mentoring';
    const status = document.getElementById('visitFormActivityStatus')?.value || 'COMPLETED';
    const challengesObserved = document.getElementById('visitFormChallenges')?.value?.trim() || '';
    const academicSupport = document.getElementById('visitFormAcademicSupport')?.value?.trim() || '';
    const remarksFollowup = document.getElementById('visitFormRemarks')?.value?.trim() || '';
    const experience = document.getElementById('visitFormExperience')?.value?.trim() || remarksFollowup || academicSupport || 'Completed 8-point Kuzu Phonics school visit inspection.';
    const checklist8 = this.getBlockChecklist8Values();

    if (!schoolId) {
      alert('Please select the school visited.');
      return;
    }

    const photos = Array.isArray(this.selectedVisitPhotos)
      ? [...this.selectedVisitPhotos]
      : (Array.isArray(this.pendingVisitPhotos) ? [...this.pendingVisitPhotos] : []);

    const payload = {
      school_id: Number(schoolId),
      visit_date: visitDate || new Date().toISOString().split('T')[0],
      visit_purpose: visitPurpose,
      monthly_activity_status: status,
      checklist_8: checklist8,
      challenges_observed: challengesObserved,
      academic_support_provided: academicSupport,
      remarks_followup: remarksFollowup,
      findings_experience: experience,
      photos
    };

    const isEditing = Boolean(this.editingVisitId);
    const submitBtn = document.getElementById('visitFormSubmitBtn');
    const prevBtnText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = isEditing ? '⏳ Updating...' : '⏳ Saving...';
    }

    try {
      const res = isEditing
        ? await ApiService.updateSchoolVisit(this.editingVisitId, payload)
        : await ApiService.submitSchoolVisit(payload);

      if (res && res.success) {
        this.showToast(`✅ ${res.message}`);
        this.pendingVisitPhotos = [];
        if (this.cancelBlockVisitForm) {
          this.cancelBlockVisitForm();
        } else {
          this.editingVisitId = null;
          this.selectedVisitPhotos = [];
          const previews = document.getElementById('visitPhotoPreviews');
          if (previews) previews.innerHTML = '';
          ['visitFormExperience', 'visitFormChallenges', 'visitFormAcademicSupport', 'visitFormRemarks'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
          });
          if (this.toggleBlockVisitForm) this.toggleBlockVisitForm();
        }
        await this.loadBlockAdminDashboard();
      } else {
        alert((res && res.message) || (isEditing ? 'Failed to update school visit record.' : 'Failed to save school visit record.'));
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        if (!this.editingVisitId) {
          submitBtn.textContent = '💾 Submit 8-Point Visit Checklist →';
        } else if (prevBtnText) {
          submitBtn.textContent = prevBtnText;
        }
      }
    }
  };
})();
