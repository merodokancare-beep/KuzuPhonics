const { memoryStore, saveStore, logAuditEvent } = require('../../database/db');

// POST /api/v1/tasks/assign-direct
// Super Admin directly assigns a phonics activity to registered teachers statewide or filtered
async function assignTaskDirect(req, res) {
  const {
    task_id,
    new_task,
    target_grade,
    target_district_id,
    target_block_id,
    target_school_id,
    due_date,
    time_frame_label,
    assignment_notes
  } = req.body;

  let task = null;

  if (new_task && new_task.title) {
    const nextId = Math.max(0, ...memoryStore.phonics_tasks.map(t => t.id)) + 1;
    task = {
      id: nextId,
      curriculum_id: new_task.curriculum_id || 1,
      activity_code: new_task.activity_code || `KP-${target_grade || 'FLN'}-ACT-${nextId}`,
      title: new_task.title,
      target_grade: new_task.target_grade || target_grade || 'LKG',
      month_name: new_task.month_name || 'OCTOBER',
      day_number: new_task.day_number || 1,
      estimated_duration_minutes: new_task.duration_minutes || 15,
      time_frame_days: new_task.time_frame_days || 5,
      time_frame_label: time_frame_label || new_task.time_frame_label || '5-Day Classroom Sprint',
      target_phonemes: new_task.target_phonemes || '/s/, /a/, /t/, /p/',
      student_practice_words: new_task.student_practice_words || 'sun, snake, ant, apple, tap, pat, sat',
      student_activity_instructions: new_task.student_activity_instructions || 'Conduct the Kuzu Sound Jump & Sand-Tray Letter Tracing circle activity with all students.',
      guidelines: new_task.guidelines || '• Follow 10-15 minute daily phonics instruction principles strictly.\n• Show the assigned student video and reinforce synthetic phonics blending.',
      instruction_script: new_task.instruction_script || '1. Introduce target sound & mouth shape.\n2. Play the student phonics video for the class.\n3. Conduct student activity and observe 5–6 focus learners.',
      tlm_requirements: Array.isArray(new_task.tlm_requirements) ? new_task.tlm_requirements : ['Kuzu Mascot Cutout', 'Letter Flashcards', 'Sand Tray'],
      strict_compliance_rules: Array.isArray(new_task.strict_compliance_rules) ? new_task.strict_compliance_rules : [
        'Strictly teach all target phonemes and practice words listed by Super Admin',
        'Must screen/play the assigned Student Phonics Video to the class',
        'Strictly follow the 15-minute step-by-step facilitation script and guidelines',
        'Use all mandatory TLMs and record 1–3 min classroom evidence + 5–6 student HPC rubric'
      ],
      reference_audio_url: new_task.reference_audio_url || 'https://cdn.sikkim.gov.in/kuzu/audio/phoneme_s_a.mp3',
      uploaded_reference_video_url: new_task.uploaded_reference_video_url || '',
      reference_video_url: new_task.uploaded_reference_video_url || new_task.reference_video_url || 'assets/videos/drill_stage1.mp4',
      student_video_url: new_task.student_video_url || new_task.uploaded_reference_video_url || new_task.reference_video_url || 'assets/videos/blending_cvc.mp4',
      youtube_url: new_task.youtube_url || 'https://www.youtube.com/watch?v=ffeZXPtTGC4',
      assigned_by_name: req.user?.full_name || 'Dr. P. Sharma (Super Admin • DIET Gangtok)',
      interactive_cue_points: new_task.interactive_cue_points || [
        { timestamp: 15, type: 'HOTSPOT', title: 'Target Sound Articulation', phoneme_code: 'e', mouth_guidance: 'Clear open vowel articulation' }
      ]
    };
    memoryStore.phonics_tasks.unshift(task);
  } else if (task_id) {
    task = memoryStore.phonics_tasks.find(t => t.id === parseInt(task_id, 10));
  }

  if (!task) {
    return res.status(400).json({ success: false, message: 'Valid task_id or new_task object is required.' });
  }

  const actor = req.user;
  // Enforce jurisdictional targeting limits for District and Block Admins
  let effectiveDistrictId = target_district_id ? parseInt(target_district_id, 10) : null;
  let effectiveBlockId = target_block_id ? parseInt(target_block_id, 10) : null;
  let effectiveSchoolId = target_school_id ? parseInt(target_school_id, 10) : null;

  if (actor.role === 'DISTRICT_ADMIN') {
    if (effectiveDistrictId && effectiveDistrictId !== Number(actor.district_id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: District Admins can only assign tasks within their assigned District.' });
    }
    effectiveDistrictId = Number(actor.district_id);
  } else if (actor.role === 'BLOCK_ADMIN') {
    if ((effectiveDistrictId && effectiveDistrictId !== Number(actor.district_id)) ||
        (effectiveBlockId && effectiveBlockId !== Number(actor.block_id))) {
      return res.status(403).json({ success: false, message: 'Forbidden: Block Admins can only assign tasks within their assigned Block.' });
    }
    effectiveDistrictId = Number(actor.district_id);
    effectiveBlockId = Number(actor.block_id);
  }

  const effectiveGrade = target_grade || task.target_grade || 'BOTH';
  const effectiveDueDate = due_date || new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0];

  const newAssignment = {
    id: `b0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
    task_id: task.id,
    assigned_by_super_admin: req.user.id,
    target_grade: effectiveGrade,
    target_district_id: effectiveDistrictId,
    target_block_id: effectiveBlockId,
    target_school_id: effectiveSchoolId,
    due_date: effectiveDueDate,
    time_frame_label: time_frame_label || task.time_frame_label || '5-Day Classroom Sprint',
    assignment_notes: assignment_notes || `Task directly dispatched by ${req.user.role} (${req.user.full_name})`,
    created_at: new Date().toISOString()
  };

  memoryStore.direct_task_assignments.push(newAssignment);

  const matchingTeachers = memoryStore.users.filter(u => {
    if (u.role !== 'TEACHER') return false;
    if (effectiveGrade !== 'BOTH' && u.assigned_grade !== effectiveGrade) return false;
    if (effectiveDistrictId && Number(u.district_id) !== effectiveDistrictId) return false;
    if (effectiveBlockId && Number(u.block_id) !== effectiveBlockId) return false;
    if (effectiveSchoolId && Number(u.school_id) !== effectiveSchoolId) return false;
    return true;
  });

  let enrolledCount = 0;
  matchingTeachers.forEach(teacher => {
    const existing = memoryStore.teacher_task_progress.find(
      p => p.teacher_id === teacher.id && p.task_id === task.id
    );
    if (!existing) {
      memoryStore.teacher_task_progress.push({
        id: `c0000000-0000-0000-0000-${(Date.now() + enrolledCount).toString().slice(-12)}`,
        assignment_id: newAssignment.id,
        task_id: task.id,
        teacher_id: teacher.id,
        status: 'ASSIGNED',
        started_at: null,
        completed_at: null
      });
      enrolledCount++;
    }
  });

  // Push real-time unseen notification to matching teachers
  if (!memoryStore.notifications) memoryStore.notifications = [];
  memoryStore.notifications.unshift({
    id: `notif-task-${Date.now()}`,
    user_id: null,
    target_role: 'TEACHER',
    target_grade: effectiveGrade === 'BOTH' ? 'ALL' : effectiveGrade,
    target_district_id: target_district_id ? parseInt(target_district_id, 10) : null,
    target_block_id: target_block_id ? parseInt(target_block_id, 10) : null,
    category: 'NEW_TASK',
    badge_label: `NEW TASK • ${effectiveGrade}`,
    icon: '📋',
    title: `New Task Assigned: ${task.title}`,
    message: `${req.user.full_name || 'Admin'} (${req.user.role}) assigned "${task.title}" (${newAssignment.time_frame_label}, Due: ${effectiveDueDate}). ${newAssignment.assignment_notes || ''}`,
    sender_name: req.user.full_name || 'DIET Admin',
    sender_role: `${req.user.role} • Kuzu Governance`,
    action_type: 'OPEN_TASK',
    action_label: '▶ Open Assigned Task',
    action_payload: { task_id: task.id },
    priority: 'HIGH',
    is_read: false,
    read_by_users: [],
    created_at: new Date().toISOString()
  });

  saveStore();
  logAuditEvent(req.user.id, 'TASK_ASSIGNED_DIRECT', 'direct_task_assignments', newAssignment.id, {
    task_id: task.id,
    title: task.title,
    target_grade: effectiveGrade,
    enrolled_teachers: enrolledCount
  });

  return res.status(201).json({
    success: true,
    message: `Phonics task "${task.title}" directly assigned by Super Admin. Pushed to ${enrolledCount} matching teacher mobile feeds.`,
    assignment: newAssignment,
    task,
    matchedTeachersCount: enrolledCount
  });
}

// GET /api/v1/tasks/my-feed
// Returns tasks assigned to the logged-in teacher, plus all grade tasks assigned to their jurisdiction
async function getMyTaskFeed(req, res) {
  const teacherId = req.user.id;
  const teacherGrade = req.user.assigned_grade;

  // Ensure all direct assignments applicable to this teacher or school are represented
  const myProgressRecords = memoryStore.teacher_task_progress.filter(
    p => p.teacher_id === teacherId
  );

  // Also include tasks from the other grade (LKG/UKG) so teachers can inspect both roadmaps in their school
  const allTasks = memoryStore.phonics_tasks;
  const feed = allTasks.map(task => {
    let progress = myProgressRecords.find(p => p.task_id === task.id);
    const assignment = memoryStore.direct_task_assignments.find(a => a.task_id === task.id);

    if (!progress) {
      // Check if another teacher in the same school has progress for this grade task, or create virtual entry
      progress = {
        id: `virtual-prog-${teacherId.slice(0, 8)}-${task.id}`,
        assignment_id: assignment ? assignment.id : null,
        task_id: task.id,
        teacher_id: teacherId,
        status: 'ASSIGNED',
        started_at: null,
        completed_at: null
      };
    }

    const curriculum = memoryStore.phonics_curriculums.find(c => c.id === task.curriculum_id);
    const submission = memoryStore.submissions.find(
      s => (s.progress_id === progress.id) || (s.task_id === task.id && s.teacher_id === teacherId)
    );
    const verification = submission ? memoryStore.verification_logs.find(v => v.submission_id === submission.id) : null;
    const studentAssessments = submission ? (memoryStore.student_assessments || []).filter(sa => sa.submission_id === submission.id) : [];

    return {
      progressId: progress.id,
      status: progress.status,
      rejectionSuggestion: progress.rejection_suggestion || submission?.rejection_suggestion || (verification?.verification_status === 'REJECTED' ? verification.pedagogical_feedback_text : null),
      dueDate: assignment ? assignment.due_date : '2026-11-15',
      timeFrameLabel: task.time_frame_label || (assignment?.due_date ? `Due: ${assignment.due_date}` : '5-Day Classroom Sprint'),
      task: {
        id: task.id,
        activityCode: task.activity_code,
        title: task.title,
        grade: task.target_grade,
        monthName: task.month_name || curriculum?.month_name || 'JULY',
        dayNumber: task.day_number,
        durationMinutes: task.estimated_duration_minutes,
        targetPhonemes: task.target_phonemes || (curriculum?.target_phonemes ? curriculum.target_phonemes.join(', ') : '/s/, /a/, /t/, /p/'),
        studentPracticeWords: task.student_practice_words || 'sun, snake, ant, apple, tap, pat, sat',
        studentActivityInstructions: task.student_activity_instructions || 'Conduct the Kuzu Sound Jump & Sand-Tray Letter Tracing circle activity with all students.',
        guidelines: task.guidelines,
        instructionScript: task.instruction_script,
        tlmRequirements: task.tlm_requirements,
        strictComplianceRules: task.strict_compliance_rules || [
          'Strictly teach all target phonemes and practice words listed by Super Admin',
          'Must screen/play the assigned Student Phonics Video to the class',
          'Strictly follow the 15-minute step-by-step facilitation script and guidelines',
          'Use all mandatory TLMs and record 1–3 min classroom evidence + 5–6 student HPC rubric'
        ],
        referenceAudioUrl: task.reference_audio_url,
        uploadedReferenceVideoUrl: task.uploaded_reference_video_url || '',
        referenceVideoUrl: task.reference_video_url,
        studentVideoUrl: task.student_video_url || task.reference_video_url,
        youtubeUrl: task.youtube_url,
        assignedByName: task.assigned_by_name || 'Dr. P. Sharma (Super Admin • DIET Gangtok)',
        interactiveCuePoints: task.interactive_cue_points || [],
        hasInteractiveReference: !!(task.interactive_cue_points && task.interactive_cue_points.length > 0)
      },
      curriculum: curriculum ? {
        id: curriculum.id,
        month: curriculum.month_name,
        week: curriculum.week_number,
        theme: curriculum.theme_name,
        targetPhonemes: curriculum.target_phonemes,
        learningOutcomes: curriculum.learning_outcomes,
        fourBlocksMapping: curriculum.four_blocks_mapping
      } : null,
      submission: submission ? {
        id: submission.id,
        submittedAt: submission.submitted_at,
        videoUrl: submission.video_url,
        portfolioPhotos: submission.portfolio_photos || [],
        rubricSummary: submission.student_rubric_summary,
        studentAssessments,
        anecdotalWhatHappened: submission.anecdotal_what_happened,
        anecdotalNextSteps: submission.anecdotal_next_steps,
        verificationStatus: verification ? verification.verification_status : 'PENDING',
        feedbackText: verification ? verification.pedagogical_feedback_text : null,
        feedbackAudioUrl: verification ? verification.feedback_audio_url : null
      } : null
    };
  });

  return res.status(200).json({
    success: true,
    teacherGrade,
    count: feed.length,
    tasks: feed
  });
}

// POST /api/v1/tasks/mark-completed
async function markTaskCompleted(req, res) {
  const { progress_id, task_id, completed } = req.body;
  const teacherId = req.user.id;

  let progress = memoryStore.teacher_task_progress.find(
    p => (p.id === progress_id || (task_id && p.task_id === parseInt(task_id, 10) && p.teacher_id === teacherId))
  );

  // If virtual progress ID was used, materialize it into teacher_task_progress
  if (!progress && progress_id && String(progress_id).startsWith('virtual-prog-')) {
    const parsedTaskId = task_id ? parseInt(task_id, 10) : parseInt(String(progress_id).split('-').pop(), 10);
    const assignment = memoryStore.direct_task_assignments.find(a => a.task_id === parsedTaskId);
    progress = {
      id: `c0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
      assignment_id: assignment ? assignment.id : null,
      task_id: parsedTaskId,
      teacher_id: teacherId,
      status: 'ASSIGNED',
      started_at: new Date().toISOString(),
      completed_at: null
    };
    memoryStore.teacher_task_progress.push(progress);
  }

  if (!progress) {
    return res.status(404).json({ success: false, message: 'Progress record not found or unauthorized.' });
  }

  if (completed) {
    progress.status = 'COMPLETED';
    progress.completed_at = new Date().toISOString();
  } else {
    progress.status = 'ASSIGNED';
    progress.completed_at = null;
  }

  saveStore();
  logAuditEvent(teacherId, completed ? 'TASK_MARKED_COMPLETED' : 'TASK_MARKED_PENDING', 'teacher_task_progress', progress.id, {
    task_id: progress.task_id,
    status: progress.status
  });

  return res.status(200).json({
    success: true,
    message: `Task successfully marked as ${progress.status}.`,
    progressId: progress.id,
    status: progress.status
  });
}

// GET /api/v1/tasks/assignments
async function getAllAssignments(req, res) {
  const assignments = memoryStore.direct_task_assignments.map(a => {
    const task = memoryStore.phonics_tasks.find(t => t.id === a.task_id);
    const creator = memoryStore.users.find(u => u.id === a.assigned_by_super_admin);
    const targetDistrict = a.target_district_id ? memoryStore.districts.find(d => d.id === a.target_district_id) : null;
    const targetBlock = a.target_block_id ? memoryStore.blocks.find(b => b.id === a.target_block_id) : null;

    return {
      ...a,
      taskTitle: task ? task.title : 'Unknown Task',
      activityCode: task ? task.activity_code : '',
      assignedBy: creator ? creator.full_name : 'Super Admin',
      scopeDescription: targetBlock ? `Block: ${targetBlock.name}` : (targetDistrict ? `District: ${targetDistrict.name}` : 'Statewide (All 6 Districts)'),
      task: task || null
    };
  });

  return res.status(200).json({
    success: true,
    count: assignments.length,
    assignments
  });
}

// PUT /api/v1/tasks/assignments/:id
// Super Admin updates an existing dispatched directive and its linked phonics task
async function updateDirectAssignment(req, res) {
  const assignmentId = String(req.params.id || '');
  const assignment = (memoryStore.direct_task_assignments || []).find(a => String(a.id) === assignmentId);

  if (!assignment) {
    return res.status(404).json({ success: false, message: 'Dispatched task assignment not found.' });
  }

  const {
    target_grade,
    target_district_id,
    target_block_id,
    target_school_id,
    due_date,
    time_frame_label,
    assignment_notes,
    new_task
  } = req.body || {};

  if (target_grade !== undefined && target_grade !== '') assignment.target_grade = target_grade;
  if (target_district_id !== undefined) {
    assignment.target_district_id = target_district_id ? parseInt(target_district_id, 10) : null;
  }
  if (target_block_id !== undefined) {
    assignment.target_block_id = target_block_id ? parseInt(target_block_id, 10) : null;
  }
  if (target_school_id !== undefined) {
    assignment.target_school_id = target_school_id ? parseInt(target_school_id, 10) : null;
  }
  if (due_date !== undefined && due_date !== '') assignment.due_date = due_date;
  if (time_frame_label !== undefined) assignment.time_frame_label = time_frame_label;
  if (assignment_notes !== undefined) assignment.assignment_notes = assignment_notes;
  assignment.updated_at = new Date().toISOString();

  const task = (memoryStore.phonics_tasks || []).find(t => Number(t.id) === Number(assignment.task_id));
  if (task && new_task && typeof new_task === 'object') {
    if (new_task.title !== undefined && String(new_task.title).trim()) task.title = String(new_task.title).trim();
    if (new_task.month_name !== undefined && new_task.month_name !== '') task.month_name = new_task.month_name;
    if (new_task.target_grade !== undefined && new_task.target_grade !== '') task.target_grade = new_task.target_grade;
    if (time_frame_label !== undefined || new_task.time_frame_label !== undefined) {
      task.time_frame_label = time_frame_label || new_task.time_frame_label || task.time_frame_label;
    }
    if (new_task.target_phonemes !== undefined) task.target_phonemes = new_task.target_phonemes;
    if (new_task.student_practice_words !== undefined) task.student_practice_words = new_task.student_practice_words;
    if (new_task.student_activity_instructions !== undefined) task.student_activity_instructions = new_task.student_activity_instructions;
    if (new_task.guidelines !== undefined) task.guidelines = new_task.guidelines;
    if (new_task.instruction_script !== undefined) task.instruction_script = new_task.instruction_script;
    if (Array.isArray(new_task.tlm_requirements)) task.tlm_requirements = new_task.tlm_requirements;
    if (Array.isArray(new_task.strict_compliance_rules)) task.strict_compliance_rules = new_task.strict_compliance_rules;
    if (new_task.uploaded_reference_video_url !== undefined) {
      task.uploaded_reference_video_url = new_task.uploaded_reference_video_url;
    }
    if (new_task.reference_video_url !== undefined) task.reference_video_url = new_task.reference_video_url;
    if (new_task.student_video_url !== undefined) task.student_video_url = new_task.student_video_url;
    if (new_task.youtube_url !== undefined) task.youtube_url = new_task.youtube_url;
    task.updated_at = new Date().toISOString();
  }

  saveStore();
  logAuditEvent(req.user.id, 'TASK_ASSIGNMENT_UPDATED', 'direct_task_assignments', assignment.id, {
    task_id: assignment.task_id,
    title: task?.title || 'Updated Directive',
    target_grade: assignment.target_grade,
    due_date: assignment.due_date
  });

  const targetDistrict = assignment.target_district_id
    ? memoryStore.districts.find(d => d.id === assignment.target_district_id)
    : null;
  const targetBlock = assignment.target_block_id
    ? memoryStore.blocks.find(b => b.id === assignment.target_block_id)
    : null;

  return res.status(200).json({
    success: true,
    message: `Directive "${task ? task.title : assignment.id}" updated successfully.`,
    assignment: {
      ...assignment,
      taskTitle: task ? task.title : 'Unknown Task',
      activityCode: task ? task.activity_code : '',
      scopeDescription: targetBlock
        ? `Block: ${targetBlock.name}`
        : (targetDistrict ? `District: ${targetDistrict.name}` : 'Statewide (All 6 Districts)'),
      task: task || null
    },
    task: task || null
  });
}

// DELETE /api/v1/tasks/assignments/:id
// Super Admin deletes a dispatched directive (and cleans up unreferenced task & unsubmitted progress)
async function deleteDirectAssignment(req, res) {
  const assignmentId = String(req.params.id || '');
  const list = memoryStore.direct_task_assignments || [];
  const idx = list.findIndex(a => String(a.id) === assignmentId);

  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Dispatched task assignment not found.' });
  }

  const [removed] = list.splice(idx, 1);
  const linkedTaskId = Number(removed.task_id);
  const linkedTask = (memoryStore.phonics_tasks || []).find(t => Number(t.id) === linkedTaskId);
  const removedTitle = linkedTask?.title || assignmentId;

  // Remove teacher progress rows tied to this assignment if they don't already have classroom video submissions
  const submittedProgressIds = new Set(
    (memoryStore.submissions || []).map(s => String(s.progress_id || ''))
  );
  if (Array.isArray(memoryStore.teacher_task_progress)) {
    memoryStore.teacher_task_progress = memoryStore.teacher_task_progress.filter(p => {
      if (String(p.assignment_id) === assignmentId && !submittedProgressIds.has(String(p.id))) {
        return false;
      }
      return true;
    });
  }

  // If no other assignment and no historical submission references this task, remove from phonics_tasks too
  const stillAssigned = list.some(a => Number(a.task_id) === linkedTaskId);
  const hasSubmissions = (memoryStore.submissions || []).some(s => Number(s.task_id) === linkedTaskId);
  if (!stillAssigned && !hasSubmissions && Array.isArray(memoryStore.phonics_tasks)) {
    memoryStore.phonics_tasks = memoryStore.phonics_tasks.filter(t => Number(t.id) !== linkedTaskId);
  }

  saveStore();
  logAuditEvent(req.user.id, 'TASK_ASSIGNMENT_DELETED', 'direct_task_assignments', assignmentId, {
    task_id: linkedTaskId,
    title: removedTitle,
    removedFromTaskCatalog: !stillAssigned && !hasSubmissions
  });

  return res.status(200).json({
    success: true,
    message: `Directive "${removedTitle}" deleted successfully.`,
    deletedId: assignmentId
  });
}

// GET /api/v1/tasks/notifications
// Returns all notifications applicable to the logged-in user, indicating unseen vs seen status
async function getMyNotifications(req, res) {
  const user = req.user;
  const allNotifs = memoryStore.notifications || [];

  const matching = allNotifs
    .filter(n => {
      // Specific user match
      if (n.user_id && n.user_id !== user.id) return false;
      // Role match (if specified)
      if (!n.user_id && n.target_role && n.target_role !== 'ALL' && n.target_role !== user.role && user.role !== 'SUPER_ADMIN') return false;
      // Grade match for teachers
      if (!n.user_id && user.role === 'TEACHER' && n.target_grade && n.target_grade !== 'ALL' && n.target_grade !== 'BOTH' && user.assigned_grade && n.target_grade !== user.assigned_grade) {
        return false;
      }
      // Jurisdiction match if scoped to district/block
      if (n.target_district_id && user.district_id && n.target_district_id !== user.district_id) return false;
      if (n.target_block_id && user.block_id && n.target_block_id !== user.block_id) return false;
      return true;
    })
    .map(n => {
      const readByList = Array.isArray(n.read_by_users) ? n.read_by_users : [];
      const isRead = Boolean((n.user_id === user.id && n.is_read) || readByList.includes(user.id));
      return {
        ...n,
        is_read: isRead
      };
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const unreadCount = matching.filter(n => !n.is_read).length;

  return res.status(200).json({
    success: true,
    unreadCount,
    totalCount: matching.length,
    notifications: matching
  });
}

// POST /api/v1/tasks/notifications/:id/read
async function markNotificationRead(req, res) {
  const userId = req.user.id;
  const notifId = req.params.id;
  const allNotifs = memoryStore.notifications || [];
  const notif = allNotifs.find(n => n.id === notifId);

  if (!notif) {
    return res.status(404).json({ success: false, message: 'Notification not found.' });
  }

  if (!Array.isArray(notif.read_by_users)) notif.read_by_users = [];
  if (!notif.read_by_users.includes(userId)) {
    notif.read_by_users.push(userId);
  }
  if (notif.user_id === userId) {
    notif.is_read = true;
  }

  saveStore();
  return res.status(200).json({
    success: true,
    message: 'Notification marked as seen.',
    notificationId: notifId
  });
}

// POST /api/v1/tasks/notifications/read-all
async function markAllNotificationsRead(req, res) {
  const userId = req.user.id;
  const allNotifs = memoryStore.notifications || [];
  let marked = 0;

  allNotifs.forEach(n => {
    if (!Array.isArray(n.read_by_users)) n.read_by_users = [];
    if (!n.read_by_users.includes(userId)) {
      n.read_by_users.push(userId);
      marked++;
    }
    if (n.user_id === userId) {
      n.is_read = true;
    }
  });

  saveStore();
  return res.status(200).json({
    success: true,
    message: `Marked ${marked} notification(s) as seen.`,
    markedCount: marked
  });
}

// POST /api/v1/tasks/notifications/broadcast
async function broadcastNotification(req, res) {
  const { title, message, category, target_grade, target_district_id, target_block_id } = req.body;
  if (!title || !message) {
    return res.status(400).json({ success: false, message: 'title and message are required.' });
  }

  if (!memoryStore.notifications) memoryStore.notifications = [];
  const newNotif = {
    id: `notif-bcast-${Date.now()}`,
    user_id: null,
    target_role: 'TEACHER',
    target_grade: target_grade || 'ALL',
    target_district_id: target_district_id ? parseInt(target_district_id, 10) : null,
    target_block_id: target_block_id ? parseInt(target_block_id, 10) : null,
    category: category || 'DIET_NOTICE',
    badge_label: category === 'CURRICULUM_UPDATE' ? 'WHAT\'S NEW • AUDIO' : 'NEW ANNOUNCEMENT',
    icon: category === 'CURRICULUM_UPDATE' ? '🔊' : '📣',
    title,
    message,
    sender_name: req.user.full_name || 'DIET Admin',
    sender_role: `${req.user.role} • Kuzu Governance`,
    action_type: 'DISMISS',
    action_label: '✓ Acknowledge Notice',
    action_payload: {},
    priority: 'HIGH',
    is_read: false,
    read_by_users: [],
    created_at: new Date().toISOString()
  };

  memoryStore.notifications.unshift(newNotif);
  saveStore();

  return res.status(201).json({
    success: true,
    message: 'Notification broadcast pushed to teacher devices.',
    notification: newNotif
  });
}

module.exports = {
  assignTaskDirect,
  getMyTaskFeed,
  markTaskCompleted,
  getAllAssignments,
  updateDirectAssignment,
  deleteDirectAssignment,
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  broadcastNotification
};
