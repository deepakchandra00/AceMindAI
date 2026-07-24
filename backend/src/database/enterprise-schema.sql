-- Enterprise-level schema with proper user types and data crawling

-- Enhanced user types and roles
ALTER TABLE users ADD COLUMN IF NOT EXISTS user_type VARCHAR(20) DEFAULT 'direct' CHECK (user_type IN ('direct', 'institute_student'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_type VARCHAR(20) DEFAULT 'free' CHECK (subscription_type IN ('free', 'pro', 'enterprise'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS access_level VARCHAR(20) DEFAULT 'basic' CHECK (access_level IN ('basic', 'premium', 'unlimited'));

-- Content sources for crawling
CREATE TABLE IF NOT EXISTS content_sources (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    base_url TEXT NOT NULL,
    source_type VARCHAR(50) NOT NULL CHECK (source_type IN ('rss', 'html', 'pdf', 'sitemap', 'api')),
    exam_category VARCHAR(100),
    active BOOLEAN DEFAULT TRUE,
    crawl_interval_hours INTEGER DEFAULT 24,
    last_crawl_at TIMESTAMP,
    parser_config JSONB DEFAULT '{}',
    rate_limit_delay INTEGER DEFAULT 2000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crawl runs and monitoring
CREATE TABLE IF NOT EXISTS crawl_runs (
    id SERIAL PRIMARY KEY,
    source_id INTEGER REFERENCES content_sources(id),
    status VARCHAR(20) DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed', 'cancelled')),
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    items_found INTEGER DEFAULT 0,
    items_processed INTEGER DEFAULT 0,
    items_failed INTEGER DEFAULT 0,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'
);

-- Raw crawled content
CREATE TABLE IF NOT EXISTS crawled_content (
    id SERIAL PRIMARY KEY,
    run_id INTEGER REFERENCES crawl_runs(id),
    source_id INTEGER REFERENCES content_sources(id),
    url TEXT NOT NULL,
    title TEXT,
    content_hash VARCHAR(64) UNIQUE,
    raw_content TEXT,
    content_type VARCHAR(100),
    published_at TIMESTAMP,
    crawled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processing_status VARCHAR(20) DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processed', 'failed', 'skipped'))
);

-- Processed and classified content
CREATE TABLE IF NOT EXISTS processed_content (
    id SERIAL PRIMARY KEY,
    crawled_content_id INTEGER REFERENCES crawled_content(id),
    exam_id INTEGER REFERENCES exams(id),
    subject_id INTEGER REFERENCES subjects(id),
    topic_id INTEGER REFERENCES topics(id),
    content_type VARCHAR(50) CHECK (content_type IN ('question', 'article', 'news', 'study_material')),
    processed_text TEXT,
    metadata JSONB DEFAULT '{}',
    quality_score DECIMAL(3,2),
    auto_approved BOOLEAN DEFAULT FALSE,
    manual_review_required BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced test system for enterprise
CREATE TABLE IF NOT EXISTS test_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    exam_id INTEGER REFERENCES exams(id),
    is_global BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced tests with better categorization
ALTER TABLE tests ADD COLUMN IF NOT EXISTS test_category_id INTEGER REFERENCES test_categories(id);
ALTER TABLE tests ADD COLUMN IF NOT EXISTS access_type VARCHAR(20) DEFAULT 'global' CHECK (access_type IN ('global', 'institute', 'premium', 'private'));
ALTER TABLE tests ADD COLUMN IF NOT EXISTS max_participants INTEGER;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS entry_fee DECIMAL(10,2) DEFAULT 0;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS prize_pool DECIMAL(10,2) DEFAULT 0;

-- Live test sessions for real-time features
CREATE TABLE IF NOT EXISTS live_test_sessions (
    id SERIAL PRIMARY KEY,
    test_id INTEGER REFERENCES tests(id),
    session_code VARCHAR(20) UNIQUE,
    status VARCHAR(20) DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'completed', 'cancelled')),
    started_at TIMESTAMP,
    ended_at TIMESTAMP,
    current_question INTEGER DEFAULT 1,
    total_participants INTEGER DEFAULT 0,
    leaderboard JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Real-time participant tracking
CREATE TABLE IF NOT EXISTS live_participants (
    id SERIAL PRIMARY KEY,
    session_id INTEGER REFERENCES live_test_sessions(id),
    user_id INTEGER REFERENCES users(id),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    current_score INTEGER DEFAULT 0,
    current_rank INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced learning materials
CREATE TABLE IF NOT EXISTS learning_materials (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    material_type VARCHAR(50) CHECK (material_type IN ('pdf', 'video', 'article', 'interactive', 'quiz')),
    exam_id INTEGER REFERENCES exams(id),
    subject_id INTEGER REFERENCES subjects(id),
    topic_id INTEGER REFERENCES topics(id),
    content_url TEXT,
    file_path TEXT,
    access_level VARCHAR(20) DEFAULT 'free' CHECK (access_level IN ('free', 'premium', 'institute')),
    institute_id INTEGER REFERENCES institutes(id),
    created_by INTEGER REFERENCES users(id),
    view_count INTEGER DEFAULT 0,
    rating DECIMAL(3,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Interview preparation system
CREATE TABLE IF NOT EXISTS interview_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    exam_id INTEGER REFERENCES exams(id),
    difficulty_level INTEGER DEFAULT 1 CHECK (difficulty_level BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS interview_questions (
    id SERIAL PRIMARY KEY,
    category_id INTEGER REFERENCES interview_categories(id),
    question_text TEXT NOT NULL,
    question_type VARCHAR(50) CHECK (question_type IN ('behavioral', 'technical', 'situational', 'case_study')),
    difficulty_level INTEGER DEFAULT 1 CHECK (difficulty_level BETWEEN 1 AND 5),
    sample_answer TEXT,
    evaluation_criteria JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI-powered content generation tracking
CREATE TABLE IF NOT EXISTS ai_generation_jobs (
    id SERIAL PRIMARY KEY,
    job_type VARCHAR(50) CHECK (job_type IN ('questions', 'explanations', 'summaries', 'cards')),
    input_data JSONB,
    output_data JSONB,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    tokens_used INTEGER,
    cost_usd DECIMAL(10,4),
    model_used VARCHAR(100),
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- Enhanced analytics and tracking
CREATE TABLE IF NOT EXISTS user_activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    activity_type VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    metadata JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Content moderation queue
CREATE TABLE IF NOT EXISTS content_moderation_queue (
    id SERIAL PRIMARY KEY,
    content_type VARCHAR(50) NOT NULL,
    content_id INTEGER NOT NULL,
    submitted_by INTEGER REFERENCES users(id),
    moderation_status VARCHAR(20) DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'needs_revision')),
    moderator_id INTEGER REFERENCES users(id),
    moderator_notes TEXT,
    auto_flagged_reasons TEXT[],
    priority INTEGER DEFAULT 1 CHECK (priority BETWEEN 1 AND 5),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP
);

-- System configuration and feature flags
CREATE TABLE IF NOT EXISTS system_config (
    id SERIAL PRIMARY KEY,
    config_key VARCHAR(255) UNIQUE NOT NULL,
    config_value JSONB,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default content sources
INSERT INTO content_sources (name, base_url, source_type, exam_category, crawl_interval_hours) VALUES
('UPSC Official', 'https://www.upsc.gov.in', 'html', 'UPSC', 24),
('PIB Press Releases', 'https://pib.gov.in/indexd.aspx', 'html', 'Current Affairs', 6),
('RBI Publications', 'https://www.rbi.org.in', 'html', 'Economics', 24),
('SSC Official', 'https://ssc.nic.in', 'html', 'SSC', 24)
ON CONFLICT DO NOTHING;

-- Insert default test categories
INSERT INTO test_categories (name, description, exam_id, is_global) VALUES
('Daily Practice', 'Daily practice tests for all subjects', 1, true),
('Mock Tests', 'Full-length mock examinations', 1, true),
('Live Competitions', 'Real-time competitive tests', 1, true),
('Institute Tests', 'Institute-specific assessments', 1, false)
ON CONFLICT DO NOTHING;

-- Insert default interview categories
INSERT INTO interview_categories (name, description, exam_id, difficulty_level) VALUES
('UPSC Interview', 'Civil Services Personality Test preparation', 1, 4),
('Banking Interview', 'Banking sector interview preparation', 3, 3),
('Technical Interview', 'Technical role interview preparation', 2, 3)
ON CONFLICT DO NOTHING;

-- Insert system configuration
INSERT INTO system_config (config_key, config_value, description) VALUES
('ai_generation_enabled', 'true', 'Enable AI content generation'),
('daily_crawl_enabled', 'true', 'Enable daily content crawling'),
('max_concurrent_crawls', '5', 'Maximum concurrent crawl jobs'),
('content_auto_approval_threshold', '0.8', 'Auto-approve content above this quality score'),
('live_test_max_participants', '1000', 'Maximum participants in live tests')
ON CONFLICT (config_key) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_crawled_content_hash ON crawled_content(content_hash);
CREATE INDEX IF NOT EXISTS idx_crawled_content_status ON crawled_content(processing_status);
CREATE INDEX IF NOT EXISTS idx_processed_content_type ON processed_content(content_type);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_time ON user_activity_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_live_participants_session ON live_participants(session_id, is_active);
CREATE INDEX IF NOT EXISTS idx_content_moderation_status ON content_moderation_queue(moderation_status, priority);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_status ON ai_generation_jobs(status, created_at);