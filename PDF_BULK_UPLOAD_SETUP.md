# PDF Bulk Upload Feature - Setup Guide

## Overview

The PDF Bulk Upload feature allows institutes and super admins to upload multiple PDF files containing exam questions, which are then processed using AI to extract questions and answers automatically.

## Key Features

- **Role-based Access**: Only available for institutes and super admins
- **Feature Control**: Super admins can enable/disable this feature for specific institutes
- **S3 Integration**: Files are stored in AWS S3 with proper folder structure
- **AI Processing**: Automatic question extraction using AI services
- **Admin Approval**: Questions require admin approval before becoming available
- **Category Management**: Organized by exam categories and subcategories

## Folder Structure

- **Super Admin uploads**: `acemind/superadmin/`
- **Institute uploads**: `acemind/institute{id}/`

## Database Setup

1. **Run the schema setup**:
```bash
cd backend
node src/database/setup-pdf-bulk-upload.js
```

2. **Or manually execute the SQL**:
```sql
-- Execute the contents of src/database/pdf-bulk-upload-schema.sql
```

## Environment Variables

Add these to your `.env` file:

```env
# AWS S3 Configuration (already configured)
AWS_ACCESS_KEY_ID=AKIA2PPO3JNBUF32VEXE
AWS_SECRET_ACCESS_KEY=P9ZeO2CbVwvsVSKaz8gTnn0gGa6ExiMTVEXnQ06f
AWS_S3_BUCKET_NAME=acemindai
AWS_S3_REGION=us-east-1
```

## API Endpoints

### Category Management
- `GET /api/pdf-bulk-upload/categories` - Get all categories with subcategories
- `POST /api/pdf-bulk-upload/categories` - Add new category (requires feature access)
- `POST /api/pdf-bulk-upload/subcategories` - Add new subcategory (requires feature access)

### PDF Upload
- `POST /api/pdf-bulk-upload/upload` - Upload multiple PDFs (requires feature access)
- `GET /api/pdf-bulk-upload/upload/:uploadId/status` - Get upload processing status

### Admin Approval (Super Admin only)
- `GET /api/pdf-bulk-upload/pending` - Get pending uploads for approval
- `POST /api/pdf-bulk-upload/approve/:uploadId` - Approve/reject upload

### Test Management
- `GET /api/pdf-bulk-upload/questions` - Get approved questions by category
- `GET /api/pdf-bulk-upload/tests` - Get available tests from approved questions
- `POST /api/pdf-bulk-upload/tests/:uploadId/start` - Start test attempt
- `POST /api/pdf-bulk-upload/tests/:uploadId/submit` - Submit test answers
- `GET /api/pdf-bulk-upload/tests/:uploadId/solutions` - Get test solutions

### Super Admin Feature Control
- `POST /api/super-admin/feature-access` - Enable/disable feature for institutes
- `GET /api/super-admin/feature-access` - Get feature access status for all institutes

## Frontend Components

### For Institutes
```jsx
import PdfBulkUpload from './components/PdfBulkUpload';

// Use in institute dashboard
<PdfBulkUpload />
```

### For Super Admin
```jsx
import SuperAdminDashboard from './components/SuperAdminDashboard';

// Use in super admin panel
<SuperAdminDashboard />
```

## Usage Flow

### 1. Super Admin Setup
1. Access Super Admin Dashboard
2. Go to "Feature Access" tab
3. Enable "PDF Bulk Upload" for desired institutes

### 2. Institute Upload Process
1. Access PDF Bulk Upload page
2. Select or create category/subcategory
3. Upload multiple PDF files (max 10 at once)
4. Monitor processing status
5. Wait for admin approval

### 3. Admin Approval Process
1. Super admin reviews pending uploads
2. Approves or rejects based on quality
3. Approved questions become available to all institutes

### 4. Test Creation
1. Students can access approved questions by category
2. Take tests based on uploaded content
3. View solutions with AI-generated explanations

## Pre-configured Categories

The system comes with these exam categories:

- SSC Exams / SSC Exams Previous Year Paper
- Banking Exams / Banking Exams Previous Year Paper
- Civil Services Exam / Civil Services Exam Previous Year Paper
- Teaching Exams / Teaching Exams Previous Year Paper
- Railways Exams / Railways Exams Previous Year Paper
- Engineering Recruitment Exams / Engineering Recruitment Exams Previous Year Paper
- Defence Exams / Defence Exams Previous Year Paper
- State Govt. Exams / State Govt. Exams Previous Year Paper
- Police Exams / Police Exams Previous Year Paper
- Insurance Exams / Insurance Exams Previous Year Paper
- Nursing Exams / Nursing Exams Previous Year Paper
- Other Govt. Exams / Other Govt. Exams Previous Year Paper
- PG Entrance Exams / PG Entrance Exams Previous Year Paper
- Campus Placement / Campus Placement Previous Year Paper
- MBA Entrance Exam / MBA Entrance Exam Previous Year Paper
- CUET and UG Entrance / CUET and UG Entrance Previous Year Paper
- Accounting and Commerce / Accounting and Commerce Previous Year Paper
- Judiciary Exams / Judiciary Exams Previous Year Paper
- Regulatory Body Exams / Regulatory Body Exams Previous Year Paper

### Banking Exams Subcategories
- SBI Clerk, IBPS Clerk, IBPS PO, SBI PO
- RRB Officer Scale - I, RRB Office Assistant
- IBPS SO, RBI Grade B, Bank of India PO
- SBI CBO, IDBI Executive, SBI Apprentice
- And many more...

## AI Question Format

The AI extracts questions in this format:

```json
{
  "question": "Question text here",
  "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
  "answer": "A",
  "explanation": "Explanation of correct answer",
  "keyPoints": ["Key point 1", "Key point 2"]
}
```

## Security Features

- **Role-based access control**: Only authorized users can upload
- **Feature toggles**: Super admin controls institute access
- **File validation**: Only PDF files accepted
- **Size limits**: 50MB per file, 10 files max per upload
- **Admin approval**: All content reviewed before publication
- **S3 security**: Proper folder isolation by user role

## Monitoring

- Upload status tracking with real-time updates
- Processing status: pending → processing → completed/failed
- Question count tracking
- Admin approval workflow
- Error handling and logging

## Troubleshooting

### Common Issues

1. **Upload fails**: Check file format (PDF only) and size limits
2. **Processing stuck**: Check AI service availability and API keys
3. **Feature not available**: Ensure super admin has enabled it for the institute
4. **S3 errors**: Verify AWS credentials and bucket permissions

### Database Tables

- `pdf_categories` - Exam categories
- `pdf_subcategories` - Exam subcategories  
- `pdf_uploads` - Upload records with S3 keys
- `pdf_questions` - Extracted questions with approval status
- `feature_access` - Institute feature permissions

## Installation Steps

1. **Install dependencies**:
```bash
cd backend
npm install aws-sdk multer-s3
```

2. **Set up database**:
```bash
node src/database/setup-pdf-bulk-upload.js
```

3. **Configure AWS S3** (already done in .env)

4. **Add routes to server.js** (already added)

5. **Deploy frontend components**

6. **Enable feature for institutes via super admin dashboard**

## Testing

1. Create a test institute account
2. Enable PDF bulk upload feature for the institute
3. Upload sample PDF files
4. Verify AI processing and question extraction
5. Test admin approval workflow
6. Verify questions appear in test interface

The feature is now ready for production use with proper security, monitoring, and admin controls in place.