# AceMind AI - Prisma Implementation Guide

## 🚀 Overview

This document outlines the comprehensive Prisma-based implementation of the AceMind AI platform, featuring advanced AI-powered educational tools for competitive exam preparation.

## 🏗️ Architecture Updates

### Database Layer
- **Prisma ORM**: Type-safe database access with auto-generated client
- **PostgreSQL**: Primary database with pgvector extension for semantic search
- **Comprehensive Schema**: 25+ models covering all educational aspects

### API Layer (v2)
- **New Endpoints**: `/api/v2/*` with Prisma integration
- **Role-based Access**: SUPER_ADMIN, ADMIN, INSTRUCTOR, COACH, USER
- **Type Safety**: Full TypeScript support with Prisma types

## 📊 Database Schema

### Core Models

#### User Management
```prisma
model User {
  id           String   @id @default(cuid())
  name         String?
  email        String?  @unique
  phone        String?  @unique
  passwordHash String?
  role         Role     @default(USER)
  // ... relationships
}

model UserProfile {
  id          String   @id @default(cuid())
  userId      String   @unique
  bio         String?
  city        String?
  state       String?
  education   String?
  preferences Json?
  // ... more fields
}
```

#### Educational Content
```prisma
model Exam {
  id          String       @id @default(cuid())
  name        String
  slug        String       @unique
  category    ExamCategory
  description String?
  syllabus    Json?
  // ... relationships
}

model Question {
  id            String       @id @default(cuid())
  title         String
  body          String?
  questionType  QuestionType @default(MCQ)
  difficulty    Difficulty?
  isAIgenerated Boolean      @default(false)
  explanation   String?
  // ... relationships
}
```

#### Assessment System
```prisma
model Quiz {
  id          String  @id @default(cuid())
  title       String
  description String?
  durationMin Int?
  shuffle     Boolean @default(true)
  isPremium   Boolean @default(false)
  // ... relationships
}

model QuizAttempt {
  id          String    @id @default(cuid())
  startedAt   DateTime  @default(now())
  completedAt DateTime?
  score       Float?
  rawResult   Json?
  // ... relationships
}
```

## 🎯 Key Features Implemented

### 1. 10-Year Past Question Bank
- **Historical Data**: Questions from 2014-2024 for major exams
- **Categorization**: By exam, year, session, difficulty
- **Search & Filter**: Advanced filtering by multiple criteria
- **Performance Tracking**: Individual question attempt history

### 2. AI-Powered Question Generation
- **Dynamic Creation**: Generate questions based on topics and difficulty
- **Exam Pattern Matching**: Questions follow actual exam patterns
- **Bulk Generation**: Create multiple questions in one request
- **Quality Control**: AI-generated explanations and solutions

### 3. Smart Quiz Builder
- **Personalized Selection**: AI analyzes user's weak areas
- **Adaptive Difficulty**: Adjusts based on performance history
- **Topic Balancing**: Ensures comprehensive coverage
- **Real-time Generation**: Creates quizzes on-demand

### 4. Comprehensive Admin Dashboard
- **User Management**: Create, edit, delete users with role management
- **Content Management**: Bulk import/export of questions
- **Analytics**: Detailed insights on user performance and content usage
- **System Settings**: Configurable platform parameters

### 5. Role-Based Access Control
- **SUPER_ADMIN**: Full system access, user management
- **ADMIN**: Content management, analytics
- **INSTRUCTOR**: Create content, manage students
- **COACH**: Limited content creation, student guidance
- **USER**: Access learning content, take tests

## 🛠️ Setup Instructions

### Prerequisites
```bash
# Required software
- Node.js 18+
- PostgreSQL 14+ with pgvector extension
- npm or yarn package manager
```

### Installation Steps

1. **Clone and Install Dependencies**
```bash
git clone <repository-url>
cd AceMindAi2
npm install
cd backend && npm install
cd ../frontend && npm install
```

2. **Environment Configuration**
```bash
# Copy environment file
cp .env.example .env

# Update .env with your configuration
DATABASE_URL="postgresql://user:password@localhost:5432/acemind"
JWT_SECRET="your-super-secret-jwt-key"
OPENROUTER_API_KEY="your-openrouter-api-key"
GROQ_API_KEY="your-groq-api-key"
```

3. **Database Setup**
```bash
# Run the automated setup
node setup-prisma.js

# Or manual setup
cd backend
npx prisma generate
npx prisma db push
node ../prisma/seed.js
```

4. **Start Development Servers**
```bash
# Backend (from backend directory)
npm run dev

# Frontend (from frontend directory)
npm run dev
```

## 📡 API Endpoints

### Authentication (`/api/v2/auth`)
- `POST /register` - User registration
- `POST /login` - User login
- `GET /me` - Get current user profile
- `PUT /profile` - Update user profile

### Questions (`/api/v2/questions`)
- `GET /` - List questions with filters
- `GET /past` - Get past exam questions
- `GET /:id` - Get question details
- `POST /` - Create new question (Admin/Instructor)
- `POST /generate` - AI generate questions (Admin/Instructor)
- `POST /:id/submit` - Submit answer to question

### Exams (`/api/v2/exams`)
- `GET /` - List all exams
- `GET /categories` - Get exam categories
- `GET /:id` - Get exam details
- `POST /` - Create exam (Admin only)
- `GET /:id/profile` - Get user's exam profile
- `PUT /:id/profile` - Update user's exam profile

### Quizzes (`/api/v2/quizzes`)
- `GET /` - List quizzes
- `POST /` - Create quiz (Instructor+)
- `POST /generate-smart` - Generate AI-powered quiz
- `POST /:id/start` - Start quiz attempt
- `POST /attempts/:id/submit` - Submit quiz
- `GET /attempts/:id/results` - Get quiz results

### Admin (`/api/v2/admin`)
- `GET /dashboard/stats` - Dashboard statistics
- `GET /users` - User management
- `POST /users` - Create user
- `GET /analytics` - System analytics
- `GET /settings` - System settings
- `POST /questions/bulk-import` - Bulk import questions

## 🎨 Frontend Components

### Admin Dashboard (`/components/admin/AdminDashboard.jsx`)
- **Overview Tab**: System statistics and charts
- **User Management**: CRUD operations for users
- **Content Management**: Question and exam management
- **Analytics**: Performance insights and reports
- **Settings**: System configuration

### Smart Quiz Builder (`/components/quiz/SmartQuizBuilder.jsx`)
- **AI Configuration**: Topic selection and difficulty settings
- **Personalization**: Weak area targeting options
- **Real-time Generation**: Instant quiz creation
- **Preview & Start**: Quiz overview before starting

### Question Bank (`/components/questions/QuestionBank.jsx`)
- **Advanced Filtering**: Multi-criteria search
- **Past Papers**: Historical question access
- **Interactive Solving**: In-place question attempts
- **Performance Tracking**: Answer history and analytics

## 🔧 Configuration Options

### System Settings (via Admin Panel)
```json
{
  "site_name": "AceMind AI",
  "max_questions_per_quiz": 100,
  "ai_generation_enabled": true,
  "default_quiz_duration": 60,
  "weak_area_threshold": 0.6,
  "min_attempts_for_analysis": 5
}
```

### User Preferences
```json
{
  "theme": "light|dark",
  "notifications": true,
  "language": "en|hi",
  "targetExam": "UPSC|SSC|JEE|NEET",
  "dailyGoal": 180,
  "preferredDifficulty": "MEDIUM"
}
```

## 📈 Performance Optimizations

### Database
- **Indexes**: Optimized queries with proper indexing
- **Pagination**: Efficient data loading with cursor-based pagination
- **Caching**: Redis integration for frequently accessed data
- **Connection Pooling**: Prisma connection optimization

### API
- **Rate Limiting**: Request throttling per user/IP
- **Response Compression**: Gzip compression for large responses
- **Error Handling**: Comprehensive error management
- **Validation**: Joi schema validation for all inputs

### Frontend
- **Code Splitting**: Lazy loading of components
- **State Management**: Efficient state updates
- **Caching**: Local storage for user preferences
- **Responsive Design**: Mobile-first approach

## 🔒 Security Features

### Authentication & Authorization
- **JWT Tokens**: Secure token-based authentication
- **Role-based Access**: Granular permission system
- **Password Hashing**: bcrypt with salt rounds
- **Session Management**: Secure session handling

### Data Protection
- **Input Sanitization**: XSS prevention
- **SQL Injection Prevention**: Parameterized queries via Prisma
- **CORS Configuration**: Secure cross-origin requests
- **Rate Limiting**: DDoS protection

## 🧪 Testing

### Unit Tests
```bash
# Run backend tests
cd backend && npm test

# Run frontend tests
cd frontend && npm test
```

### API Testing
```bash
# Test all endpoints
node backend/test-api.js

# Test specific functionality
node backend/test-auth.js
node backend/test-questions.js
```

## 🚀 Deployment

### Production Setup
```bash
# Build applications
npm run build

# Deploy with Docker
docker-compose -f docker-compose.prod.yml up -d

# Or deploy to cloud
./scripts/deploy.sh production
```

### Environment Variables (Production)
```env
NODE_ENV=production
DATABASE_URL=<production-database-url>
JWT_SECRET=<strong-production-secret>
REDIS_URL=<redis-connection-string>
AWS_ACCESS_KEY_ID=<aws-key>
AWS_SECRET_ACCESS_KEY=<aws-secret>
```

## 📊 Monitoring & Analytics

### Built-in Analytics
- **User Engagement**: Login frequency, session duration
- **Content Performance**: Question difficulty analysis
- **Learning Progress**: Topic mastery tracking
- **System Health**: API response times, error rates

### External Integrations
- **Google Analytics**: User behavior tracking
- **Sentry**: Error monitoring and reporting
- **CloudWatch**: Infrastructure monitoring
- **New Relic**: Application performance monitoring

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Make changes and test thoroughly
4. Commit changes: `git commit -m 'Add amazing feature'`
5. Push to branch: `git push origin feature/amazing-feature`
6. Create Pull Request

### Code Standards
- **ESLint**: JavaScript/TypeScript linting
- **Prettier**: Code formatting
- **Husky**: Pre-commit hooks
- **Jest**: Unit testing framework

## 📞 Support

### Documentation
- **API Docs**: `/docs/api` (when server is running)
- **Component Docs**: `/docs/components`
- **Database Schema**: `/docs/schema`

### Getting Help
- **Issues**: Create GitHub issues for bugs
- **Discussions**: Use GitHub discussions for questions
- **Email**: support@acemind.ai
- **Discord**: Join our developer community

---

**Built with ❤️ for the future of AI-powered education in India**

## 🎯 Next Steps

1. **Mobile App**: React Native implementation
2. **Advanced AI**: GPT-4 integration for better question generation
3. **Live Classes**: Video streaming and interactive sessions
4. **Gamification**: Points, badges, and leaderboards
5. **Offline Mode**: Progressive Web App capabilities
6. **Multi-language**: Support for regional languages
7. **Voice Interface**: Speech-to-text for accessibility
8. **AR/VR**: Immersive learning experiences