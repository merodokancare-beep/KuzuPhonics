const { memoryStore, saveStore, logAuditEvent } = require('../../database/db');
const { sanitizeCsvCell } = require('../../utils/security');

const DEFAULT_WEEKLY_ACTIVITIES = [
  { key: 'listening', label: 'Listening and sound discrimination', status: 'PENDING' },
  { key: 'rhyming', label: 'Rhyming activities', status: 'PENDING' },
  { key: 'letter_sound', label: 'Letter sound activities', status: 'PENDING' },
  { key: 'blending', label: 'Blending and segmenting', status: 'PENDING' },
  { key: 'revision', label: 'Revision through games and activities', status: 'PENDING' }
];

function getDistrictById(id) {
  return (memoryStore.districts || []).find(d => Number(d.id) === Number(id)) || null;
}

function getBlockById(id) {
  return (memoryStore.blocks || []).find(b => Number(b.id) === Number(id)) || null;
}

function getSchoolById(id) {
  return (memoryStore.schools || []).find(s => Number(s.id) === Number(id)) || null;
}

function getMonthLabelFromDate(dateStr) {
  if (!dateStr) return 'December 2026';
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return String(dateStr);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// ==============================================================================
// 1. MASTER / DISTRICT / BLOCK STATEWIDE MONITORING DASHBOARD (6 FILTERS)
// GET /api/v1/monitoring/state-dashboard?diet=&district_id=&block_id=&school_id=&grade=&month=
// ==============================================================================
async function getStateDashboard(req, res) {
  const user = req.user;
  const { diet, district_id, block_id, school_id, grade, month } = req.query;

  // Enforce strict role-based jurisdiction scope (District Admin kept fully intact!)
  const scopedDiet = diet && diet !== 'all' ? String(diet).trim() : null;

  let scopedDistrictId = user.role === 'DISTRICT_ADMIN'
    ? Number(user.district_id)
    : (user.role === 'BLOCK_ADMIN' ? Number(user.district_id) : (district_id && district_id !== 'all' ? Number(district_id) : null));

  let scopedBlockId = user.role === 'BLOCK_ADMIN'
    ? Number(user.block_id)
    : (block_id && block_id !== 'all' ? Number(block_id) : null);

  let scopedSchoolId = school_id && school_id !== 'all' ? Number(school_id) : null;
  const scopedGrade = grade && grade !== 'all' ? String(grade).toUpperCase() : null;
  const scopedMonth = month && month !== 'all' ? String(month).trim() : null;

  const allDistricts = memoryStore.districts || [];
  const allBlocks = memoryStore.blocks || [];
  const allSchools = memoryStore.schools || [];

  // Auto-validate cascading hierarchy so stale child selections never produce misleading empty results
  const availDistricts = scopedDiet
    ? allDistricts.filter(d => (d.diet_name || 'DIET Gangtok') === scopedDiet)
    : allDistricts;
  if (scopedDistrictId && user.role === 'SUPER_ADMIN' && !availDistricts.some(d => Number(d.id) === scopedDistrictId)) {
    scopedDistrictId = null;
  }

  const availDistrictIds = new Set(availDistricts.map(d => Number(d.id)));
  const availBlocks = allBlocks.filter(b => {
    if (!availDistrictIds.has(Number(b.district_id))) return false;
    if (scopedDistrictId && Number(b.district_id) !== scopedDistrictId) return false;
    return true;
  });
  if (scopedBlockId && user.role !== 'BLOCK_ADMIN' && !availBlocks.some(b => Number(b.id) === scopedBlockId)) {
    scopedBlockId = null;
  }

  const availBlockIds = new Set(availBlocks.map(b => Number(b.id)));
  const availSchools = allSchools.filter(s => {
    if (!availBlockIds.has(Number(s.block_id))) return false;
    if (scopedBlockId && Number(s.block_id) !== scopedBlockId) return false;
    return true;
  });
  if (scopedSchoolId && !availSchools.some(s => Number(s.id) === scopedSchoolId)) {
    scopedSchoolId = null;
  }

  let districts = allDistricts;
  let blocks = allBlocks;
  let schools = allSchools;
  let teachers = (memoryStore.users || []).filter(u => u.role === 'TEACHER');
  let visits = memoryStore.school_visits || [];
  let submissions = memoryStore.submissions || [];
  let checklists = memoryStore.teacher_weekly_checklists || [];
  let schoolReviews = memoryStore.school_head_reviews || [];
  let blockReports = memoryStore.block_monthly_reports || [];
  let challenges = memoryStore.implementation_challenges || [];

  if (scopedDiet) {
    districts = districts.filter(d => (d.diet_name || 'DIET Gangtok') === scopedDiet);
    const allowedDistIds = new Set(districts.map(d => Number(d.id)));
    blocks = blocks.filter(b => allowedDistIds.has(Number(b.district_id)));
    schools = schools.filter(s => allowedDistIds.has(Number(s.district_id)));
    teachers = teachers.filter(t => allowedDistIds.has(Number(t.district_id)));
    visits = visits.filter(v => allowedDistIds.has(Number(v.district_id)));
    submissions = submissions.filter(s => allowedDistIds.has(Number(s.district_id)));
    checklists = checklists.filter(c => allowedDistIds.has(Number(c.district_id)));
    schoolReviews = schoolReviews.filter(r => allowedDistIds.has(Number(r.district_id)));
    blockReports = blockReports.filter(r => allowedDistIds.has(Number(r.district_id)));
    challenges = challenges.filter(c => allowedDistIds.has(Number(c.district_id)));
  }

  if (scopedDistrictId) {
    districts = districts.filter(d => Number(d.id) === scopedDistrictId);
    blocks = blocks.filter(b => Number(b.district_id) === scopedDistrictId);
    schools = schools.filter(s => Number(s.district_id) === scopedDistrictId);
    teachers = teachers.filter(t => Number(t.district_id) === scopedDistrictId);
    visits = visits.filter(v => Number(v.district_id) === scopedDistrictId);
    submissions = submissions.filter(s => Number(s.district_id) === scopedDistrictId);
    checklists = checklists.filter(c => Number(c.district_id) === scopedDistrictId);
    schoolReviews = schoolReviews.filter(r => Number(r.district_id) === scopedDistrictId);
    blockReports = blockReports.filter(r => Number(r.district_id) === scopedDistrictId);
    challenges = challenges.filter(c => Number(c.district_id) === scopedDistrictId);
  }

  if (scopedBlockId) {
    blocks = blocks.filter(b => Number(b.id) === scopedBlockId);
    schools = schools.filter(s => Number(s.block_id) === scopedBlockId);
    teachers = teachers.filter(t => Number(t.block_id) === scopedBlockId);
    visits = visits.filter(v => Number(v.block_id) === scopedBlockId);
    submissions = submissions.filter(s => Number(s.block_id) === scopedBlockId);
    checklists = checklists.filter(c => Number(c.block_id) === scopedBlockId);
    schoolReviews = schoolReviews.filter(r => Number(r.block_id) === scopedBlockId);
    blockReports = blockReports.filter(r => Number(r.block_id) === scopedBlockId);
    challenges = challenges.filter(c => Number(c.block_id) === scopedBlockId);
  }

  if (scopedSchoolId) {
    schools = schools.filter(s => Number(s.id) === scopedSchoolId);
    const selectedSchoolObj = schools[0];
    if (selectedSchoolObj) {
      blocks = blocks.filter(b => Number(b.id) === Number(selectedSchoolObj.block_id));
      blockReports = blockReports.filter(r => Number(r.block_id) === Number(selectedSchoolObj.block_id));
    }
    teachers = teachers.filter(t => Number(t.school_id) === scopedSchoolId);
    visits = visits.filter(v => Number(v.school_id) === scopedSchoolId);
    submissions = submissions.filter(s => Number(s.school_id) === scopedSchoolId);
    checklists = checklists.filter(c => Number(c.school_id) === scopedSchoolId);
    schoolReviews = schoolReviews.filter(r => Number(r.school_id) === scopedSchoolId);
    challenges = challenges.filter(c => Number(c.school_id) === scopedSchoolId);
  }

  if (scopedGrade) {
    teachers = teachers.filter(t => String(t.assigned_grade || '').toUpperCase() === scopedGrade);
    checklists = checklists.filter(c => String(c.grade || '').toUpperCase() === scopedGrade);
    challenges = challenges.filter(c => !c.grade || c.grade === 'ALL' || String(c.grade).toUpperCase() === scopedGrade);
  }

  if (scopedMonth) {
    const mLower = scopedMonth.toLowerCase();
    visits = visits.filter(v => (v.month || getMonthLabelFromDate(v.visit_date)).toLowerCase().includes(mLower));
    checklists = checklists.filter(c => String(c.month || '').toLowerCase().includes(mLower));
    schoolReviews = schoolReviews.filter(r => String(r.month || '').toLowerCase().includes(mLower));
    blockReports = blockReports.filter(r => String(r.month || '').toLowerCase().includes(mLower));
    challenges = challenges.filter(c => String(c.month || '').toLowerCase().includes(mLower));
  }

  // Compute consolidated KPIs
  const totalBlocks = blocks.length;
  const reportingBlockIds = new Set([
    ...visits.map(v => Number(v.block_id)),
    ...blockReports.map(r => Number(r.block_id))
  ].filter(Boolean));
  const blocksReporting = blocks.filter(b => reportingBlockIds.has(Number(b.id))).length;
  const schoolVisitsThisMonth = visits.length;
  const openChallenges = challenges.filter(c => c.status !== 'RESOLVED');

  // 5 Monthly Implementation Percentages
  const teacherIdsWithActivity = new Set([
    ...checklists.filter(c => (c.completion_percent || 0) >= 60).map(c => c.teacher_id),
    ...submissions.map(s => s.teacher_id)
  ]);
  const teachersCompletingActivitiesPct = teachers.length
    ? Math.min(100, Math.round((teacherIdsWithActivity.size / teachers.length) * 100))
    : 0;

  const schoolsWithObservations = new Set(schoolReviews.filter(r => Number(r.classroom_observations_count) > 0).map(r => Number(r.school_id)));
  const headsConductingObservationsPct = schools.length
    ? Math.min(100, Math.round((schoolsWithObservations.size / schools.length) * 100))
    : 0;

  const schoolsWithDiscussions = new Set(schoolReviews.filter(r => Number(r.fortnightly_discussions_count) > 0).map(r => Number(r.school_id)));
  const headsConductingDiscussionsPct = schools.length
    ? Math.min(100, Math.round((schoolsWithDiscussions.size / schools.length) * 100))
    : 0;

  const blocksWithMonthlyReports = new Set(blockReports.map(r => Number(r.block_id)));
  const blocksSubmittingReportsPct = totalBlocks
    ? Math.min(100, Math.round((blocks.filter(b => blocksWithMonthlyReports.has(Number(b.id))).length / totalBlocks) * 100))
    : 0;

  const teacherIdsWithEvidence = new Set(submissions.filter(s => s.video_url || (s.portfolio_photos && s.portfolio_photos.length)).map(s => s.teacher_id));
  const teachersUploadingEvidencePct = teachers.length
    ? Math.min(100, Math.round((teacherIdsWithEvidence.size / teachers.length) * 100))
    : 0;

  // Block-wise consolidated table (covers all 33 blocks for Master User)
  const blockWiseSummary = blocks.map(b => {
    const dist = getDistrictById(b.district_id);
    const blkSchools = schools.filter(s => Number(s.block_id) === Number(b.id));
    const blkVisits = visits.filter(v => Number(v.block_id) === Number(b.id));
    const blkReports = blockReports.filter(r => Number(r.block_id) === Number(b.id));
    const blkReviews = schoolReviews.filter(r => Number(r.block_id) === Number(b.id));
    const blkOpenChallenges = openChallenges.filter(c => Number(c.block_id) === Number(b.id));

    const status = blkReports.length > 0 && blkVisits.length > 0
      ? 'COMPLETED'
      : (blkVisits.length > 0 || blkReviews.length > 0 ? 'PARTIAL' : 'PENDING');

    return {
      blockId: b.id,
      blockName: b.name,
      blockCode: b.code,
      districtId: b.district_id,
      districtName: dist ? dist.name : '',
      dietName: b.diet_name || dist?.diet_name || 'DIET Gangtok',
      schoolsCount: blkSchools.length,
      visitsCount: blkVisits.length,
      schoolHeadObservations: blkReviews.reduce((acc, r) => acc + (Number(r.classroom_observations_count) || 0), 0),
      fortnightlyDiscussions: blkReviews.reduce((acc, r) => acc + (Number(r.fortnightly_discussions_count) || 0), 0),
      monthlyReportSubmitted: blkReports.length > 0,
      openChallengesCount: blkOpenChallenges.length,
      status
    };
  });

  // Automatic Pending Reminders
  const pendingReminders = [];
  if (openChallenges.length > 0) {
    pendingReminders.push({
      type: 'CHALLENGES',
      severity: 'HIGH',
      text: `${openChallenges.length} unresolved field challenge(s) awaiting academic handholding or support.`
    });
  }
  const nonReportingBlocks = totalBlocks - blocksReporting;
  if (nonReportingBlocks > 0) {
    pendingReminders.push({
      type: 'BLOCKS',
      severity: 'MEDIUM',
      text: `${nonReportingBlocks} of ${totalBlocks} block(s) have not yet submitted school visits or monthly reviews.`
    });
  }
  if (schools.length > schoolsWithDiscussions.size) {
    pendingReminders.push({
      type: 'DISCUSSIONS',
      severity: 'MEDIUM',
      text: `${schools.length - schoolsWithDiscussions.size} school(s) have pending fortnightly academic discussion logs.`
    });
  }

  return res.status(200).json({
    success: true,
    scope: user.role,
    summary: {
      totalBlocks,
      blocksReporting,
      schoolVisitsThisMonth,
      challengesRequiringSupport: openChallenges.length,
      totalSchools: schools.length,
      totalTeachers: teachers.length,
      totalSubmissions: submissions.length,
      totalObservations: schoolReviews.reduce((s, r) => s + (Number(r.classroom_observations_count) || 0), 0),
      totalFortnightlyDiscussions: schoolReviews.reduce((s, r) => s + (Number(r.fortnightly_discussions_count) || 0), 0)
    },
    monthlyStatus: {
      teachersCompletingActivitiesPct,
      headsConductingObservationsPct,
      headsConductingDiscussionsPct,
      blocksSubmittingReportsPct,
      teachersUploadingEvidencePct
    },
    blockWiseSummary,
    schoolReviews,
    blockReports,
    challenges,
    teacherChecklists: checklists,
    pendingReminders,
    appliedFilters: {
      diet: scopedDiet || 'all',
      district_id: scopedDistrictId ? String(scopedDistrictId) : 'all',
      block_id: scopedBlockId ? String(scopedBlockId) : 'all',
      school_id: scopedSchoolId ? String(scopedSchoolId) : 'all',
      grade: scopedGrade || 'all',
      month: scopedMonth || 'all'
    },
    filters: {
      diets: ['DIET Gangtok', 'DIET Namchi', 'DIET Gyalshing'],
      districts: availDistricts.map(d => ({ id: d.id, name: d.name, diet_name: d.diet_name || 'DIET Gangtok' })),
      blocks: availBlocks.map(b => ({ id: b.id, name: b.name, district_id: b.district_id, diet_name: b.diet_name || 'DIET Gangtok' })),
      schools: availSchools.map(s => ({ id: s.id, name: s.name, block_id: s.block_id, district_id: s.district_id, udise_code: s.udise_code })),
      grades: ['NURSERY', 'LKG', 'UKG'],
      months: [
        'March 2027', 'April 2027', 'May 2027', 'June 2027',
        'July 2027', 'August 2027', 'September 2027', 'October 2027', 'November 2027',
        'December 2026', 'January 2027', 'February 2027'
      ]
    }
  });
}

// ==============================================================================
// 2. TEACHER WEEKLY ACTIVITY CALENDAR & CHECKLIST
// GET /api/v1/monitoring/teacher-calendar
// POST /api/v1/monitoring/teacher-calendar
// ==============================================================================
async function getTeacherCalendar(req, res) {
  const user = req.user;
  let records = memoryStore.teacher_weekly_checklists || [];

  if (user.role === 'TEACHER') {
    records = records.filter(r => r.teacher_id === user.id);
  } else if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') {
    records = records.filter(r => Number(r.school_id) === Number(user.school_id));
  } else if (user.role === 'BLOCK_ADMIN') {
    records = records.filter(r => Number(r.block_id) === Number(user.block_id));
  } else if (user.role === 'DISTRICT_ADMIN') {
    records = records.filter(r => Number(r.district_id) === Number(user.district_id));
  }

  return res.status(200).json({
    success: true,
    count: records.length,
    defaultActivities: DEFAULT_WEEKLY_ACTIVITIES,
    checklists: records
  });
}

async function saveTeacherCalendar(req, res) {
  const user = req.user;
  const {
    grade,
    month,
    week_label,
    activities,
    monthly_completed,
    challenges,
    support_required,
    reflection_worked_well,
    reflection_needs_support,
    ukg_readiness_checked
  } = req.body || {};

  const cleanMonth = String(month || 'December 2026').trim();
  const cleanWeek = String(week_label || 'Week 1').trim();
  const cleanGrade = String(grade || user.assigned_grade || 'LKG').trim().toUpperCase();

  const validStatuses = new Set(['COMPLETED', 'PARTIAL', 'PENDING']);
  const normalizedActivities = (Array.isArray(activities) && activities.length ? activities : DEFAULT_WEEKLY_ACTIVITIES).map((act, idx) => ({
    key: String(act.key || `act_${idx + 1}`),
    label: String(act.label || DEFAULT_WEEKLY_ACTIVITIES[idx]?.label || `Activity ${idx + 1}`).trim(),
    status: validStatuses.has(String(act.status || '').toUpperCase()) ? String(act.status).toUpperCase() : 'PENDING'
  }));

  const completedCount = normalizedActivities.filter(a => a.status === 'COMPLETED').length;
  const partialCount = normalizedActivities.filter(a => a.status === 'PARTIAL').length;
  const totalCount = normalizedActivities.length || 5;
  const completionPercent = Math.round(((completedCount + partialCount * 0.5) / totalCount) * 100);

  if (!Array.isArray(memoryStore.teacher_weekly_checklists)) {
    memoryStore.teacher_weekly_checklists = [];
  }

  const existingIdx = memoryStore.teacher_weekly_checklists.findIndex(
    c => c.teacher_id === user.id && c.month === cleanMonth && c.week_label === cleanWeek && c.grade === cleanGrade
  );

  const entry = {
    id: existingIdx >= 0 ? memoryStore.teacher_weekly_checklists[existingIdx].id : `twc-${Date.now().toString().slice(-8)}`,
    teacher_id: user.id,
    teacher_name: user.full_name,
    school_id: user.school_id,
    block_id: user.block_id,
    district_id: user.district_id,
    grade: cleanGrade,
    month: cleanMonth,
    week_label: cleanWeek,
    activities: normalizedActivities,
    completed_count: completedCount,
    partial_count: partialCount,
    total_count: totalCount,
    completion_percent: completionPercent,
    monthly_completed: Boolean(monthly_completed),
    challenges: String(challenges || '').trim(),
    support_required: String(support_required || '').trim(),
    reflection_worked_well: String(reflection_worked_well || '').trim(),
    reflection_needs_support: String(reflection_needs_support || '').trim(),
    ukg_readiness_checked: Array.isArray(ukg_readiness_checked) ? ukg_readiness_checked.slice(0, 10) : [],
    updated_at: new Date().toISOString()
  };

  if (existingIdx >= 0) {
    memoryStore.teacher_weekly_checklists[existingIdx] = entry;
  } else {
    memoryStore.teacher_weekly_checklists.unshift(entry);
  }

  // If teacher reported an implementation challenge, automatically log it to the two-way tracker
  if (entry.challenges && entry.challenges.length >= 5 && !/^none$/i.test(entry.challenges)) {
    if (!Array.isArray(memoryStore.implementation_challenges)) memoryStore.implementation_challenges = [];
    const school = getSchoolById(user.school_id);
    const block = getBlockById(user.block_id);
    const district = getDistrictById(user.district_id);
    const dup = memoryStore.implementation_challenges.find(
      c => c.reported_by_id === user.id && c.challenge_text === entry.challenges && c.month === cleanMonth
    );
    if (!dup) {
      memoryStore.implementation_challenges.unshift({
        id: `chg-${Date.now().toString().slice(-8)}`,
        reported_by_id: user.id,
        reported_by_name: user.full_name,
        reported_by_role: user.role,
        school_id: user.school_id,
        school_name: school ? school.name : '',
        block_id: user.block_id,
        block_name: block ? block.name : '',
        district_id: user.district_id,
        district_name: district ? district.name : '',
        grade: cleanGrade,
        month: cleanMonth,
        category: 'Classroom Implementation',
        challenge_text: entry.challenges,
        support_required: entry.support_required || 'Academic guidance requested',
        status: 'OPEN',
        responses: [],
        created_at: new Date().toISOString(),
        resolved_at: null
      });
    }
  }

  saveStore();
  logAuditEvent(user.id, 'TEACHER_WEEKLY_CALENDAR_SAVED', 'teacher_weekly_checklists', entry.id, {
    grade: cleanGrade,
    month: cleanMonth,
    week_label: cleanWeek,
    completion_percent: completionPercent
  });

  return res.status(200).json({
    success: true,
    message: `Weekly Activity Calendar (${cleanGrade} • ${cleanMonth} ${cleanWeek}) saved — ${completedCount}/${totalCount} completed (${completionPercent}%).`,
    checklist: entry
  });
}

// ==============================================================================
// 3. SCHOOL HEAD MONTHLY CHECKLIST, CLASSROOM OBSERVATIONS, FORTNIGHTLY DISCUSSIONS & FEEDBACK
// GET /api/v1/monitoring/school-reviews
// POST /api/v1/monitoring/school-reviews
// GET /api/v1/monitoring/school-evidence
// POST /api/v1/monitoring/school-teacher-feedback
// ==============================================================================
async function getSchoolHeadReviews(req, res) {
  const user = req.user;
  let reviews = memoryStore.school_head_reviews || [];

  if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') {
    reviews = reviews.filter(r => Number(r.school_id) === Number(user.school_id));
  } else if (user.role === 'BLOCK_ADMIN') {
    reviews = reviews.filter(r => Number(r.block_id) === Number(user.block_id));
  } else if (user.role === 'DISTRICT_ADMIN') {
    reviews = reviews.filter(r => Number(r.district_id) === Number(user.district_id));
  }

  return res.status(200).json({
    success: true,
    count: reviews.length,
    reviews
  });
}

async function saveSchoolHeadReview(req, res) {
  const user = req.user;
  const {
    school_id,
    month,
    classroom_observations_count,
    fortnightly_discussions_count,
    fortnightly_dates,
    fortnightly_discussion_notes,
    reviewed_weekly_activities,
    reviewed_monthly_completion,
    reviewed_learning_progress,
    provided_academic_feedback,
    reviewed_photos_videos,
    challenges_faced,
    academic_support_provided,
    support_required,
    evidence_photos
  } = req.body || {};

  // Strictly enforce School Head scope
  const targetSchoolId = user.role === 'SUPER_ADMIN' && school_id ? Number(school_id) : Number(user.school_id);
  if (user.role !== 'SUPER_ADMIN' && school_id && Number(school_id) !== Number(user.school_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: School Heads can only submit reviews for their assigned school.' });
  }

  const school = getSchoolById(targetSchoolId);
  if (!school) {
    return res.status(400).json({ success: false, message: 'Valid school is required.' });
  }

  const cleanMonth = String(month || 'December 2026').trim();
  if (!Array.isArray(memoryStore.school_head_reviews)) memoryStore.school_head_reviews = [];

  const existingIdx = memoryStore.school_head_reviews.findIndex(
    r => Number(r.school_id) === Number(school.id) && r.month === cleanMonth
  );
  const existingFeedbacks = existingIdx >= 0 ? (memoryStore.school_head_reviews[existingIdx].teacher_feedbacks || []) : [];

  const review = {
    id: existingIdx >= 0 ? memoryStore.school_head_reviews[existingIdx].id : `shr-${Date.now().toString().slice(-8)}`,
    school_id: school.id,
    school_name: school.name,
    block_id: school.block_id,
    district_id: school.district_id,
    school_head_id: user.id,
    school_head_name: user.full_name,
    month: cleanMonth,
    classroom_observations_count: Math.max(0, parseInt(classroom_observations_count, 10) || 0),
    fortnightly_discussions_count: Math.max(0, parseInt(fortnightly_discussions_count, 10) || 0),
    fortnightly_dates: String(fortnightly_dates || '').trim(),
    fortnightly_discussion_notes: String(fortnightly_discussion_notes || '').trim(),
    reviewed_weekly_activities: Boolean(reviewed_weekly_activities),
    reviewed_monthly_completion: Boolean(reviewed_monthly_completion),
    reviewed_learning_progress: Boolean(reviewed_learning_progress),
    provided_academic_feedback: Boolean(provided_academic_feedback),
    reviewed_photos_videos: Boolean(reviewed_photos_videos),
    challenges_faced: String(challenges_faced || '').trim(),
    academic_support_provided: String(academic_support_provided || '').trim(),
    support_required: String(support_required || '').trim(),
    evidence_photos: Array.isArray(evidence_photos) ? evidence_photos.slice(0, 4) : [],
    teacher_feedbacks: existingFeedbacks,
    submitted_at: new Date().toISOString()
  };

  if (existingIdx >= 0) {
    memoryStore.school_head_reviews[existingIdx] = review;
  } else {
    memoryStore.school_head_reviews.unshift(review);
  }

  // Automatically escalate School Head support request into the two-way challenges tracker
  if (review.support_required && review.support_required.length >= 4 && !/^none$/i.test(review.support_required)) {
    if (!Array.isArray(memoryStore.implementation_challenges)) memoryStore.implementation_challenges = [];
    const block = getBlockById(school.block_id);
    const district = getDistrictById(school.district_id);
    const dup = memoryStore.implementation_challenges.find(
      c => Number(c.school_id) === Number(school.id) && c.month === cleanMonth && c.reported_by_role === user.role && c.support_required === review.support_required
    );
    if (!dup) {
      memoryStore.implementation_challenges.unshift({
        id: `chg-${Date.now().toString().slice(-8)}`,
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
        month: cleanMonth,
        category: 'School-Level Support Request',
        challenge_text: review.challenges_faced || review.support_required,
        support_required: review.support_required,
        status: 'OPEN',
        responses: [],
        created_at: new Date().toISOString(),
        resolved_at: null
      });
    }
  }

  saveStore();
  logAuditEvent(user.id, 'SCHOOL_HEAD_MONTHLY_REVIEW_SUBMITTED', 'school_head_reviews', review.id, {
    school_id: school.id,
    month: cleanMonth,
    observations: review.classroom_observations_count,
    discussions: review.fortnightly_discussions_count
  });

  return res.status(201).json({
    success: true,
    message: `School Head Monthly Review for ${school.name} (${cleanMonth}) submitted successfully!`,
    review
  });
}

// School Head views teacher-wise progress & uploaded photo/video evidence inside their school
async function getSchoolTeacherEvidence(req, res) {
  const user = req.user;
  const targetSchoolId = user.role === 'SUPER_ADMIN' && req.query.school_id ? Number(req.query.school_id) : Number(user.school_id);

  const teachers = (memoryStore.users || [])
    .filter(u => u.role === 'TEACHER' && Number(u.school_id) === targetSchoolId)
    .map(t => {
      const subs = (memoryStore.submissions || []).filter(s => s.teacher_id === t.id);
      const checklists = (memoryStore.teacher_weekly_checklists || []).filter(c => c.teacher_id === t.id);
      const latestChecklist = checklists[0] || null;
      const latestSub = subs[0] || null;
      const status = latestChecklist && latestChecklist.completion_percent >= 80
        ? 'COMPLETED'
        : ((latestChecklist && latestChecklist.completion_percent > 0) || subs.length > 0 ? 'PARTIAL' : 'PENDING');

      return {
        id: t.id,
        full_name: t.full_name,
        phone: t.phone,
        assigned_grade: t.assigned_grade || 'LKG',
        submissionsCount: subs.length,
        weeklyCompletionPct: latestChecklist ? latestChecklist.completion_percent : 0,
        weeklyActivitiesDone: latestChecklist ? `${latestChecklist.completed_count}/${latestChecklist.total_count}` : '0/5',
        latestMonth: latestChecklist ? `${latestChecklist.month} • ${latestChecklist.week_label}` : 'No checklist yet',
        latestVideoUrl: latestSub ? latestSub.video_url : null,
        latestPhotos: latestSub ? (latestSub.portfolio_photos || []) : [],
        latestNotes: latestSub ? latestSub.anecdotal_what_happened : '',
        status
      };
    });

  return res.status(200).json({
    success: true,
    count: teachers.length,
    teachers
  });
}

// School Head / Block / DIET sends academic feedback directly to an individual teacher
async function sendTeacherAcademicFeedback(req, res) {
  const user = req.user;
  const { teacher_id, feedback_text } = req.body || {};

  if (!teacher_id || !feedback_text || !String(feedback_text).trim()) {
    return res.status(400).json({ success: false, message: 'teacher_id and feedback_text are required.' });
  }

  const teacher = (memoryStore.users || []).find(u => u.id === teacher_id && u.role === 'TEACHER');
  if (!teacher) {
    return res.status(404).json({ success: false, message: 'Teacher not found.' });
  }

  // Enforce jurisdiction boundaries
  if ((user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') && Number(teacher.school_id) !== Number(user.school_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: School Heads can only give feedback to teachers in their own school.' });
  }
  if (user.role === 'BLOCK_ADMIN' && Number(teacher.block_id) !== Number(user.block_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: Block Admins can only mentor teachers in their assigned Block.' });
  }
  if (user.role === 'DISTRICT_ADMIN' && Number(teacher.district_id) !== Number(user.district_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: District Admins can only mentor teachers in their assigned District.' });
  }

  const cleanText = String(feedback_text).trim();
  const feedbackEntry = {
    id: `tfb-${Date.now().toString().slice(-8)}`,
    teacher_id: teacher.id,
    teacher_name: teacher.full_name,
    grade: teacher.assigned_grade || 'LKG',
    feedback_text: cleanText,
    given_by: user.full_name,
    given_by_role: user.role,
    created_at: new Date().toISOString()
  };

  // Attach to latest school review if applicable
  const latestReview = (memoryStore.school_head_reviews || []).find(r => Number(r.school_id) === Number(teacher.school_id));
  if (latestReview) {
    if (!Array.isArray(latestReview.teacher_feedbacks)) latestReview.teacher_feedbacks = [];
    latestReview.teacher_feedbacks.unshift(feedbackEntry);
    latestReview.provided_academic_feedback = true;
  }

  // Deliver instant notification to the teacher
  if (!Array.isArray(memoryStore.notifications)) memoryStore.notifications = [];
  memoryStore.notifications.unshift({
    id: `notif-fb-${Date.now()}`,
    user_id: teacher.id,
    target_role: 'TEACHER',
    target_grade: teacher.assigned_grade || 'ALL',
    category: 'MENTOR_FEEDBACK',
    badge_label: 'ACADEMIC GUIDANCE',
    icon: '🌟',
    title: `Academic Feedback from ${user.full_name}`,
    message: cleanText,
    sender_name: user.full_name,
    sender_role: user.role.replace('_', ' '),
    action_type: 'DISMISS',
    action_label: 'Acknowledge Feedback',
    action_payload: {},
    priority: 'HIGH',
    is_read: false,
    read_by_users: [],
    created_at: new Date().toISOString()
  });

  saveStore();
  logAuditEvent(user.id, 'TEACHER_ACADEMIC_FEEDBACK_SENT', 'users', teacher.id, { feedback_id: feedbackEntry.id });

  return res.status(201).json({
    success: true,
    message: `Academic feedback sent directly to ${teacher.full_name}!`,
    feedback: feedbackEntry
  });
}

// ==============================================================================
// 4. BLOCK CONSOLIDATED MONTHLY FEEDBACK REPORT TO DIET MASTER USER
// GET /api/v1/monitoring/block-reports
// POST /api/v1/monitoring/block-reports
// ==============================================================================
async function getBlockMonthlyReports(req, res) {
  const user = req.user;
  let reports = memoryStore.block_monthly_reports || [];

  if (user.role === 'BLOCK_ADMIN') {
    reports = reports.filter(r => Number(r.block_id) === Number(user.block_id));
  } else if (user.role === 'DISTRICT_ADMIN') {
    reports = reports.filter(r => Number(r.district_id) === Number(user.district_id));
  }

  return res.status(200).json({
    success: true,
    count: reports.length,
    reports
  });
}

async function submitBlockMonthlyReport(req, res) {
  const user = req.user;
  const { block_id, month, key_observations, academic_handholding_summary, unresolved_challenges, recommendations } = req.body || {};

  const targetBlockId = user.role === 'BLOCK_ADMIN' ? Number(user.block_id) : Number(block_id || user.block_id);
  if (user.role === 'BLOCK_ADMIN' && block_id && Number(block_id) !== Number(user.block_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: Block Admins can only submit monthly reports for their assigned Block.' });
  }

  const block = getBlockById(targetBlockId);
  if (!block || !key_observations) {
    return res.status(400).json({ success: false, message: 'Valid block and key_observations are required.' });
  }

  const district = getDistrictById(block.district_id);
  const cleanMonth = String(month || 'December 2026').trim();

  // Auto-consolidate monthly visits for this block
  const blockVisits = (memoryStore.school_visits || []).filter(v => Number(v.block_id) === Number(block.id));
  const uniqueSchools = new Set(blockVisits.map(v => Number(v.school_id)));

  if (!Array.isArray(memoryStore.block_monthly_reports)) memoryStore.block_monthly_reports = [];
  const report = {
    id: `bmr-${Date.now().toString().slice(-8)}`,
    block_id: block.id,
    block_name: block.name,
    district_id: block.district_id,
    district_name: district ? district.name : '',
    submitted_by_id: user.id,
    submitted_by_name: user.full_name,
    month: cleanMonth,
    total_visits_in_month: blockVisits.length,
    schools_covered: uniqueSchools.size,
    key_observations: String(key_observations).trim(),
    academic_handholding_summary: String(academic_handholding_summary || '').trim(),
    unresolved_challenges: String(unresolved_challenges || '').trim(),
    recommendations: String(recommendations || '').trim(),
    submitted_at: new Date().toISOString()
  };

  const existingIdx = memoryStore.block_monthly_reports.findIndex(
    r => Number(r.block_id) === Number(block.id) && r.month === cleanMonth
  );
  if (existingIdx >= 0) memoryStore.block_monthly_reports[existingIdx] = report;
  else memoryStore.block_monthly_reports.unshift(report);

  saveStore();
  logAuditEvent(user.id, 'BLOCK_MONTHLY_REPORT_SUBMITTED', 'block_monthly_reports', report.id, {
    block_id: block.id,
    month: cleanMonth,
    visits: blockVisits.length
  });

  return res.status(201).json({
    success: true,
    message: `Consolidated Monthly Feedback Report for ${block.name} (${cleanMonth}) submitted to DIET Master User!`,
    report
  });
}

// ==============================================================================
// 5. TWO-WAY CHALLENGES & ACADEMIC HANDHOLDING TRACKER
// GET /api/v1/monitoring/challenges
// POST /api/v1/monitoring/challenges
// POST /api/v1/monitoring/challenges/:id/respond
// ==============================================================================
async function getChallenges(req, res) {
  const user = req.user;
  let list = memoryStore.implementation_challenges || [];

  if (user.role === 'TEACHER') {
    list = list.filter(c => c.reported_by_id === user.id || Number(c.school_id) === Number(user.school_id));
  } else if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') {
    list = list.filter(c => Number(c.school_id) === Number(user.school_id));
  } else if (user.role === 'BLOCK_ADMIN') {
    list = list.filter(c => Number(c.block_id) === Number(user.block_id));
  } else if (user.role === 'DISTRICT_ADMIN') {
    list = list.filter(c => Number(c.district_id) === Number(user.district_id));
  }

  return res.status(200).json({
    success: true,
    openCount: list.filter(c => c.status !== 'RESOLVED').length,
    resolvedCount: list.filter(c => c.status === 'RESOLVED').length,
    challenges: list
  });
}

async function createChallenge(req, res) {
  const user = req.user;
  const { category, challenge_text, support_required, grade, month } = req.body || {};

  if (!challenge_text || !String(challenge_text).trim()) {
    return res.status(400).json({ success: false, message: 'challenge_text is required.' });
  }

  const school = getSchoolById(user.school_id);
  const block = getBlockById(user.block_id || school?.block_id);
  const district = getDistrictById(user.district_id || block?.district_id);

  if (!Array.isArray(memoryStore.implementation_challenges)) memoryStore.implementation_challenges = [];
  const item = {
    id: `chg-${Date.now().toString().slice(-8)}`,
    reported_by_id: user.id,
    reported_by_name: user.full_name,
    reported_by_role: user.role,
    school_id: school ? school.id : user.school_id || null,
    school_name: school ? school.name : '',
    block_id: block ? block.id : user.block_id || null,
    block_name: block ? block.name : '',
    district_id: district ? district.id : user.district_id || null,
    district_name: district ? district.name : '',
    grade: String(grade || user.assigned_grade || 'ALL').toUpperCase(),
    month: String(month || 'December 2026').trim(),
    category: String(category || 'Classroom Implementation').trim(),
    challenge_text: String(challenge_text).trim(),
    support_required: String(support_required || 'Academic guidance requested').trim(),
    status: 'OPEN',
    responses: [],
    created_at: new Date().toISOString(),
    resolved_at: null
  };

  memoryStore.implementation_challenges.unshift(item);
  saveStore();
  logAuditEvent(user.id, 'IMPLEMENTATION_CHALLENGE_REPORTED', 'implementation_challenges', item.id, {
    category: item.category
  });

  return res.status(201).json({
    success: true,
    message: 'Implementation challenge & academic support request submitted.',
    challenge: item
  });
}

async function respondToChallenge(req, res) {
  const user = req.user;
  const { id } = req.params;
  const { feedback_text, status } = req.body || {};

  const challenge = (memoryStore.implementation_challenges || []).find(c => c.id === id);
  if (!challenge) {
    return res.status(404).json({ success: false, message: 'Challenge record not found.' });
  }

  // Enforce jurisdiction boundaries
  if ((user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') && Number(challenge.school_id) !== Number(user.school_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: Outside your school scope.' });
  }
  if (user.role === 'BLOCK_ADMIN' && Number(challenge.block_id) !== Number(user.block_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: Outside your Block scope.' });
  }
  if (user.role === 'DISTRICT_ADMIN' && Number(challenge.district_id) !== Number(user.district_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: Outside your District scope.' });
  }

  if (!feedback_text || !String(feedback_text).trim()) {
    return res.status(400).json({ success: false, message: 'feedback_text is required to respond.' });
  }

  const validStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
  const nextStatus = status && validStatuses.includes(String(status).toUpperCase())
    ? String(status).toUpperCase()
    : 'IN_PROGRESS';

  if (!Array.isArray(challenge.responses)) challenge.responses = [];
  challenge.responses.push({
    id: `resp-${Date.now().toString().slice(-6)}`,
    responder_id: user.id,
    responder_name: user.full_name,
    responder_role: user.role,
    feedback_text: String(feedback_text).trim(),
    created_at: new Date().toISOString()
  });
  challenge.status = nextStatus;
  if (nextStatus === 'RESOLVED') {
    challenge.resolved_at = new Date().toISOString();
  }

  // Notify reporter
  if (challenge.reported_by_id) {
    if (!Array.isArray(memoryStore.notifications)) memoryStore.notifications = [];
    memoryStore.notifications.unshift({
      id: `notif-chg-${Date.now()}`,
      user_id: challenge.reported_by_id,
      target_role: challenge.reported_by_role || 'TEACHER',
      target_grade: 'ALL',
      category: 'MENTOR_FEEDBACK',
      badge_label: nextStatus === 'RESOLVED' ? 'CHALLENGE RESOLVED' : 'ACADEMIC SUPPORT',
      icon: nextStatus === 'RESOLVED' ? '✅' : '🤝',
      title: `Academic Support Response from ${user.full_name}`,
      message: String(feedback_text).trim(),
      sender_name: user.full_name,
      sender_role: user.role.replace('_', ' '),
      action_type: 'DISMISS',
      action_label: 'View Support',
      action_payload: {},
      priority: 'HIGH',
      is_read: false,
      read_by_users: [],
      created_at: new Date().toISOString()
    });
  }

  saveStore();
  logAuditEvent(user.id, 'CHALLENGE_RESPONDED', 'implementation_challenges', challenge.id, { status: nextStatus });

  return res.status(200).json({
    success: true,
    message: `Response recorded and status updated to ${nextStatus}.`,
    challenge
  });
}

// ==============================================================================
// 6. CONSOLIDATED PROGRESS CSV EXPORT (DIET / DISTRICT / BLOCK / SCHOOL-WISE)
// GET /api/v1/monitoring/export-progress
// ==============================================================================
async function exportProgressReport(req, res) {
  const user = req.user;
  let blocks = memoryStore.blocks || [];
  if (user.role === 'BLOCK_ADMIN') blocks = blocks.filter(b => Number(b.id) === Number(user.block_id));
  else if (user.role === 'DISTRICT_ADMIN') blocks = blocks.filter(b => Number(b.district_id) === Number(user.district_id));
  else if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') blocks = blocks.filter(b => Number(b.id) === Number(user.block_id));

  const headers = [
    'DIET', 'District', 'Block Code', 'Block Name', 'Schools Count',
    'School Visits', 'School Head Observations', 'Fortnightly Discussions',
    'Monthly Block Report Submitted', 'Open Challenges', 'Implementation Status'
  ];

  const lines = [headers.join(',')];
  blocks.forEach(b => {
    const dist = getDistrictById(b.district_id);
    const schoolsCount = (memoryStore.schools || []).filter(s => Number(s.block_id) === Number(b.id)).length;
    const visitsCount = (memoryStore.school_visits || []).filter(v => Number(v.block_id) === Number(b.id)).length;
    const reviews = (memoryStore.school_head_reviews || []).filter(r => Number(r.block_id) === Number(b.id));
    const obsCount = reviews.reduce((s, r) => s + (Number(r.classroom_observations_count) || 0), 0);
    const discCount = reviews.reduce((s, r) => s + (Number(r.fortnightly_discussions_count) || 0), 0);
    const reportSubmitted = (memoryStore.block_monthly_reports || []).some(r => Number(r.block_id) === Number(b.id));
    const openChg = (memoryStore.implementation_challenges || []).filter(c => Number(c.block_id) === Number(b.id) && c.status !== 'RESOLVED').length;
    const status = reportSubmitted && visitsCount > 0 ? 'COMPLETED' : (visitsCount > 0 || reviews.length > 0 ? 'PARTIALLY COMPLETED' : 'PENDING');

    lines.push([
      sanitizeCsvCell(b.diet_name || dist?.diet_name || 'DIET Gangtok'),
      sanitizeCsvCell(dist ? dist.name : ''),
      sanitizeCsvCell(b.code),
      sanitizeCsvCell(b.name),
      schoolsCount,
      visitsCount,
      obsCount,
      discCount,
      sanitizeCsvCell(reportSubmitted ? 'YES' : 'PENDING'),
      openChg,
      sanitizeCsvCell(status)
    ].join(','));
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="Kuzu_Phonics_33Blocks_Progress_${new Date().toISOString().split('T')[0]}.csv"`);
  return res.status(200).send(lines.join('\n'));
}

module.exports = {
  getStateDashboard,
  getTeacherCalendar,
  saveTeacherCalendar,
  getSchoolHeadReviews,
  saveSchoolHeadReview,
  getSchoolTeacherEvidence,
  sendTeacherAcademicFeedback,
  getBlockMonthlyReports,
  submitBlockMonthlyReport,
  getChallenges,
  createChallenge,
  respondToChallenge,
  exportProgressReport
};
