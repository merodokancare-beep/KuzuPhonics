const fs = require('fs');
const path = require('path');

// ==============================================================================
// KUZU PHONICS: NORMALIZED POSTGRESQL 16 RELATIONAL REPOSITORY ENGINE
// Manages all 25 normalized PostgreSQL tables (DDL init, relational SELECT
// hydration on startup, and atomic transactional UPSERT/DELETE persistence).
// ==============================================================================

const SCHEMA_SQL_PATH = path.join(__dirname, 'schema.sql');

function toIsoOrNull(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function toIntOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = parseInt(val, 10);
  return Number.isNaN(n) ? null : n;
}

// Helper: Upsert rows and delete stale rows for a table within an active PG transaction
async function syncTableRows(client, tableName, pkCol, columns, rows) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const pks = [];

  for (const row of safeRows) {
    const pkVal = row[pkCol];
    if (pkVal === undefined || pkVal === null) continue;
    pks.push(pkVal);

    const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
    const updateCols = columns
      .filter(c => c !== pkCol)
      .map(c => `${c} = EXCLUDED.${c}`)
      .join(', ');

    const sql = updateCols
      ? `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT (${pkCol}) DO UPDATE SET ${updateCols}`
      : `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT (${pkCol}) DO NOTHING`;

    const values = columns.map(c => (row[c] === undefined ? null : row[c]));
    await client.query(sql, values);
  }

  if (pks.length > 0) {
    await client.query(`DELETE FROM ${tableName} WHERE NOT (${pkCol} = ANY($1))`, [pks]);
  } else {
    await client.query(`DELETE FROM ${tableName}`);
  }
}

async function ensureRelationalSchema(client) {
  const schemaSql = fs.readFileSync(SCHEMA_SQL_PATH, 'utf8');
  await client.query(schemaSql);
}

// Persist every collection into its proper normalized PostgreSQL table inside one ACID transaction
async function syncAllToPostgres(pool, store) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Set Super Admin session context so RLS allows transactional sync
    await client.query("SELECT set_config('app.current_user_role', 'SUPER_ADMIN', true)");

    // 1. Districts
    await syncTableRows(client, 'districts', 'id', ['id', 'name', 'code', 'diet_name'],
      (store.districts || []).map(d => ({
        id: Number(d.id),
        name: d.name,
        code: d.code,
        diet_name: d.diet_name || 'DIET Gangtok'
      }))
    );

    // 2. Blocks (all 33+ Sikkim blocks)
    await syncTableRows(client, 'blocks', 'id', ['id', 'district_id', 'diet_name', 'name', 'code'],
      (store.blocks || []).map(b => ({
        id: Number(b.id),
        district_id: Number(b.district_id),
        diet_name: b.diet_name || 'DIET Gangtok',
        name: b.name,
        code: b.code
      }))
    );

    // 3. Schools
    await syncTableRows(client, 'schools', 'id', ['id', 'udise_code', 'name', 'block_id', 'district_id', 'category', 'is_active'],
      (store.schools || []).map(s => ({
        id: Number(s.id),
        udise_code: String(s.udise_code),
        name: s.name,
        block_id: toIntOrNull(s.block_id),
        district_id: toIntOrNull(s.district_id),
        category: s.category || 'Government Primary School',
        is_active: s.is_active !== false
      }))
    );

    // 4. Classes (Nursery, LKG, UKG, Class I, Class II)
    await syncTableRows(client, 'classes', 'id', ['id', 'code', 'name', 'age_group', 'target_phonemes_count', 'description', 'is_active'],
      (store.classes || []).map(c => ({
        id: Number(c.id),
        code: c.code,
        name: c.name,
        age_group: c.age_group || '',
        target_phonemes_count: Number(c.target_phonemes_count) || 44,
        description: c.description || '',
        is_active: c.is_active !== false
      }))
    );

    // 5. Users
    await syncTableRows(client, 'users', 'id', [
      'id', 'email', 'phone', 'password_hash', 'full_name', 'role', 'assigned_grade',
      'school_id', 'block_id', 'district_id', 'employee_code', 'qualification',
      'registration_status', 'is_approved', 'registered_by', 'training_center_name',
      'training_session_id', 'training_verified_at', 'password_changed_at', 'submitted_at'
    ], (store.users || []).map(u => ({
      id: String(u.id),
      email: u.email || null,
      phone: String(u.phone || ''),
      password_hash: u.password_hash || '',
      full_name: u.full_name || '',
      role: u.role || 'TEACHER',
      assigned_grade: u.assigned_grade || 'NONE',
      school_id: toIntOrNull(u.school_id),
      block_id: toIntOrNull(u.block_id),
      district_id: toIntOrNull(u.district_id),
      employee_code: u.employee_code || null,
      qualification: u.qualification || null,
      registration_status: u.registration_status || 'APPROVED',
      is_approved: u.is_approved !== undefined ? Boolean(u.is_approved) : true,
      registered_by: u.registered_by || 'SUPER_ADMIN_TRAINING',
      training_center_name: u.training_center_name || null,
      training_session_id: u.training_session_id || null,
      training_verified_at: toIsoOrNull(u.training_verified_at),
      password_changed_at: toIsoOrNull(u.password_changed_at),
      submitted_at: toIsoOrNull(u.submitted_at)
    })));

    // 6. Students
    await syncTableRows(client, 'students', 'id', ['id', 'roll_no', 'full_name', 'grade', 'school_id', 'block_id', 'district_id', 'current_hpc_level'],
      (store.students || []).map(st => ({
        id: String(st.id),
        roll_no: st.roll_no || '',
        full_name: st.full_name || '',
        grade: st.grade || 'LKG',
        school_id: toIntOrNull(st.school_id),
        block_id: toIntOrNull(st.block_id),
        district_id: toIntOrNull(st.district_id),
        current_hpc_level: st.current_hpc_level || 'DEVELOPING'
      }))
    );

    // 7. 44 Phonemes Library
    await syncTableRows(client, 'phonemes_library', 'id', ['id', 'code', 'symbol', 'grapheme', 'sample_word', 'phoneme_group', 'gesture', 'mouth_guidance', 'freq'],
      (store.phonemes_library || []).map(p => ({
        id: Number(p.id),
        code: p.code,
        symbol: p.symbol,
        grapheme: p.grapheme,
        sample_word: p.sample_word,
        phoneme_group: p.group || p.phoneme_group || 'Consonant',
        gesture: p.gesture || '',
        mouth_guidance: p.mouth_guidance || '',
        freq: Number(p.freq) || 440
      }))
    );

    // 8. Training Sessions
    await syncTableRows(client, 'training_sessions', 'id', ['id', 'session_code', 'title', 'venue', 'session_date', 'qr_token_hash', 'is_active', 'created_by', 'created_at'],
      (store.training_sessions || []).map(ts => ({
        id: String(ts.id),
        session_code: ts.session_code,
        title: ts.title,
        venue: ts.venue || '',
        session_date: ts.session_date || '',
        qr_token_hash: ts.qr_token_hash || '',
        is_active: ts.is_active !== false,
        created_by: ts.created_by || null,
        created_at: toIsoOrNull(ts.created_at) || new Date().toISOString()
      }))
    );

    // 9. Phonics Curriculums
    await syncTableRows(client, 'phonics_curriculums', 'id', ['id', 'grade', 'month_name', 'week_number', 'theme_name', 'target_phonemes', 'learning_outcomes', 'four_blocks_mapping', 'extra_data'],
      (store.phonics_curriculums || []).map(c => ({
        id: Number(c.id),
        grade: c.grade || c.grade_level || 'LKG',
        month_name: c.month_name || c.academic_month || 'JULY',
        week_number: toIntOrNull(c.week_number || c.month_order) || 1,
        theme_name: c.theme_name || c.module_title || '',
        target_phonemes: JSON.stringify(c.target_phonemes || []),
        learning_outcomes: c.learning_outcomes || '',
        four_blocks_mapping: c.four_blocks_mapping || 'Letters and Sounds',
        extra_data: JSON.stringify(c)
      }))
    );

    // 10. Phonics Tasks
    await syncTableRows(client, 'phonics_tasks', 'id', [
      'id', 'curriculum_id', 'activity_code', 'title', 'target_grade', 'month_name',
      'day_number', 'estimated_duration_minutes', 'time_frame_days', 'time_frame_label',
      'guidelines', 'instruction_script', 'tlm_requirements', 'reference_audio_url',
      'reference_video_url', 'youtube_url', 'interactive_cue_points', 'extra_data'
    ], (store.phonics_tasks || []).map(t => ({
      id: Number(t.id),
      curriculum_id: toIntOrNull(t.curriculum_id),
      activity_code: t.activity_code || `ACT-${t.id}`,
      title: t.title || '',
      target_grade: t.target_grade || 'LKG',
      month_name: t.month_name || 'JULY',
      day_number: toIntOrNull(t.day_number) || 1,
      estimated_duration_minutes: toIntOrNull(t.estimated_duration_minutes) || 15,
      time_frame_days: toIntOrNull(t.time_frame_days) || 5,
      time_frame_label: t.time_frame_label || '',
      guidelines: t.guidelines || '',
      instruction_script: t.instruction_script || '',
      tlm_requirements: JSON.stringify(t.tlm_requirements || []),
      reference_audio_url: t.reference_audio_url || null,
      reference_video_url: t.reference_video_url || null,
      youtube_url: t.youtube_url || null,
      interactive_cue_points: JSON.stringify(t.interactive_cue_points || []),
      extra_data: JSON.stringify(t)
    })));

    // 11. Direct Task Assignments
    await syncTableRows(client, 'direct_task_assignments', 'id', [
      'id', 'task_id', 'assigned_by_super_admin', 'target_grade',
      'target_district_id', 'target_block_id', 'target_school_id',
      'due_date', 'time_frame_label', 'assignment_notes', 'created_at'
    ], (store.direct_task_assignments || []).map(a => ({
      id: String(a.id),
      task_id: toIntOrNull(a.task_id),
      assigned_by_super_admin: a.assigned_by_super_admin || null,
      target_grade: a.target_grade || 'BOTH',
      target_district_id: toIntOrNull(a.target_district_id),
      target_block_id: toIntOrNull(a.target_block_id),
      target_school_id: toIntOrNull(a.target_school_id),
      due_date: a.due_date || null,
      time_frame_label: a.time_frame_label || '',
      assignment_notes: a.assignment_notes || '',
      created_at: toIsoOrNull(a.created_at) || new Date().toISOString()
    })));

    // 12. Teacher Task Progress
    const validUserIds = new Set((store.users || []).map(u => String(u.id)));
    const validTaskIds = new Set((store.phonics_tasks || []).map(t => Number(t.id)));
    await syncTableRows(client, 'teacher_task_progress', 'id', [
      'id', 'assignment_id', 'task_id', 'teacher_id', 'status', 'verification_status', 'rejection_suggestion', 'started_at', 'completed_at'
    ], (store.teacher_task_progress || [])
      .filter(p => validUserIds.has(String(p.teacher_id)) && validTaskIds.has(Number(p.task_id)))
      .map(p => ({
        id: String(p.id),
        assignment_id: p.assignment_id || null,
        task_id: Number(p.task_id),
        teacher_id: String(p.teacher_id),
        status: p.status || 'ASSIGNED',
        verification_status: p.verification_status || null,
        rejection_suggestion: p.rejection_suggestion || null,
        started_at: toIsoOrNull(p.started_at),
        completed_at: toIsoOrNull(p.completed_at)
      })));

    // 13. Submissions
    await syncTableRows(client, 'submissions', 'id', [
      'id', 'progress_id', 'task_id', 'teacher_id', 'school_id', 'block_id', 'district_id',
      'video_url', 'video_poster_url', 'video_duration_seconds', 'video_raw_size_bytes',
      'video_compressed_size_bytes', 'portfolio_photos', 'student_rubric_summary',
      'anecdotal_what_happened', 'anecdotal_next_steps', 'verification_status',
      'rejection_suggestion', 'is_offline_synced', 'submitted_at'
    ], (store.submissions || []).map(s => ({
      id: String(s.id),
      progress_id: s.progress_id || null,
      task_id: validTaskIds.has(Number(s.task_id)) ? Number(s.task_id) : null,
      teacher_id: validUserIds.has(String(s.teacher_id)) ? String(s.teacher_id) : null,
      school_id: toIntOrNull(s.school_id),
      block_id: toIntOrNull(s.block_id),
      district_id: toIntOrNull(s.district_id),
      video_url: s.video_url || '',
      video_poster_url: s.video_poster_url || '',
      video_duration_seconds: toIntOrNull(s.video_duration_seconds) || 0,
      video_raw_size_bytes: toIntOrNull(s.video_raw_size_bytes) || 0,
      video_compressed_size_bytes: toIntOrNull(s.video_compressed_size_bytes) || 0,
      portfolio_photos: JSON.stringify(s.portfolio_photos || []),
      student_rubric_summary: JSON.stringify(s.student_rubric_summary || {}),
      anecdotal_what_happened: s.anecdotal_what_happened || '',
      anecdotal_next_steps: s.anecdotal_next_steps || '',
      verification_status: s.verification_status || 'PENDING',
      rejection_suggestion: s.rejection_suggestion || null,
      is_offline_synced: Boolean(s.is_offline_synced),
      submitted_at: toIsoOrNull(s.submitted_at) || new Date().toISOString()
    })));

    const validSubIds = new Set((store.submissions || []).map(s => String(s.id)));

    // 14. Student Assessments
    await syncTableRows(client, 'student_assessments', 'id', [
      'id', 'submission_id', 'student_id', 'student_identifier', 'grade', 'competency_code', 'performance_level', 'teacher_observations'
    ], (store.student_assessments || [])
      .filter(sa => !sa.submission_id || validSubIds.has(String(sa.submission_id)))
      .map(sa => ({
        id: String(sa.id),
        submission_id: sa.submission_id || null,
        student_id: sa.student_id || null,
        student_identifier: sa.student_identifier || '',
        grade: sa.grade || 'LKG',
        competency_code: sa.competency_code || 'C-10.1',
        performance_level: sa.performance_level || 'DEVELOPING',
        teacher_observations: sa.teacher_observations || ''
      })));

    // 15. Verification Logs
    await syncTableRows(client, 'verification_logs', 'id', [
      'id', 'submission_id', 'verified_by_admin', 'admin_role', 'verification_status',
      'pedagogical_feedback_text', 'feedback_audio_url', 'verified_at'
    ], (store.verification_logs || [])
      .filter(v => validSubIds.has(String(v.submission_id)))
      .map(v => ({
        id: String(v.id),
        submission_id: String(v.submission_id),
        verified_by_admin: v.verified_by_admin || null,
        admin_role: v.admin_role || 'BLOCK_ADMIN',
        verification_status: v.verification_status || 'PENDING',
        pedagogical_feedback_text: v.pedagogical_feedback_text || null,
        feedback_audio_url: v.feedback_audio_url || null,
        verified_at: toIsoOrNull(v.verified_at)
      })));

    // 16. School Visits (8-Point Checklist)
    await syncTableRows(client, 'school_visits', 'id', [
      'id', 'block_admin_id', 'block_admin_name', 'block_admin_role',
      'school_id', 'school_name', 'school_udise', 'block_id', 'block_name',
      'district_id', 'district_name', 'visit_date', 'month', 'visit_purpose',
      'monthly_activity_status', 'checklist_8', 'challenges_observed',
      'academic_support_provided', 'remarks_followup', 'findings_experience', 'photos', 'created_at'
    ], (store.school_visits || []).map(v => ({
      id: String(v.id),
      block_admin_id: v.block_admin_id || null,
      block_admin_name: v.block_admin_name || '',
      block_admin_role: v.block_admin_role || 'BLOCK_ADMIN',
      school_id: toIntOrNull(v.school_id),
      school_name: v.school_name || '',
      school_udise: v.school_udise || '',
      block_id: toIntOrNull(v.block_id),
      block_name: v.block_name || '',
      district_id: toIntOrNull(v.district_id),
      district_name: v.district_name || '',
      visit_date: v.visit_date || '',
      month: v.month || 'December 2026',
      visit_purpose: v.visit_purpose || '',
      monthly_activity_status: v.monthly_activity_status || 'COMPLETED',
      checklist_8: JSON.stringify(v.checklist_8 || {}),
      challenges_observed: v.challenges_observed || '',
      academic_support_provided: v.academic_support_provided || '',
      remarks_followup: v.remarks_followup || '',
      findings_experience: v.findings_experience || '',
      photos: JSON.stringify(v.photos || []),
      created_at: toIsoOrNull(v.created_at) || new Date().toISOString()
    })));

    // 17. School Nominations
    await syncTableRows(client, 'school_nominations', 'id', [
      'id', 'school_id', 'school_name', 'school_udise', 'block_id', 'block_name',
      'district_id', 'district_name', 'requisition_id', 'nominations',
      'submitted_by_id', 'submitted_by_name', 'status', 'submitted_at'
    ], (store.school_nominations || []).map(n => ({
      id: String(n.id),
      school_id: toIntOrNull(n.school_id),
      school_name: n.school_name || '',
      school_udise: n.school_udise || '',
      block_id: toIntOrNull(n.block_id),
      block_name: n.block_name || '',
      district_id: toIntOrNull(n.district_id),
      district_name: n.district_name || '',
      requisition_id: n.requisition_id || null,
      nominations: JSON.stringify(n.nominations || []),
      submitted_by_id: n.submitted_by_id || null,
      submitted_by_name: n.submitted_by_name || '',
      status: n.status || 'SUBMITTED_TO_SUPER_ADMIN',
      submitted_at: toIsoOrNull(n.submitted_at) || new Date().toISOString()
    })));

    // 18. Teacher Weekly Checklists
    await syncTableRows(client, 'teacher_weekly_checklists', 'id', [
      'id', 'teacher_id', 'teacher_name', 'school_id', 'block_id', 'district_id',
      'grade', 'month', 'week_label', 'activities', 'completed_count', 'total_count',
      'completion_percent', 'monthly_completed', 'challenges', 'support_required', 'updated_at'
    ], (store.teacher_weekly_checklists || [])
      .filter(c => validUserIds.has(String(c.teacher_id)))
      .map(c => ({
        id: String(c.id),
        teacher_id: String(c.teacher_id),
        teacher_name: c.teacher_name || '',
        school_id: toIntOrNull(c.school_id),
        block_id: toIntOrNull(c.block_id),
        district_id: toIntOrNull(c.district_id),
        grade: c.grade || 'LKG',
        month: c.month || 'December 2026',
        week_label: c.week_label || 'Week 1',
        activities: JSON.stringify(c.activities || []),
        completed_count: toIntOrNull(c.completed_count) || 0,
        total_count: toIntOrNull(c.total_count) || 5,
        completion_percent: toIntOrNull(c.completion_percent) || 0,
        monthly_completed: Boolean(c.monthly_completed),
        challenges: c.challenges || '',
        support_required: c.support_required || '',
        updated_at: toIsoOrNull(c.updated_at) || new Date().toISOString()
      })));

    // 19. School Head Monthly Reviews
    await syncTableRows(client, 'school_head_reviews', 'id', [
      'id', 'school_id', 'school_name', 'block_id', 'district_id', 'school_head_id',
      'school_head_name', 'month', 'classroom_observations_count', 'fortnightly_discussions_count',
      'fortnightly_dates', 'fortnightly_discussion_notes', 'reviewed_weekly_activities',
      'reviewed_monthly_completion', 'reviewed_learning_progress', 'provided_academic_feedback',
      'reviewed_photos_videos', 'challenges_faced', 'academic_support_provided',
      'support_required', 'evidence_photos', 'teacher_feedbacks', 'submitted_at'
    ], (store.school_head_reviews || []).map(r => ({
      id: String(r.id),
      school_id: toIntOrNull(r.school_id),
      school_name: r.school_name || '',
      block_id: toIntOrNull(r.block_id),
      district_id: toIntOrNull(r.district_id),
      school_head_id: r.school_head_id || null,
      school_head_name: r.school_head_name || '',
      month: r.month || 'December 2026',
      classroom_observations_count: toIntOrNull(r.classroom_observations_count) || 0,
      fortnightly_discussions_count: toIntOrNull(r.fortnightly_discussions_count) || 0,
      fortnightly_dates: r.fortnightly_dates || '',
      fortnightly_discussion_notes: r.fortnightly_discussion_notes || '',
      reviewed_weekly_activities: Boolean(r.reviewed_weekly_activities),
      reviewed_monthly_completion: Boolean(r.reviewed_monthly_completion),
      reviewed_learning_progress: Boolean(r.reviewed_learning_progress),
      provided_academic_feedback: Boolean(r.provided_academic_feedback),
      reviewed_photos_videos: Boolean(r.reviewed_photos_videos),
      challenges_faced: r.challenges_faced || '',
      academic_support_provided: r.academic_support_provided || '',
      support_required: r.support_required || '',
      evidence_photos: JSON.stringify(r.evidence_photos || []),
      teacher_feedbacks: JSON.stringify(r.teacher_feedbacks || []),
      submitted_at: toIsoOrNull(r.submitted_at) || new Date().toISOString()
    })));

    // 20. Block Consolidated Monthly Reports
    await syncTableRows(client, 'block_monthly_reports', 'id', [
      'id', 'block_id', 'block_name', 'district_id', 'district_name', 'submitted_by_id',
      'submitted_by_name', 'month', 'total_visits_in_month', 'schools_covered',
      'key_observations', 'academic_handholding_summary', 'unresolved_challenges',
      'recommendations', 'submitted_at'
    ], (store.block_monthly_reports || []).map(r => ({
      id: String(r.id),
      block_id: toIntOrNull(r.block_id),
      block_name: r.block_name || '',
      district_id: toIntOrNull(r.district_id),
      district_name: r.district_name || '',
      submitted_by_id: r.submitted_by_id || null,
      submitted_by_name: r.submitted_by_name || '',
      month: r.month || 'December 2026',
      total_visits_in_month: toIntOrNull(r.total_visits_in_month) || 0,
      schools_covered: toIntOrNull(r.schools_covered) || 0,
      key_observations: r.key_observations || '',
      academic_handholding_summary: r.academic_handholding_summary || '',
      unresolved_challenges: r.unresolved_challenges || '',
      recommendations: r.recommendations || '',
      submitted_at: toIsoOrNull(r.submitted_at) || new Date().toISOString()
    })));

    // 21. Two-Way Implementation Challenges
    await syncTableRows(client, 'implementation_challenges', 'id', [
      'id', 'reported_by_id', 'reported_by_name', 'reported_by_role', 'school_id', 'school_name',
      'block_id', 'block_name', 'district_id', 'district_name', 'grade', 'month', 'category',
      'challenge_text', 'support_required', 'status', 'responses', 'created_at', 'resolved_at'
    ], (store.implementation_challenges || []).map(c => ({
      id: String(c.id),
      reported_by_id: c.reported_by_id || null,
      reported_by_name: c.reported_by_name || '',
      reported_by_role: c.reported_by_role || 'TEACHER',
      school_id: toIntOrNull(c.school_id),
      school_name: c.school_name || '',
      block_id: toIntOrNull(c.block_id),
      block_name: c.block_name || '',
      district_id: toIntOrNull(c.district_id),
      district_name: c.district_name || '',
      grade: c.grade || 'ALL',
      month: c.month || 'December 2026',
      category: c.category || 'Classroom Implementation',
      challenge_text: c.challenge_text || '',
      support_required: c.support_required || '',
      status: c.status || 'OPEN',
      responses: JSON.stringify(c.responses || []),
      created_at: toIsoOrNull(c.created_at) || new Date().toISOString(),
      resolved_at: toIsoOrNull(c.resolved_at)
    })));

    // 22. Notifications
    await syncTableRows(client, 'notifications', 'id', [
      'id', 'user_id', 'target_role', 'target_grade', 'target_district_id', 'target_block_id',
      'category', 'badge_label', 'icon', 'title', 'message', 'sender_name', 'sender_role',
      'action_type', 'action_label', 'action_payload', 'priority', 'is_read', 'read_by_users', 'created_at'
    ], (store.notifications || []).slice(0, 500).map(n => ({
      id: String(n.id),
      user_id: n.user_id || null,
      target_role: n.target_role || 'ALL',
      target_grade: n.target_grade || 'ALL',
      target_district_id: toIntOrNull(n.target_district_id),
      target_block_id: toIntOrNull(n.target_block_id),
      category: n.category || 'NOTICE',
      badge_label: n.badge_label || '',
      icon: n.icon || '',
      title: n.title || '',
      message: n.message || '',
      sender_name: n.sender_name || '',
      sender_role: n.sender_role || '',
      action_type: n.action_type || 'DISMISS',
      action_label: n.action_label || '',
      action_payload: JSON.stringify(n.action_payload || {}),
      priority: n.priority || 'NORMAL',
      is_read: Boolean(n.is_read),
      read_by_users: JSON.stringify(n.read_by_users || []),
      created_at: toIsoOrNull(n.created_at) || new Date().toISOString()
    })));

    // 23. System Modules
    await syncTableRows(client, 'system_modules', 'module_code', ['module_code', 'title', 'description', 'is_enabled', 'config'],
      (store.system_modules || []).map(m => ({
        module_code: m.module_code,
        title: m.title || '',
        description: m.description || '',
        is_enabled: m.is_enabled !== false,
        config: JSON.stringify(m.config || {})
      }))
    );

    // 24. CMS Settings & Training Requisitions
    await syncTableRows(client, 'cms_settings', 'setting_key', ['setting_key', 'payload'], [
      { setting_key: 'cms_content', payload: JSON.stringify(store.cms_content || {}) },
      { setting_key: 'training_requisitions', payload: JSON.stringify(store.training_requisitions || []) }
    ]);

    // 25. Audit Logs (most recent 1000)
    await syncTableRows(client, 'audit_logs', 'id', ['id', 'user_id', 'event_type', 'entity_table', 'entity_id', 'payload', 'created_at'],
      (store.audit_logs || []).slice(0, 1000).map((a, idx) => ({
        id: Number(a.id) || (idx + 1),
        user_id: a.user_id || null,
        event_type: a.event_type || 'EVENT',
        entity_table: a.entity_table || 'system',
        entity_id: String(a.entity_id || ''),
        payload: JSON.stringify(a.payload || {}),
        created_at: toIsoOrNull(a.created_at) || new Date().toISOString()
      }))
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Hydrate entire platform state directly from the 25 normalized PostgreSQL tables
async function loadAllFromPostgres(pool) {
  const client = await pool.connect();
  try {
    await client.query("SELECT set_config('app.current_user_role', 'SUPER_ADMIN', false)");
    const distRes = await client.query('SELECT id, name, code, diet_name FROM districts ORDER BY id ASC');
    if (distRes.rows.length === 0) {
      return null; // Fresh empty database -> caller should seed
    }

    const [
      blocks, schools, classes, users, students, phonemes, sessions, curriculums,
      tasks, assignments, progress, submissions, assessments, verifications,
      visits, nominations, checklists, shReviews, blockReports, challenges,
      notifications, modules, cmsSettings, auditLogs
    ] = await Promise.all([
      client.query('SELECT id, district_id, diet_name, name, code FROM blocks ORDER BY id ASC'),
      client.query('SELECT id, udise_code, name, block_id, district_id, category, is_active FROM schools ORDER BY id ASC'),
      client.query('SELECT id, code, name, age_group, target_phonemes_count, description, is_active FROM classes ORDER BY id ASC'),
      client.query('SELECT * FROM users ORDER BY created_at ASC'),
      client.query('SELECT id, roll_no, full_name, grade, school_id, block_id, district_id, current_hpc_level FROM students'),
      client.query('SELECT id, code, symbol, grapheme, sample_word, phoneme_group AS "group", gesture, mouth_guidance, freq FROM phonemes_library ORDER BY id ASC'),
      client.query('SELECT * FROM training_sessions ORDER BY created_at DESC'),
      client.query('SELECT * FROM phonics_curriculums ORDER BY id ASC'),
      client.query('SELECT * FROM phonics_tasks ORDER BY id ASC'),
      client.query('SELECT * FROM direct_task_assignments ORDER BY created_at DESC'),
      client.query('SELECT * FROM teacher_task_progress'),
      client.query('SELECT * FROM submissions ORDER BY submitted_at DESC'),
      client.query('SELECT * FROM student_assessments'),
      client.query('SELECT * FROM verification_logs'),
      client.query('SELECT * FROM school_visits ORDER BY created_at DESC'),
      client.query('SELECT * FROM school_nominations ORDER BY submitted_at DESC'),
      client.query('SELECT * FROM teacher_weekly_checklists ORDER BY updated_at DESC'),
      client.query('SELECT * FROM school_head_reviews ORDER BY submitted_at DESC'),
      client.query('SELECT * FROM block_monthly_reports ORDER BY submitted_at DESC'),
      client.query('SELECT * FROM implementation_challenges ORDER BY created_at DESC'),
      client.query('SELECT * FROM notifications ORDER BY created_at DESC'),
      client.query('SELECT module_code, title, description, is_enabled, config FROM system_modules'),
      client.query('SELECT setting_key, payload FROM cms_settings'),
      client.query('SELECT id, user_id, event_type, entity_table, entity_id, payload, created_at FROM audit_logs ORDER BY id DESC LIMIT 1000')
    ]);

    const cmsRow = cmsSettings.rows.find(r => r.setting_key === 'cms_content');
    const reqRow = cmsSettings.rows.find(r => r.setting_key === 'training_requisitions');

    return {
      districts: distRes.rows,
      blocks: blocks.rows,
      schools: schools.rows,
      classes: classes.rows,
      users: users.rows,
      students: students.rows,
      phonemes_library: phonemes.rows,
      training_sessions: sessions.rows,
      phonics_curriculums: curriculums.rows.map(r => (r.extra_data && Object.keys(r.extra_data).length ? r.extra_data : r)),
      phonics_tasks: tasks.rows.map(r => (r.extra_data && Object.keys(r.extra_data).length ? r.extra_data : r)),
      direct_task_assignments: assignments.rows,
      teacher_task_progress: progress.rows,
      submissions: submissions.rows,
      student_assessments: assessments.rows,
      verification_logs: verifications.rows,
      school_visits: visits.rows,
      school_nominations: nominations.rows,
      teacher_weekly_checklists: checklists.rows,
      school_head_reviews: shReviews.rows,
      block_monthly_reports: blockReports.rows,
      implementation_challenges: challenges.rows,
      notifications: notifications.rows,
      system_modules: modules.rows,
      cms_content: cmsRow ? cmsRow.payload : undefined,
      training_requisitions: reqRow ? reqRow.payload : [],
      audit_logs: auditLogs.rows
    };
  } finally {
    client.release();
  }
}

module.exports = {
  ensureRelationalSchema,
  syncAllToPostgres,
  loadAllFromPostgres
};
