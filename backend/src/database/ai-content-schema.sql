-- AI Content Generation & Curation Module Schema

-- Documents table for PDF storage and metadata
CREATE TABLE IF NOT EXISTS documents (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    file_key VARCHAR(255) NOT NULL, -- S3 key
    original_filename VARCHAR(255) NOT NULL,
    file_size INTEGER,
    mime_type VARCHAR(100),
    sha256 VARCHAR(64) UNIQUE,
    uploaded_by INTEGER REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'parsing', 'parsed', 'failed')),
    parsed_at TIMESTAMP,
    metadata JSONB DEFAULT '{}', -- exam, year, subject detected
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Document chunks for semantic search and AI generation
CREATE TABLE IF NOT EXISTS document_chunks (
    id SERIAL PRIMARY KEY,
    document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_no INTEGER NOT NULL,
    page_no INTEGER,
    text TEXT NOT NULL,
    embedding vector(1536),
    metadata JSONB DEFAULT '{}', -- topic, difficulty, exam_type
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(document_id, chunk_no)
);

-- AI-generated questions before curation
CREATE TABLE IF NOT EXISTS suggested_questions (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    generated_by INTEGER REFERENCES users(id),
    question_text TEXT NOT NULL,
    question_type VARCHAR(20) DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'subjective', 'coding', 'true_false')),
    options JSONB, -- For MCQ: ["option1", "option2", ...]
    correct_option_idx INTEGER,
    correct_answer TEXT, -- For subjective
    explanation TEXT,
    solution_steps JSONB DEFAULT '[]',
    confidence DECIMAL(3,2), -- 0.00 to 1.00
    difficulty VARCHAR(10) CHECK (difficulty IN ('easy', 'medium', 'hard')),
    tags TEXT[] DEFAULT '{}',
    model_meta JSONB DEFAULT '{}', -- model, prompt_hash, tokens_used
    source_chunk_ids INTEGER[] DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'rejected', 'approved', 'published')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI generation jobs tracking
CREATE TABLE IF NOT EXISTS ai_generation_jobs (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER REFERENCES institutes(id) ON DELETE CASCADE,
    created_by INTEGER REFERENCES users(id),
    job_type VARCHAR(20) DEFAULT 'questions' CHECK (job_type IN ('questions', 'embeddings', 'parse')),
    status VARCHAR(20) DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    parameters JSONB NOT NULL, -- sources, count, difficulty_mix, etc.
    results_count INTEGER DEFAULT 0,
    error_message TEXT,
    cost_tokens INTEGER DEFAULT 0,
    cost_usd DECIMAL(10,4) DEFAULT 0,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced tests table for versioning
ALTER TABLE tests ADD COLUMN IF NOT EXISTS version_no INTEGER DEFAULT 1;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS parent_test_id INTEGER REFERENCES tests(id);
ALTER TABLE tests ADD COLUMN IF NOT EXISTS approved_by INTEGER REFERENCES users(id);
ALTER TABLE tests ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMP;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS visibility VARCHAR(20) DEFAULT 'institute' CHECK (visibility IN ('public', 'institute', 'batch'));

-- Test versions for audit trail
CREATE TABLE IF NOT EXISTS test_versions (
    id SERIAL PRIMARY KEY,
    test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    version_no INTEGER NOT NULL,
    created_by INTEGER REFERENCES users(id),
    changes_summary TEXT,
    diff_json JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(test_id, version_no)
);

-- Enhanced test_questions for AI metadata
ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS suggested_question_id INTEGER REFERENCES suggested_questions(id);
ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1;
ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS marks INTEGER DEFAULT 1;
ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS time_limit_seconds INTEGER;

-- AI quotas per institute
CREATE TABLE IF NOT EXISTS ai_quotas (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    quota_type VARCHAR(20) NOT NULL CHECK (quota_type IN ('tokens', 'questions', 'embeddings')),
    monthly_limit INTEGER NOT NULL,
    current_usage INTEGER DEFAULT 0,
    reset_date DATE DEFAULT (CURRENT_DATE + INTERVAL '1 month'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(institute_id, quota_type)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_documents_institute ON documents(institute_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_document_chunks_document ON document_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding ON document_chunks USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_suggested_questions_institute ON suggested_questions(institute_id);
CREATE INDEX IF NOT EXISTS idx_suggested_questions_status ON suggested_questions(status);
CREATE INDEX IF NOT EXISTS idx_suggested_questions_generated_by ON suggested_questions(generated_by);
CREATE INDEX IF NOT EXISTS idx_ai_generation_jobs_institute ON ai_generation_jobs(institute_id);
CREATE INDEX IF NOT EXISTS idx_ai_generation_jobs_status ON ai_generation_jobs(status);
CREATE INDEX IF NOT EXISTS idx_test_versions_test ON test_versions(test_id);
CREATE INDEX IF NOT EXISTS idx_ai_quotas_institute ON ai_quotas(institute_id);

-- Update triggers
CREATE TRIGGER update_suggested_questions_updated_at BEFORE UPDATE ON suggested_questions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();