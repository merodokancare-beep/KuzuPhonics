const bcrypt = require('bcryptjs');
const { memoryStore, saveStore, logAuditEvent, rebuildIndexes } = require('../../database/db');
const { validatePasswordStrength, generateSecureTempPassword, sanitizeUserObject } = require('../../utils/security');

// GET /api/v1/hierarchy/districts
async function getDistricts(req, res) {
  return res.status(200).json({
    success: true,
    count: memoryStore.districts.length,
    districts: memoryStore.districts
  });
}

// GET /api/v1/hierarchy/blocks?district_id=1
async function getBlocks(req, res) {
  const { district_id } = req.query;
  let blocks = memoryStore.blocks;
  if (district_id) {
    blocks = blocks.filter(b => b.district_id === parseInt(district_id, 10));
  }
  return res.status(200).json({
    success: true,
    count: blocks.length,
    blocks
  });
}

// GET /api/v1/hierarchy/schools?udise_code=...&block_id=...
async function getSchools(req, res) {
  const { udise_code, block_id, district_id } = req.query;
  let schools = memoryStore.schools;

  if (udise_code) {
    schools = schools.filter(s => s.udise_code === udise_code);
  }
  if (block_id) {
    schools = schools.filter(s => s.block_id === parseInt(block_id, 10));
  }
  if (district_id) {
    schools = schools.filter(s => s.district_id === parseInt(district_id, 10));
  }

  return res.status(200).json({
    success: true,
    count: schools.length,
    schools
  });
}

// GET /api/v1/hierarchy/students?school_id=1&grade=LKG
async function getStudents(req, res) {
  const { school_id, grade } = req.query;
  const user = req.user;

  let students = memoryStore.students || [];

  // Scope enforcement
  if (user.role === 'TEACHER') {
    students = students.filter(s => s.school_id === user.school_id);
  } else if (user.role === 'BLOCK_ADMIN') {
    students = students.filter(s => s.block_id === user.block_id);
  } else if (user.role === 'DISTRICT_ADMIN') {
    students = students.filter(s => s.district_id === user.district_id);
  }

  if (school_id) {
    students = students.filter(s => s.school_id === parseInt(school_id, 10));
  }
  if (grade) {
    students = students.filter(s => s.grade === grade.toUpperCase());
  }

  return res.status(200).json({
    success: true,
    count: students.length,
    students
  });
}

// POST /api/v1/hierarchy/students
async function createStudent(req, res) {
  const { roll_no, full_name, grade, school_id } = req.body;
  const user = req.user;

  const targetSchoolId = (user.role === 'TEACHER')
    ? user.school_id
    : (school_id ? parseInt(school_id, 10) : user.school_id);
  const school = memoryStore.schools.find(s => s.id === targetSchoolId);

  if (!school || !full_name || !grade) {
    return res.status(400).json({
      success: false,
      message: 'full_name, grade (LKG or UKG), and valid school are required.'
    });
  }

  // Enforce strict jurisdictional scope
  if (user.role === 'TEACHER' && school_id && parseInt(school_id, 10) !== Number(user.school_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: Teachers can only add students to their assigned school.' });
  }
  if (user.role === 'BLOCK_ADMIN' && Number(school.block_id) !== Number(user.block_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only add students to schools inside your assigned Block.' });
  }
  if (user.role === 'DISTRICT_ADMIN' && Number(school.district_id) !== Number(user.district_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only add students to schools inside your assigned District.' });
  }

  const newStudent = {
    id: `stu-${Date.now().toString().slice(-6)}`,
    roll_no: roll_no || `${grade.toUpperCase()}-${(memoryStore.students.filter(s => s.school_id === school.id).length + 1).toString().padStart(2, '0')}`,
    full_name: String(full_name).trim(),
    grade: grade.toUpperCase(),
    school_id: school.id,
    block_id: school.block_id,
    district_id: school.district_id,
    current_hpc_level: 'DEVELOPING'
  };

  memoryStore.students.push(newStudent);
  saveStore();
  logAuditEvent(user.id, 'STUDENT_ADDED', 'students', newStudent.id, newStudent);

  return res.status(201).json({
    success: true,
    message: `Student ${newStudent.full_name} added to ${school.name}.`,
    student: newStudent
  });
}

// POST /api/v1/hierarchy/schools
async function createSchool(req, res) {
  const { udise_code, name, block_id, category } = req.body;
  const user = req.user;

  if (!udise_code || !name || !block_id) {
    return res.status(400).json({
      success: false,
      message: 'udise_code, name, and block_id are mandatory.'
    });
  }

  const block = memoryStore.blocks.find(b => b.id === parseInt(block_id, 10));
  if (!block) {
    return res.status(400).json({ success: false, message: 'Specified block_id does not exist.' });
  }

  if (user.role === 'BLOCK_ADMIN' && block.id !== user.block_id) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only add schools inside your assigned Block.' });
  }
  if (user.role === 'DISTRICT_ADMIN' && block.district_id !== user.district_id) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only add schools inside your assigned District.' });
  }

  if (memoryStore.schools.some(s => s.udise_code === String(udise_code).trim())) {
    return res.status(409).json({ success: false, message: `School with UDISE ${udise_code} already exists.` });
  }

  const nextId = Math.max(0, ...memoryStore.schools.map(s => s.id)) + 1;
  const newSchool = {
    id: nextId,
    udise_code: String(udise_code).trim(),
    name: String(name).trim(),
    block_id: block.id,
    district_id: block.district_id,
    category: category || 'Government Primary School'
  };

  memoryStore.schools.push(newSchool);
  saveStore();
  logAuditEvent(user.id, 'SCHOOL_CREATED', 'schools', newSchool.id, newSchool);

  return res.status(201).json({
    success: true,
    message: `School "${newSchool.name}" (UDISE: ${newSchool.udise_code}) added successfully.`,
    school: newSchool
  });
}

// POST /api/v1/hierarchy/users
// Allows Super Admin, District Admin, or Block Admin to onboard users strictly within their scope
async function createScopedUser(req, res) {
  const { full_name, email, phone, password, role, assigned_grade, district_id, block_id, school_id } = req.body;
  const admin = req.user;

  if (!full_name || !phone || !role) {
    return res.status(400).json({
      success: false,
      message: 'full_name, phone, and role are mandatory.'
    });
  }

  const validRoles = ['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN', 'SCHOOL_ADMIN', 'SCHOOL_USER', 'TEACHER'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role specified.' });
  }

  // Enforce strict role hierarchy creation rules
  if (admin.role === 'DISTRICT_ADMIN' && !['BLOCK_ADMIN', 'SCHOOL_ADMIN', 'SCHOOL_USER', 'TEACHER'].includes(role)) {
    return res.status(403).json({ success: false, message: 'District Admins can only onboard Block Admins, School Users, or Teachers within their district.' });
  }
  if (admin.role === 'BLOCK_ADMIN' && !['SCHOOL_ADMIN', 'SCHOOL_USER', 'TEACHER'].includes(role)) {
    return res.status(403).json({ success: false, message: 'Block Admins can only onboard School Users or Teachers within their block.' });
  }

  const effectiveDistrictId = (admin.role === 'DISTRICT_ADMIN' || admin.role === 'BLOCK_ADMIN')
    ? admin.district_id
    : (district_id ? parseInt(district_id, 10) : null);

  const effectiveBlockId = admin.role === 'BLOCK_ADMIN'
    ? admin.block_id
    : (block_id ? parseInt(block_id, 10) : null);

  const effectiveSchoolId = school_id ? parseInt(school_id, 10) : null;

  // Verify target block/school belong to admin jurisdiction
  if (effectiveBlockId && admin.role === 'DISTRICT_ADMIN') {
    const blk = memoryStore.blocks.find(b => Number(b.id) === Number(effectiveBlockId));
    if (!blk || Number(blk.district_id) !== Number(admin.district_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Target block is outside your District.' });
    }
  }
  if (effectiveSchoolId && admin.role !== 'SUPER_ADMIN') {
    const sch = memoryStore.schools.find(s => Number(s.id) === Number(effectiveSchoolId));
    if (!sch) {
      return res.status(400).json({ success: false, message: 'Specified school_id does not exist.' });
    }
    if (admin.role === 'BLOCK_ADMIN' && Number(sch.block_id) !== Number(admin.block_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Target school is outside your Block.' });
    }
    if (admin.role === 'DISTRICT_ADMIN' && Number(sch.district_id) !== Number(admin.district_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Target school is outside your District.' });
    }
  }

  const cleanPhone = String(phone).trim();
  const cleanEmail = email ? String(email).trim().toLowerCase() : `${role.toLowerCase()}.${cleanPhone}@sikkim.gov.in`;
  if (memoryStore.users.some(u => u.phone === cleanPhone || (u.email && u.email.toLowerCase() === cleanEmail))) {
    return res.status(409).json({ success: false, message: 'A user with this email or phone already exists.' });
  }

  let plainPwd = password;
  let generatedTempPassword = null;
  if (plainPwd) {
    const check = validatePasswordStrength(plainPwd);
    if (!check.valid) return res.status(400).json({ success: false, message: check.message });
  } else {
    plainPwd = generateSecureTempPassword();
    generatedTempPassword = plainPwd;
  }

  const passwordHash = await bcrypt.hash(plainPwd, 10);
  const newUser = {
    id: `u0000000-0000-4000-8000-${Date.now().toString().slice(-12)}`,
    email: cleanEmail,
    phone: cleanPhone,
    password_hash: passwordHash,
    full_name: String(full_name).trim(),
    role,
    assigned_grade: role === 'TEACHER' ? (assigned_grade || 'LKG') : 'NONE',
    school_id: effectiveSchoolId,
    block_id: effectiveBlockId,
    district_id: effectiveDistrictId,
    registration_status: 'APPROVED',
    is_approved: true,
    training_verified_at: new Date().toISOString()
  };

  memoryStore.users.push(newUser);
  rebuildIndexes();
  saveStore();
  logAuditEvent(admin.id, 'USER_ONBOARDED', 'users', newUser.id, { role: newUser.role, full_name: newUser.full_name });

  return res.status(201).json({
    success: true,
    message: `${newUser.role} "${newUser.full_name}" onboarded successfully.`,
    ...(generatedTempPassword ? { temporaryPassword: generatedTempPassword } : {}),
    user: sanitizeUserObject(newUser)
  });
}

// GET /api/v1/hierarchy/scoped-view
async function getScopedHierarchy(req, res) {
  const user = req.user;

  const buildDistrictTree = (district) => {
    const blocks = memoryStore.blocks.filter(b => b.district_id === district.id).map(block => {
      const schools = memoryStore.schools.filter(s => s.block_id === block.id).map(school => {
        const teachers = memoryStore.users.filter(u => u.school_id === school.id && u.role === 'TEACHER').map(t => {
          const progressList = memoryStore.teacher_task_progress.filter(p => p.teacher_id === t.id);
          const completedCount = progressList.filter(p => ['COMPLETED', 'SUBMITTED', 'VERIFIED'].includes(p.status)).length;
          return {
            id: t.id,
            full_name: t.full_name,
            email: t.email,
            phone: t.phone,
            assigned_grade: t.assigned_grade,
            training_verified: !!t.training_verified_at,
            tasks_assigned: progressList.length,
            tasks_completed: completedCount
          };
        });
        const studentsCount = (memoryStore.students || []).filter(st => st.school_id === school.id).length;
        return {
          ...school,
          students_count: studentsCount,
          teachers
        };
      });
      const blockAdmins = memoryStore.users.filter(u => u.block_id === block.id && u.role === 'BLOCK_ADMIN').map(a => ({
        id: a.id,
        full_name: a.full_name,
        email: a.email,
        phone: a.phone
      }));
      const blockSubmissions = memoryStore.submissions.filter(sub => sub.block_id === block.id);
      return {
        ...block,
        submissions_count: blockSubmissions.length,
        schools,
        admins: blockAdmins
      };
    });

    const districtAdmins = memoryStore.users.filter(u => u.district_id === district.id && u.role === 'DISTRICT_ADMIN').map(a => ({
      id: a.id,
      full_name: a.full_name,
      email: a.email,
      phone: a.phone
    }));

    return {
      ...district,
      admins: districtAdmins,
      blocks
    };
  };

  if (user.role === 'SUPER_ADMIN') {
    const tree = memoryStore.districts.map(buildDistrictTree);
    return res.status(200).json({
      success: true,
      role: user.role,
      scopeType: 'STATEWIDE',
      message: 'Full statewide access granted to Super Admin (DIET Gangtok).',
      districts: tree
    });
  }

  if (user.role === 'DISTRICT_ADMIN') {
    const myDistrict = memoryStore.districts.find(d => d.id === user.district_id);
    if (!myDistrict) {
      return res.status(404).json({ success: false, message: 'Assigned district not found.' });
    }
    const districtTree = buildDistrictTree(myDistrict);
    return res.status(200).json({
      success: true,
      role: user.role,
      scopeType: 'DISTRICT_SCOPED',
      message: `Strictly scoped to ${myDistrict.name} District. Access to other districts is restricted.`,
      district: districtTree
    });
  }

  if (user.role === 'BLOCK_ADMIN') {
    const myBlock = memoryStore.blocks.find(b => b.id === user.block_id);
    const parentDistrict = memoryStore.districts.find(d => d.id === user.district_id);
    if (!myBlock) {
      return res.status(404).json({ success: false, message: 'Assigned block not found.' });
    }
    const schools = memoryStore.schools.filter(s => s.block_id === myBlock.id).map(school => {
      const teachers = memoryStore.users.filter(u => u.school_id === school.id && u.role === 'TEACHER').map(t => {
        const progressList = memoryStore.teacher_task_progress.filter(p => p.teacher_id === t.id);
        const completedCount = progressList.filter(p => ['COMPLETED', 'SUBMITTED', 'VERIFIED'].includes(p.status)).length;
        return {
          id: t.id,
          full_name: t.full_name,
          email: t.email,
          phone: t.phone,
          assigned_grade: t.assigned_grade,
          training_verified: !!t.training_verified_at,
          tasks_assigned: progressList.length,
          tasks_completed: completedCount
        };
      });
      return {
        ...school,
        teachers
      };
    });

    return res.status(200).json({
      success: true,
      role: user.role,
      scopeType: 'BLOCK_SCOPED',
      message: `Strictly scoped to ${myBlock.name} Block (${parentDistrict?.name} District). Access to other blocks is restricted.`,
      block: {
        ...myBlock,
        district_name: parentDistrict?.name,
        schools
      }
    });
  }

  const mySchool = memoryStore.schools.find(s => s.id === user.school_id);
  const myBlock = memoryStore.blocks.find(b => b.id === user.block_id);
  const myDistrict = memoryStore.districts.find(d => d.id === user.district_id);

  return res.status(200).json({
    success: true,
    role: user.role,
    scopeType: 'TEACHER_SCOPED',
    teacher: {
      id: user.id,
      full_name: user.full_name,
      assigned_grade: user.assigned_grade,
      school: mySchool,
      block: myBlock,
      district: myDistrict
    }
  });
}

// ==============================================================================
// SUPER ADMIN MASTER DATA & DYNAMIC CONTENT MANAGEMENT (CMS) ENDPOINTS
// ==============================================================================

// GET /api/v1/hierarchy/masters-bundle
// Public callers receive ONLY non-PII directory masters (districts, blocks, schools, classes, CMS, phonemes).
// Authenticated admins receive role-scoped user directories; unauthenticated callers NEVER receive user PII.
async function getMastersBundle(req, res) {
  let scopedUsers = [];
  if (req.user) {
    if (req.user.role === 'SUPER_ADMIN') {
      scopedUsers = memoryStore.users || [];
    } else if (req.user.role === 'DISTRICT_ADMIN') {
      scopedUsers = (memoryStore.users || []).filter(u => Number(u.district_id) === Number(req.user.district_id));
    } else if (req.user.role === 'BLOCK_ADMIN') {
      scopedUsers = (memoryStore.users || []).filter(u => Number(u.block_id) === Number(req.user.block_id));
    }
  }

  const sanitizedUsers = scopedUsers.map(u => {
    const d = (memoryStore.districts || []).find(x => x.id === u.district_id);
    const b = (memoryStore.blocks || []).find(x => x.id === u.block_id);
    const s = (memoryStore.schools || []).find(x => x.id === u.school_id);
    const safe = sanitizeUserObject(u);
    return {
      ...safe,
      district_name: d?.name || (u.role === 'SUPER_ADMIN' ? 'All 6 Districts (State Apex)' : 'Unassigned'),
      block_name: b?.name || '—',
      school_name: s?.name || '—',
      udise_code: s?.udise_code || '—'
    };
  });

  return res.status(200).json({
    success: true,
    districts: memoryStore.districts || [],
    blocks: memoryStore.blocks || [],
    schools: memoryStore.schools || [],
    classes: memoryStore.classes || [],
    users: sanitizedUsers,
    cms_content: memoryStore.cms_content || {},
    phonemes_library: memoryStore.phonemes_library || [],
    phonics_curriculums: memoryStore.phonics_curriculums || []
  });
}

// --- 1. DISTRICT MASTER CRUD ---
async function createDistrict(req, res) {
  const { name, code } = req.body;
  if (!name || !code) {
    return res.status(400).json({ success: false, message: 'District Name and Code are required.' });
  }
  const cleanCode = String(code).trim().toUpperCase();
  if (memoryStore.districts.some(d => d.code.toUpperCase() === cleanCode)) {
    return res.status(409).json({ success: false, message: `District code "${cleanCode}" already exists.` });
  }
  const nextId = memoryStore.districts.reduce((max, d) => Math.max(max, Number(d.id) || 0), 0) + 1;
  const newDistrict = {
    id: nextId,
    name: String(name).trim(),
    code: cleanCode
  };
  memoryStore.districts.push(newDistrict);
  saveStore();
  logAuditEvent(req.user?.id, 'DISTRICT_CREATED', 'districts', newDistrict.id, newDistrict);
  return res.status(201).json({ success: true, message: `District "${newDistrict.name}" created.`, district: newDistrict });
}

async function updateDistrict(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = memoryStore.districts.findIndex(d => Number(d.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'District not found.' });

  const { name, code } = req.body;
  if (name) memoryStore.districts[idx].name = String(name).trim();
  if (code) memoryStore.districts[idx].code = String(code).trim().toUpperCase();
  saveStore();
  logAuditEvent(req.user?.id, 'DISTRICT_UPDATED', 'districts', id, memoryStore.districts[idx]);
  return res.status(200).json({ success: true, message: 'District updated.', district: memoryStore.districts[idx] });
}

async function deleteDistrict(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = memoryStore.districts.findIndex(d => Number(d.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'District not found.' });

  const removed = memoryStore.districts.splice(idx, 1)[0];
  saveStore();
  logAuditEvent(req.user?.id, 'DISTRICT_DELETED', 'districts', id, removed);
  return res.status(200).json({ success: true, message: `District "${removed.name}" deleted.`, deleted: removed });
}

// --- 2. BLOCK MASTER CRUD ---
async function createBlock(req, res) {
  const { name, code, district_id } = req.body;
  const user = req.user;
  const targetDistrictId = user.role === 'DISTRICT_ADMIN' ? Number(user.district_id) : Number(district_id);

  if (!name || !targetDistrictId) {
    return res.status(400).json({ success: false, message: 'Block Name and District are required.' });
  }
  if (user.role === 'DISTRICT_ADMIN' && district_id && Number(district_id) !== Number(user.district_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only create blocks inside your assigned District.' });
  }

  const nextId = memoryStore.blocks.reduce((max, b) => Math.max(max, Number(b.id) || 0), 0) + 1;
  const dist = memoryStore.districts.find(d => Number(d.id) === targetDistrictId);
  const cleanName = String(name).trim();
  const cleanCode = code ? String(code).trim().toUpperCase() : `${dist?.code || 'BLK'}-BLK-${String(nextId).padStart(2, '0')}`;

  if (memoryStore.blocks.some(b => Number(b.district_id) === targetDistrictId && b.name.toLowerCase() === cleanName.toLowerCase())) {
    return res.status(409).json({ success: false, message: `Block "${cleanName}" already exists in this district.` });
  }

  const newBlock = {
    id: nextId,
    district_id: targetDistrictId,
    diet_name: dist?.diet_name || 'DIET Gangtok',
    name: cleanName,
    code: cleanCode
  };
  memoryStore.blocks.push(newBlock);
  rebuildIndexes();
  saveStore();
  logAuditEvent(req.user?.id, 'BLOCK_CREATED', 'blocks', newBlock.id, newBlock);
  return res.status(201).json({ success: true, message: `Block "${newBlock.name}" (${newBlock.code}) created under ${dist?.name || 'your'} District.`, block: newBlock });
}

async function updateBlock(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = memoryStore.blocks.findIndex(b => Number(b.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Block not found.' });

  const user = req.user;
  if (user.role === 'DISTRICT_ADMIN' && Number(memoryStore.blocks[idx].district_id) !== Number(user.district_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only update blocks inside your assigned District.' });
  }

  const { name, code, district_id } = req.body;
  if (name) memoryStore.blocks[idx].name = String(name).trim();
  if (code) memoryStore.blocks[idx].code = String(code).trim().toUpperCase();
  if (district_id && user.role === 'SUPER_ADMIN') {
    memoryStore.blocks[idx].district_id = Number(district_id);
  }
  saveStore();
  logAuditEvent(req.user?.id, 'BLOCK_UPDATED', 'blocks', id, memoryStore.blocks[idx]);
  return res.status(200).json({ success: true, message: 'Block updated.', block: memoryStore.blocks[idx] });
}

async function deleteBlock(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = memoryStore.blocks.findIndex(b => Number(b.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Block not found.' });

  const removed = memoryStore.blocks.splice(idx, 1)[0];
  saveStore();
  logAuditEvent(req.user?.id, 'BLOCK_DELETED', 'blocks', id, removed);
  return res.status(200).json({ success: true, message: `Block "${removed.name}" deleted.`, deleted: removed });
}

// --- 3. SCHOOL MASTER UPDATE & DELETE ---
async function updateSchool(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = memoryStore.schools.findIndex(s => Number(s.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'School not found.' });

  const user = req.user;
  const school = memoryStore.schools[idx];
  if (user.role === 'BLOCK_ADMIN' && Number(school.block_id) !== Number(user.block_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only update schools inside your assigned Block.' });
  }
  if (user.role === 'DISTRICT_ADMIN' && Number(school.district_id) !== Number(user.district_id)) {
    return res.status(403).json({ success: false, message: 'Forbidden: You can only update schools inside your assigned District.' });
  }

  const { name, udise_code, block_id, district_id, category } = req.body;
  if (name) school.name = String(name).trim();
  if (udise_code) school.udise_code = String(udise_code).trim();
  if (block_id && user.role === 'SUPER_ADMIN') school.block_id = Number(block_id);
  if (district_id && user.role === 'SUPER_ADMIN') school.district_id = Number(district_id);
  if (category) school.category = String(category).trim();
  saveStore();
  logAuditEvent(req.user?.id, 'SCHOOL_UPDATED', 'schools', id, school);
  return res.status(200).json({ success: true, message: 'School updated.', school });
}

async function deleteSchool(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = memoryStore.schools.findIndex(s => Number(s.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'School not found.' });

  const removed = memoryStore.schools.splice(idx, 1)[0];
  saveStore();
  logAuditEvent(req.user?.id, 'SCHOOL_DELETED', 'schools', id, removed);
  return res.status(200).json({ success: true, message: `School "${removed.name}" deleted.`, deleted: removed });
}

// --- 4. CLASS / GRADE COHORT MASTER CRUD ---
async function getClasses(req, res) {
  return res.status(200).json({ success: true, classes: memoryStore.classes || [] });
}

async function createClass(req, res) {
  const { code, name, age_group, target_phonemes_count, description } = req.body;
  if (!code || !name) {
    return res.status(400).json({ success: false, message: 'Class Code and Class Name are required.' });
  }
  if (!memoryStore.classes) memoryStore.classes = [];
  const cleanCode = String(code).trim().toUpperCase();
  if (memoryStore.classes.some(c => c.code.toUpperCase() === cleanCode)) {
    return res.status(409).json({ success: false, message: `Class "${cleanCode}" already exists.` });
  }
  const nextId = memoryStore.classes.reduce((max, c) => Math.max(max, Number(c.id) || 0), 0) + 1;
  const newClass = {
    id: nextId,
    code: cleanCode,
    name: String(name).trim(),
    age_group: age_group ? String(age_group).trim() : '3–6 Years',
    target_phonemes_count: Number(target_phonemes_count) || 44,
    description: description ? String(description).trim() : 'Foundational Literacy Phonics Cohort',
    is_active: true
  };
  memoryStore.classes.push(newClass);
  saveStore();
  logAuditEvent(req.user?.id, 'CLASS_CREATED', 'classes', newClass.id, newClass);
  return res.status(201).json({ success: true, message: `Class "${newClass.name}" (${newClass.code}) created.`, classItem: newClass });
}

async function updateClass(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!memoryStore.classes) memoryStore.classes = [];
  const idx = memoryStore.classes.findIndex(c => Number(c.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Class not found.' });

  const { code, name, age_group, target_phonemes_count, description, is_active } = req.body;
  if (code) memoryStore.classes[idx].code = String(code).trim().toUpperCase();
  if (name) memoryStore.classes[idx].name = String(name).trim();
  if (age_group !== undefined) memoryStore.classes[idx].age_group = String(age_group).trim();
  if (target_phonemes_count !== undefined) memoryStore.classes[idx].target_phonemes_count = Number(target_phonemes_count) || 44;
  if (description !== undefined) memoryStore.classes[idx].description = String(description).trim();
  if (is_active !== undefined) memoryStore.classes[idx].is_active = Boolean(is_active);
  saveStore();
  logAuditEvent(req.user?.id, 'CLASS_UPDATED', 'classes', id, memoryStore.classes[idx]);
  return res.status(200).json({ success: true, message: 'Class updated.', classItem: memoryStore.classes[idx] });
}

async function deleteClass(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!memoryStore.classes) memoryStore.classes = [];
  const idx = memoryStore.classes.findIndex(c => Number(c.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Class not found.' });

  const removed = memoryStore.classes.splice(idx, 1)[0];
  saveStore();
  logAuditEvent(req.user?.id, 'CLASS_DELETED', 'classes', id, removed);
  return res.status(200).json({ success: true, message: `Class "${removed.name}" deleted.`, deleted: removed });
}

// --- 5. USER MASTER CRUD (Strictly Role-Scoped & Privilege-Escalation Hardened) ---
async function getUsers(req, res) {
  const actor = req.user;
  let filtered = memoryStore.users || [];

  if (actor.role === 'DISTRICT_ADMIN') {
    filtered = filtered.filter(u => Number(u.district_id) === Number(actor.district_id));
  } else if (actor.role === 'BLOCK_ADMIN') {
    filtered = filtered.filter(u => Number(u.block_id) === Number(actor.block_id));
  }

  const users = filtered.map(u => sanitizeUserObject(u));
  return res.status(200).json({ success: true, users });
}

async function updateUser(req, res) {
  const { id } = req.params;
  const actor = req.user;
  const idx = memoryStore.users.findIndex(u => String(u.id) === String(id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'User not found.' });

  const target = memoryStore.users[idx];
  const { full_name, email, phone, role, assigned_grade, district_id, block_id, school_id, approval_status, employee_id, qualification } = req.body;

  // Enforce strict horizontal & vertical authorization boundaries
  if (actor.role === 'BLOCK_ADMIN') {
    if (!['TEACHER', 'SCHOOL_USER', 'SCHOOL_ADMIN'].includes(target.role) || Number(target.block_id) !== Number(actor.block_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Block Admins can only update Teachers or School Users inside their assigned Block.' });
    }
    if (role && role !== target.role) {
      return res.status(403).json({ success: false, message: 'Forbidden: Only Super Admin can modify user roles.' });
    }
    if ((district_id !== undefined && Number(district_id) !== Number(actor.district_id)) ||
        (block_id !== undefined && Number(block_id) !== Number(actor.block_id))) {
      return res.status(403).json({ success: false, message: 'Forbidden: Cannot reassign user outside your Block.' });
    }
  } else if (actor.role === 'DISTRICT_ADMIN') {
    if (['SUPER_ADMIN', 'DISTRICT_ADMIN'].includes(target.role) || Number(target.district_id) !== Number(actor.district_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: District Admins can only update lower-tier users inside their assigned District.' });
    }
    if (role && role !== target.role) {
      return res.status(403).json({ success: false, message: 'Forbidden: Only Super Admin can modify user roles.' });
    }
    if (district_id !== undefined && Number(district_id) !== Number(actor.district_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Cannot reassign user outside your District.' });
    }
  }

  if (full_name) target.full_name = String(full_name).trim();
  if (email) target.email = String(email).trim().toLowerCase();
  if (phone) target.phone = String(phone).trim();
  if (assigned_grade !== undefined) target.assigned_grade = assigned_grade;
  if (employee_id !== undefined) target.employee_id = String(employee_id).trim();
  if (qualification !== undefined) target.qualification = String(qualification).trim();

  // Only Super Admin may elevate/change roles, jurisdiction, or approval status
  if (actor.role === 'SUPER_ADMIN') {
    const validRoles = ['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN', 'SCHOOL_ADMIN', 'SCHOOL_USER', 'TEACHER'];
    if (role) {
      if (!validRoles.includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role specified.' });
      }
      target.role = role;
    }
    if (district_id !== undefined) target.district_id = district_id ? Number(district_id) : null;
    if (block_id !== undefined) target.block_id = block_id ? Number(block_id) : null;
    if (school_id !== undefined) target.school_id = school_id ? Number(school_id) : null;
    if (approval_status !== undefined) {
      target.approval_status = approval_status;
      target.registration_status = approval_status;
      target.is_approved = approval_status === 'APPROVED';
      if (approval_status === 'APPROVED' && !target.training_verified_at) {
        target.training_verified_at = new Date().toISOString();
      }
    }
  }

  rebuildIndexes();
  saveStore();
  logAuditEvent(req.user?.id, 'USER_UPDATED', 'users', target.id, { full_name: target.full_name, role: target.role });
  return res.status(200).json({ success: true, message: `User "${target.full_name}" updated.`, user: sanitizeUserObject(target) });
}

async function deleteUser(req, res) {
  const { id } = req.params;
  const idx = memoryStore.users.findIndex(u => String(u.id) === String(id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'User not found.' });
  if (memoryStore.users[idx].role === 'SUPER_ADMIN' && memoryStore.users.filter(u => u.role === 'SUPER_ADMIN').length <= 1) {
    return res.status(400).json({ success: false, message: 'Cannot delete the primary State Apex Super Admin account.' });
  }
  const removed = memoryStore.users.splice(idx, 1)[0];
  saveStore();
  logAuditEvent(req.user?.id, 'USER_DELETED', 'users', id, { full_name: removed.full_name, role: removed.role });
  return res.status(200).json({ success: true, message: `User "${removed.full_name}" removed.`, deleted: removed.id });
}

// --- 6. DYNAMIC CONTENT MANAGEMENT (CMS) ---
async function updateCmsContent(req, res) {
  if (!memoryStore.cms_content) memoryStore.cms_content = {};
  const payload = req.body || {};
  const forbiddenKeys = new Set(['__proto__', 'constructor', 'prototype']);
  const safeUpdate = {};
  for (const [key, val] of Object.entries(payload)) {
    if (!forbiddenKeys.has(key) && typeof key === 'string' && key.length <= 64) {
      safeUpdate[key] = typeof val === 'string' ? val.trim() : val;
    }
  }
  memoryStore.cms_content = {
    ...memoryStore.cms_content,
    ...safeUpdate,
    updated_at: new Date().toISOString()
  };
  saveStore();
  logAuditEvent(req.user?.id, 'CMS_CONTENT_UPDATED', 'cms_content', 'global', { keys: Object.keys(safeUpdate) });
  return res.status(200).json({
    success: true,
    message: 'Dynamic App Content updated and published across all roles!',
    cms_content: memoryStore.cms_content
  });
}

async function savePhonemeItem(req, res) {
  const { id, code, symbol, grapheme, sample_word, group, gesture, mouth_guidance, freq } = req.body;
  if (!code || !grapheme || !sample_word) {
    return res.status(400).json({ success: false, message: 'Phoneme code, grapheme, and sample word are required.' });
  }
  if (!memoryStore.phonemes_library) memoryStore.phonemes_library = [];
  const cleanCode = String(code).trim().toLowerCase();
  const existingIdx = memoryStore.phonemes_library.findIndex(p => p.code === cleanCode || (id && Number(p.id) === Number(id)));

  if (existingIdx >= 0) {
    memoryStore.phonemes_library[existingIdx] = {
      ...memoryStore.phonemes_library[existingIdx],
      code: cleanCode,
      symbol: symbol || memoryStore.phonemes_library[existingIdx].symbol || `/${cleanCode}/`,
      grapheme: String(grapheme).trim(),
      sample_word: String(sample_word).trim(),
      group: group || memoryStore.phonemes_library[existingIdx].group || 'Consonant',
      gesture: gesture || memoryStore.phonemes_library[existingIdx].gesture || '',
      mouth_guidance: mouth_guidance || memoryStore.phonemes_library[existingIdx].mouth_guidance || '',
      freq: Number(freq) || memoryStore.phonemes_library[existingIdx].freq || 440
    };
    saveStore();
    return res.status(200).json({ success: true, message: `Phoneme /${cleanCode}/ updated.`, phoneme: memoryStore.phonemes_library[existingIdx], phonemes_library: memoryStore.phonemes_library });
  } else {
    const nextId = memoryStore.phonemes_library.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;
    const newPhoneme = {
      id: nextId,
      code: cleanCode,
      symbol: symbol || `/${cleanCode}/`,
      grapheme: String(grapheme).trim(),
      sample_word: String(sample_word).trim(),
      group: group || 'Consonant',
      gesture: gesture || 'Perform kinesthetic hand action while sounding out phoneme',
      mouth_guidance: mouth_guidance || 'Zero-schwa crisp synthetic articulation',
      freq: Number(freq) || 440
    };
    memoryStore.phonemes_library.push(newPhoneme);
    saveStore();
    return res.status(201).json({ success: true, message: `Phoneme /${cleanCode}/ added to Soundboard.`, phoneme: newPhoneme, phonemes_library: memoryStore.phonemes_library });
  }
}

async function deletePhonemeItem(req, res) {
  const { code } = req.params;
  if (!memoryStore.phonemes_library) memoryStore.phonemes_library = [];
  const idx = memoryStore.phonemes_library.findIndex(p => String(p.code) === String(code) || String(p.id) === String(code));
  if (idx === -1) return res.status(404).json({ success: false, message: 'Phoneme not found.' });
  const removed = memoryStore.phonemes_library.splice(idx, 1)[0];
  saveStore();
  return res.status(200).json({ success: true, message: `Phoneme "${removed.symbol}" removed.`, phonemes_library: memoryStore.phonemes_library });
}

async function saveCurriculumItem(req, res) {
  const { id, academic_month, month_order, grade_level, module_title, target_phonemes, learning_outcomes, daily_activities, mascot_story, tlm_required } = req.body;
  if (!academic_month || !grade_level || !module_title) {
    return res.status(400).json({ success: false, message: 'Academic month, class/grade level, and module title are required.' });
  }
  if (!memoryStore.phonics_curriculums) memoryStore.phonics_curriculums = [];
  const existingIdx = id ? memoryStore.phonics_curriculums.findIndex(c => Number(c.id) === Number(id)) : -1;

  const parsedPhonemes = Array.isArray(target_phonemes)
    ? target_phonemes
    : String(target_phonemes || 's, a, t, p').split(',').map(s => s.trim().replace(/^\/|\/$/g, '')).filter(Boolean);

  const parsedActivities = Array.isArray(daily_activities)
    ? daily_activities
    : String(daily_activities || '15-Min Sound Jump & Blending Drill').split('\n').map(s => s.trim()).filter(Boolean);

  if (existingIdx >= 0) {
    memoryStore.phonics_curriculums[existingIdx] = {
      ...memoryStore.phonics_curriculums[existingIdx],
      academic_month: String(academic_month).trim(),
      month_order: Number(month_order) || memoryStore.phonics_curriculums[existingIdx].month_order || 1,
      grade_level: String(grade_level).trim().toUpperCase(),
      module_title: String(module_title).trim(),
      target_phonemes: parsedPhonemes,
      learning_outcomes: learning_outcomes || memoryStore.phonics_curriculums[existingIdx].learning_outcomes || '',
      daily_activities: parsedActivities,
      mascot_story: mascot_story || memoryStore.phonics_curriculums[existingIdx].mascot_story || '',
      tlm_required: tlm_required || memoryStore.phonics_curriculums[existingIdx].tlm_required || ''
    };
    saveStore();
    return res.status(200).json({ success: true, message: `Curriculum module "${module_title}" updated.`, curriculum: memoryStore.phonics_curriculums[existingIdx], phonics_curriculums: memoryStore.phonics_curriculums });
  } else {
    const nextId = memoryStore.phonics_curriculums.reduce((max, c) => Math.max(max, Number(c.id) || 0), 0) + 1;
    const newCurr = {
      id: nextId,
      academic_month: String(academic_month).trim(),
      month_order: Number(month_order) || nextId,
      grade_level: String(grade_level).trim().toUpperCase(),
      module_title: String(module_title).trim(),
      target_phonemes: parsedPhonemes,
      learning_outcomes: learning_outcomes || 'Master synthetic phoneme articulation and CVC blending without schwa.',
      daily_activities: parsedActivities,
      mascot_story: mascot_story || 'Red Panda Kuzu explores the Himalayan phonics trail.',
      tlm_required: tlm_required || 'DIET Gangtok Flashcards & Decodable Reader'
    };
    memoryStore.phonics_curriculums.push(newCurr);
    saveStore();
    return res.status(201).json({ success: true, message: `Curriculum module "${newCurr.module_title}" added.`, curriculum: newCurr, phonics_curriculums: memoryStore.phonics_curriculums });
  }
}

async function deleteCurriculumItem(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!memoryStore.phonics_curriculums) memoryStore.phonics_curriculums = [];
  const idx = memoryStore.phonics_curriculums.findIndex(c => Number(c.id) === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Curriculum module not found.' });
  const removed = memoryStore.phonics_curriculums.splice(idx, 1)[0];
  saveStore();
  return res.status(200).json({ success: true, message: `Curriculum "${removed.module_title}" deleted.`, phonics_curriculums: memoryStore.phonics_curriculums });
}

module.exports = {
  getDistricts,
  getBlocks,
  getSchools,
  getStudents,
  createStudent,
  createSchool,
  createScopedUser,
  getScopedHierarchy,
  getMastersBundle,
  createDistrict,
  updateDistrict,
  deleteDistrict,
  createBlock,
  updateBlock,
  deleteBlock,
  updateSchool,
  deleteSchool,
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getUsers,
  updateUser,
  deleteUser,
  updateCmsContent,
  savePhonemeItem,
  deletePhonemeItem,
  saveCurriculumItem,
  deleteCurriculumItem
};
