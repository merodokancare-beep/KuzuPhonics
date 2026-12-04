const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../../config/environment');
const { memoryStore, saveStore, logAuditEvent, indexes, rebuildIndexes } = require('../../database/db');
const {
  revokeToken,
  checkAccountLockout,
  recordFailedLogin,
  clearFailedLogins,
  validatePasswordStrength,
  generateSecureTempPassword
} = require('../../utils/security');

function signUserToken(user) {
  return jwt.sign(
    {
      jti: crypto.randomUUID(),
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      assigned_grade: user.assigned_grade,
      school_id: user.school_id,
      block_id: user.block_id,
      district_id: user.district_id
    },
    config.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: config.JWT_EXPIRES_IN }
  );
}

function formatUserProfile(user) {
  const school = user.school_id ? (indexes.schoolsById.get(user.school_id) || memoryStore.schools.find(s => s.id === user.school_id)) : null;
  const block = user.block_id ? (indexes.blocksById.get(user.block_id) || memoryStore.blocks.find(b => b.id === user.block_id)) : null;
  const district = user.district_id ? (indexes.districtsById.get(user.district_id) || memoryStore.districts.find(d => d.id === user.district_id)) : null;

  const regStatus = user.registration_status || 'APPROVED';
  const isApproved = user.is_approved !== undefined ? Boolean(user.is_approved) : (regStatus === 'APPROVED');

  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    assigned_grade: user.assigned_grade,
    employee_code: user.employee_code || 'SKM-ED-2026',
    qualification: user.qualification || 'D.El.Ed / ECCE Certified',
    registration_status: regStatus,
    is_approved: isApproved,
    registered_by: user.registered_by || 'SUPER_ADMIN_TRAINING',
    training_center_name: user.training_center_name || 'DIET Gangtok Training Center',
    submitted_at: user.submitted_at || user.training_verified_at || null,
    school: school ? { id: school.id, name: school.name, udise_code: school.udise_code } : null,
    block: block ? { id: block.id, name: block.name, code: block.code } : null,
    district: district ? { id: district.id, name: district.name, code: district.code } : null,
    training_verified: !!user.training_verified_at && isApproved,
    training_verified_at: user.training_verified_at || null,
    training_session_id: user.training_session_id || null
  };
}

// Helper: Auto-enroll verified teacher into active direct task assignments
function enrollTeacherInActiveAssignments(teacher) {
  let enrolledCount = 0;
  memoryStore.direct_task_assignments.forEach(assignment => {
    const gradeMatches = assignment.target_grade === 'BOTH' || assignment.target_grade === teacher.assigned_grade;
    const distMatches = !assignment.target_district_id || assignment.target_district_id === teacher.district_id;
    const blockMatches = !assignment.target_block_id || assignment.target_block_id === teacher.block_id;
    const schoolMatches = !assignment.target_school_id || assignment.target_school_id === teacher.school_id;

    if (gradeMatches && distMatches && blockMatches && schoolMatches) {
      const exists = memoryStore.teacher_task_progress.find(
        p => p.teacher_id === teacher.id && p.task_id === assignment.task_id
      );
      if (!exists) {
        memoryStore.teacher_task_progress.push({
          id: `c0000000-0000-0000-0000-${(Date.now() + enrolledCount).toString().slice(-12)}`,
          assignment_id: assignment.id,
          task_id: assignment.task_id,
          teacher_id: teacher.id,
          status: 'ASSIGNED',
          started_at: null,
          completed_at: null
        });
        enrolledCount++;
      }
    }
  });
  return enrolledCount;
}

// POST /api/v1/auth/login
async function login(req, res) {
  const { identifier, password } = req.body || {};

  if (!identifier || !password || typeof identifier !== 'string' || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Email/phone identifier and password are required.'
    });
  }

  const normalizedId = identifier.trim().toLowerCase();
  const rawId = identifier.trim();

  // Check brute-force lockout for this identifier
  const lockout = checkAccountLockout(normalizedId);
  if (lockout.locked) {
    const minutesLeft = Math.ceil(lockout.remainingMs / 60000);
    return res.status(423).json({
      success: false,
      message: `Account temporarily locked due to repeated failed login attempts. Try again in ${minutesLeft} minute(s).`
    });
  }

  const user = indexes.usersByEmail.get(normalizedId) || indexes.usersByPhone.get(rawId) || memoryStore.users.find(
    u => (u.email && u.email.toLowerCase() === normalizedId) || u.phone === rawId
  );

  // Always execute bcrypt compare to prevent timing-based user enumeration
  const dummyHash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
  const validHash = await bcrypt.compare(password, (user && user.password_hash) || dummyHash).catch(() => false);

  if (!user || !validHash) {
    recordFailedLogin(normalizedId);
    logAuditEvent(user ? user.id : null, 'LOGIN_FAILED', 'users', user ? user.id : normalizedId, {
      ip: req.ip
    });
    return res.status(401).json({
      success: false,
      message: 'Invalid email/phone or password.'
    });
  }

  if (user.registration_status === 'REJECTED') {
    return res.status(403).json({
      success: false,
      message: 'Your registration has been rejected. Please contact DIET Gangtok.'
    });
  }

  clearFailedLogins(normalizedId);
  const token = signUserToken(user);
  logAuditEvent(user.id, 'USER_LOGIN', 'users', user.id, { role: user.role, email: user.email });

  return res.status(200).json({
    success: true,
    message: 'Authentication successful.',
    token,
    user: formatUserProfile(user)
  });
}

// POST /api/v1/auth/logout
async function logout(req, res) {
  if (req.tokenClaims && req.tokenClaims.jti) {
    revokeToken(req.tokenClaims.jti, req.tokenClaims.exp);
  }
  logAuditEvent(req.user?.id, 'USER_LOGOUT', 'users', req.user?.id || 'unknown', {});
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully. Session token revoked.'
  });
}

// POST /api/v1/auth/change-password
async function changePassword(req, res) {
  const { current_password, new_password } = req.body || {};

  if (!current_password || !new_password) {
    return res.status(400).json({
      success: false,
      message: 'current_password and new_password are required.'
    });
  }

  if (current_password === new_password) {
    return res.status(400).json({
      success: false,
      message: 'New password must be different from your current password.'
    });
  }

  const strength = validatePasswordStrength(new_password);
  if (!strength.valid) {
    return res.status(400).json({ success: false, message: strength.message });
  }

  const user = memoryStore.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  const validCurrent = await bcrypt.compare(current_password, user.password_hash || '').catch(() => false);
  if (!validCurrent) {
    return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
  }

  user.password_hash = await bcrypt.hash(new_password, 10);
  user.password_changed_at = new Date().toISOString();

  // Revoke current token and issue a fresh token
  if (req.tokenClaims && req.tokenClaims.jti) {
    revokeToken(req.tokenClaims.jti, req.tokenClaims.exp);
  }

  saveStore();
  logAuditEvent(user.id, 'PASSWORD_CHANGED', 'users', user.id, {});

  const newToken = signUserToken(user);
  return res.status(200).json({
    success: true,
    message: 'Password updated successfully. All previous sessions have been invalidated.',
    token: newToken
  });
}

// PUT /api/v1/auth/profile
// Allows ANY authenticated user to update their own display name and mobile number
// (Role, email, and jurisdictional assignments remain strictly locked)
async function updateMyProfile(req, res) {
  const { full_name, phone } = req.body || {};
  const user = memoryStore.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User account not found.' });
  }

  const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
  if (!cleanName || cleanName.length < 2 || cleanName.length > 120) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid full name (2 to 120 characters).'
    });
  }

  let cleanPhone = user.phone;
  if (phone !== undefined && phone !== null && String(phone).trim() !== '') {
    cleanPhone = String(phone).trim();
    if (!/^[0-9+\-\s]{7,18}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid mobile number (7–18 digits).'
      });
    }
    const dupPhone = memoryStore.users.some(u => u.id !== user.id && u.phone === cleanPhone);
    if (dupPhone) {
      return res.status(409).json({
        success: false,
        message: 'This mobile number is already registered to another account.'
      });
    }
  }

  const previousName = user.full_name;
  user.full_name = cleanName;
  user.phone = cleanPhone;

  rebuildIndexes();
  saveStore();
  logAuditEvent(user.id, 'PROFILE_UPDATED', 'users', user.id, {
    previous_name: previousName,
    new_name: cleanName
  });

  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: formatUserProfile(user)
  });
}

// POST /api/v1/auth/register-teacher
// Supports TWO pathways:
// 1. Registered directly by an authenticated SUPER_ADMIN -> Instant Valid Teacher
// 2. Public Self-Registration by Teacher -> Strictly PENDING_APPROVAL (no bypass, no session token until approved)
async function registerTeacher(req, res) {
  const {
    full_name,
    phone,
    email,
    password,
    employee_code,
    qualification,
    district_id,
    block_id,
    school_udise,
    school_name,
    assigned_grade,
    training_center_name,
    qr_token,
    registered_by_super_admin
  } = req.body || {};

  if (!full_name || !phone || !school_udise || !assigned_grade) {
    return res.status(400).json({
      success: false,
      message: 'full_name, phone, school_udise, and assigned_grade (LKG or UKG) are mandatory.'
    });
  }

  // SECURITY: Never trust registered_by_super_admin from an unauthenticated or non-SUPER_ADMIN caller
  const isBySuperAdmin = Boolean(registered_by_super_admin) && req.user?.role === 'SUPER_ADMIN';
  if (Boolean(registered_by_super_admin) && req.user?.role !== 'SUPER_ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Only an authenticated Super Admin can register pre-approved teachers directly.'
    });
  }

  // Password policy: self-registrations must supply a strong password; Super Admin creation generates a secure temp password if omitted
  let plainPassword = password;
  let generatedTempPassword = null;
  if (isBySuperAdmin && !plainPassword) {
    plainPassword = generateSecureTempPassword();
    generatedTempPassword = plainPassword;
  } else {
    const strength = validatePasswordStrength(plainPassword);
    if (!strength.valid) {
      return res.status(400).json({ success: false, message: strength.message });
    }
  }

  let school = memoryStore.schools.find(s => s.udise_code === String(school_udise).trim());
  if (!school) {
    if (!isBySuperAdmin) {
      return res.status(400).json({
        success: false,
        message: 'School UDISE code not found in official state directory. Please select an existing registered school.'
      });
    }
    const distIdNum = district_id ? parseInt(district_id, 10) : 1;
    const blkIdNum = block_id ? parseInt(block_id, 10) : 1;
    const nextSchoolId = Math.max(0, ...memoryStore.schools.map(s => s.id)) + 1;
    school = {
      id: nextSchoolId,
      name: school_name ? String(school_name).trim() : `Government Primary School (${String(school_udise).trim()})`,
      udise_code: String(school_udise).trim(),
      block_id: blkIdNum,
      district_id: distIdNum
    };
    memoryStore.schools.push(school);
  }

  let session = null;
  if (qr_token) {
    session = memoryStore.training_sessions.find(
      s => (s.qr_token_hash === qr_token || s.session_code === qr_token) && s.is_active
    );
  }

  const cleanPhone = String(phone).trim();
  const cleanEmail = email ? String(email).trim().toLowerCase() : `teacher.${cleanPhone}@sikkim.gov.in`;
  const existing = memoryStore.users.find(
    u => u.phone === cleanPhone || (u.email && u.email.toLowerCase() === cleanEmail)
  );
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'A user with this phone or email is already registered.'
    });
  }

  const passwordHash = await bcrypt.hash(plainPassword, 10);

  const newTeacher = {
    id: `99999999-0000-4000-8000-${Date.now().toString().slice(-12)}`,
    email: cleanEmail,
    phone: cleanPhone,
    password_hash: passwordHash,
    full_name: String(full_name).trim(),
    role: 'TEACHER',
    assigned_grade: String(assigned_grade).toUpperCase() === 'UKG' ? 'UKG' : 'LKG',
    school_id: school.id,
    block_id: school.block_id,
    district_id: school.district_id,
    employee_code: employee_code ? String(employee_code).trim() : `SKM-EMP-${cleanPhone.slice(-4)}`,
    qualification: qualification ? String(qualification).trim() : 'D.El.Ed • ECCE Certified',
    registration_status: isBySuperAdmin ? 'APPROVED' : 'PENDING_APPROVAL',
    is_approved: isBySuperAdmin,
    registered_by: isBySuperAdmin ? 'SUPER_ADMIN_TRAINING' : 'SELF_REGISTERED',
    training_center_name: training_center_name || 'DIET Gangtok Training Center',
    training_session_id: session ? session.session_code : 'DIET-GTK-TRG-2026-C1',
    training_verified_at: isBySuperAdmin ? new Date().toISOString() : null,
    submitted_at: new Date().toISOString()
  };

  memoryStore.users.push(newTeacher);
  rebuildIndexes();

  let enrolledTasks = 0;
  if (isBySuperAdmin) {
    enrolledTasks = enrollTeacherInActiveAssignments(newTeacher);
  }

  saveStore();

  logAuditEvent(
    isBySuperAdmin ? req.user.id : newTeacher.id,
    isBySuperAdmin ? 'TEACHER_REGISTERED_BY_SUPER_ADMIN' : 'TEACHER_SELF_REGISTERED_PENDING',
    'users',
    newTeacher.id,
    {
      school_udise: school.udise_code,
      assigned_grade: newTeacher.assigned_grade,
      registration_status: newTeacher.registration_status,
      enrolled_tasks: enrolledTasks
    }
  );

  // Only issue a session token if approved; self-registrations must await Super Admin approval
  const token = isBySuperAdmin ? signUserToken(newTeacher) : null;

  return res.status(201).json({
    success: true,
    message: isBySuperAdmin
      ? `Teacher ${newTeacher.full_name} registered directly by Super Admin at Training Center! Immediately active & enrolled in ${enrolledTasks} tasks.`
      : `Self-registration submitted for ${newTeacher.full_name} (${school.name}). Status: PENDING SUPER ADMIN APPROVAL. Once Super Admin approves, you can sign in with your registered credentials.`,
    ...(token ? { token } : {}),
    ...(generatedTempPassword ? { temporaryPassword: generatedTempPassword } : {}),
    enrolledTasksCount: enrolledTasks,
    user: formatUserProfile(newTeacher)
  });
}

// POST /api/v1/auth/verify-training-qr
async function verifyTrainingQr(req, res) {
  const { qr_token, school_udise, assigned_grade } = req.body || {};
  const teacherId = req.user.id;

  if (!qr_token || !school_udise || !assigned_grade) {
    return res.status(400).json({
      success: false,
      message: 'qr_token, school_udise, and assigned_grade (LKG or UKG) are mandatory.'
    });
  }

  const session = memoryStore.training_sessions.find(
    s => (s.qr_token_hash === qr_token || s.session_code === qr_token) && s.is_active
  );

  if (!session) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or expired DIET Gangtok training session QR code.'
    });
  }

  const school = memoryStore.schools.find(s => s.udise_code === String(school_udise).trim());
  if (!school) {
    return res.status(400).json({
      success: false,
      message: `School with UDISE ${school_udise} not found in state directory.`
    });
  }

  const teacher = memoryStore.users.find(u => u.id === teacherId);
  let enrolledTasks = 0;
  if (teacher) {
    teacher.school_id = school.id;
    teacher.block_id = school.block_id;
    teacher.district_id = school.district_id;
    teacher.assigned_grade = String(assigned_grade).toUpperCase() === 'UKG' ? 'UKG' : 'LKG';
    teacher.training_session_id = session.session_code;
    teacher.training_verified_at = new Date().toISOString();
    enrolledTasks = enrollTeacherInActiveAssignments(teacher);
    saveStore();

    logAuditEvent(teacher.id, 'TEACHER_QR_VERIFIED', 'training_sessions', session.session_code, {
      school_udise: school.udise_code,
      assigned_grade: teacher.assigned_grade,
      enrolled_tasks: enrolledTasks
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Teacher successfully verified and enrolled in DIET Gangtok Phonics Roster.',
    enrolment: {
      teacher_id: teacherId,
      school_name: school.name,
      udise_code: school.udise_code,
      assigned_grade: String(assigned_grade).toUpperCase() === 'UKG' ? 'UKG' : 'LKG',
      training_session: session.title,
      session_code: session.session_code,
      enrolled_tasks_count: enrolledTasks,
      verified_at: teacher ? teacher.training_verified_at : new Date().toISOString()
    },
    user: teacher ? formatUserProfile(teacher) : null
  });
}

// GET /api/v1/auth/me
async function getProfile(req, res) {
  return res.status(200).json({
    success: true,
    user: formatUserProfile(req.user)
  });
}

// GET /api/v1/auth/training-sessions
// Strips secret qr_token_hash for non-Super-Admin / anonymous requests
async function getTrainingSessions(req, res) {
  const isSuperAdmin = req.user?.role === 'SUPER_ADMIN';
  const sessions = (memoryStore.training_sessions || []).map(s => {
    if (isSuperAdmin) return s;
    const { qr_token_hash, ...safeSession } = s;
    return safeSession;
  });

  return res.status(200).json({
    success: true,
    count: sessions.length,
    sessions
  });
}

// POST /api/v1/auth/training-sessions (Super Admin generates new QR session)
async function createTrainingSession(req, res) {
  const { title, venue, session_date, session_code } = req.body || {};
  if (!title) {
    return res.status(400).json({ success: false, message: 'Training session title is required.' });
  }

  const code = session_code || `DIET-GTK-TRG-${Date.now().toString().slice(-5)}`;
  const qrHash = `QR_${code.replace(/[^A-Z0-9]/gi, '_')}_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const newSession = {
    id: `a0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
    session_code: code,
    title: String(title).trim(),
    venue: venue ? String(venue).trim() : 'DIET Gangtok Academic Auditorium',
    session_date: session_date || new Date().toISOString().split('T')[0],
    qr_token_hash: qrHash,
    is_active: true,
    created_by: req.user.id,
    created_at: new Date().toISOString()
  };

  memoryStore.training_sessions.unshift(newSession);
  saveStore();
  logAuditEvent(req.user.id, 'TRAINING_SESSION_CREATED', 'training_sessions', newSession.session_code, {
    title: newSession.title,
    venue: newSession.venue
  });

  return res.status(201).json({
    success: true,
    message: 'New DIET Gangtok Training QR Session generated.',
    session: newSession
  });
}

// GET /api/v1/auth/teacher-registrations (Strictly scoped by Admin jurisdiction)
async function getTeacherRegistrations(req, res) {
  const user = req.user;
  let teacherRecords = memoryStore.users.filter(u => u.role === 'TEACHER');

  if (user.role === 'DISTRICT_ADMIN') {
    teacherRecords = teacherRecords.filter(u => Number(u.district_id) === Number(user.district_id));
  } else if (user.role === 'BLOCK_ADMIN') {
    teacherRecords = teacherRecords.filter(u => Number(u.block_id) === Number(user.block_id));
  }

  const teachers = teacherRecords.map(u => formatUserProfile(u));
  const pendingCount = teachers.filter(t => t.registration_status === 'PENDING_APPROVAL').length;
  const approvedCount = teachers.filter(t => t.registration_status === 'APPROVED').length;

  return res.status(200).json({
    success: true,
    pendingCount,
    approvedCount,
    totalCount: teachers.length,
    teachers
  });
}

// POST /api/v1/auth/teacher-registrations/:id/approve
async function approveTeacherRegistration(req, res) {
  const teacherId = req.params.id;
  const { status } = req.body || {};
  const effectiveStatus = status === 'REJECTED' ? 'REJECTED' : 'APPROVED';

  const teacher = memoryStore.users.find(u => u.id === teacherId && u.role === 'TEACHER');
  if (!teacher) {
    return res.status(404).json({ success: false, message: 'Teacher record not found.' });
  }

  teacher.registration_status = effectiveStatus;
  teacher.is_approved = effectiveStatus === 'APPROVED';
  let enrolledTasks = 0;

  if (effectiveStatus === 'APPROVED') {
    teacher.training_verified_at = new Date().toISOString();
    enrolledTasks = enrollTeacherInActiveAssignments(teacher);

    if (!memoryStore.notifications) memoryStore.notifications = [];
    memoryStore.notifications.unshift({
      id: `notif-app-${Date.now()}`,
      user_id: teacher.id,
      target_role: 'TEACHER',
      target_grade: teacher.assigned_grade || 'ALL',
      category: 'SYSTEM_WELCOME',
      badge_label: 'VALID REGISTERED TEACHER',
      icon: '✅',
      title: 'Super Admin Approved Your Teacher Registration!',
      message: `${req.user?.full_name || 'Super Admin'} (DIET Gangtok) verified your District, Block & School details and approved you as a Valid Registered Teacher. ${enrolledTasks} classroom phonics tasks have been enrolled into your dashboard.`,
      sender_name: req.user?.full_name || 'Dr. P. Sharma',
      sender_role: 'Super Admin • DIET Gangtok',
      action_type: 'DISMISS',
      action_label: 'Start Teaching →',
      action_payload: {},
      priority: 'HIGH',
      is_read: false,
      read_by_users: [],
      created_at: new Date().toISOString()
    });
  }

  saveStore();
  logAuditEvent(req.user.id, `TEACHER_REGISTRATION_${effectiveStatus}`, 'users', teacher.id, {
    teacher_name: teacher.full_name,
    status: effectiveStatus,
    enrolled_tasks: enrolledTasks
  });

  return res.status(200).json({
    success: true,
    message: effectiveStatus === 'APPROVED'
      ? `Approved! ${teacher.full_name} is now a Valid Registered Teacher and enrolled in ${enrolledTasks} tasks.`
      : `Registration for ${teacher.full_name} marked as ${effectiveStatus}.`,
    teacher: formatUserProfile(teacher)
  });
}

// POST /api/v1/auth/nomination-requisition
async function sendNominationRequisition(req, res) {
  const { training_center, training_date, target_district_id, notes } = req.body || {};

  const reqEntry = {
    id: `req-${Date.now()}`,
    training_center: training_center ? String(training_center).trim() : 'DIET Gangtok Academic Training Center',
    training_date: training_date || '2026-11-05',
    target_district_id: target_district_id ? parseInt(target_district_id, 10) : null,
    notes: notes ? String(notes).trim() : 'Depute 1 LKG and 1 UKG teacher from every school through District & Block Admin hierarchy to attend the training center and get registered.',
    created_by: req.user?.full_name || 'Dr. P. Sharma (Super Admin)',
    created_at: new Date().toISOString()
  };

  if (!memoryStore.training_requisitions) memoryStore.training_requisitions = [];
  memoryStore.training_requisitions.unshift(reqEntry);

  if (!memoryStore.notifications) memoryStore.notifications = [];
  memoryStore.notifications.unshift({
    id: `notif-nom-${Date.now()}`,
    user_id: null,
    target_role: 'ALL',
    target_grade: 'ALL',
    category: 'DIET_NOTICE',
    badge_label: 'HIERARCHY NOMINATION CALL',
    icon: '🏛️',
    title: `Training Requisition via Hierarchy: ${reqEntry.training_center}`,
    message: `Super Admin has requested District & Block Admins to nominate teachers from each school for training on ${reqEntry.training_date} at ${reqEntry.training_center}. Selected teachers will be registered at the training center by Super Admin.`,
    sender_name: req.user?.full_name || 'Dr. P. Sharma',
    sender_role: 'Super Admin • DIET Gangtok',
    action_type: 'DISMISS',
    action_label: 'Acknowledge Requisition',
    action_payload: {},
    priority: 'HIGH',
    is_read: false,
    read_by_users: [],
    created_at: new Date().toISOString()
  });

  saveStore();
  return res.status(201).json({
    success: true,
    message: `Hierarchical Training Nomination Requisition dispatched across District Admins ➔ Block Admins ➔ Schools for ${reqEntry.training_center}!`,
    requisition: reqEntry
  });
}

module.exports = {
  login,
  logout,
  changePassword,
  updateMyProfile,
  registerTeacher,
  verifyTrainingQr,
  getProfile,
  getTrainingSessions,
  createTrainingSession,
  getTeacherRegistrations,
  approveTeacherRegistration,
  sendNominationRequisition
};
