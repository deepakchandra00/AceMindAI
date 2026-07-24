-- Create missing base tables first

-- Create exams table if not exists
CREATE TABLE IF NOT EXISTS exams (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create subjects table if not exists  
CREATE TABLE IF NOT EXISTS subjects (
    id SERIAL PRIMARY KEY,
    exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create topics table if not exists
CREATE TABLE IF NOT EXISTS topics (
    id SERIAL PRIMARY KEY,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Now create documents table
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

-- Create document_chunks table
CREATE TABLE IF NOT EXISTS document_chunks (
    id SERIAL PRIMARY KEY,
    document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
    chunk_text TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    page_number INTEGER,
    embedding vector(1536),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO exams (name, slug, description) VALUES 
('UPSC Civil Services', 'upsc', 'Union Public Service Commission Civil Services Examination'),
('SSC Combined Graduate Level', 'ssc-cgl', 'Staff Selection Commission Combined Graduate Level Examination'),
('Banking Exams', 'banking', 'Various Banking Sector Examinations')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO subjects (exam_id, name, slug) VALUES 
(1, 'History', 'history'),
(1, 'Geography', 'geography'),
(1, 'Polity', 'polity'),
(1, 'Economics', 'economics'),
(2, 'Mathematics', 'mathematics'),
(2, 'English', 'english'),
(3, 'Banking Awareness', 'banking-awareness')
ON CONFLICT DO NOTHING;

-- Create missing indexes
CREATE INDEX IF NOT EXISTS idx_documents_exam_subject ON documents(exam_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_document ON document_chunks(document_id);

-- Fix user_bookmarks table
CREATE TABLE IF NOT EXISTS user_bookmarks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    content_type VARCHAR(50) NOT NULL,
    content_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, content_type, content_id)
);

CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_type ON user_bookmarks(user_id, content_type);