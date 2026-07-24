-- PDF Test Feature Schema
-- Categories and subcategories for exam papers

CREATE TABLE IF NOT EXISTS exam_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    parent_id INTEGER REFERENCES exam_categories(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exam_subcategories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    category_id INTEGER REFERENCES exam_categories(id) ON DELETE CASCADE,
    paper_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(category_id, slug)
);

CREATE TABLE IF NOT EXISTS pdf_uploads (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    category_id INTEGER REFERENCES exam_categories(id),
    subcategory_id INTEGER REFERENCES exam_subcategories(id),
    uploaded_by INTEGER,
    processing_status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed
    extraction_data JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pdf_tests (
    id SERIAL PRIMARY KEY,
    pdf_upload_id INTEGER REFERENCES pdf_uploads(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    total_questions INTEGER DEFAULT 0,
    duration_minutes INTEGER DEFAULT 60,
    category_id INTEGER REFERENCES exam_categories(id),
    subcategory_id INTEGER REFERENCES exam_subcategories(id),
    created_by INTEGER,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pdf_test_questions (
    id SERIAL PRIMARY KEY,
    test_id INTEGER REFERENCES pdf_tests(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    options JSONB NOT NULL, -- Array of options
    correct_answer VARCHAR(10) NOT NULL,
    explanation TEXT,
    solution_points JSONB, -- Key points for solution
    question_number INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pdf_test_attempts (
    id SERIAL PRIMARY KEY,
    test_id INTEGER REFERENCES pdf_tests(id) ON DELETE CASCADE,
    user_id INTEGER,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    time_taken INTEGER, -- in seconds
    score DECIMAL(5,2),
    total_questions INTEGER,
    correct_answers INTEGER,
    answers JSONB, -- User's answers
    is_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default categories
INSERT INTO exam_categories (name, slug, description) VALUES
('SSC Exams', 'ssc-exams', 'Staff Selection Commission Exams'),
('Banking Exams', 'banking-exams', 'Banking Sector Recruitment Exams'),
('Civil Services Exam', 'civil-services-exam', 'UPSC Civil Services Examination'),
('Teaching Exams', 'teaching-exams', 'Teaching and Education Sector Exams'),
('Railways Exams', 'railways-exams', 'Railway Recruitment Board Exams'),
('Engineering Recruitment Exams', 'engineering-recruitment-exams', 'Engineering Sector Recruitment'),
('Defence Exams', 'defence-exams', 'Defence Forces Recruitment Exams'),
('State Govt. Exams', 'state-govt-exams', 'State Government Recruitment Exams'),
('Police Exams', 'police-exams', 'Police Force Recruitment Exams'),
('Insurance Exams', 'insurance-exams', 'Insurance Sector Recruitment'),
('Nursing Exams', 'nursing-exams', 'Nursing and Healthcare Exams'),
('Other Govt. Exams', 'other-govt-exams', 'Other Government Recruitment Exams'),
('PG Entrance Exams', 'pg-entrance-exams', 'Post Graduate Entrance Examinations'),
('Campus Placement', 'campus-placement', 'Campus Placement Preparation'),
('MBA Entrance Exam', 'mba-entrance-exam', 'MBA Entrance Examinations'),
('CUET and UG Entrance', 'cuet-ug-entrance', 'CUET and Undergraduate Entrance'),
('Accounting and Commerce', 'accounting-commerce', 'Accounting and Commerce Exams'),
('Judiciary Exams', 'judiciary-exams', 'Judicial Services Examinations'),
('Regulatory Body Exams', 'regulatory-body-exams', 'Regulatory Body Examinations')
ON CONFLICT (slug) DO NOTHING;

-- Insert SSC subcategories
INSERT INTO exam_subcategories (name, slug, category_id, paper_count) VALUES
('SSC CGL', 'ssc-cgl', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 431),
('SSC GD Constable', 'ssc-gd-constable', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 331),
('SSC CHSL', 'ssc-chsl', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 723),
('SSC MTS', 'ssc-mts', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 482),
('IB Security Assistant', 'ib-security-assistant', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 22),
('Delhi Police Constable', 'delhi-police-constable', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 100),
('IB ACIO', 'ib-acio', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 39),
('Delhi Police Head Constable', 'delhi-police-head-constable', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 27),
('SSC CPO', 'ssc-cpo', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 143),
('SSC Selection Post', 'ssc-selection-post', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 112),
('SSC Stenographer', 'ssc-stenographer', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 57),
('Delhi Police MTS', 'delhi-police-mts', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 4),
('SSC Head Constable AWO TPO', 'ssc-head-constable-awo-tpo', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 7),
('Delhi Police Driver', 'delhi-police-driver', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 4),
('SSC JE CE', 'ssc-je-ce', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 74),
('SSC JE EE', 'ssc-je-ee', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 48),
('SSC JE ME', 'ssc-je-me', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 73),
('SSC JHT', 'ssc-jht', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 12),
('Delhi Forest Guard', 'delhi-forest-guard', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 9),
('SSC Scientific Assistant', 'ssc-scientific-assistant', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 29),
('CSIR ASO', 'csir-aso', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 18),
('Supreme Court Junior Court Assistant', 'supreme-court-junior-court-assistant', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 6),
('RSMSSB JE', 'rsmssb-je', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 49),
('NBE', 'nbe', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 2),
('NTA Delhi University NonTeaching', 'nta-delhi-university-nonteaching', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 2),
('SSC JE', 'ssc-je', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 103),
('SSC Havaldar', 'ssc-havaldar', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 346),
('Supreme Court Law Clerk', 'supreme-court-law-clerk', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 4),
('NTA ARPIT', 'nta-arpit', (SELECT id FROM exam_categories WHERE slug = 'ssc-exams'), 48)
ON CONFLICT (category_id, slug) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_pdf_uploads_category ON pdf_uploads(category_id);
CREATE INDEX IF NOT EXISTS idx_pdf_uploads_subcategory ON pdf_uploads(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_pdf_uploads_status ON pdf_uploads(processing_status);
CREATE INDEX IF NOT EXISTS idx_pdf_tests_category ON pdf_tests(category_id);
CREATE INDEX IF NOT EXISTS idx_pdf_test_attempts_user ON pdf_test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_pdf_test_attempts_test ON pdf_test_attempts(test_id);