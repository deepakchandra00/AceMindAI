-- PDF Bulk Upload Feature Tables

-- Categories table for exam types
CREATE TABLE IF NOT EXISTS pdf_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subcategories table
CREATE TABLE IF NOT EXISTS pdf_subcategories (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES pdf_categories(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  paper_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(category_id, slug)
);

-- PDF uploads table
CREATE TABLE IF NOT EXISTS pdf_uploads (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  s3_key VARCHAR(500) NOT NULL,
  s3_bucket VARCHAR(255) NOT NULL,
  file_size BIGINT,
  mime_type VARCHAR(100),
  category_id INTEGER REFERENCES pdf_categories(id),
  subcategory_id INTEGER REFERENCES pdf_subcategories(id),
  uploaded_by VARCHAR(255) NOT NULL, -- user id
  institute_id VARCHAR(255), -- null for superadmin uploads
  processing_status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed, approved
  extraction_data JSONB,
  admin_approved BOOLEAN DEFAULT false,
  approved_by VARCHAR(255),
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Parsed questions from PDFs
CREATE TABLE IF NOT EXISTS pdf_questions (
  id SERIAL PRIMARY KEY,
  upload_id INTEGER REFERENCES pdf_uploads(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES pdf_categories(id),
  subcategory_id INTEGER REFERENCES pdf_subcategories(id),
  question_text TEXT NOT NULL,
  options JSONB NOT NULL, -- array of options
  correct_answer VARCHAR(10) NOT NULL,
  explanation TEXT,
  key_points JSONB, -- array of key learning points
  question_number INTEGER,
  is_approved BOOLEAN DEFAULT false,
  approved_by VARCHAR(255),
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Feature access control
CREATE TABLE IF NOT EXISTS feature_access (
  id SERIAL PRIMARY KEY,
  feature_name VARCHAR(100) NOT NULL,
  institute_id VARCHAR(255),
  is_enabled BOOLEAN DEFAULT true,
  enabled_by VARCHAR(255), -- superadmin user id
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(feature_name, institute_id)
);

-- Insert default categories
INSERT INTO pdf_categories (name, slug, description) VALUES
('SSC Exams', 'ssc-exams', 'Staff Selection Commission Exams'),
('Banking Exams', 'banking-exams', 'Banking Sector Recruitment Exams'),
('Civil Services Exam', 'civil-services-exam', 'UPSC Civil Services Examination'),
('Teaching Exams', 'teaching-exams', 'Teaching and Education Sector Exams'),
('Railways Exams', 'railways-exams', 'Railway Recruitment Board Exams'),
('Engineering Recruitment Exams', 'engineering-recruitment-exams', 'Engineering Sector Recruitment'),
('Defence Exams', 'defence-exams', 'Defence Forces Recruitment Exams'),
('State Govt. Exams', 'state-govt-exams', 'State Government Recruitment Exams'),
('Police Exams', 'police-exams', 'Police Force Recruitment Exams'),
('Insurance Exams', 'insurance-exams', 'Insurance Sector Exams'),
('Nursing Exams', 'nursing-exams', 'Nursing and Healthcare Exams'),
('Other Govt. Exams', 'other-govt-exams', 'Other Government Recruitment Exams'),
('PG Entrance Exams', 'pg-entrance-exams', 'Post Graduate Entrance Examinations'),
('Campus Placement', 'campus-placement', 'Campus Placement and Recruitment'),
('MBA Entrance Exam', 'mba-entrance-exam', 'MBA Entrance Examinations'),
('CUET and UG Entrance', 'cuet-ug-entrance', 'CUET and Under Graduate Entrance'),
('Accounting and Commerce', 'accounting-commerce', 'Accounting and Commerce Exams'),
('Judiciary Exams', 'judiciary-exams', 'Judicial Services Examinations'),
('Regulatory Body Exams', 'regulatory-body-exams', 'Regulatory Body Examinations')
ON CONFLICT (slug) DO NOTHING;

-- Insert banking exam subcategories
INSERT INTO pdf_subcategories (category_id, name, slug, paper_count) 
SELECT c.id, sub.name, sub.slug, sub.paper_count
FROM pdf_categories c,
(VALUES 
  ('SBI Clerk', 'sbi-clerk', 37),
  ('IBPS Clerk', 'ibps-clerk', 75),
  ('IBPS PO', 'ibps-po', 68),
  ('SBI PO', 'sbi-po', 61),
  ('RRB Officer Scale - I', 'rrb-officer-scale-i', 92),
  ('RRB Office Assistant', 'rrb-office-assistant', 66),
  ('IBPS SO', 'ibps-so', 5),
  ('RBI Grade B', 'rbi-grade-b', 28),
  ('Bank of India PO', 'bank-of-india-po', 1),
  ('SBI CBO', 'sbi-cbo', 1),
  ('IDBI Executive', 'idbi-executive', 19),
  ('SBI Apprentice', 'sbi-apprentice', 5),
  ('SIDBI Assistant Manager', 'sidbi-assistant-manager', 3),
  ('EPFO Assistant', 'epfo-assistant', 1),
  ('SEBI Grade A', 'sebi-grade-a', 3),
  ('EPFO SSA', 'epfo-ssa', 11),
  ('EPFO Stenographer', 'epfo-stenographer', 2),
  ('IDBI Assistant Manager', 'idbi-assistant-manager', 4)
) AS sub(name, slug, paper_count)
WHERE c.slug = 'banking-exams'
ON CONFLICT (category_id, slug) DO NOTHING;

-- Add Previous Year Paper variants for all categories
INSERT INTO pdf_categories (name, slug, description)
SELECT 
  name || ' Previous Year Paper',
  slug || '-previous-year-paper',
  description || ' - Previous Year Papers'
FROM pdf_categories
WHERE NOT EXISTS (
  SELECT 1 FROM pdf_categories pc2 
  WHERE pc2.slug = pdf_categories.slug || '-previous-year-paper'
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_pdf_uploads_status ON pdf_uploads(processing_status);
CREATE INDEX IF NOT EXISTS idx_pdf_uploads_category ON pdf_uploads(category_id, subcategory_id);
CREATE INDEX IF NOT EXISTS idx_pdf_uploads_institute ON pdf_uploads(institute_id);
CREATE INDEX IF NOT EXISTS idx_pdf_questions_category ON pdf_questions(category_id, subcategory_id);
CREATE INDEX IF NOT EXISTS idx_pdf_questions_approved ON pdf_questions(is_approved);
CREATE INDEX IF NOT EXISTS idx_feature_access_lookup ON feature_access(feature_name, institute_id);