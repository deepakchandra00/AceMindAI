# AceMind AI - AI-Powered Education Platform

A comprehensive, production-ready AI education platform for competitive exam preparation with multi-role access (Admin, Institute, Student).

## 🚀 Features

### Core Features
- **AI-Powered Question Generation**: Dynamic question creation using OpenRouter & Groq APIs
- **Multi-Role Access Control**: Admin, Institute, and Student roles with appropriate permissions
- **Real-time Live Quizzes**: WebSocket-powered group tests with leaderboards
- **Semantic Search**: pgvector-powered question search and recommendations
- **Performance Analytics**: Detailed progress tracking and AI-driven insights
- **Daily Content**: Auto-generated news summaries and concept shorts
- **Mobile-First Design**: Responsive UI built with Next.js and Tailwind CSS

### User Types
1. **Direct Users**: Full platform access with all features
2. **Institute Users**: Access to institute-specific data + main app features
3. **Role-based Permissions**: Granular access control for different user types

## 🏗️ Architecture

### Tech Stack
- **Backend**: Node.js + Express
- **Database**: PostgreSQL + pgvector (Neon.tech)
- **Frontend**: Next.js + Tailwind CSS
- **AI Services**: OpenRouter + Groq APIs
- **Real-time**: Socket.IO for live features
- **State Management**: Zustand
- **Deployment**: Docker + AWS

### Database Schema
- Multi-tenant architecture with institute isolation
- Vector embeddings for semantic search
- Comprehensive user progress tracking
- Gamification and achievement system

## 📦 Installation

### Prerequisites
- Node.js 18+
- PostgreSQL with pgvector extension
- Redis (for caching and sessions)
- Docker & Docker Compose (for production deployment)

### Quick Start (Development)

1. **Clone the repository**
```bash
git clone <repository-url>
cd AceMindAi2
```

2. **Install dependencies**
```bash
npm install
cd backend && npm install
cd ../frontend && npm install
```

3. **Set up environment variables**
```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your configuration
# Required variables:
DATABASE_URL="postgresql://neondb_owner:npg_9AnlW3XtBqFT@ep-soft-hill-advktenz-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
OPENROUTER_API_KEY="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"
GROQ_API_KEY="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"
JWT_SECRET="your-super-secret-jwt-key"
```

4. **Initialize database**
```bash
cd backend
npm run migrate
npm run seed
```

5. **Start development servers**
```bash
# From root directory
npm run dev
```

Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5001

### Production Deployment

1. **Using Docker Compose**
```bash
# Set up environment variables
cp .env.example .env
# Edit .env with production values

# Deploy with monitoring
./scripts/deploy.sh deploy
```

2. **Manual AWS Deployment**
```bash
# Build and push to ECR
docker build -t acemind-backend ./backend
docker build -t acemind-frontend ./frontend

# Deploy to ECS/EC2
# See deployment/aws-deploy.yml for CloudFormation template
```

## 🐳 Docker Deployment

### Development
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production
```bash
# Deploy with production configuration
docker-compose -f docker-compose.prod.yml up -d

# Or use the deployment script
./scripts/deploy.sh deploy

# Health check
./scripts/deploy.sh health

# Rollback if needed
./scripts/deploy.sh rollback
```

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Questions
- `GET /api/questions` - List questions with filters
- `POST /api/questions` - Create question
- `POST /api/questions/generate` - AI question generation
- `POST /api/questions/search` - Semantic search

### Tests
- `GET /api/tests` - List tests
- `POST /api/tests` - Create test
- `POST /api/tests/:id/start` - Start test attempt
- `POST /api/tests/:id/submit` - Submit test

### Real-time Events (Socket.IO)
- `join-quiz` - Join live quiz room
- `start-quiz` - Start live quiz
- `submit-answer` - Submit answer in real-time
- `quiz-finished` - Quiz completion with results

## 🎯 User Roles & Permissions

### Admin
- Manage all institutes and users
- Access global analytics
- Control AI content updates
- Approve institute registrations

### Institute
- Manage institute students and teachers
- Create custom tests and content
- View institute-specific analytics
- Access main platform features

### Student
- Take tests and quizzes
- Access personalized AI recommendations
- Join study groups
- Track progress and achievements

## 🔧 Configuration

### Environment Variables

#### Backend
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=<neon-postgres-url>
OPENROUTER_API_KEY=<openrouter-key>
GROQ_API_KEY=<groq-key>
JWT_SECRET=<jwt-secret>
REDIS_URL=redis://localhost:6379
```

#### Frontend
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### Database Setup

The platform uses PostgreSQL with pgvector extension for semantic search:

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Example vector similarity search
SELECT question_text, 
       (1 - (embedding <=> $1::vector)) as similarity
FROM questions 
WHERE (1 - (embedding <=> $1::vector)) > 0.7
ORDER BY embedding <=> $1::vector
LIMIT 10;
```

## 🚀 Deployment

### AWS Deployment

1. **Set up AWS services**
   - EC2 instances for application servers
   - RDS PostgreSQL with pgvector
   - ElastiCache Redis
   - S3 for file storage
   - CloudFront for CDN

2. **Docker deployment**
```bash
# Build images
docker build -t acemind-backend ./backend
docker build -t acemind-frontend ./frontend

# Deploy to AWS ECR/ECS
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-east-1.amazonaws.com
docker tag acemind-backend:latest <account>.dkr.ecr.us-east-1.amazonaws.com/acemind-backend:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/acemind-backend:latest
```

### Scaling Considerations

- **Horizontal scaling**: Load balancer with multiple app instances
- **Database**: Read replicas for query optimization
- **Caching**: Redis for session management and frequent queries
- **CDN**: CloudFront for static assets and API caching
- **Monitoring**: CloudWatch for logs and metrics

## 🔍 Key Features Implementation

### AI Question Generation
```javascript
// Generate questions using Groq API
const questions = await aiService.generateQuestions(
  topic, 
  difficulty, 
  count, 
  examType
);

// Store with vector embeddings
const embedding = await aiService.generateEmbedding(questionText);
await db.query(
  'INSERT INTO questions (..., embedding) VALUES (..., $1)',
  [JSON.stringify(embedding)]
);
```

### Real-time Quizzes
```javascript
// Socket.IO implementation
socket.on('join-quiz', async (data) => {
  const { testId } = data;
  socket.join(`quiz-${testId}`);
  
  // Notify all participants
  io.to(`quiz-${testId}`).emit('participant-joined', {
    participant: user,
    totalParticipants: room.participants.size
  });
});
```

### Semantic Search
```javascript
// Vector similarity search
const results = await db.query(`
  SELECT *, (1 - (embedding <=> $1::vector)) as similarity
  FROM questions 
  WHERE (1 - (embedding <=> $1::vector)) > $2
  ORDER BY embedding <=> $1::vector
  LIMIT $3
`, [queryEmbedding, threshold, limit]);
```

## 📈 Performance Optimization

- **Database indexing**: Optimized queries with proper indexes
- **Vector search**: Efficient similarity search with pgvector
- **Caching**: Redis for frequently accessed data
- **Connection pooling**: PostgreSQL connection optimization
- **Code splitting**: Next.js automatic code splitting
- **Image optimization**: Next.js Image component

## 🔒 Security Features

- **JWT Authentication**: Secure token-based auth
- **Role-based Access Control**: Granular permissions
- **Rate Limiting**: API request throttling
- **Input Validation**: Joi schema validation
- **SQL Injection Prevention**: Parameterized queries
- **CORS Configuration**: Secure cross-origin requests

## 📱 Mobile Support

- **Progressive Web App**: PWA capabilities
- **Responsive Design**: Mobile-first approach
- **Touch Optimized**: Mobile-friendly interactions
- **Offline Support**: Basic offline functionality

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation wiki

---

**Built with ❤️ for the future of AI-powered education**