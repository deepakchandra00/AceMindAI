-- Institute Management Module Schema Additions
-- Run after existing schema.sql

-- Enhanced institutes table (add missing columns)
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS subdomain VARCHAR(50) UNIQUE;
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS plan VARCHAR(20) DEFAULT 'basic' CHECK (plan IN ('basic', 'premium', 'enterprise'));
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended', 'cancelled'));
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS seats_purchased INTEGER DEFAULT 0;
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS seats_used INTEGER DEFAULT 0;
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS billing_email VARCHAR(255);
ALTER TABLE institutes ADD COLUMN IF NOT EXISTS branding JSONB DEFAULT '{}';

-- Batches table
CREATE TABLE batches (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    description TEXT,
    capacity INTEGER,
    start_date DATE,
    end_date DATE,
    tags TEXT[],
    auto_assign_rule JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(institute_id, code)
);

-- Institute members (enhanced user-institute relationship)
CREATE TABLE institute_members (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'teacher', 'student')),
    batch_id INTEGER REFERENCES batches(id) ON DELETE SET NULL,
    roll_number VARCHAR(50),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(institute_id, user_id)
);

-- Assignments table
CREATE TABLE assignments (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    problem_text TEXT NOT NULL,
    attachments JSONB DEFAULT '[]',
    due_date TIMESTAMP,
    max_score INTEGER DEFAULT 100,
    grading_rubric JSONB DEFAULT '{}',
    batch_ids INTEGER[] DEFAULT '{}',
    created_by INTEGER REFERENCES users(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Assignment submissions
CREATE TABLE assignment_submissions (
    id SERIAL PRIMARY KEY,
    assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    submission_text TEXT,
    attachments JSONB DEFAULT '[]',
    score INTEGER,
    feedback TEXT,
    graded_by INTEGER REFERENCES users(id),
    graded_at TIMESTAMP,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(assignment_id, user_id)
);

-- Announcements
CREATE TABLE announcements (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    scope VARCHAR(20) DEFAULT 'all' CHECK (scope IN ('all', 'batch')),
    batch_ids INTEGER[] DEFAULT '{}',
    scheduled_at TIMESTAMP,
    sent_at TIMESTAMP,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Library/Materials
CREATE TABLE library_materials (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    file_url TEXT NOT NULL,
    file_type VARCHAR(50),
    file_size INTEGER,
    subject VARCHAR(100),
    topic VARCHAR(100),
    batch_ids INTEGER[] DEFAULT '{}',
    uploaded_by INTEGER REFERENCES users(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Invoices and billing
CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
    seats_purchased INTEGER,
    razorpay_order_id VARCHAR(255),
    razorpay_payment_id VARCHAR(255),
    payment_method VARCHAR(50),
    paid_at TIMESTAMP,
    due_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Student import staging (for CSV imports)
CREATE TABLE student_import_batches (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    filename VARCHAR(255),
    total_rows INTEGER,
    processed_rows INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'failed')),
    errors JSONB DEFAULT '[]',
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Attendance tracking
CREATE TABLE attendance (
    id SERIAL PRIMARY KEY,
    institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    test_id INTEGER REFERENCES tests(id) ON DELETE CASCADE,
    batch_id INTEGER REFERENCES batches(id) ON DELETE SET NULL,
    attendance_type VARCHAR(20) NOT NULL CHECK (attendance_type IN ('test', 'class', 'event')),
    status VARCHAR(20) DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late')),
    marked_by INTEGER REFERENCES users(id),
    marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Enhanced tests table for institute features
ALTER TABLE tests ADD COLUMN IF NOT EXISTS batch_ids INTEGER[] DEFAULT '{}';
ALTER TABLE tests ADD COLUMN IF NOT EXISTS visibility VARCHAR(20) DEFAULT 'public' CHECK (visibility IN ('public', 'institute', 'batch'));
ALTER TABLE tests ADD COLUMN IF NOT EXISTS proctoring_settings JSONB DEFAULT '{}';

-- Indexes for performance
CREATE INDEX idx_batches_institute ON batches(institute_id);
CREATE INDEX idx_institute_members_institute ON institute_members(institute_id);
CREATE INDEX idx_institute_members_user ON institute_members(user_id);
CREATE INDEX idx_institute_members_batch ON institute_members(batch_id);
CREATE INDEX idx_assignments_institute ON assignments(institute_id);
CREATE INDEX idx_assignment_submissions_assignment ON assignment_submissions(assignment_id);
CREATE INDEX idx_assignment_submissions_user ON assignment_submissions(user_id);
CREATE INDEX idx_announcements_institute ON announcements(institute_id);
CREATE INDEX idx_library_materials_institute ON library_materials(institute_id);
CREATE INDEX idx_invoices_institute ON invoices(institute_id);
CREATE INDEX idx_attendance_institute ON attendance(institute_id);
CREATE INDEX idx_attendance_user ON attendance(user_id);
CREATE INDEX idx_institutes_subdomain ON institutes(subdomain);
CREATE INDEX idx_institutes_status ON institutes(status);

-- Update triggers
CREATE TRIGGER update_batches_updated_at BEFORE UPDATE ON batches FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON assignments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seat management function
CREATE OR REPLACE FUNCTION update_institute_seats()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE institutes 
        SET seats_used = seats_used + 1 
        WHERE id = NEW.institute_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE institutes 
        SET seats_used = seats_used - 1 
        WHERE id = OLD.institute_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update seat count
CREATE TRIGGER trigger_update_institute_seats
    AFTER INSERT OR DELETE ON institute_members
    FOR EACH ROW EXECUTE FUNCTION update_institute_seats();