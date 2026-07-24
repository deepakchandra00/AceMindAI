-- Add new tables for enhanced features

-- Homework assignments table
CREATE TABLE IF NOT EXISTS homework_assignments (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    subject VARCHAR(100) NOT NULL,
    topic VARCHAR(100),
    due_date TIMESTAMP NOT NULL,
    notes TEXT,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    created_by INTEGER REFERENCES users(id),
    total_questions INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Homework questions mapping
CREATE TABLE IF NOT EXISTS homework_questions (
    id SERIAL PRIMARY KEY,
    homework_id INTEGER REFERENCES homework_assignments(id) ON DELETE CASCADE,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    question_order INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Homework submissions
CREATE TABLE IF NOT EXISTS homework_submissions (
    id SERIAL PRIMARY KEY,
    homework_id INTEGER REFERENCES homework_assignments(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    answers JSONB NOT NULL,
    correct_answers INTEGER DEFAULT 0,
    total_questions INTEGER DEFAULT 0,
    percentage DECIMAL(5,2) DEFAULT 0,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(homework_id, user_id)
);

-- Institute invitations
CREATE TABLE IF NOT EXISTS institute_invitations (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    invitation_code VARCHAR(50) UNIQUE NOT NULL,
    role VARCHAR(20) DEFAULT 'student' CHECK (role IN ('student', 'teacher')),
    expires_at TIMESTAMP NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Study sessions for group study
CREATE TABLE IF NOT EXISTS study_sessions (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    subject VARCHAR(100),
    topic VARCHAR(100),
    scheduled_at TIMESTAMP NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    max_participants INTEGER DEFAULT 20,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    created_by INTEGER REFERENCES users(id),
    is_active BOOLEAN DEFAULT TRUE,
    meeting_link TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Study session participants
CREATE TABLE IF NOT EXISTS study_session_participants (
    id SERIAL PRIMARY KEY,
    session_id INTEGER REFERENCES study_sessions(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(session_id, user_id)
);

-- Previous year questions metadata
CREATE TABLE IF NOT EXISTS pyq_metadata (
    id SERIAL PRIMARY KEY,
    exam_name VARCHAR(255) NOT NULL,
    year INTEGER NOT NULL,
    subject VARCHAR(100),
    total_questions INTEGER DEFAULT 0,
    uploaded_by INTEGER REFERENCES users(id),
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI content updates log (for admin control)
CREATE TABLE IF NOT EXISTS ai_content_updates (
    id SERIAL PRIMARY KEY,
    update_type VARCHAR(50) NOT NULL, -- 'questions', 'news', 'concepts'
    content_data JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by INTEGER REFERENCES users(id),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User streaks tracking
CREATE TABLE IF NOT EXISTS user_streaks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_activity_date DATE,
    streak_type VARCHAR(20) DEFAULT 'daily' CHECK (streak_type IN ('daily', 'weekly')),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Personalized AI recommendations
CREATE TABLE IF NOT EXISTS ai_recommendations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    recommendation_type VARCHAR(50) NOT NULL, -- 'question', 'topic', 'study_plan'
    content JSONB NOT NULL,
    priority INTEGER DEFAULT 1, -- 1=high, 2=medium, 3=low
    is_read BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_homework_assignments_institute ON homework_assignments(institute_id);
CREATE INDEX IF NOT EXISTS idx_homework_assignments_due_date ON homework_assignments(due_date);
CREATE INDEX IF NOT EXISTS idx_homework_submissions_user ON homework_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_institute_invitations_code ON institute_invitations(invitation_code);
CREATE INDEX IF NOT EXISTS idx_study_sessions_institute ON study_sessions(institute_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_scheduled ON study_sessions(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_pyq_metadata_year ON pyq_metadata(year, exam_name);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_user ON ai_recommendations(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_user_streaks_user ON user_streaks(user_id);

-- Add triggers for updated_at
CREATE TRIGGER update_homework_assignments_updated_at BEFORE UPDATE ON homework_assignments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_streaks_updated_at BEFORE UPDATE ON user_streaks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();