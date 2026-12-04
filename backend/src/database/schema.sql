-- ==============================================================================
-- KUZU PHONICS STATEWIDE EDUCATIONAL PLATFORM
-- Institutional Apex: DIET Gangtok, Education Department, Government of Sikkim
-- Database Schema: PostgreSQL 16 Normalized Relational Schema (25 Tables + RLS)
-- Supports: 6 Districts, 33 Blocks, 3 DIETs, 5-Tier RBAC & Full Monitoring Suite
-- ==============================================================================

-- 1. ADMINISTRATIVE & GEOGRAPHICAL HIERARCHY (SIKKIM — 6 DISTRICTS, 33 BLOCKS)
CREATE TABLE IF NOT EXISTS districts (
    id INTEGER PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    diet_name VARCHAR(100) NOT NULL DEFAULT 'DIET Gangtok',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blocks (
    id INTEGER PRIMARY KEY,
    district_id INTEGER NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
    diet_name VARCHAR(100) NOT NULL DEFAULT 'DIET Gangtok',
    name VARCHAR(120) NOT NULL,
    code VARCHAR(30) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS schools (
    id INTEGER PRIMARY KEY,
    udise_code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    category VARCHAR(100) DEFAULT 'Government Primary School',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    age_group VARCHAR(40),
    target_phonemes_count INTEGER DEFAULT 44,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

-- 2. IDENTITY, CREDENTIALS & 5-TIER RBAC
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(30) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(180) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('SUPER_ADMIN','DISTRICT_ADMIN','BLOCK_ADMIN','SCHOOL_ADMIN','SCHOOL_USER','TEACHER')),
    assigned_grade VARCHAR(30) DEFAULT 'NONE',
    school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    employee_code VARCHAR(60),
    qualification VARCHAR(150),
    registration_status VARCHAR(30) DEFAULT 'APPROVED',
    is_approved BOOLEAN DEFAULT TRUE,
    registered_by VARCHAR(60) DEFAULT 'SUPER_ADMIN_TRAINING',
    training_center_name VARCHAR(180),
    training_session_id VARCHAR(80),
    training_verified_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ,
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. STUDENT ROSTER (DPDP ACT 2023 COMPLIANT)
CREATE TABLE IF NOT EXISTS students (
    id VARCHAR(64) PRIMARY KEY,
    roll_no VARCHAR(40) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    grade VARCHAR(30) NOT NULL,
    school_id INTEGER REFERENCES schools(id) ON DELETE CASCADE,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    current_hpc_level VARCHAR(30) DEFAULT 'DEVELOPING',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. 44 PHONEMES LIBRARY & CURRICULUM MASTER
CREATE TABLE IF NOT EXISTS phonemes_library (
    id INTEGER PRIMARY KEY,
    code VARCHAR(40) UNIQUE NOT NULL,
    symbol VARCHAR(30) NOT NULL,
    grapheme VARCHAR(40) NOT NULL,
    sample_word VARCHAR(80) NOT NULL,
    phoneme_group VARCHAR(60) NOT NULL,
    gesture TEXT,
    mouth_guidance TEXT,
    freq INTEGER DEFAULT 440
);

CREATE TABLE IF NOT EXISTS training_sessions (
    id VARCHAR(64) PRIMARY KEY,
    session_code VARCHAR(80) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    venue VARCHAR(255),
    session_date VARCHAR(40),
    qr_token_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_by VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS phonics_curriculums (
    id INTEGER PRIMARY KEY,
    grade VARCHAR(30),
    month_name VARCHAR(40),
    week_number INTEGER,
    theme_name VARCHAR(255),
    target_phonemes JSONB DEFAULT '[]'::jsonb,
    learning_outcomes TEXT,
    four_blocks_mapping VARCHAR(120),
    extra_data JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS phonics_tasks (
    id INTEGER PRIMARY KEY,
    curriculum_id INTEGER REFERENCES phonics_curriculums(id) ON DELETE SET NULL,
    activity_code VARCHAR(80) NOT NULL,
    title VARCHAR(255) NOT NULL,
    target_grade VARCHAR(30) NOT NULL,
    month_name VARCHAR(40),
    day_number INTEGER DEFAULT 1,
    estimated_duration_minutes INTEGER DEFAULT 15,
    time_frame_days INTEGER DEFAULT 5,
    time_frame_label VARCHAR(120),
    guidelines TEXT,
    instruction_script TEXT,
    tlm_requirements JSONB DEFAULT '[]'::jsonb,
    reference_audio_url TEXT,
    reference_video_url TEXT,
    youtube_url TEXT,
    interactive_cue_points JSONB DEFAULT '[]'::jsonb,
    extra_data JSONB DEFAULT '{}'::jsonb
);

-- 5. TASK ASSIGNMENTS, EXECUTION, SUBMISSIONS, ASSESSMENTS & VERIFICATION
CREATE TABLE IF NOT EXISTS direct_task_assignments (
    id VARCHAR(64) PRIMARY KEY,
    task_id INTEGER REFERENCES phonics_tasks(id) ON DELETE CASCADE,
    assigned_by_super_admin VARCHAR(64),
    target_grade VARCHAR(30) NOT NULL,
    target_district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    target_block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    target_school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    due_date VARCHAR(40),
    time_frame_label VARCHAR(120),
    assignment_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS teacher_task_progress (
    id VARCHAR(64) PRIMARY KEY,
    assignment_id VARCHAR(64),
    task_id INTEGER REFERENCES phonics_tasks(id) ON DELETE CASCADE,
    teacher_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(30) DEFAULT 'ASSIGNED',
    verification_status VARCHAR(30),
    rejection_suggestion TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS submissions (
    id VARCHAR(64) PRIMARY KEY,
    progress_id VARCHAR(64),
    task_id INTEGER REFERENCES phonics_tasks(id) ON DELETE SET NULL,
    teacher_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    video_url TEXT,
    video_poster_url TEXT,
    video_duration_seconds INTEGER DEFAULT 0,
    video_raw_size_bytes BIGINT DEFAULT 0,
    video_compressed_size_bytes BIGINT DEFAULT 0,
    portfolio_photos JSONB DEFAULT '[]'::jsonb,
    student_rubric_summary JSONB DEFAULT '{}'::jsonb,
    anecdotal_what_happened TEXT,
    anecdotal_next_steps TEXT,
    verification_status VARCHAR(30) DEFAULT 'PENDING',
    rejection_suggestion TEXT,
    is_offline_synced BOOLEAN DEFAULT FALSE,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_assessments (
    id VARCHAR(64) PRIMARY KEY,
    submission_id VARCHAR(64) REFERENCES submissions(id) ON DELETE CASCADE,
    student_id VARCHAR(64),
    student_identifier VARCHAR(120),
    grade VARCHAR(30),
    competency_code VARCHAR(40),
    performance_level VARCHAR(30),
    teacher_observations TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS verification_logs (
    id VARCHAR(64) PRIMARY KEY,
    submission_id VARCHAR(64) REFERENCES submissions(id) ON DELETE CASCADE,
    verified_by_admin VARCHAR(64),
    admin_role VARCHAR(30),
    verification_status VARCHAR(30) DEFAULT 'PENDING',
    pedagogical_feedback_text TEXT,
    feedback_audio_url TEXT,
    verified_at TIMESTAMPTZ
);

-- 6. BLOCK VISITS (8-POINT CHECKLIST), NOMINATIONS & FUNCTIONAL MONITORING TABLES
CREATE TABLE IF NOT EXISTS school_visits (
    id VARCHAR(64) PRIMARY KEY,
    block_admin_id VARCHAR(64),
    block_admin_name VARCHAR(180),
    block_admin_role VARCHAR(30),
    school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    school_name VARCHAR(255),
    school_udise VARCHAR(20),
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    block_name VARCHAR(120),
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    district_name VARCHAR(100),
    visit_date VARCHAR(40),
    month VARCHAR(40),
    visit_purpose TEXT,
    monthly_activity_status VARCHAR(30) DEFAULT 'COMPLETED',
    checklist_8 JSONB DEFAULT '{}'::jsonb,
    challenges_observed TEXT,
    academic_support_provided TEXT,
    remarks_followup TEXT,
    findings_experience TEXT,
    photos JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS school_nominations (
    id VARCHAR(64) PRIMARY KEY,
    school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    school_name VARCHAR(255),
    school_udise VARCHAR(20),
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    block_name VARCHAR(120),
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    district_name VARCHAR(100),
    requisition_id VARCHAR(64),
    nominations JSONB DEFAULT '[]'::jsonb,
    submitted_by_id VARCHAR(64),
    submitted_by_name VARCHAR(180),
    status VARCHAR(40) DEFAULT 'SUBMITTED_TO_SUPER_ADMIN',
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS teacher_weekly_checklists (
    id VARCHAR(64) PRIMARY KEY,
    teacher_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    teacher_name VARCHAR(180),
    school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    grade VARCHAR(30),
    month VARCHAR(40),
    week_label VARCHAR(40),
    activities JSONB DEFAULT '[]'::jsonb,
    completed_count INTEGER DEFAULT 0,
    total_count INTEGER DEFAULT 5,
    completion_percent INTEGER DEFAULT 0,
    monthly_completed BOOLEAN DEFAULT FALSE,
    challenges TEXT,
    support_required TEXT,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS school_head_reviews (
    id VARCHAR(64) PRIMARY KEY,
    school_id INTEGER REFERENCES schools(id) ON DELETE CASCADE,
    school_name VARCHAR(255),
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    school_head_id VARCHAR(64),
    school_head_name VARCHAR(180),
    month VARCHAR(40),
    classroom_observations_count INTEGER DEFAULT 0,
    fortnightly_discussions_count INTEGER DEFAULT 0,
    fortnightly_dates VARCHAR(180),
    fortnightly_discussion_notes TEXT,
    reviewed_weekly_activities BOOLEAN DEFAULT FALSE,
    reviewed_monthly_completion BOOLEAN DEFAULT FALSE,
    reviewed_learning_progress BOOLEAN DEFAULT FALSE,
    provided_academic_feedback BOOLEAN DEFAULT FALSE,
    reviewed_photos_videos BOOLEAN DEFAULT FALSE,
    challenges_faced TEXT,
    academic_support_provided TEXT,
    support_required TEXT,
    evidence_photos JSONB DEFAULT '[]'::jsonb,
    teacher_feedbacks JSONB DEFAULT '[]'::jsonb,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS block_monthly_reports (
    id VARCHAR(64) PRIMARY KEY,
    block_id INTEGER REFERENCES blocks(id) ON DELETE CASCADE,
    block_name VARCHAR(120),
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    district_name VARCHAR(100),
    submitted_by_id VARCHAR(64),
    submitted_by_name VARCHAR(180),
    month VARCHAR(40),
    total_visits_in_month INTEGER DEFAULT 0,
    schools_covered INTEGER DEFAULT 0,
    key_observations TEXT,
    academic_handholding_summary TEXT,
    unresolved_challenges TEXT,
    recommendations TEXT,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS implementation_challenges (
    id VARCHAR(64) PRIMARY KEY,
    reported_by_id VARCHAR(64),
    reported_by_name VARCHAR(180),
    reported_by_role VARCHAR(30),
    school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    school_name VARCHAR(255),
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    block_name VARCHAR(120),
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    district_name VARCHAR(100),
    grade VARCHAR(30),
    month VARCHAR(40),
    category VARCHAR(80),
    challenge_text TEXT NOT NULL,
    support_required TEXT,
    status VARCHAR(30) DEFAULT 'OPEN',
    responses JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ
);

-- 7. NOTIFICATIONS, CMS, SYSTEM MODULES & AUDIT LOGS
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(80) PRIMARY KEY,
    user_id VARCHAR(64),
    target_role VARCHAR(30),
    target_grade VARCHAR(30),
    target_district_id INTEGER,
    target_block_id INTEGER,
    category VARCHAR(50),
    badge_label VARCHAR(100),
    icon VARCHAR(20),
    title VARCHAR(255),
    message TEXT,
    sender_name VARCHAR(150),
    sender_role VARCHAR(100),
    action_type VARCHAR(50),
    action_label VARCHAR(100),
    action_payload JSONB DEFAULT '{}'::jsonb,
    priority VARCHAR(20) DEFAULT 'NORMAL',
    is_read BOOLEAN DEFAULT FALSE,
    read_by_users JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_modules (
    module_code VARCHAR(50) PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    description TEXT,
    is_enabled BOOLEAN DEFAULT TRUE,
    config JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS cms_settings (
    setting_key VARCHAR(64) PRIMARY KEY,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT PRIMARY KEY,
    user_id VARCHAR(64),
    event_type VARCHAR(100) NOT NULL,
    entity_table VARCHAR(60) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. PERFORMANCE INDICES
CREATE INDEX IF NOT EXISTS idx_blocks_district ON blocks(district_id);
CREATE INDEX IF NOT EXISTS idx_schools_block_district ON schools(block_id, district_id);
CREATE INDEX IF NOT EXISTS idx_users_role_scope ON users(role, district_id, block_id, school_id);
CREATE INDEX IF NOT EXISTS idx_students_school_grade ON students(school_id, grade);
CREATE INDEX IF NOT EXISTS idx_submissions_scope ON submissions(district_id, block_id, school_id, teacher_id);
CREATE INDEX IF NOT EXISTS idx_visits_scope_month ON school_visits(district_id, block_id, school_id, month);
CREATE INDEX IF NOT EXISTS idx_sh_reviews_scope_month ON school_head_reviews(district_id, block_id, school_id, month);
CREATE INDEX IF NOT EXISTS idx_block_reports_scope_month ON block_monthly_reports(district_id, block_id, month);
CREATE INDEX IF NOT EXISTS idx_challenges_scope_status ON implementation_challenges(district_id, block_id, school_id, status);
CREATE INDEX IF NOT EXISTS idx_weekly_checklists_scope ON teacher_weekly_checklists(teacher_id, school_id, block_id, month);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- 9. ROW-LEVEL SECURITY (RLS) TENANCY POLICIES
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS submissions_hierarchical_isolation ON submissions;
CREATE POLICY submissions_hierarchical_isolation ON submissions
    USING (
        COALESCE(current_setting('app.current_user_role', true), 'SUPER_ADMIN') IN ('', 'SUPER_ADMIN')
        OR (current_setting('app.current_user_role', true) = 'DISTRICT_ADMIN'
            AND district_id = NULLIF(current_setting('app.current_district_id', true), '')::INTEGER)
        OR (current_setting('app.current_user_role', true) = 'BLOCK_ADMIN'
            AND block_id = NULLIF(current_setting('app.current_block_id', true), '')::INTEGER)
        OR (current_setting('app.current_user_role', true) IN ('SCHOOL_USER', 'SCHOOL_ADMIN')
            AND school_id = NULLIF(current_setting('app.current_school_id', true), '')::INTEGER)
        OR (current_setting('app.current_user_role', true) = 'TEACHER'
            AND teacher_id = current_setting('app.current_user_id', true))
    );
