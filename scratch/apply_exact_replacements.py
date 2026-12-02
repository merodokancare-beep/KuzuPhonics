with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. District Admin upgrades
old_da = """    const queueRes = await ApiService.getVerificationQueue();
    const streamContainer = document.getElementById('districtVerificationStream');
    if (streamContainer) {
      streamContainer.innerHTML = (queueRes.queue || []).map(item => `
        <div class="queue-card" style="padding:12px;">
          <div style="display:flex; justify-content:space-between;">
            <strong style="font-size:13px; color:#F8FAFC;">${item.activityTitle}</strong>
            <span class="task-status-pill ${item.verificationStatus === 'APPROVED' ? 'status-verified' : 'status-assigned'}">${item.verificationStatus}</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
            ${item.schoolName} (${item.blockName}) • Teacher: ${item.teacherName}
          </div>
        </div>
      `).join('');
    }
  },"""

new_da = """    const queueRes = await ApiService.getVerificationQueue();
    const streamContainer = document.getElementById('districtVerificationStream');
    if (streamContainer) {
      streamContainer.innerHTML = (queueRes.queue || []).map(item => `
        <div class="queue-card" style="padding:12px;">
          <div style="display:flex; justify-content:space-between;">
            <strong style="font-size:13px; color:#F8FAFC;">${item.activityTitle}</strong>
            <span class="task-status-pill ${item.verificationStatus === 'APPROVED' ? 'status-verified' : 'status-assigned'}">${item.verificationStatus}</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
            ${item.schoolName} (${item.blockName}) • Teacher: ${item.teacherName}
          </div>
        </div>
      `).join('');
    }

    // Update District Module Carts Stats (II.b, II.c, II.d)
    const totalSchools = blocks.reduce((acc, b) => acc + (b.schools?.length || 0), 0);
    const totalTeachers = blocks.reduce((acc, b) => acc + (b.schools || []).reduce((tAcc, s) => tAcc + (s.teachers?.length || 0), 0), 0);
    const dCartBlocksCount = document.getElementById('distCartBlocksCount');
    const dCartSchoolsCount = document.getElementById('distCartSchoolsCount');
    const dCartTeachersCount = document.getElementById('distCartTeachersCount');
    if (dCartBlocksCount) dCartBlocksCount.textContent = `${blocks.length} Blocks in District`;
    if (dCartSchoolsCount) dCartSchoolsCount.textContent = `${totalSchools} Schools Registered`;
    if (dCartTeachersCount) dCartTeachersCount.textContent = `${totalTeachers} Teachers Monitored`;

    // II.e: Load and render School Periodical Visits Tracker (Visited vs Not Visited)
    try {
      const visitStatusRes = await ApiService.getSchoolVisitStatus();
      const schoolsWithVisits = visitStatusRes.schools || [];
      const trackerContainer = document.getElementById('districtSchoolVisitsTracker');
      const badge = document.getElementById('districtVisitsSummaryBadge');
      if (badge) {
        badge.textContent = `${visitStatusRes.visitedSchools || 0} / ${visitStatusRes.totalSchools || 0} Schools Visited`;
      }
      const dCoverage = document.getElementById('distCartVisitsCoverage');
      if (dCoverage) {
        dCoverage.textContent = `${visitStatusRes.visitedSchools || 0} Visited (${visitStatusRes.pendingSchools || 0} Pending)`;
      }

      if (trackerContainer) {
        if (schoolsWithVisits.length === 0) {
          trackerContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:10px 0;">No school visit records found for this district.</div>';
        } else {
          trackerContainer.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:12px;">
              ${schoolsWithVisits.map(s => `
                <div style="background:rgba(30,41,59,0.7); border:1px solid ${s.isVisited ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.3)'}; border-radius:10px; padding:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div>
                      <strong style="color:#F8FAFC; font-size:13.5px;">🏫 ${s.schoolName}</strong>
                      <div style="font-size:11px; color:#94A3B8; margin-top:2px;">UDISE: <code>${s.udiseCode}</code> • ${s.blockName}</div>
                    </div>
                    <span class="task-status-pill ${s.isVisited ? 'status-verified' : 'status-assigned'}">
                      ${s.isVisited ? '✅ Visited by Block' : '⏳ Pending Visit'}
                    </span>
                  </div>
                  ${s.latestVisit ? `
                    <div style="margin-top:10px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.06); font-size:11.5px; color:#CBD5E1;">
                      <div>📅 <strong>Visited on:</strong> ${s.latestVisit.visitDate} by ${s.latestVisit.visitorName}</div>
                      <div style="margin-top:3px;">📊 <strong>Activity Status:</strong> <span style="color:#34D399; font-weight:700;">${s.latestVisit.monthlyActivityStatus}</span></div>
                      <p style="margin-top:6px; font-size:11.5px; color:#E2E8F0; line-height:1.4;">
                        <strong>Findings:</strong> "${s.latestVisit.findingsExperience}"
                      </p>
                      ${s.latestVisit.photos && s.latestVisit.photos.length ? `
                        <div style="display:flex; gap:6px; margin-top:6px;">
                          ${s.latestVisit.photos.map(p => `<img src="${p}" style="width:60px; height:42px; object-fit:cover; border-radius:4px; border:1px solid rgba(255,255,255,0.2);">`).join('')}
                        </div>
                      ` : ''}
                    </div>
                  ` : `
                    <div style="margin-top:8px; font-size:11.5px; color:#94A3B8; font-style:italic;">
                      Block Coordinator has not submitted an inspection visit to this school yet.
                    </div>
                  `}
                </div>
              `).join('')}
            </div>
          `;
        }
      }
    } catch (err) {
      console.warn('[District Visits Error]', err);
    }
  },"""

if old_da in text:
    text = text.replace(old_da, new_da)
    print("Replaced District Admin successfully!")
else:
    print("old_da NOT found")

# 2. Super Admin upgrades
old_sa = """    const queueRes = await ApiService.getVerificationQueue();
    const streamContainer = document.getElementById('superAdminStateStream');
    if (streamContainer) {
      streamContainer.innerHTML = (queueRes.queue || []).map(item => `
        <div class="queue-card" style="padding:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:13px; color:#F8FAFC;">${item.activityTitle}</strong>
            <span class="task-status-pill ${item.verificationStatus === 'APPROVED' ? 'status-verified' : 'status-assigned'}">${item.verificationStatus}</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
            ${item.districtName} District ➔ ${item.blockName} ➔ ${item.schoolName} (${item.teacherName})
          </div>
        </div>
      `).join('');
    }
  },"""

new_sa = """    const queueRes = await ApiService.getVerificationQueue();
    const queue = queueRes.queue || [];
    this.cachedQueue = queue;

    const streamContainer = document.getElementById('superAdminStateStream');
    if (streamContainer) {
      if (queue.length === 0) {
        streamContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:10px 0;">No teacher activity submissions awaiting verification.</div>';
      } else {
        streamContainer.innerHTML = queue.map(item => `
          <div class="queue-card" style="padding:14px; margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="font-size:14px; color:#F8FAFC;">${item.activityTitle}</strong>
                <span class="grade-badge" style="background:#4F46E5; font-size:10px; margin-left:6px;">Class ${item.targetGrade} • ${item.monthName} (${item.weekLabel})</span>
                <div style="font-size:11.5px; color:#BAE6FD; margin-top:3px;">
                  🏛️ <strong>District:</strong> ${item.districtName} • 🏫 <strong>Block:</strong> ${item.blockName} • 📍 <strong>School:</strong> ${item.schoolName} (<code>${item.udiseCode}</code>)
                </div>
                <div style="font-size:11.5px; color:#94A3B8; margin-top:2px;">
                  👩‍🏫 <strong>Teacher:</strong> ${item.teacherName} (Phone: ${item.teacherPhone || 'N/A'}) • Submitted: ${new Date(item.submittedAt).toLocaleDateString()}
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="task-status-pill ${item.verificationStatus === 'APPROVED' ? 'status-verified' : (item.verificationStatus === 'REJECTED' ? 'status-pending' : 'status-submitted')}">
                  ${item.verificationStatus === 'APPROVED' ? '✅ Verified' : (item.verificationStatus === 'REJECTED' ? '⚠️ Rejected / Needs Revision' : '⏳ Pending Review')}
                </span>
                <button onclick="App.openBlockReviewModal('${item.submissionId}')" class="task-action-btn-primary" style="background:linear-gradient(135deg, #4F46E5, #7C3AED); font-size:11px; padding:5px 12px;">
                  👁️ View Video & Verify / Reject →
                </button>
              </div>
            </div>
            ${item.rejectionSuggestion ? `
              <div style="margin-top:8px; padding:6px 10px; background:rgba(239,68,68,0.15); border-left:3px solid #EF4444; font-size:11.5px; color:#FCA5A5; border-radius:4px;">
                <strong>Admin Rejection Note:</strong> "${item.rejectionSuggestion}"
              </div>
            ` : ''}
          </div>
        `).join('');
      }
    }

    // Update Super Admin Module Cart Stats
    const superCartDistCount = document.getElementById('superCartDistCount');
    const superCartSubmissionsCount = document.getElementById('superCartSubmissionsCount');
    if (superCartDistCount) superCartDistCount.textContent = `${masterDistricts.length} Districts • ${masterBlocks.length} Blocks`;
    if (superCartSubmissionsCount) superCartSubmissionsCount.textContent = `${queue.length} Submissions Total`;

    // I.f: Load and render Block Administrator Periodical School Visits & Findings
    try {
      const visitsRes = await ApiService.getSchoolVisits();
      const visits = visitsRes.visits || [];
      const visitsContainer = document.getElementById('superAdminVisitsContainer');
      const vPill = document.getElementById('superAdminVisitsCountPill');
      const superCartVisitsCount = document.getElementById('superCartVisitsCount');
      if (vPill) vPill.textContent = `${visits.length} Visits Logged Statewide`;
      if (superCartVisitsCount) superCartVisitsCount.textContent = `${visits.length} Visits Logged`;

      if (visitsContainer) {
        if (visits.length === 0) {
          visitsContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:8px 0;">No Block Administrator visits recorded yet.</div>';
        } else {
          visitsContainer.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px;">
              ${visits.map(v => `
                <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div>
                      <strong style="color:#34D399; font-size:13.5px;">🏫 ${v.school_name}</strong>
                      <div style="font-size:11px; color:#94A3B8; margin-top:2px;">UDISE: <code>${v.school_udise}</code> • Block #${v.block_id}</div>
                    </div>
                    <span class="task-status-pill ${v.monthly_activity_status === 'COMPLETED' ? 'status-verified' : 'status-assigned'}">
                      ${v.monthly_activity_status}
                    </span>
                  </div>
                  <div style="margin-top:8px; font-size:11.5px; color:#CBD5E1;">
                    <div>👤 <strong>Visited by:</strong> ${v.block_admin_name || 'Block Coordinator'}</div>
                    <div style="margin-top:2px;">📅 <strong>Date:</strong> ${v.visit_date}</div>
                    <p style="margin-top:6px; font-size:11.5px; color:#E2E8F0; line-height:1.4;">
                      <strong>Findings:</strong> "${v.findings_experience}"
                    </p>
                    ${v.photos && v.photos.length ? `
                      <div style="display:flex; gap:6px; margin-top:6px;">
                        ${v.photos.map(p => `<img src="${p}" style="width:64px; height:44px; object-fit:cover; border-radius:4px; border:1px solid rgba(255,255,255,0.2);">`).join('')}
                      </div>
                    ` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }
      }
    } catch (err) {
      console.warn('[Super Admin Visits Load Error]', err);
    }

    // IV.b: Load and render School Teacher Training Nominations
    try {
      const nomRes = await ApiService.getSchoolNominations();
      const nominations = nomRes.nominations || [];
      const nomContainer = document.getElementById('superAdminNominationsContainer');
      const superCartNominationsCount = document.getElementById('superCartNominationsCount');
      if (superCartNominationsCount) superCartNominationsCount.textContent = `${nominations.length} Schools Deputed`;

      if (nomContainer) {
        if (nominations.length === 0) {
          nomContainer.innerHTML = '<div style="color:#94A3B8; font-size:12px; padding:8px 0;">No school teacher nominations submitted yet.</div>';
        } else {
          nomContainer.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px;">
              ${nominations.map(n => `
                <div style="background:rgba(30,41,59,0.7); border:1px solid rgba(99,102,241,0.3); border-radius:10px; padding:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div>
                      <strong style="color:#C7D2FE; font-size:13.5px;">🏫 ${n.school_name}</strong>
                      <div style="font-size:11px; color:#94A3B8; margin-top:2px;">UDISE: <code>${n.school_udise}</code> • ${n.block_name || ''}</div>
                    </div>
                    <span class="task-status-pill status-verified">✅ Deputed</span>
                  </div>
                  <div style="margin-top:8px; font-size:11.5px; color:#E0E7FF;">
                    <div>👤 <strong>Submitted by:</strong> ${n.submitted_by_name} (${new Date(n.submitted_at).toLocaleDateString()})</div>
                    <div style="margin-top:6px; font-size:11.5px; font-weight:700; color:#A5B4FC;">Teachers Coming for Training:</div>
                    <div style="margin-top:4px;">
                      ${(n.nominations || []).map(t => `
                        <div style="background:rgba(15,23,42,0.6); padding:4px 8px; border-radius:4px; margin-bottom:4px; font-size:11px;">
                          • <strong>${t.standard}:</strong> ${t.teacher_name} (Phone: ${t.phone || 'N/A'})
                        </div>
                      `).join('')}
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }
      }
    } catch (err) {
      console.warn('[Super Admin Nominations Load Error]', err);
    }
  },"""

if old_sa in text:
    text = text.replace(old_sa, new_sa)
    print("Replaced Super Admin successfully!")
else:
    print("old_sa NOT found")

# 3. Teacher tasks revision banner
old_tt = """    // Filter by active grade
    const totalForGrade = tasks.filter(t => t.task?.grade === this.activeGrade || !t.task).length;
    const completedForGrade = tasks.filter(t => (t.task?.grade === this.activeGrade || !t.task) && (t.status === 'COMPLETED' || t.status === 'SUBMITTED' || t.status === 'VERIFIED')).length;
    const pendingForGrade = totalForGrade - completedForGrade;
    const summEl = document.getElementById('teacherTaskStatusSummary');
    if (summEl) {
      summEl.textContent = `📋 ${totalForGrade} Tasks Assigned • ${pendingForGrade > 0 ? `${pendingForGrade} Pending` : 'All Completed'}`;
    }"""

new_tt = """    // Filter by active grade
    const totalForGrade = tasks.filter(t => t.task?.grade === this.activeGrade || !t.task).length;
    const completedForGrade = tasks.filter(t => (t.task?.grade === this.activeGrade || !t.task) && (t.status === 'COMPLETED' || t.status === 'SUBMITTED' || t.status === 'VERIFIED')).length;
    const pendingForGrade = totalForGrade - completedForGrade;
    const summEl = document.getElementById('teacherTaskStatusSummary');
    if (summEl) {
      summEl.textContent = `📋 ${totalForGrade} Tasks Assigned • ${pendingForGrade > 0 ? `${pendingForGrade} Pending` : 'All Completed'}`;
    }

    // Check for Revision Requested task (V.c Re-perform Task Workflow)
    const revisionTask = tasks.find(t => t.status === 'REVISION_REQUESTED');
    const revBanner = document.getElementById('teacherRevisionAlertBanner');
    const revText = document.getElementById('teacherRevisionSuggestionText');
    const revBtn = document.getElementById('teacherReperformTaskBtn');

    if (revBanner) {
      if (revisionTask) {
        revBanner.style.display = 'block';
        if (revText) {
          revText.innerHTML = `<strong>Activity:</strong> ${revisionTask.task?.title || 'Phonics Activity'} (${revisionTask.timeFrameLabel || 'Weekly Task'})<br><strong>Admin Suggestion:</strong> "${revisionTask.rejectionSuggestion || revisionTask.submission?.rejectionSuggestion || 'Please re-perform focusing on zero-schwa vowel clarity and resubmit.'}"`;
        }
        if (revBtn) {
          revBtn.onclick = () => App.openTaskDetail(revisionTask.task?.id);
        }
      } else {
        revBanner.style.display = 'none';
      }
    }

    const tCartTasksCount = document.getElementById('teacherCartTasksCount');
    if (tCartTasksCount) tCartTasksCount.textContent = `${totalForGrade} Tasks for Class ${this.activeGrade}`;"""

if old_tt in text:
    text = text.replace(old_tt, new_tt)
    print("Replaced Teacher tasks successfully!")
else:
    print("old_tt NOT found")

with open('mobile-app/js/app.js', 'w', encoding='utf-8') as f:
    f.write(text)

print("Applied exact replacements successfully!")
