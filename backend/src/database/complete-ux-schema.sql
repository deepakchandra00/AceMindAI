-- Complete UX Structure Database Schema
-- Implements all entities mentioned in the comprehensive UX requirements

-- Enhanced Users table with additional fields
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS language VARCHAR(10) DEFAULT 'en';
ALTER TABLE users ADD COLUMN IF NOT EXISTS timezone VARCHAR(50) DEFAULT 'UTC';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_exams TEXT[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS study_streak INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Enhanced Institutes table
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS domain VARCHAR(100);
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS plan VARCHAR(50) DEFAULT 'basic';
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS seat_limit INTEGER DEFAULT 50;
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'pending';
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS business_documents JSONB DEFAULT '{}';

-- Daily Feed / Inshorts Cards
CREATE TABLE IF NOT EXISTS daily_cards (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL,
    category VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    image_url TEXT,
    lang VARCHAR(10) DEFAULT 'en',
    tags TEXT[] DEFAULT '{}',
    related_questions INTEGER[] DEFAULT '{}',
    quiz_question JSONB, -- {question_text, options, correct_option, explanation}
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    created_by INTEGER REFERENCES users(id),
    publish_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Groups / Study Rooms
CREATE TABLE IF NOT EXISTS study_groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    scope VARCHAR(20) DEFAULT 'public' CHECK (scope IN ('public', 'institute', 'private')),
    institute_id INTEGER REFERENCES institutes(id),
    capacity INTEGER DEFAULT 50,
    tags TEXT[] DEFAULT '{}',
    visibility VARCHAR(20) DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'invite_only')),
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS group_members (
    id SERIAL PRIMARY KEY,
    group_id INTEGER REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(group_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_messages (
    id SERIAL PRIMARY KEY,
    group_id INTEGER REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    message_text TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'quiz')),
    attachments TEXT[] DEFAULT '{}',
    reply_to INTEGER REFERENCES group_messages(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Library / Documents
CREATE TABLE IF NOT EXISTS documents (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    file_key TEXT NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size INTEGER,
    source_type VARCHAR(50) DEFAULT 'manual' CHECK (source_type IN ('coaching', 'government', 'manual', 'user_upload')),
    exam_id INTEGER REFERENCES exams(id),
    subject_id INTEGER REFERENCES subjects(id),
    topic_id INTEGER REFERENCES topics(id),
    parsed_text TEXT,
    chunk_count INTEGER DEFAULT 0,
    parsing_status VARCHAR(20) DEFAULT 'pending' CHECK (parsing_status IN ('pending', 'processing', 'completed', 'failed')),
    uploaded_by INTEGER REFERENCES users(id),
    institute_id INTEGER REFERENCES institutes(id),
    visibility VARCHAR(20) DEFAULT 'public' CHECK (visibility IN ('public', 'institute', 'private')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_chunks (
    id SERIAL PRIMARY KEY,
    document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
    chunk_text TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    page_number INTEGER,
    embedding vector(1536), -- OpenAI embedding dimension
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI Tutor / Ask-AI
CREATE TABLE IF NOT EXISTS ai_conversations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    conversation_type VARCHAR(50) DEFAULT 'general' CHECK (conversation_type IN ('general', 'interview_prep', 'doubt_solving')),
    title VARCHAR(255),
    messages JSONB DEFAULT '[]',
    context_scope VARCHAR(50) DEFAULT 'global' CHECK (context_scope IN ('global', 'question_bank', 'institute_docs')),
    total_tokens INTEGER DEFAULT 0,
    cost_usd DECIMAL(10,4) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Mistake Book & SRS (Enhanced)
CREATE TABLE IF NOT EXISTS mistake_book (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    mistake_count INTEGER DEFAULT 1,
    last_mistake_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    mastery_level INTEGER DEFAULT 0 CHECK (mastery_level IN (0, 1, 2, 3)), -- 0=new, 1=learning, 2=review, 3=mastered
    next_review_date DATE,
    srs_interval_days INTEGER DEFAULT 1,
    ease_factor DECIMAL(3,2) DEFAULT 2.5,
    ai_explanation TEXT,
    user_notes TEXT,
    resolved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, question_id)
);

-- Leaderboards & Gamification
CREATE TABLE IF NOT EXISTS badges (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon_url TEXT,
    criteria JSONB NOT NULL, -- {type: 'streak', value: 7, exam: 'UPSC'}
    badge_type VARCHAR(50) DEFAULT 'achievement' CHECK (badge_type IN ('achievement', 'milestone', 'special')),
    rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_badges (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    badge_id INTEGER REFERENCES badges(id) ON DELETE CASCADE,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS leaderboard_entries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    scope VARCHAR(50) NOT NULL, -- 'global', 'exam', 'institute', 'test'
    scope_id INTEGER, -- exam_id, institute_id, test_id
    metric_type VARCHAR(50) NOT NULL, -- 'score', 'streak', 'tests_completed'
    metric_value INTEGER NOT NULL,
    rank_position INTEGER,
    period VARCHAR(20) DEFAULT 'all_time' CHECK (period IN ('daily', 'weekly', 'monthly', 'all_time')),
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, scope, scope_id, metric_type, period)
);

-- Payments & Subscriptions
CREATE TABLE IF NOT EXISTS subscription_plans (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    plan_type VARCHAR(50) NOT NULL, -- 'student', 'institute_basic', 'institute_pro'
    price_monthly DECIMAL(10,2),
    price_yearly DECIMAL(10,2),
    features JSONB NOT NULL,
    seat_limit INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    plan_id INTEGER REFERENCES subscription_plans(id),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'suspended')),
    current_period_start DATE NOT NULL,
    current_period_end DATE NOT NULL,
    auto_renew BOOLEAN DEFAULT TRUE,
    payment_method VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payment_transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    institute_id INTEGER REFERENCES institutes(id),
    subscription_id INTEGER REFERENCES user_subscriptions(id),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    payment_gateway VARCHAR(50) DEFAULT 'razorpay',
    gateway_transaction_id VARCHAR(255),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_method VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Proctoring & Anti-cheat
CREATE TABLE IF NOT EXISTS proctoring_sessions (
    id SERIAL PRIMARY KEY,
    test_attempt_id INTEGER REFERENCES test_attempts(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    webcam_enabled BOOLEAN DEFAULT FALSE,
    screen_recording_enabled BOOLEAN DEFAULT FALSE,
    browser_lockdown BOOLEAN DEFAULT FALSE,
    suspicious_activities JSONB DEFAULT '[]',
    integrity_score INTEGER DEFAULT 100,
    session_recordings TEXT[] DEFAULT '{}',
    proctor_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Analytics & Reports
CREATE TABLE IF NOT EXISTS analytics_events (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    institute_id INTEGER REFERENCES institutes(id),
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB DEFAULT '{}',
    session_id VARCHAR(255),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    category VARCHAR(50) DEFAULT 'general' CHECK (category IN ('general', 'test', 'achievement', 'reminder', 'announcement')),
    action_url TEXT,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Settings & Preferences
CREATE TABLE IF NOT EXISTS user_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    email_notifications BOOLEAN DEFAULT TRUE,
    push_notifications BOOLEAN DEFAULT TRUE,
    sms_notifications BOOLEAN DEFAULT FALSE,
    study_reminders BOOLEAN DEFAULT TRUE,
    test_reminders BOOLEAN DEFAULT TRUE,
    achievement_notifications BOOLEAN DEFAULT TRUE,
    theme VARCHAR(20) DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'auto')),
    font_size VARCHAR(20) DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
    accessibility_mode BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Enhanced Tests table
ALTER TABLE tests ADD COLUMN IF NOT EXISTS visibility VARCHAR(20) DEFAULT 'public' CHECK (visibility IN ('public', 'institute', 'private'));
ALTER TABLE tests ADD COLUMN IF NOT EXISTS pattern JSONB DEFAULT '{}';
ALTER TABLE tests ADD COLUMN IF NOT EXISTS randomized BOOLEAN DEFAULT FALSE;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS proctoring_enabled BOOLEAN DEFAULT FALSE;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS anti_cheat_settings JSONB DEFAULT '{}';
ALTER TABLE tests ADD COLUMN IF NOT EXISTS start_window JSONB; -- {open_time, close_time}

-- Enhanced Questions table
ALTER TABLE questions ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS lang VARCHAR(10) DEFAULT 'en';
ALTER TABLE questions ADD COLUMN IF NOT EXISTS attachments TEXT[] DEFAULT '{}';
ALTER TABLE questions ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected'));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_cards_date_status ON daily_cards(date, status);
CREATE INDEX IF NOT EXISTS idx_group_messages_group_created ON group_messages(group_id, created_at);
CREATE INDEX IF NOT EXISTS idx_documents_exam_subject ON documents(exam_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding ON document_chunks USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_mistake_book_user_review ON mistake_book(user_id, next_review_date);
CREATE INDEX IF NOT EXISTS idx_leaderboard_scope_rank ON leaderboard_entries(scope, scope_id, rank_position);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, read_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type_date ON analytics_events(event_type, created_at);

-- Insert default subscription plans
INSERT INTO subscription_plans (name, plan_type, price_monthly, price_yearly, features, seat_limit) VALUES
('Free Student', 'student', 0, 0, '{"tests_per_month": 10, "ai_questions": 50, "basic_analytics": true}', 1),
('Pro Student', 'student', 299, 2999, '{"tests_per_month": -1, "ai_questions": -1, "advanced_analytics": true, "mistake_book": true, "srs": true}', 1),
('Institute Basic', 'institute_basic', 999, 9999, '{"students": 100, "custom_tests": true, "basic_analytics": true, "group_tests": true}', 100),
('Institute Pro', 'institute_pro', 2999, 29999, '{"students": 500, "custom_tests": true, "advanced_analytics": true, "group_tests": true, "proctoring": true, "white_label": true}', 500);

-- Insert default badges
INSERT INTO badges (name, description, icon_url, criteria, badge_type, rarity) VALUES
('First Steps', 'Complete your first test', '/icons/badges/first-steps.svg', '{"type": "tests_completed", "value": 1}', 'achievement', 'common'),
('Week Warrior', 'Maintain a 7-day study streak', '/icons/badges/week-warrior.svg', '{"type": "streak", "value": 7}', 'achievement', 'rare'),
('Perfect Score', 'Score 100% in any test', '/icons/badges/perfect-score.svg', '{"type": "perfect_score", "value": 1}', 'achievement', 'epic'),
('Top 10', 'Reach top 10 in any leaderboard', '/icons/badges/top-10.svg', '{"type": "leaderboard_rank", "value": 10}', 'milestone', 'legendary');