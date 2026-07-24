-- Comprehensive schema for all missing features

-- Interview prep system
CREATE TABLE IF NOT EXISTS interview_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    session_type VARCHAR(20) NOT NULL CHECK (session_type IN ('hr', 'technical', 'behavioral')),
    job_role VARCHAR(100),
    difficulty_level INTEGER DEFAULT 3,
    duration_minutes INTEGER DEFAULT 30,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
    ai_interviewer_persona JSONB,
    conversation_history JSONB DEFAULT '[]',
    overall_score INTEGER,
    feedback JSONB,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- Micro-courses structure
CREATE TABLE IF NOT EXISTS micro_courses (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    subject VARCHAR(100) NOT NULL,
    difficulty_level INTEGER DEFAULT 1,
    estimated_duration_hours INTEGER,
    course_structure JSONB, -- chapters, lessons, checkpoints
    prerequisites TEXT[],
    learning_objectives TEXT[],
    created_by INTEGER REFERENCES users(id),
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS course_enrollments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER REFERENCES micro_courses(id) ON DELETE CASCADE,
    progress_percentage DECIMAL(5,2) DEFAULT 0,
    current_chapter INTEGER DEFAULT 1,
    current_lesson INTEGER DEFAULT 1,
    completed_checkpoints INTEGER[] DEFAULT '{}',
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, course_id)
);

-- Video lessons
CREATE TABLE IF NOT EXISTS video_lessons (
    id SERIAL PRIMARY KEY,
    course_id INTEGER REFERENCES micro_courses(id) ON DELETE CASCADE,
    chapter_number INTEGER NOT NULL,
    lesson_number INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    video_url TEXT NOT NULL,
    duration_seconds INTEGER,
    transcript TEXT,
    chapter_markers JSONB, -- [{time: 120, title: "Introduction", description: "..."}]
    thumbnail_url TEXT,
    is_free BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Adaptive testing
CREATE TABLE IF NOT EXISTS adaptive_test_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    test_id INTEGER REFERENCES tests(id) ON DELETE CASCADE,
    current_difficulty DECIMAL(3,2) DEFAULT 3.0,
    difficulty_history JSONB DEFAULT '[]', -- track difficulty changes
    question_sequence JSONB DEFAULT '[]', -- ordered question IDs with difficulties
    performance_metrics JSONB DEFAULT '{}',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Study calendar
CREATE TABLE IF NOT EXISTS study_calendar (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- 'study_session', 'test', 'reminder', 'deadline'
    title VARCHAR(255) NOT NULL,
    description TEXT,
    scheduled_at TIMESTAMP NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    reminder_minutes INTEGER[] DEFAULT '{15, 60}', -- remind 15min and 1hr before
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_pattern VARCHAR(50), -- 'daily', 'weekly', 'monthly'
    external_calendar_id VARCHAR(255), -- for calendar sync
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Offline sync
CREATE TABLE IF NOT EXISTS offline_sync_queue (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    sync_type VARCHAR(50) NOT NULL, -- 'test_result', 'progress_update', 'content_download'
    data_payload JSONB NOT NULL,
    sync_status VARCHAR(20) DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'failed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    synced_at TIMESTAMP
);

-- Teacher roles and permissions
CREATE TABLE IF NOT EXISTS teacher_roles (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role_name VARCHAR(50) NOT NULL,
    permissions JSONB NOT NULL, -- {create_tests: true, grade_assignments: true, view_analytics: false}
    assigned_subjects TEXT[],
    assigned_classes TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(institute_id, user_id)
);

-- Assignment workflows
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    created_by INTEGER REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    assignment_type VARCHAR(50) NOT NULL, -- 'homework', 'project', 'quiz'
    subject VARCHAR(100),
    assigned_to TEXT[], -- class IDs or student IDs
    due_date TIMESTAMP NOT NULL,
    max_score INTEGER DEFAULT 100,
    rubric JSONB, -- grading criteria
    attachments TEXT[],
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
    id SERIAL PRIMARY KEY,
    assignment_id INTEGER REFERENCES assignments(id) ON DELETE CASCADE,
    student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    submission_text TEXT,
    attachments TEXT[],
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    grade INTEGER,
    feedback TEXT,
    graded_by INTEGER REFERENCES users(id),
    graded_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'graded', 'returned')),
    UNIQUE(assignment_id, student_id)
);

-- Question versioning
CREATE TABLE IF NOT EXISTS question_versions (
    id SERIAL PRIMARY KEY,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    question_data JSONB NOT NULL, -- full question snapshot
    change_summary TEXT,
    edited_by INTEGER REFERENCES users(id),
    approved_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Question moderation queue
CREATE TABLE IF NOT EXISTS question_moderation_queue (
    id SERIAL PRIMARY KEY,
    question_data JSONB NOT NULL,
    suggested_by VARCHAR(20) DEFAULT 'ai' CHECK (suggested_by IN ('ai', 'user', 'import')),
    source_context TEXT,
    confidence_score DECIMAL(3,2),
    moderation_status VARCHAR(20) DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'needs_revision')),
    moderator_notes TEXT,
    reviewed_by INTEGER REFERENCES users(id),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Question difficulty calibration
CREATE TABLE IF NOT EXISTS question_difficulty_calibration (
    id SERIAL PRIMARY KEY,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    initial_difficulty INTEGER,
    calibrated_difficulty DECIMAL(3,2),
    total_attempts INTEGER DEFAULT 0,
    correct_attempts INTEGER DEFAULT 0,
    response_time_avg_seconds DECIMAL(8,2),
    discrimination_index DECIMAL(3,2), -- how well it separates high/low performers
    last_calibrated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(question_id)
);

-- Non-MCQ question types
CREATE TABLE IF NOT EXISTS question_extended_types (
    id SERIAL PRIMARY KEY,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    question_subtype VARCHAR(50) NOT NULL, -- 'match_pairs', 'fill_blanks', 'coding', 'essay'
    type_specific_data JSONB NOT NULL, -- pairs for matching, blanks for fill-in, test cases for coding
    auto_gradable BOOLEAN DEFAULT TRUE,
    grading_rubric JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Live test orchestration
CREATE TABLE IF NOT EXISTS live_test_sessions (
    id SERIAL PRIMARY KEY,
    test_id INTEGER REFERENCES tests(id) ON DELETE CASCADE,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    session_name VARCHAR(255) NOT NULL,
    scheduled_start TIMESTAMP NOT NULL,
    actual_start TIMESTAMP,
    duration_minutes INTEGER NOT NULL,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'paused', 'completed', 'cancelled')),
    participant_count INTEGER DEFAULT 0,
    proctoring_enabled BOOLEAN DEFAULT FALSE,
    settings JSONB DEFAULT '{}',
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Proctoring and anti-cheat
CREATE TABLE IF NOT EXISTS proctoring_sessions (
    id SERIAL PRIMARY KEY,
    test_attempt_id INTEGER REFERENCES test_attempts(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    webcam_enabled BOOLEAN DEFAULT FALSE,
    screen_recording_enabled BOOLEAN DEFAULT FALSE,
    browser_lockdown BOOLEAN DEFAULT FALSE,
    suspicious_activities JSONB DEFAULT '[]', -- flagged events
    integrity_score INTEGER DEFAULT 100, -- starts at 100, decreases with violations
    session_recordings TEXT[], -- URLs to recorded sessions
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Mistake book and SRS
CREATE TABLE IF NOT EXISTS mistake_book (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    mistake_count INTEGER DEFAULT 1,
    last_mistake_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    mastery_level INTEGER DEFAULT 0, -- 0=new, 1=learning, 2=review, 3=mastered
    next_review_date DATE,
    srs_interval_days INTEGER DEFAULT 1,
    ease_factor DECIMAL(3,2) DEFAULT 2.5, -- SM-2 algorithm
    ai_explanation TEXT,
    user_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, question_id)
);

-- Billing and subscriptions
CREATE TABLE IF NOT EXISTS institute_subscriptions (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    plan_type VARCHAR(50) NOT NULL, -- 'basic', 'premium', 'enterprise'
    billing_cycle VARCHAR(20) NOT NULL, -- 'monthly', 'yearly'
    seat_count INTEGER NOT NULL,
    price_per_seat DECIMAL(10,2),
    total_amount DECIMAL(10,2),
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'suspended', 'expired')),
    current_period_start DATE NOT NULL,
    current_period_end DATE NOT NULL,
    auto_renew BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS billing_invoices (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    subscription_id INTEGER REFERENCES institute_subscriptions(id),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
    due_date DATE NOT NULL,
    paid_at TIMESTAMP,
    payment_method VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI spend tracking
CREATE TABLE IF NOT EXISTS ai_usage_tracking (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER, -- institute_id or null for platform
    usage_type VARCHAR(50) NOT NULL, -- 'question_generation', 'explanation', 'embedding'
    tokens_used INTEGER DEFAULT 0,
    api_calls INTEGER DEFAULT 1,
    cost_usd DECIMAL(10,4) DEFAULT 0,
    model_used VARCHAR(100),
    usage_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Content licensing
CREATE TABLE IF NOT EXISTS content_licenses (
    id SERIAL PRIMARY KEY,
    content_type VARCHAR(50) NOT NULL, -- 'question', 'video', 'document'
    content_id INTEGER NOT NULL,
    license_type VARCHAR(50) NOT NULL, -- 'cc_by', 'proprietary', 'fair_use'
    source_attribution TEXT,
    license_terms TEXT,
    expiry_date DATE,
    usage_restrictions JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user ON interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_user ON course_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_study_calendar_user_date ON study_calendar(user_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_question_versions_question ON question_versions(question_id, version_number);
CREATE INDEX IF NOT EXISTS idx_mistake_book_user_review ON mistake_book(user_id, next_review_date);
CREATE INDEX IF NOT EXISTS idx_ai_usage_org_date ON ai_usage_tracking(organization_id, usage_date);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_action ON audit_logs(user_id, action, created_at);