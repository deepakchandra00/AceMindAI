const jwt = require('jsonwebtoken');
const db = require('../config/database');

class SocketService {
  constructor() {
    this.io = null;
    this.activeQuizzes = new Map(); // Store active quiz sessions
    this.userSockets = new Map(); // Map user IDs to socket IDs
  }

  initialize(io) {
    this.io = io;
    this.setupMiddleware();
    this.setupEventHandlers();
  }

  setupMiddleware() {
    // Authentication middleware for socket connections
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        if (!token) {
          return next(new Error('Authentication error'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userResult = await db.query(
          'SELECT id, email, first_name, last_name, role, institute_id FROM users WHERE id = $1',
          [decoded.userId]
        );

        if (userResult.rows.length === 0) {
          return next(new Error('User not found'));
        }

        socket.user = userResult.rows[0];
        this.userSockets.set(socket.user.id, socket.id);
        next();
      } catch (error) {
        next(new Error('Authentication error'));
      }
    });
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`User ${socket.user.first_name} connected: ${socket.id}`);

      // Join user to their personal room
      socket.join(`user_${socket.user.id}`);

      // Join institute room if applicable
      if (socket.user.institute_id) {
        socket.join(`institute_${socket.user.institute_id}`);
      }

      // Live Quiz Events
      socket.on('join-quiz', (data) => this.handleJoinQuiz(socket, data));
      socket.on('start-quiz', (data) => this.handleStartQuiz(socket, data));
      socket.on('submit-answer', (data) => this.handleSubmitAnswer(socket, data));
      socket.on('leave-quiz', (data) => this.handleLeaveQuiz(socket, data));

      // Study Group Events
      socket.on('join-study-group', (data) => this.handleJoinStudyGroup(socket, data));
      socket.on('study-group-message', (data) => this.handleStudyGroupMessage(socket, data));

      // Real-time notifications
      socket.on('mark-notification-read', (data) => this.handleMarkNotificationRead(socket, data));

      // Disconnect handler
      socket.on('disconnect', () => {
        console.log(`User ${socket.user.first_name} disconnected: ${socket.id}`);
        this.userSockets.delete(socket.user.id);
        this.handleUserDisconnect(socket);
      });
    });
  }

  async handleJoinQuiz(socket, data) {
    try {
      const { testId } = data;

      // Verify test exists and is accessible
      const testResult = await db.query(
        `SELECT t.*, 
                (CASE WHEN t.institute_id IS NULL OR t.institute_id = $2 THEN true ELSE false END) as accessible
         FROM tests t
         WHERE t.id = $1 AND t.is_active = true AND t.test_type = 'live'`,
        [testId, socket.user.institute_id]
      );

      if (testResult.rows.length === 0 || !testResult.rows[0].accessible) {
        socket.emit('quiz-error', { message: 'Quiz not found or not accessible' });
        return;
      }

      const test = testResult.rows[0];
      const quizRoom = `quiz_${testId}`;

      // Initialize quiz session if not exists
      if (!this.activeQuizzes.has(testId)) {
        this.activeQuizzes.set(testId, {
          testId,
          title: test.title,
          participants: new Map(),
          status: 'waiting', // waiting, active, finished
          startTime: null,
          currentQuestion: 0,
          questions: [],
          leaderboard: []
        });

        // Load quiz questions
        const questionsResult = await db.query(
          `SELECT q.id, q.question_text, q.question_type, q.options, tq.marks
           FROM test_questions tq
           JOIN questions q ON tq.question_id = q.id
           WHERE tq.test_id = $1
           ORDER BY tq.question_order`,
          [testId]
        );

        this.activeQuizzes.get(testId).questions = questionsResult.rows;
      }

      const quiz = this.activeQuizzes.get(testId);

      // Add participant
      quiz.participants.set(socket.user.id, {
        userId: socket.user.id,
        name: `${socket.user.first_name} ${socket.user.last_name}`,
        socketId: socket.id,
        score: 0,
        answers: [],
        joinedAt: new Date()
      });

      socket.join(quizRoom);

      // Notify all participants
      this.io.to(quizRoom).emit('participant-joined', {
        participant: {
          userId: socket.user.id,
          name: `${socket.user.first_name} ${socket.user.last_name}`
        },
        totalParticipants: quiz.participants.size
      });

      // Send quiz info to the joining user
      socket.emit('quiz-joined', {
        quiz: {
          testId: quiz.testId,
          title: quiz.title,
          status: quiz.status,
          totalQuestions: quiz.questions.length,
          participants: Array.from(quiz.participants.values()).map(p => ({
            userId: p.userId,
            name: p.name
          }))
        }
      });

    } catch (error) {
      console.error('Error joining quiz:', error);
      socket.emit('quiz-error', { message: 'Failed to join quiz' });
    }
  }

  async handleStartQuiz(socket, data) {
    try {
      const { testId } = data;
      const quiz = this.activeQuizzes.get(testId);

      if (!quiz) {
        socket.emit('quiz-error', { message: 'Quiz not found' });
        return;
      }

      // Only allow quiz creator or admin to start
      if (socket.user.role !== 'admin' && socket.user.role !== 'institute') {
        socket.emit('quiz-error', { message: 'Not authorized to start quiz' });
        return;
      }

      if (quiz.status !== 'waiting') {
        socket.emit('quiz-error', { message: 'Quiz already started or finished' });
        return;
      }

      // Start the quiz
      quiz.status = 'active';
      quiz.startTime = new Date();
      quiz.currentQuestion = 0;

      const quizRoom = `quiz_${testId}`;

      // Notify all participants that quiz is starting
      this.io.to(quizRoom).emit('quiz-started', {
        message: 'Quiz is starting!',
        totalQuestions: quiz.questions.length
      });

      // Send first question after 3 seconds
      setTimeout(() => {
        this.sendNextQuestion(testId);
      }, 3000);

    } catch (error) {
      console.error('Error starting quiz:', error);
      socket.emit('quiz-error', { message: 'Failed to start quiz' });
    }
  }

  async sendNextQuestion(testId) {
    const quiz = this.activeQuizzes.get(testId);
    if (!quiz || quiz.status !== 'active') return;

    const quizRoom = `quiz_${testId}`;
    const question = quiz.questions[quiz.currentQuestion];

    if (!question) {
      // Quiz finished
      await this.finishQuiz(testId);
      return;
    }

    // Send question to all participants
    this.io.to(quizRoom).emit('new-question', {
      questionNumber: quiz.currentQuestion + 1,
      totalQuestions: quiz.questions.length,
      question: {
        id: question.id,
        text: question.question_text,
        type: question.question_type,
        options: question.options,
        marks: question.marks
      },
      timeLimit: 30 // 30 seconds per question
    });

    // Auto-advance to next question after time limit
    setTimeout(() => {
      quiz.currentQuestion++;
      this.sendNextQuestion(testId);
    }, 30000);
  }

  async handleSubmitAnswer(socket, data) {
    try {
      const { testId, questionId, answer, timeSpent } = data;
      const quiz = this.activeQuizzes.get(testId);

      if (!quiz || quiz.status !== 'active') {
        socket.emit('quiz-error', { message: 'Quiz not active' });
        return;
      }

      const participant = quiz.participants.get(socket.user.id);
      if (!participant) {
        socket.emit('quiz-error', { message: 'Not a participant' });
        return;
      }

      // Get correct answer
      const questionResult = await db.query(
        'SELECT correct_answer FROM questions WHERE id = $1',
        [questionId]
      );

      if (questionResult.rows.length === 0) {
        socket.emit('quiz-error', { message: 'Question not found' });
        return;
      }

      const correctAnswer = questionResult.rows[0].correct_answer;
      const isCorrect = answer === correctAnswer;

      // Update participant's answer
      participant.answers.push({
        questionId,
        answer,
        isCorrect,
        timeSpent,
        submittedAt: new Date()
      });

      if (isCorrect) {
        const question = quiz.questions.find(q => q.id === questionId);
        participant.score += question ? question.marks : 1;
      }

      // Send confirmation to user
      socket.emit('answer-submitted', {
        questionId,
        isCorrect,
        score: participant.score
      });

      // Update leaderboard
      this.updateLeaderboard(testId);

    } catch (error) {
      console.error('Error submitting answer:', error);
      socket.emit('quiz-error', { message: 'Failed to submit answer' });
    }
  }

  updateLeaderboard(testId) {
    const quiz = this.activeQuizzes.get(testId);
    if (!quiz) return;

    const leaderboard = Array.from(quiz.participants.values())
      .map(p => ({
        userId: p.userId,
        name: p.name,
        score: p.score,
        answersCount: p.answers.length
      }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.answersCount - b.answersCount; // Faster completion wins ties
      });

    quiz.leaderboard = leaderboard;

    // Broadcast updated leaderboard
    const quizRoom = `quiz_${testId}`;
    this.io.to(quizRoom).emit('leaderboard-updated', { leaderboard });
  }

  async finishQuiz(testId) {
    const quiz = this.activeQuizzes.get(testId);
    if (!quiz) return;

    quiz.status = 'finished';
    const quizRoom = `quiz_${testId}`;

    // Save results to database
    for (const [userId, participant] of quiz.participants) {
      try {
        // Create test attempt
        const attemptResult = await db.query(
          `INSERT INTO test_attempts (test_id, user_id, total_questions, attempted_questions, 
                                     correct_answers, score, percentage, is_completed, duration_seconds)
           VALUES ($1, $2, $3, $4, $5, $6, $7, true, $8)
           RETURNING id`,
          [
            testId, userId, quiz.questions.length, participant.answers.length,
            participant.answers.filter(a => a.isCorrect).length, participant.score,
            (participant.score / quiz.questions.length) * 100,
            Math.floor((new Date() - quiz.startTime) / 1000)
          ]
        );

        const attemptId = attemptResult.rows[0].id;

        // Save individual answers
        for (const answer of participant.answers) {
          await db.query(
            `INSERT INTO user_answers (test_attempt_id, question_id, user_answer, is_correct, time_taken_seconds)
             VALUES ($1, $2, $3, $4, $5)`,
            [attemptId, answer.questionId, answer.answer, answer.isCorrect, answer.timeSpent]
          );
        }
      } catch (error) {
        console.error('Error saving quiz results:', error);
      }
    }

    // Send final results
    this.io.to(quizRoom).emit('quiz-finished', {
      message: 'Quiz completed!',
      finalLeaderboard: quiz.leaderboard,
      totalParticipants: quiz.participants.size
    });

    // Clean up quiz session after 5 minutes
    setTimeout(() => {
      this.activeQuizzes.delete(testId);
    }, 5 * 60 * 1000);
  }

  async handleJoinStudyGroup(socket, data) {
    try {
      const { groupId } = data;

      // Verify user is member of the study group
      const memberResult = await db.query(
        'SELECT * FROM study_group_members WHERE group_id = $1 AND user_id = $2',
        [groupId, socket.user.id]
      );

      if (memberResult.rows.length === 0) {
        socket.emit('study-group-error', { message: 'Not a member of this study group' });
        return;
      }

      const groupRoom = `study_group_${groupId}`;
      socket.join(groupRoom);

      // Notify other members
      socket.to(groupRoom).emit('member-joined', {
        userId: socket.user.id,
        name: `${socket.user.first_name} ${socket.user.last_name}`
      });

      socket.emit('study-group-joined', { groupId });

    } catch (error) {
      console.error('Error joining study group:', error);
      socket.emit('study-group-error', { message: 'Failed to join study group' });
    }
  }

  async handleStudyGroupMessage(socket, data) {
    try {
      const { groupId, message, type = 'text' } = data;

      // Verify membership
      const memberResult = await db.query(
        'SELECT * FROM study_group_members WHERE group_id = $1 AND user_id = $2',
        [groupId, socket.user.id]
      );

      if (memberResult.rows.length === 0) {
        socket.emit('study-group-error', { message: 'Not authorized' });
        return;
      }

      const groupRoom = `study_group_${groupId}`;

      // Broadcast message to all group members
      this.io.to(groupRoom).emit('study-group-message', {
        messageId: Date.now(),
        userId: socket.user.id,
        userName: `${socket.user.first_name} ${socket.user.last_name}`,
        message,
        type,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error sending study group message:', error);
      socket.emit('study-group-error', { message: 'Failed to send message' });
    }
  }

  async handleMarkNotificationRead(socket, data) {
    try {
      const { notificationId } = data;

      await db.query(
        'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
        [notificationId, socket.user.id]
      );

      socket.emit('notification-marked-read', { notificationId });

    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  handleLeaveQuiz(socket, data) {
    const { testId } = data;
    const quiz = this.activeQuizzes.get(testId);

    if (quiz && quiz.participants.has(socket.user.id)) {
      quiz.participants.delete(socket.user.id);
      
      const quizRoom = `quiz_${testId}`;
      socket.leave(quizRoom);

      // Notify remaining participants
      socket.to(quizRoom).emit('participant-left', {
        userId: socket.user.id,
        totalParticipants: quiz.participants.size
      });
    }
  }

  handleUserDisconnect(socket) {
    // Clean up user from active quizzes
    for (const [testId, quiz] of this.activeQuizzes) {
      if (quiz.participants.has(socket.user.id)) {
        this.handleLeaveQuiz(socket, { testId });
      }
    }
  }

  // Utility methods for sending notifications
  async sendNotificationToUser(userId, notification) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.io.to(socketId).emit('new-notification', notification);
    }
  }

  async notifyUser(userId, message, type = 'info') {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.io.to(socketId).emit('notification', { message, type, timestamp: new Date() });
    }
  }

  async sendNotificationToInstitute(instituteId, notification) {
    this.io.to(`institute_${instituteId}`).emit('new-notification', notification);
  }

  async broadcastToAll(event, data) {
    this.io.emit(event, data);
  }
}

const socketService = new SocketService();

module.exports = {
  setupSocketHandlers: (io) => socketService.initialize(io),
  socketService
};