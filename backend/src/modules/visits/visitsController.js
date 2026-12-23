const { memoryStore, saveStore, logAuditEvent } = require('../../database/db');

// Helper to enrich visit records with canonical district, block, and school names
function enrichVisit(v) {
  const school = (memoryStore.schools || []).find(s => Number(s.id) === Number(v.school_id));
  const blockId = school?.block_id || v.block_id;
  const districtId = school?.district_id || v.district_id;
  const block = (memoryStore.blocks || []).find(b => Number(b.id) === Number(blockId));
  const district = (memoryStore.districts || []).find(d => Number(d.id) === Number(districtId));

  return {
    ...v,
    school_id: school?.id || v.school_id,
    school_name: school?.name || v.school_name || 'Primary School',
    school_udise: school?.udise_code || v.school_udise || '',
    block_id: blockId,
    block_name: block?.name || v.block_name || (blockId ? `Block #${blockId}` : 'Block'),
    district_id: districtId,
    district_name: district?.name || v.district_name || (districtId ? `District #${districtId}` : 'District'),
    block_admin_name: v.block_admin_name || 'Block Resource Coordinator',
    photos: Array.isArray(v.photos) ? v.photos : []
  };
}

// GET /api/v1/visits
// Returns school visits scoped by user role (Super Admin = statewide, District Admin = district, Block Admin = block, School User = school)
async function getVisits(req, res) {
  const user = req.user;
  let rawVisits = Array.isArray(memoryStore.school_visits) ? memoryStore.school_visits : [];

  // Scoping
  let visits = rawVisits;
  if (user.role === 'BLOCK_ADMIN') {
    visits = visits.filter(v => Number(v.block_id) === Number(user.block_id));
  } else if (user.role === 'DISTRICT_ADMIN') {
    visits = visits.filter(v => Number(v.district_id) === Number(user.district_id));
    if (req.query.block_id && req.query.block_id !== 'all') {
      visits = visits.filter(v => Number(v.block_id) === Number(req.query.block_id));
    }
  } else if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') {
    visits = visits.filter(v => Number(v.school_id) === Number(user.school_id));
  } else if (user.role === 'SUPER_ADMIN') {
    if (req.query.district_id && req.query.district_id !== 'all') {
      visits = visits.filter(v => Number(v.district_id) === Number(req.query.district_id));
    }
    if (req.query.block_id && req.query.block_id !== 'all') {
      visits = visits.filter(v => Number(v.block_id) === Number(req.query.block_id));
    }
  }
  if (req.query.status && req.query.status !== 'all') {
    const targetStatus = String(req.query.status).toUpperCase();
    visits = visits.filter(v => String(v.monthly_activity_status || '').toUpperCase() === targetStatus);
  }

  // Enrich with names
  const enrichedVisits = visits.map(enrichVisit);

  // Sort descending by date
  enrichedVisits.sort((a, b) => new Date(b.visit_date || b.created_at) - new Date(a.visit_date || a.created_at));

  // Determine scoped schools count for stats
  let scopedSchools = memoryStore.schools || [];
  if (user.role === 'BLOCK_ADMIN') {
    scopedSchools = scopedSchools.filter(s => Number(s.block_id) === Number(user.block_id));
  } else if (user.role === 'DISTRICT_ADMIN') {
    scopedSchools = scopedSchools.filter(s => Number(s.district_id) === Number(user.district_id));
  }

  const visitedSchoolIds = new Set(enrichedVisits.map(v => Number(v.school_id)));
  const visitedCount = scopedSchools.filter(s => visitedSchoolIds.has(Number(s.id))).length;
  const pendingCount = Math.max(0, scopedSchools.length - visitedCount);

  return res.status(200).json({
    success: true,
    userRole: user.role,
    count: enrichedVisits.length,
    visits: enrichedVisits,
    districts: (memoryStore.districts || []).map(d => ({ id: d.id, name: d.name, code: d.code })),
    blocks: (memoryStore.blocks || []).map(b => ({ id: b.id, name: b.name, district_id: b.district_id, code: b.code })),
    stats: {
      totalVisits: enrichedVisits.length,
      scopedSchoolsCount: scopedSchools.length,
      visitedSchoolsCount: visitedCount,
      pendingSchoolsCount: pendingCount,
      coveragePercent: scopedSchools.length ? Math.round((visitedCount / scopedSchools.length) * 100) : 100
    }
  });
}

// GET /api/v1/visits/school-status
// Returns all schools in jurisdiction with clear Visited vs Not Visited indicators & latest visit details
async function getSchoolVisitStatus(req, res) {
  const user = req.user;
  let scopedSchools = memoryStore.schools || [];
  let visits = (memoryStore.school_visits || []).map(enrichVisit);

  if (user.role === 'BLOCK_ADMIN') {
    scopedSchools = scopedSchools.filter(s => Number(s.block_id) === Number(user.block_id));
    visits = visits.filter(v => Number(v.block_id) === Number(user.block_id));
  } else if (user.role === 'DISTRICT_ADMIN') {
    scopedSchools = scopedSchools.filter(s => Number(s.district_id) === Number(user.district_id));
    visits = visits.filter(v => Number(v.district_id) === Number(user.district_id));
  }

  const schoolStatusList = scopedSchools.map(school => {
    const schoolVisits = visits.filter(v => Number(v.school_id) === Number(school.id));
    const sortedVisits = [...schoolVisits].sort((a, b) => new Date(b.visit_date || b.created_at) - new Date(a.visit_date || a.created_at));
    const latest = sortedVisits[0] || null;
    const block = (memoryStore.blocks || []).find(b => Number(b.id) === Number(school.block_id));
    const district = (memoryStore.districts || []).find(d => Number(d.id) === Number(school.district_id));

    return {
      schoolId: school.id,
      schoolName: school.name,
      udiseCode: school.udise_code,
      blockId: school.block_id,
      blockName: block ? block.name : `Block #${school.block_id}`,
      districtId: school.district_id,
      districtName: district ? district.name : `District #${school.district_id}`,
      isVisited: Boolean(latest),
      visitCount: schoolVisits.length,
      latestVisit: latest ? {
        id: latest.id,
        visitDate: latest.visit_date,
        visitorName: latest.block_admin_name,
        monthlyActivityStatus: latest.monthly_activity_status,
        findingsExperience: latest.findings_experience,
        photos: latest.photos || []
      } : null
    };
  });

  return res.status(200).json({
    success: true,
    totalSchools: schoolStatusList.length,
    visitedSchools: schoolStatusList.filter(s => s.isVisited).length,
    pendingSchools: schoolStatusList.filter(s => !s.isVisited).length,
    schools: schoolStatusList
  });
}

// POST /api/v1/visits
// Block Admin logs periodical school visit with monthly activity status, findings/experience, and max 2 photos
async function createVisit(req, res) {
  const user = req.user;
  const {
    school_id,
    visit_date,
    visit_purpose,
    monthly_activity_status,
    findings_experience,
    checklist_8,
    challenges_observed,
    academic_support_provided,
    remarks_followup,
    photos
  } = req.body;

  if (!school_id || (!findings_experience && !checklist_8 && !remarks_followup)) {
    return res.status(400).json({
      success: false,
      message: 'school_id and visit observations or 8-point checklist are mandatory.'
    });
  }

  const school = (memoryStore.schools || []).find(s => Number(s.id) === Number(school_id));
  if (!school) {
    return res.status(404).json({ success: false, message: `School with id ${school_id} not found.` });
  }

  if (user.role === 'BLOCK_ADMIN' && user.block_id && Number(school.block_id) !== Number(user.block_id)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. You can only log visits for schools within your assigned Block.'
    });
  }

  // Ensure photos is an array of max 2 photos
  let cleanPhotos = [];
  if (Array.isArray(photos)) {
    cleanPhotos = photos.slice(0, 2);
  } else if (typeof photos === 'string' && photos.trim()) {
    cleanPhotos = [photos.trim()];
  }

  const block = (memoryStore.blocks || []).find(b => Number(b.id) === Number(school.block_id));
  const district = (memoryStore.districts || []).find(d => Number(d.id) === Number(school.district_id));

  const validTri = new Set(['YES', 'NO', 'PARTIALLY']);
  const rawC8 = (checklist_8 && typeof checklist_8 === 'object') ? checklist_8 : {};
  const normalizedChecklist8 = {
    activities_regular: validTri.has(String(rawC8.activities_regular || '').toUpperCase()) ? String(rawC8.activities_regular).toUpperCase() : 'YES',
    calendar_aligned: validTri.has(String(rawC8.calendar_aligned || '').toUpperCase()) ? String(rawC8.calendar_aligned).toUpperCase() : 'YES',
    tlm_utilized: validTri.has(String(rawC8.tlm_utilized || '').toUpperCase()) ? String(rawC8.tlm_utilized).toUpperCase() : 'YES',
    children_participating: validTri.has(String(rawC8.children_participating || '').toUpperCase()) ? String(rawC8.children_participating).toUpperCase() : 'YES',
    progress_records: validTri.has(String(rawC8.progress_records || '').toUpperCase()) ? String(rawC8.progress_records).toUpperCase() : 'YES',
    head_observations: validTri.has(String(rawC8.head_observations || '').toUpperCase()) ? String(rawC8.head_observations).toUpperCase() : 'YES',
    fortnightly_discussions: validTri.has(String(rawC8.fortnightly_discussions || '').toUpperCase()) ? String(rawC8.fortnightly_discussions).toUpperCase() : 'YES',
    evidence_uploaded: validTri.has(String(rawC8.evidence_uploaded || '').toUpperCase()) ? String(rawC8.evidence_uploaded).toUpperCase() : 'YES'
  };

  const visitDateVal = visit_date || new Date().toISOString().split('T')[0];
  const dtObj = new Date(visitDateVal);
  const monthLabel = Number.isNaN(dtObj.getTime()) ? 'December 2026' : dtObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const combinedFindings = String(findings_experience || remarks_followup || academic_support_provided || 'Periodical Kuzu Phonics academic monitoring visit completed.').trim();

  const newVisit = {
    id: `v-${Date.now().toString().slice(-8)}`,
    block_admin_id: user.id,
    block_admin_name: user.full_name || 'Block Resource Coordinator',
    block_admin_role: user.role || 'BLOCK_ADMIN',
    school_id: school.id,
    school_name: school.name,
    school_udise: school.udise_code,
    block_id: school.block_id,
    block_name: block ? block.name : '',
    district_id: school.district_id,
    district_name: district ? district.name : '',
    visit_date: visitDateVal,
    month: monthLabel,
    visit_purpose: String(visit_purpose || 'Monthly Kuzu Phonics Academic Monitoring & Mentoring').trim(),
    monthly_activity_status: (monthly_activity_status || 'COMPLETED').toUpperCase(),
    checklist_8: normalizedChecklist8,
    challenges_observed: String(challenges_observed || '').trim(),
    academic_support_provided: String(academic_support_provided || '').trim(),
    remarks_followup: String(remarks_followup || '').trim(),
    findings_experience: combinedFindings,
    photos: cleanPhotos,
    created_at: new Date().toISOString()
  };

  if (!Array.isArray(memoryStore.school_visits)) {
    memoryStore.school_visits = [];
  }
  memoryStore.school_visits.unshift(newVisit);

  // Auto-log observed challenge into two-way challenges tracker for follow-up
  if (newVisit.challenges_observed && newVisit.challenges_observed.length >= 5 && !/^none$/i.test(newVisit.challenges_observed)) {
    if (!Array.isArray(memoryStore.implementation_challenges)) memoryStore.implementation_challenges = [];
    memoryStore.implementation_challenges.unshift({
      id: `chg-vis-${Date.now().toString().slice(-8)}`,
      reported_by_id: user.id,
      reported_by_name: user.full_name,
      reported_by_role: user.role,
      school_id: school.id,
      school_name: school.name,
      block_id: school.block_id,
      block_name: block ? block.name : '',
      district_id: school.district_id,
      district_name: district ? district.name : '',
      grade: 'ALL',
      month: monthLabel,
      category: 'Block Visit Observation',
      challenge_text: newVisit.challenges_observed,
      support_required: newVisit.remarks_followup || 'Follow-up academic support required',
      status: 'OPEN',
      responses: newVisit.academic_support_provided ? [{
        id: `resp-vis-${Date.now().toString().slice(-6)}`,
        responder_id: user.id,
        responder_name: user.full_name,
        responder_role: user.role,
        feedback_text: `Onsite support provided: ${newVisit.academic_support_provided}`,
        created_at: new Date().toISOString()
      }] : [],
      created_at: new Date().toISOString(),
      resolved_at: null
    });
  }

  // Real-time notification to Super Admin and District Admin
  if (!memoryStore.notifications) memoryStore.notifications = [];
  memoryStore.notifications.unshift({
    id: `notif-visit-${Date.now()}`,
    user_id: null,
    target_role: 'SUPER_ADMIN',
    target_district_id: school.district_id,
    category: 'SCHOOL_INSPECTION',
    badge_label: `FIELD VISIT • ${school.name}`,
    icon: '🏫',
    title: `Block Officer Visited: ${school.name}`,
    message: `${user.full_name} completed an academic inspection at ${school.name} (${school.udise_code}) on ${newVisit.visit_date}. Status: ${newVisit.monthly_activity_status}. Findings: "${newVisit.findings_experience.slice(0, 110)}..."`,
    sender_name: user.full_name || 'Block Coordinator',
    sender_role: `${user.role} • Field Inspection`,
    action_type: 'DISMISS',
    action_label: 'Acknowledge Visit',
    action_payload: { visit_id: newVisit.id },
    priority: 'HIGH',
    is_read: false,
    read_by_users: [],
    created_at: new Date().toISOString()
  });

  saveStore();
  logAuditEvent(user.id, 'SCHOOL_VISIT_LOGGED', 'school_visits', newVisit.id, {
    school_udise: school.udise_code,
    monthly_activity_status: newVisit.monthly_activity_status,
    photos_count: cleanPhotos.length
  });

  return res.status(201).json({
    success: true,
    message: `Periodical inspection visit to ${school.name} logged successfully! Record and findings shared with Super Admin & District Directorate.`,
    visit: newVisit
  });
}

// PUT / PATCH /api/v1/visits/:id
// Block Admin (within own block) or Super Admin edits/updates an existing periodical school visit log
async function updateVisit(req, res) {
  const user = req.user;
  const visitId = String(req.params.id || '').trim();
  if (!visitId) {
    return res.status(400).json({ success: false, message: 'Visit ID is required.' });
  }

  const visits = Array.isArray(memoryStore.school_visits) ? memoryStore.school_visits : [];
  const idx = visits.findIndex(v => String(v.id) === visitId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: `School visit log (${visitId}) not found.` });
  }

  const existing = visits[idx];
  const existingSchool = (memoryStore.schools || []).find(s => Number(s.id) === Number(existing.school_id));
  const existingBlockId = existingSchool?.block_id || existing.block_id;

  // Strict horizontal isolation: Block Admin can only edit visits inside their assigned Block
  if (user.role === 'BLOCK_ADMIN' && user.block_id && Number(existingBlockId) !== Number(user.block_id)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. You can only edit school visit logs within your assigned Block.'
    });
  }

  const {
    school_id,
    visit_date,
    visit_purpose,
    monthly_activity_status,
    findings_experience,
    checklist_8,
    challenges_observed,
    academic_support_provided,
    remarks_followup,
    photos
  } = req.body || {};

  // Resolve target school (if changed) and enforce Block scoping
  const targetSchoolId = school_id !== undefined && school_id !== null && school_id !== '' ? Number(school_id) : Number(existing.school_id);
  const school = (memoryStore.schools || []).find(s => Number(s.id) === targetSchoolId);
  if (!school) {
    return res.status(404).json({ success: false, message: `School with id ${targetSchoolId} not found.` });
  }

  if (user.role === 'BLOCK_ADMIN' && user.block_id && Number(school.block_id) !== Number(user.block_id)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. You can only assign visit logs to schools within your assigned Block.'
    });
  }

  const block = (memoryStore.blocks || []).find(b => Number(b.id) === Number(school.block_id));
  const district = (memoryStore.districts || []).find(d => Number(d.id) === Number(school.district_id));

  // Normalize 8-point checklist if supplied, preserving existing values for omitted keys
  const validTri = new Set(['YES', 'NO', 'PARTIALLY']);
  const checklistKeys = [
    'activities_regular', 'calendar_aligned', 'tlm_utilized', 'children_participating',
    'progress_records', 'head_observations', 'fortnightly_discussions', 'evidence_uploaded'
  ];
  let mergedChecklist8 = existing.checklist_8 && typeof existing.checklist_8 === 'object' ? { ...existing.checklist_8 } : {};
  if (checklist_8 && typeof checklist_8 === 'object') {
    checklistKeys.forEach(k => {
      const val = String(checklist_8[k] || '').toUpperCase();
      if (validTri.has(val)) {
        mergedChecklist8[k] = val;
      } else if (!mergedChecklist8[k]) {
        mergedChecklist8[k] = 'YES';
      }
    });
  }

  // Photos: if explicitly provided, replace (max 2); if omitted, keep existing
  let updatedPhotos = Array.isArray(existing.photos) ? existing.photos : [];
  if (photos !== undefined) {
    if (Array.isArray(photos)) {
      updatedPhotos = photos.filter(Boolean).slice(0, 2);
    } else if (typeof photos === 'string' && photos.trim()) {
      updatedPhotos = [photos.trim()];
    } else {
      updatedPhotos = [];
    }
  }

  const validStatuses = new Set(['COMPLETED', 'IN_PROGRESS', 'NEEDS_SUPPORT']);
  const reqStatus = monthly_activity_status !== undefined ? String(monthly_activity_status).toUpperCase() : null;
  const finalStatus = reqStatus && validStatuses.has(reqStatus)
    ? reqStatus
    : (existing.monthly_activity_status || 'COMPLETED');

  const visitDateVal = (visit_date && String(visit_date).trim()) ? String(visit_date).trim() : (existing.visit_date || new Date().toISOString().split('T')[0]);
  const dtObj = new Date(visitDateVal);
  const monthLabel = Number.isNaN(dtObj.getTime())
    ? (existing.month || 'December 2026')
    : dtObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const nextChallenges = challenges_observed !== undefined ? String(challenges_observed || '').trim() : (existing.challenges_observed || '');
  const nextSupport = academic_support_provided !== undefined ? String(academic_support_provided || '').trim() : (existing.academic_support_provided || '');
  const nextRemarks = remarks_followup !== undefined ? String(remarks_followup || '').trim() : (existing.remarks_followup || '');
  const nextPurpose = visit_purpose !== undefined
    ? (String(visit_purpose || '').trim() || 'Monthly Kuzu Phonics Academic Monitoring & Mentoring')
    : (existing.visit_purpose || 'Monthly Kuzu Phonics Academic Monitoring & Mentoring');

  const nextFindings = findings_experience !== undefined
    ? (String(findings_experience || '').trim() || nextRemarks || nextSupport || existing.findings_experience || 'Periodical Kuzu Phonics academic monitoring visit updated.')
    : existing.findings_experience;

  const updatedVisit = {
    ...existing,
    school_id: school.id,
    school_name: school.name,
    school_udise: school.udise_code,
    block_id: school.block_id,
    block_name: block ? block.name : (existing.block_name || ''),
    district_id: school.district_id,
    district_name: district ? district.name : (existing.district_name || ''),
    visit_date: visitDateVal,
    month: monthLabel,
    visit_purpose: nextPurpose,
    monthly_activity_status: finalStatus,
    checklist_8: Object.keys(mergedChecklist8).length ? mergedChecklist8 : existing.checklist_8,
    challenges_observed: nextChallenges,
    academic_support_provided: nextSupport,
    remarks_followup: nextRemarks,
    findings_experience: nextFindings,
    photos: updatedPhotos,
    updated_at: new Date().toISOString(),
    updated_by_id: user.id,
    updated_by_name: user.full_name || existing.block_admin_name
  };

  memoryStore.school_visits[idx] = updatedVisit;
  saveStore();

  logAuditEvent(user.id, 'SCHOOL_VISIT_UPDATED', 'school_visits', updatedVisit.id, {
    school_id: school.id,
    school_udise: school.udise_code,
    visit_date: updatedVisit.visit_date,
    monthly_activity_status: updatedVisit.monthly_activity_status,
    photos_count: updatedPhotos.length
  });

  return res.status(200).json({
    success: true,
    message: `School visit log for ${school.name} (${updatedVisit.visit_date}) updated successfully.`,
    visit: enrichVisit(updatedVisit)
  });
}

// DELETE /api/v1/visits/:id
// Block Admin (within own block) or Super Admin deletes a mistakenly posted periodical school visit log
async function deleteVisit(req, res) {
  const user = req.user;
  const visitId = String(req.params.id || '').trim();
  if (!visitId) {
    return res.status(400).json({ success: false, message: 'Visit ID is required.' });
  }

  const visits = Array.isArray(memoryStore.school_visits) ? memoryStore.school_visits : [];
  const idx = visits.findIndex(v => String(v.id) === visitId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: `School visit log (${visitId}) not found.` });
  }

  const target = visits[idx];
  const targetSchool = (memoryStore.schools || []).find(s => Number(s.id) === Number(target.school_id));
  const targetBlockId = targetSchool?.block_id || target.block_id;

  // Strict horizontal isolation: Block Admin can only delete visits inside their assigned Block
  if (user.role === 'BLOCK_ADMIN' && user.block_id && Number(targetBlockId) !== Number(user.block_id)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. You can only delete school visit logs within your assigned Block.'
    });
  }

  const [removed] = memoryStore.school_visits.splice(idx, 1);

  // Remove any auto-dispatched notification tied to this deleted visit so dashboards stay clean
  if (Array.isArray(memoryStore.notifications)) {
    memoryStore.notifications = memoryStore.notifications.filter(
      n => !(n.category === 'SCHOOL_INSPECTION' && String(n.action_payload?.visit_id || '') === visitId)
    );
  }

  saveStore();

  logAuditEvent(user.id, 'SCHOOL_VISIT_DELETED', 'school_visits', removed.id, {
    school_id: removed.school_id,
    school_name: removed.school_name,
    school_udise: removed.school_udise,
    visit_date: removed.visit_date
  });

  return res.status(200).json({
    success: true,
    message: `School visit log for ${removed.school_name || 'school'} (${removed.visit_date || ''}) deleted successfully.`,
    deletedId: removed.id
  });
}

module.exports = {
  getVisits,
  getSchoolVisitStatus,
  createVisit,
  updateVisit,
  deleteVisit
};
