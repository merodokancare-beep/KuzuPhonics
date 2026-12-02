const { memoryStore, saveStore, logAuditEvent } = require('../../database/db');

// GET /api/v1/schools/my-profile
// Returns the logged in school user's school profile, registered teachers, students, and training nominations
async function getMySchoolProfile(req, res) {
  const user = req.user;
  const schoolId = user.school_id;

  if (!schoolId) {
    return res.status(400).json({ success: false, message: 'User is not mapped to any specific school.' });
  }

  const school = (memoryStore.schools || []).find(s => s.id === schoolId);
  if (!school) {
    return res.status(404).json({ success: false, message: 'School not found in registry.' });
  }

  const block = (memoryStore.blocks || []).find(b => b.id === school.block_id);
  const district = (memoryStore.districts || []).find(d => d.id === school.district_id);
  const teachers = (memoryStore.users || []).filter(u => u.role === 'TEACHER' && u.school_id === school.id);
  const students = (memoryStore.students || []).filter(s => s.school_id === school.id);
  const visits = (memoryStore.school_visits || []).filter(v => v.school_id === school.id);
  const nominations = (memoryStore.school_nominations || []).filter(n => n.school_id === school.id);
  const activeRequisitions = memoryStore.training_requisitions || [];

  return res.status(200).json({
    success: true,
    school: {
      id: school.id,
      name: school.name,
      udise_code: school.udise_code,
      block_name: block ? block.name : '',
      district_name: district ? district.name : '',
      category: school.category || 'Government Primary School'
    },
    headmaster: {
      name: user.full_name,
      phone: user.phone,
      email: user.email
    },
    teachersCount: teachers.length,
    teachers: teachers.map(t => ({
      id: t.id,
      name: t.full_name,
      phone: t.phone,
      assigned_grade: t.assigned_grade,
      registration_status: t.registration_status || 'APPROVED',
      employee_code: t.employee_code || ''
    })),
    studentsCount: students.length,
    recentVisits: visits.slice(0, 5),
    nominations,
    activeRequisitions
  });
}

// GET /api/v1/schools/training-info
// Returns training requisitions dispatched by Super Admin for schools to nominate teachers
async function getTrainingInfo(req, res) {
  const user = req.user;
  const requisitions = memoryStore.training_requisitions || [];
  const sessions = memoryStore.training_sessions || [];

  return res.status(200).json({
    success: true,
    count: requisitions.length,
    requisitions,
    activeSessions: sessions.filter(s => s.is_active)
  });
}

// POST /api/v1/schools/nominations
// School selects/nominates teacher for each standard (LKG, UKG, Class I) to go for training
async function submitNominations(req, res) {
  const user = req.user;
  const {
    requisition_id,
    school_id,
    nominations // array of { standard, teacher_name, phone, employee_code, notes }
  } = req.body;

  // Enforce strict school ownership for SCHOOL_USER / SCHOOL_ADMIN
  const targetSchoolId = (user.role === 'SUPER_ADMIN' && school_id)
    ? parseInt(school_id, 10)
    : user.school_id;
  if (!targetSchoolId) {
    return res.status(400).json({ success: false, message: 'school_id is required.' });
  }
  if (user.role !== 'SUPER_ADMIN' && school_id && parseInt(school_id, 10) !== Number(user.school_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden. You can only submit nominations for your assigned school.' });
  }

  if (!Array.isArray(nominations) || nominations.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one teacher nomination is required.' });
  }

  const school = (memoryStore.schools || []).find(s => s.id === targetSchoolId);
  if (!school) {
    return res.status(404).json({ success: false, message: `School with id ${targetSchoolId} not found.` });
  }

  const block = (memoryStore.blocks || []).find(b => b.id === school.block_id);
  const district = (memoryStore.districts || []).find(d => d.id === school.district_id);

  const newNomination = {
    id: `nom-${Date.now().toString().slice(-8)}`,
    school_id: school.id,
    school_name: school.name,
    school_udise: school.udise_code,
    block_id: school.block_id,
    block_name: block ? block.name : '',
    district_id: school.district_id,
    district_name: district ? district.name : '',
    requisition_id: requisition_id || 'req-001',
    nominations: nominations.map(n => ({
      standard: n.standard || 'LKG',
      teacher_name: String(n.teacher_name).trim(),
      phone: String(n.phone || '').trim(),
      employee_code: String(n.employee_code || '').trim(),
      notes: String(n.notes || '').trim(),
      deputed_at: new Date().toISOString()
    })),
    submitted_by_id: user.id,
    submitted_by_name: user.full_name || 'School Head',
    submitted_at: new Date().toISOString(),
    status: 'SUBMITTED_TO_SUPER_ADMIN'
  };

  if (!Array.isArray(memoryStore.school_nominations)) {
    memoryStore.school_nominations = [];
  }
  memoryStore.school_nominations.unshift(newNomination);

  // Instantly notify Super Admin
  if (!memoryStore.notifications) memoryStore.notifications = [];
  const teacherListText = newNomination.nominations.map(n => `${n.standard}: ${n.teacher_name}`).join(', ');
  memoryStore.notifications.unshift({
    id: `notif-nom-received-${Date.now()}`,
    user_id: null,
    target_role: 'SUPER_ADMIN',
    target_grade: 'ALL',
    category: 'TRAINING_NOMINATION',
    badge_label: 'TEACHER NOMINATION RECEIVED',
    icon: '🎓',
    title: `School Nominations: ${school.name}`,
    message: `${user.full_name} (${school.name}, ${school.udise_code}) has submitted teacher deputations for training: [${teacherListText}].`,
    sender_name: user.full_name || 'School Head',
    sender_role: `School User • ${school.name}`,
    action_type: 'DISMISS',
    action_label: 'View Nominations',
    action_payload: { nomination_id: newNomination.id },
    priority: 'HIGH',
    is_read: false,
    read_by_users: [],
    created_at: new Date().toISOString()
  });

  saveStore();
  logAuditEvent(user.id, 'SCHOOL_TEACHERS_NOMINATED', 'school_nominations', newNomination.id, {
    school_udise: school.udise_code,
    nominations_count: newNomination.nominations.length,
    standards: newNomination.nominations.map(n => n.standard)
  });

  return res.status(201).json({
    success: true,
    message: `Teacher nominations from ${school.name} successfully submitted! Super Admin notified of nominated educators.`,
    nomination: newNomination
  });
}

// GET /api/v1/schools/nominations
// Returns all teacher nominations for training (Super Admin sees statewide; District/Block see their jurisdiction)
async function getNominations(req, res) {
  const user = req.user;
  let nominations = Array.isArray(memoryStore.school_nominations) ? memoryStore.school_nominations : [];

  if (user.role === 'BLOCK_ADMIN') {
    nominations = nominations.filter(n => n.block_id === user.block_id);
  } else if (user.role === 'DISTRICT_ADMIN') {
    nominations = nominations.filter(n => n.district_id === user.district_id);
  } else if (user.role === 'SCHOOL_USER' || user.role === 'SCHOOL_ADMIN') {
    nominations = nominations.filter(n => n.school_id === user.school_id);
  }

  return res.status(200).json({
    success: true,
    count: nominations.length,
    nominations
  });
}

module.exports = {
  getMySchoolProfile,
  getTrainingInfo,
  submitNominations,
  getNominations
};
