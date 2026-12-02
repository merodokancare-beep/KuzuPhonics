-- ==============================================================================
-- KUZU PHONICS STATEWIDE EDUCATIONAL PLATFORM
-- Institutional Apex: DIET Gangtok, Education Department, Government of Sikkim
-- Database Schema: PostgreSQL 16 Enterprise with Row-Level Security (RLS)
-- Architecture: Modular Monolith / Clean Domain-Driven Design (DDD)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. ENUM TYPES
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM (
        'SUPER_ADMIN',      -- DIET Gangtok Academic & Administrative Apex
        'DISTRICT_ADMIN',   -- District Education Officer / Joint Director Scope
        'BLOCK_ADMIN',      -- Block Resource Centre Coordinator (BRCC) Scope
        'TEACHER'           -- Class LKG or Class UKG Registered Primary Teacher
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE target_grade AS ENUM (
        'LKG',
        'UKG',
        'BOTH',
        'NONE'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE task_status AS ENUM (
        'ASSIGNED',
        'IN_PROGRESS',
        'COMPLETED',
        'SUBMITTED',
        'VERIFIED',
        'REVISION_REQUESTED'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE verification_status AS ENUM (
        'PENDING',
        'APPROVED',
        'FEEDBACK_GIVEN',
        'REJECTED'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE assessment_level AS ENUM (
        'BEGINNER',         -- Participates with support (Sikkim HPC Level 1)
        'DEVELOPING',       -- Participates with occasional support (Level 2)
        'PROFICIENT'        -- Participates independently (Level 3)
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 3. ADMINISTRATIVE & GEOGRAPHICAL HIERARCHY (SIKKIM)
CREATE TABLE IF NOT EXISTS districts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,      -- Gangtok, Namchi, Mangan, Gyalshing, Soreng, Pakyong
    code VARCHAR(20) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blocks (
    id SERIAL PRIMARY KEY,
    district_id INTEGER REFERENCES districts(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS schools (
    id SERIAL PRIMARY KEY,
    udise_code VARCHAR(15) UNIQUE NOT NULL, -- National 11-digit UDISE+ identifier
    name VARCHAR(255) NOT NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE CASCADE,
    district_id INTEGER REFERENCES districts(id) ON DELETE CASCADE,
    category VARCHAR(50) DEFAULT 'Government Primary School',
    contact_phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. IDENTITY, CREDENTIALS & 4-TIER RBAC
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role user_role NOT NULL,
    assigned_grade target_grade DEFAULT 'NONE',
    school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    training_verified_at TIMESTAMP WITH TIME ZONE,
    training_session_id VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. STUDENT ROSTER (DPDP ACT 2023 COMPLIANT)
CREATE TABLE IF NOT EXISTS students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    roll_no VARCHAR(30) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    grade target_grade NOT NULL,
    school_id INTEGER REFERENCES schools(id) ON DELETE CASCADE,
    block_id INTEGER REFERENCES blocks(id) ON DELETE CASCADE,
    district_id INTEGER REFERENCES districts(id) ON DELETE CASCADE,
    current_hpc_level assessment_level DEFAULT 'DEVELOPING',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. IN-PERSON TRAINING SESSIONS & DYNAMIC QR CODES (DIET GANGTOK)
CREATE TABLE IF NOT EXISTS training_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_code VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    venue VARCHAR(255) DEFAULT 'DIET Gangtok, Sikkim',
    session_date DATE NOT NULL,
    qr_token_hash VARCHAR(255) NOT NULL,     -- Dynamic hash preventing spoofed registrations
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. PHONICS CURRICULUM & SYLLABUS MASTER (JULY - NOVEMBER)
CREATE TABLE IF NOT EXISTS phonics_curriculums (
    id SERIAL PRIMARY KEY,
    grade target_grade NOT NULL,             -- LKG vs UKG differentiation
    month_name VARCHAR(20) NOT NULL,         -- JULY, AUGUST, SEPTEMBER, OCTOBER, NOVEMBER
    week_number INTEGER NOT NULL,            -- Week 1 to 4 of the month
    theme_name VARCHAR(255) NOT NULL,
    target_phonemes TEXT[] NOT NULL,         -- e.g. ['/s/', '/a/', '/t/']
    learning_outcomes TEXT NOT NULL,         -- NCF-FS C-10.1 & C-10.3 alignment
    four_blocks_mapping VARCHAR(100) NOT NULL, -- Letters/Sounds, Guided Reading, Writing, Working with Words
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_grade_month_week UNIQUE(grade, month_name, week_number)
);

-- 8. STANDARDIZED PHONICS ACTIVITIES & INTERACTIVE REFERENCE VIDEOS
CREATE TABLE IF NOT EXISTS phonics_tasks (
    id SERIAL PRIMARY KEY,
    curriculum_id INTEGER REFERENCES phonics_curriculums(id) ON DELETE CASCADE,
    activity_code VARCHAR(50) UNIQUE NOT NULL, -- e.g. KP-LKG-JUL-W1-A1
    title VARCHAR(255) NOT NULL,
    target_grade target_grade NOT NULL,
    day_number INTEGER DEFAULT 1,             -- Day 1 to Day 5
    estimated_duration_minutes INTEGER DEFAULT 15,
    time_frame_days INTEGER DEFAULT 5,
    time_frame_label VARCHAR(100) DEFAULT '5-Day Classroom Sprint',
    guidelines TEXT NOT NULL,
    instruction_script TEXT NOT NULL,         -- Step-by-step teacher facilitation guide
    tlm_requirements TEXT[] NOT NULL,         -- Flashcards, sand trays, toy racecars
    reference_audio_url VARCHAR(500),         -- Studio audio clip for phoneme standard pronunciation
    reference_video_url VARCHAR(500),         -- DIET Master Trainer model demonstration video
    youtube_url VARCHAR(500),                 -- Curated YouTube phonics demonstration link
    interactive_cue_points JSONB DEFAULT '[]'::jsonb, -- Clickable phoneme hotspots, slow-mo cues, checkpoints
    created_by_super_admin UUID REFERENCES users(id) ON DELETE SET NULL,
    is_published BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. CENTRAL DIRECT TASK ASSIGNMENT ENGINE (SUPER ADMIN TO TEACHERS)
CREATE TABLE IF NOT EXISTS direct_task_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id INTEGER REFERENCES phonics_tasks(id) ON DELETE CASCADE,
    assigned_by_super_admin UUID REFERENCES users(id) ON DELETE CASCADE,
    target_grade target_grade NOT NULL,
    target_district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL, -- NULL means Statewide
    target_block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,       -- NULL means District-wide
    target_school_id INTEGER REFERENCES schools(id) ON DELETE SET NULL,     -- Specific school if needed
    due_date DATE NOT NULL,
    time_frame_label VARCHAR(100) DEFAULT '5-Day Classroom Sprint',
    assignment_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. TEACHER PROGRESS & TASK EXECUTION LOG
CREATE TABLE IF NOT EXISTS teacher_task_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID REFERENCES direct_task_assignments(id) ON DELETE CASCADE,
    task_id INTEGER REFERENCES phonics_tasks(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES users(id) ON DELETE CASCADE,
    status task_status DEFAULT 'ASSIGNED',
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_teacher_task UNIQUE(task_id, teacher_id)
);

-- 11. CLASSROOM SUBMISSIONS (VIDEOS, RUBRICS, ANECDOTAL NOTES, PORTFOLIO PHOTOS)
CREATE TABLE IF NOT EXISTS submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    progress_id UUID REFERENCES teacher_task_progress(id) ON DELETE CASCADE,
    task_id INTEGER REFERENCES phonics_tasks(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES users(id) ON DELETE CASCADE,
    school_id INTEGER REFERENCES schools(id) ON DELETE CASCADE,
    block_id INTEGER REFERENCES blocks(id) ON DELETE CASCADE,
    district_id INTEGER REFERENCES districts(id) ON DELETE CASCADE,
    video_url VARCHAR(500) NOT NULL,
    video_poster_url VARCHAR(500),
    video_duration_seconds INTEGER NOT NULL,
    video_raw_size_bytes BIGINT DEFAULT 85000000,
    video_compressed_size_bytes BIGINT NOT NULL,
    portfolio_photos JSONB DEFAULT '[]'::jsonb,       -- Geotagged student worksheet/notebook photos (Method 2)
    student_rubric_summary JSONB DEFAULT '{}'::jsonb, -- Aggregated Beginner / Developing / Proficient counts
    anecdotal_what_happened TEXT NOT NULL,            -- "What happened in the classroom?"
    anecdotal_next_steps TEXT NOT NULL,               -- "Next pedagogical steps for struggling learners"
    is_offline_synced BOOLEAN DEFAULT FALSE,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. INDIVIDUAL STUDENT 3-LEVEL ASSESSMENT RECORDS (HPC C-10.1 & C-10.3)
CREATE TABLE IF NOT EXISTS student_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE,
    student_id UUID REFERENCES students(id) ON DELETE SET NULL,
    student_identifier VARCHAR(100) NOT NULL,         -- Roll number or student name
    grade target_grade NOT NULL,
    competency_code VARCHAR(50) NOT NULL,             -- 'C-10.1' (Phonological Awareness) or 'C-10.3' (Sound-Symbol)
    performance_level assessment_level NOT NULL,      -- BEGINNER, DEVELOPING, PROFICIENT
    teacher_observations TEXT,
    portfolio_photo_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. SCOPED VERIFICATION & MENTORING LOGS (BLOCK ADMIN PANEL)
CREATE TABLE IF NOT EXISTS verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE,
    verified_by_admin UUID REFERENCES users(id) ON DELETE SET NULL,
    admin_role user_role NOT NULL,
    verification_status verification_status DEFAULT 'PENDING',
    pedagogical_feedback_text TEXT,
    feedback_audio_url VARCHAR(500),
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. PLUG-AND-PLAY MODULAR REGISTRY (FOR NEAR-FUTURE MODULE EXPANSION)
CREATE TABLE IF NOT EXISTS system_modules (
    id SERIAL PRIMARY KEY,
    module_code VARCHAR(50) UNIQUE NOT NULL,          -- 'PHONICS', 'NUMERACY', 'CLASS1_3_FLN', 'HPC_EXPORT'
    title VARCHAR(150) NOT NULL,
    description TEXT,
    is_enabled BOOLEAN DEFAULT TRUE,
    config JSONB DEFAULT '{}'::jsonb,                 -- Dynamic module settings
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 15. AUDIT & EVENT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type VARCHAR(100) NOT NULL,                 -- e.g. 'TASK_ASSIGNED', 'VIDEO_UPLOADED', 'SUBMISSION_VERIFIED'
    entity_table VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 16. ROW-LEVEL SECURITY (RLS) TENANCY POLICIES
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS submissions_hierarchical_isolation ON submissions;
CREATE POLICY submissions_hierarchical_isolation ON submissions
    USING (
        current_setting('app.current_user_role', true) = 'SUPER_ADMIN'
        OR (current_setting('app.current_user_role', true) = 'DISTRICT_ADMIN'
            AND district_id = NULLIF(current_setting('app.current_district_id', true), '')::INTEGER)
        OR (current_setting('app.current_user_role', true) = 'BLOCK_ADMIN'
            AND block_id = NULLIF(current_setting('app.current_block_id', true), '')::INTEGER)
        OR (current_setting('app.current_user_role', true) = 'TEACHER'
            AND teacher_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID)
    );

-- 17. PERFORMANCE INDICES
CREATE INDEX IF NOT EXISTS idx_users_role_school ON users(role, school_id);
CREATE INDEX IF NOT EXISTS idx_students_school_grade ON students(school_id, grade);
CREATE INDEX IF NOT EXISTS idx_submissions_scope ON submissions(district_id, block_id, school_id);
CREATE INDEX IF NOT EXISTS idx_submissions_teacher ON submissions(teacher_id);
CREATE INDEX IF NOT EXISTS idx_tasks_curriculum ON phonics_tasks(curriculum_id);
CREATE INDEX IF NOT EXISTS idx_progress_teacher ON teacher_task_progress(teacher_id, status);
