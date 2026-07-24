const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Legacy routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const instituteRoutes = require('./routes/institutes');
const questionRoutes = require('./routes/questions');
const testRoutes = require('./routes/tests');
const groupTestRoutes = require('./routes/group-tests');
const homeworkRoutes = require('./routes/homework');
const quizParserRoutes = require('./routes/quiz-parser');
const contentRoutes = require('./routes/content');
const aiRoutes = require('./routes/ai');
const notificationRoutes = require('./routes/notifications');
const analyticsRoutes = require('./routes/analytics');
const uploadRoutes = require('./routes/upload');
const pdfTestRoutes = require('./routes/pdfTest');
const pdfBulkUploadRoutes = require('./routes/pdfBulkUpload');
const superAdminRoutes = require('./routes/superAdmin');

// New Prisma-based routes (disabled due to compatibility issues)
// const newAuthRoutes = require('./routes/authRoutes');
// const newQuestionRoutes = require('./routes/questionRoutes');
// const examRoutes = require('./routes/examRoutes');
// const quizRoutes = require('./routes/quizRoutes');
// const adminRoutes = require('./routes/adminRoutes');

const { errorHandler } = require('./middleware/errorHandler');
const { setupSocketHandlers } = require('./services/socketService');
const cronJobService = require('./utils/cronJobs');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? ['https://yourdomain.com'] 
      : ['http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST']
  }
});

// Security middleware
app.use(helmet());
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// CORS
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://yourdomain.com'] 
    : ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(require('./middleware/requestLogger'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API Routes
// New Prisma-based routes (v2) - disabled
// app.use('/api/v2/auth', newAuthRoutes);
// app.use('/api/v2/questions', newQuestionRoutes);
// app.use('/api/v2/exams', examRoutes);
// app.use('/api/v2/quizzes', quizRoutes);
// app.use('/api/v2/admin', adminRoutes);

// Legacy routes (v1)
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/institutes', require('./routes/institute'));
app.use('/api/questions', questionRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/group-tests', groupTestRoutes);
app.use('/api/homework', homeworkRoutes);
app.use('/api/quiz-parser', quizParserRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/daily-feed', require('./routes/daily-feed'));
app.use('/api/cards', require('./routes/daily-cards'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/library', require('./routes/library'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/study-calendar', require('./routes/study-calendar'));
app.use('/api/ai', require('./routes/ai-content'));
app.use('/api/enterprise-users', require('./routes/enterprise-users'));
app.use('/api/admin/users', require('./routes/admin-users'));
app.use('/api/crawling', require('./routes/crawling'));
app.use('/api/interview-prep', require('./routes/interview-prep'));
app.use('/api/micro-courses', require('./routes/micro-courses'));
app.use('/api/adaptive-testing', require('./routes/adaptive-testing'));
app.use('/api/study-calendar', require('./routes/study-calendar'));
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/pdf-test', pdfTestRoutes);
app.use('/api/pdf-bulk-upload', pdfBulkUploadRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/admin', require('./routes/admin'));
app.use('/api/ai-content', require('./routes/ai-content'));
app.use('/api/test-builder', require('./routes/test-builder'));
app.use('/api/test', require('./routes/test'));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Socket.IO setup
setupSocketHandlers(io);

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 5001;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  
  // Start cron jobs in production
  if (process.env.NODE_ENV === 'production') {
    cronJobService.start();
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  cronJobService.stop();
  server.close(() => {
    console.log('Process terminated');
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  cronJobService.stop();
  server.close(() => {
    console.log('Process terminated');
  });
});