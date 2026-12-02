const { memoryStore, saveStore, logAuditEvent } = require('../../database/db');
const { sanitizeCsvCell } = require('../../utils/security');

// GET /api/v1/verifications/queue
async function getVerificationQueue(req, res) {
  const user = req.user;
  const { status } = req.query;

  let submissions = memoryStore.submissions;

  if (user.role === 'BLOCK_ADMIN') {
    submissions = submissions.filter(s => s.block_id === user.block_id);
  } else if (user.role === 'DISTRICT_ADMIN') {
    submissions = submissions.filter(s => s.district_id === user.district_id);
  } else if (user.role === 'SUPER_ADMIN') {
    // Unrestricted statewide visibility
  } else {
    return res.status(403).json({ success: false, message: 'Only administrative personnel can access verification queue.' });
  }

  const queue = submissions.map(sub => {
    const task = memoryStore.phonics_tasks.find(t => t.id === sub.task_id);
    const teacher = memoryStore.users.find(u => u.id === sub.teacher_id);
    const school = memoryStore.schools.find(s => s.id === sub.school_id);
    const block = memoryStore.blocks.find(b => b.id === sub.block_id);
    const district = memoryStore.districts.find(d => d.id === sub.district_id);
    const verification = memoryStore.verification_logs.find(v => v.submission_id === sub.id);
    const studentAssessments = (memoryStore.student_assessments || []).filter(sa => sa.submission_id === sub.id);

    return {
      submissionId: sub.id,
      activityTitle: task ? task.title : 'Phonics Activity',
      activityCode: task ? task.activity_code : '',
      targetGrade: task ? task.target_grade : '',
      teacherName: teacher ? teacher.full_name : 'Teacher',
      teacherPhone: teacher ? teacher.phone : '',
      schoolName: school ? school.name : 'Primary School',
      udiseCode: school ? school.udise_code : '',
      blockName: block ? block.name : '',
      districtName: district ? district.name : '',
      monthName: task ? (task.month_name || 'JULY') : 'JULY',
      weekLabel: task ? (task.time_frame_label || 'Week 1') : 'Week 1',
      videoUrl: sub.video_url,
      videoPosterUrl: sub.video_poster_url,
      durationSeconds: sub.video_duration_seconds,
      compressedSizeBytes: sub.video_compressed_size_bytes,
      portfolioPhotos: sub.portfolio_photos || [],
      rubricSummary: sub.student_rubric_summary,
      studentAssessments,
      anecdotalWhatHappened: sub.anecdotal_what_happened,
      anecdotalNextSteps: sub.anecdotal_next_steps,
      submittedAt: sub.submitted_at,
      verificationStatus: verification ? verification.verification_status : (sub.verification_status || 'PENDING'),
      rejectionSuggestion: sub.rejection_suggestion || (verification && verification.verification_status === 'REJECTED' ? verification.pedagogical_feedback_text : null),
      feedbackText: verification ? verification.pedagogical_feedback_text : null,
      feedbackAudioUrl: verification ? verification.feedback_audio_url : null,
      verifiedAt: verification ? verification.verified_at : null
    };
  });

  const filteredQueue = status ? queue.filter(q => q.verificationStatus === status.toUpperCase()) : queue;

  return res.status(200).json({
    success: true,
    userRole: user.role,
    scopedScope: user.role === 'BLOCK_ADMIN' ? `Block ID: ${user.block_id}` : (user.role === 'DISTRICT_ADMIN' ? `District ID: ${user.district_id}` : 'Statewide'),
    count: filteredQueue.length,
    queue: filteredQueue
  });
}

// POST /api/v1/verifications/:id/review
async function reviewSubmission(req, res) {
  const submissionId = req.params.id;
  const { verification_status, pedagogical_feedback_text, feedback_audio_url } = req.body;
  const admin = req.user;

  const allowedStatuses = ['APPROVED', 'FEEDBACK_GIVEN', 'REJECTED'];
  if (!verification_status || !allowedStatuses.includes(verification_status) || !pedagogical_feedback_text) {
    return res.status(400).json({
      success: false,
      message: 'Valid verification_status (APPROVED, FEEDBACK_GIVEN, REJECTED) and pedagogical_feedback_text are mandatory.'
    });
  }

  const submission = memoryStore.submissions.find(s => s.id === submissionId);
  if (!submission) {
    return res.status(404).json({ success: false, message: `Submission with id ${submissionId} not found.` });
  }

  if (admin.role === 'BLOCK_ADMIN' && submission.block_id !== admin.block_id) {
    return res.status(403).json({ success: false, message: 'Forbidden. You can only verify submissions within your designated Block.' });
  }
  if (admin.role === 'DISTRICT_ADMIN' && submission.district_id !== admin.district_id) {
    return res.status(403).json({ success: false, message: 'Forbidden. You can only verify submissions within your designated District.' });
  }

  let log = memoryStore.verification_logs.find(v => v.submission_id === submissionId);
  if (!log) {
    log = {
      id: `e0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
      submission_id: submissionId
    };
    memoryStore.verification_logs.push(log);
  }

  log.verified_by_admin = admin.id;
  log.admin_role = admin.role;
  log.verification_status = verification_status;
  log.pedagogical_feedback_text = pedagogical_feedback_text;
  log.feedback_audio_url = feedback_audio_url || null;
  log.verified_at = new Date().toISOString();

  // Save on submission object as well
  submission.verification_status = verification_status;
  if (verification_status === 'REJECTED') {
    submission.rejection_suggestion = pedagogical_feedback_text;
  }

  const progress = memoryStore.teacher_task_progress.find(
    p => p.id === submission.progress_id || (p.task_id === submission.task_id && p.teacher_id === submission.teacher_id)
  );
  if (progress) {
    progress.status = verification_status === 'APPROVED' ? 'VERIFIED' : (verification_status === 'REJECTED' ? 'REVISION_REQUESTED' : 'IN_PROGRESS');
    progress.verification_status = verification_status;
    if (verification_status === 'REJECTED') {
      progress.rejection_suggestion = pedagogical_feedback_text;
    }
  }

  // Push unseen Mentor Review Notification to the Teacher
  const taskObj = memoryStore.phonics_tasks.find(t => t.id === submission.task_id);
  if (!memoryStore.notifications) memoryStore.notifications = [];
  memoryStore.notifications.unshift({
    id: `notif-rev-${Date.now()}`,
    user_id: submission.teacher_id,
    target_role: 'TEACHER',
    target_grade: taskObj ? taskObj.target_grade : 'ALL',
    category: 'MENTOR_FEEDBACK',
    badge_label: verification_status === 'APPROVED' ? 'APPROVED & VERIFIED' : (verification_status === 'REJECTED' ? 'REVISION NEEDED' : 'MENTOR FEEDBACK'),
    icon: verification_status === 'APPROVED' ? '✅' : (verification_status === 'REJECTED' ? '🔄' : '⭐'),
    title: `${admin.role.replace('_', ' ')} Reviewed: ${taskObj ? taskObj.title : 'Classroom Video'}`,
    message: `${admin.full_name || 'Mentor'} (${admin.role}): "${pedagogical_feedback_text}"`,
    sender_name: admin.full_name || 'Mentor Admin',
    sender_role: `${admin.role} • Verification Desk`,
    action_type: 'OPEN_TASK',
    action_label: '👁️ View Task & Mentor Feedback',
    action_payload: { task_id: submission.task_id },
    priority: 'HIGH',
    is_read: false,
    read_by_users: [],
    created_at: new Date().toISOString()
  });

  saveStore();
  logAuditEvent(admin.id, 'SUBMISSION_REVIEWED', 'verification_logs', log.id, {
    submission_id: submissionId,
    status: verification_status,
    admin_role: admin.role
  });

  return res.status(200).json({
    success: true,
    message: `Submission evaluated successfully by ${admin.role}. Status updated to ${verification_status}.`,
    verificationLog: log
  });
}

// GET /api/v1/verifications/statistics
async function getStatistics(req, res) {
  const user = req.user;
  let submissions = memoryStore.submissions;

  if (user.role === 'BLOCK_ADMIN') {
    submissions = submissions.filter(s => s.block_id === user.block_id);
  } else if (user.role === 'DISTRICT_ADMIN') {
    submissions = submissions.filter(s => s.district_id === user.district_id);
  }

  const totalSubmitted = submissions.length;
  let approvedCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;
  let totalBeginner = 0;
  let totalDeveloping = 0;
  let totalProficient = 0;

  submissions.forEach(s => {
    const v = memoryStore.verification_logs.find(vl => vl.submission_id === s.id);
    if (v && v.verification_status === 'APPROVED') approvedCount++;
    else if (v && v.verification_status === 'REJECTED') rejectedCount++;
    else pendingCount++;

    if (s.student_rubric_summary) {
      totalBeginner += s.student_rubric_summary.beginner_count || 0;
      totalDeveloping += s.student_rubric_summary.developing_count || 0;
      totalProficient += s.student_rubric_summary.proficient_count || 0;
    }
  });

  return res.status(200).json({
    success: true,
    scope: user.role,
    metrics: {
      totalSubmissions: totalSubmitted,
      approvedSubmissions: approvedCount,
      pendingVerification: pendingCount,
      rejectedSubmissions: rejectedCount,
      studentOutcomes: {
        beginnerTotal: totalBeginner,
        developingTotal: totalDeveloping,
        proficientTotal: totalProficient
      }
    }
  });
}

// GET /api/v1/verifications/export-report?format=csv
// Generates SCERT & Sikkim HPC compliance report scoped to admin jurisdiction
async function exportComplianceReport(req, res) {
  const user = req.user;
  const format = (req.query.format || 'json').toLowerCase();

  let submissions = memoryStore.submissions;
  if (user.role === 'BLOCK_ADMIN') {
    submissions = submissions.filter(s => s.block_id === user.block_id);
  } else if (user.role === 'DISTRICT_ADMIN') {
    submissions = submissions.filter(s => s.district_id === user.district_id);
  }

  const rows = submissions.map(sub => {
    const task = memoryStore.phonics_tasks.find(t => t.id === sub.task_id);
    const teacher = memoryStore.users.find(u => u.id === sub.teacher_id);
    const school = memoryStore.schools.find(s => s.id === sub.school_id);
    const block = memoryStore.blocks.find(b => b.id === sub.block_id);
    const district = memoryStore.districts.find(d => d.id === sub.district_id);
    const verification = memoryStore.verification_logs.find(v => v.submission_id === sub.id);

    return {
      submission_id: sub.id,
      district: district ? district.name : '',
      block: block ? block.name : '',
      school_name: school ? school.name : '',
      udise_code: school ? school.udise_code : '',
      teacher_name: teacher ? teacher.full_name : '',
      grade: task ? task.target_grade : '',
      activity_code: task ? task.activity_code : '',
      activity_title: task ? task.title : '',
      beginner_count: sub.student_rubric_summary?.beginner_count || 0,
      developing_count: sub.student_rubric_summary?.developing_count || 0,
      proficient_count: sub.student_rubric_summary?.proficient_count || 0,
      verification_status: verification ? verification.verification_status : 'PENDING',
      feedback: verification?.pedagogical_feedback_text || '',
      submitted_at: sub.submitted_at
    };
  });

  if (format === 'csv') {
    const headers = [
      'Submission ID', 'District', 'Block', 'School Name', 'UDISE Code',
      'Teacher Name', 'Grade', 'Activity Code', 'Activity Title',
      'HPC Beginner', 'HPC Developing', 'HPC Proficient',
      'Verification Status', 'Mentoring Feedback', 'Submitted At'
    ];
    const csvLines = [
      headers.join(','),
      ...rows.map(r => [
        sanitizeCsvCell(r.submission_id),
        sanitizeCsvCell(r.district),
        sanitizeCsvCell(r.block),
        sanitizeCsvCell(r.school_name),
        sanitizeCsvCell(r.udise_code),
        sanitizeCsvCell(r.teacher_name),
        sanitizeCsvCell(r.grade),
        sanitizeCsvCell(r.activity_code),
        sanitizeCsvCell(r.activity_title),
        Number(r.beginner_count) || 0,
        Number(r.developing_count) || 0,
        Number(r.proficient_count) || 0,
        sanitizeCsvCell(r.verification_status),
        sanitizeCsvCell(r.feedback),
        sanitizeCsvCell(r.submitted_at)
      ].join(','))
    ];

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="Kuzu_Phonics_HPC_Report_${new Date().toISOString().split('T')[0]}.csv"`);
    return res.status(200).send(csvLines.join('\n'));
  }

  return res.status(200).json({
    success: true,
    generatedAt: new Date().toISOString(),
    scope: user.role,
    count: rows.length,
    rows
  });
}

module.exports = {
  getVerificationQueue,
  reviewSubmission,
  getStatistics,
  exportComplianceReport
};
