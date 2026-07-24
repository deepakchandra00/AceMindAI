// const prisma = require('../config/prisma');
const aiService = require('../services/aiService');
const Joi = require('joi');

const createQuizSchema = Joi.object({
  title: Joi.string().required(),
  description: Joi.string(),
  examId: Joi.string(),
  durationMin: Joi.number().integer().positive(),
  shuffle: Joi.boolean().default(true),
  isPublic: Joi.boolean().default(true),
  isPremium: Joi.boolean().default(false),
  questionIds: Joi.array().items(Joi.string()).min(1).required()
});

const generateQuizSchema = Joi.object({
  title: Joi.string().required(),
  examCategory: Joi.string().valid('UPSC', 'SSC', 'BANKING', 'RAILWAYS', 'IIT_JEE', 'NEET', 'AIIMS', 'CAT', 'GATE', 'CLAT', 'STATE_PSC', 'OTHER').required(),
  topics: Joi.array().items(Joi.string()).min(1).required(),
  difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD').default('MEDIUM'),
  questionCount: Joi.number().integer().min(5).max(100).default(20),
  durationMin: Joi.number().integer().positive().default(30),
  includeWeakAreas: Joi.boolean().default(true)
});

class QuizController {
  async createQuiz(req, res) {
    try {
      const { error, value } = createQuizSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { title, description, examId, durationMin, shuffle, isPublic, isPremium, questionIds } = value;

      // Verify all questions exist
      const questions = await prisma.question.findMany({
        where: { id: { in: questionIds } },
        select: { id: true }
      });

      if (questions.length !== questionIds.length) {
        return res.status(400).json({ error: 'Some questions not found' });
      }

      const quiz = await prisma.quiz.create({
        data: {
          title,
          description,
          examId,
          durationMin,
          shuffle,
          isPublic,
          isPremium,
          createdById: req.user.userId,
          questions: {
            create: questionIds.map((questionId, index) => ({
              questionId,
              position: index
            }))
          }
        },
        include: {
          questions: {
            include: {
              question: {
                include: {
                  answerOptions: true
                }
              }
            },
            orderBy: { position: 'asc' }
          },
          exam: {
            select: { id: true, name: true, category: true }
          }
        }
      });

      res.status(201).json({
        message: 'Quiz created successfully',
        quiz
      });
    } catch (error) {
      console.error('Create quiz error:', error);
      res.status(500).json({ error: 'Failed to create quiz' });
    }
  }

  async generateSmartQuiz(req, res) {
    try {
      const { error, value } = generateQuizSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { title, examCategory, topics, difficulty, questionCount, durationMin, includeWeakAreas } = value;

      // Get user's weak areas if requested
      let weakTopics = [];
      if (includeWeakAreas) {
        const userAttempts = await prisma.userQuestionAttempt.findMany({
          where: {
            userId: req.user.userId,
            isCorrect: false
          },
          include: {
            question: {
              include: {
                topic: true
              }
            }
          },
          take: 100
        });

        const topicAccuracy = {};
        userAttempts.forEach(attempt => {
          if (attempt.question.topic) {
            const topicName = attempt.question.topic.name;
            if (!topicAccuracy[topicName]) {
              topicAccuracy[topicName] = { correct: 0, total: 0 };
            }
            topicAccuracy[topicName].total++;
          }
        });

        // Get correct attempts
        const correctAttempts = await prisma.userQuestionAttempt.findMany({
          where: {
            userId: req.user.userId,
            isCorrect: true
          },
          include: {
            question: {
              include: {
                topic: true
              }
            }
          },
          take: 100
        });

        correctAttempts.forEach(attempt => {
          if (attempt.question.topic) {
            const topicName = attempt.question.topic.name;
            if (topicAccuracy[topicName]) {
              topicAccuracy[topicName].correct++;
            }
          }
        });

        // Find weak topics (accuracy < 60%)
        weakTopics = Object.entries(topicAccuracy)
          .filter(([topic, stats]) => stats.total >= 3 && (stats.correct / stats.total) < 0.6)
          .map(([topic]) => topic);
      }

      // Build question selection criteria
      const questionWhere = {
        exam: { category: examCategory },
        difficulty
      };

      // Prioritize weak topics if available
      if (weakTopics.length > 0) {
        questionWhere.topic = {
          name: { in: [...topics, ...weakTopics] }
        };
      } else {
        questionWhere.topic = {
          name: { in: topics }
        };
      }

      // Get available questions
      const availableQuestions = await prisma.question.findMany({
        where: questionWhere,
        include: {
          answerOptions: true,
          topic: true
        },
        take: questionCount * 2 // Get more than needed for better selection
      });

      if (availableQuestions.length < questionCount) {
        return res.status(400).json({ 
          error: `Not enough questions available. Found ${availableQuestions.length}, need ${questionCount}` 
        });
      }

      // Smart selection: prioritize weak areas and mix difficulties
      let selectedQuestions = [];
      
      // First, add questions from weak topics
      if (weakTopics.length > 0) {
        const weakQuestions = availableQuestions.filter(q => 
          q.topic && weakTopics.includes(q.topic.name)
        );
        selectedQuestions = weakQuestions.slice(0, Math.floor(questionCount * 0.4));
      }

      // Fill remaining with other questions
      const remainingQuestions = availableQuestions.filter(q => 
        !selectedQuestions.find(sq => sq.id === q.id)
      );
      
      selectedQuestions = [
        ...selectedQuestions,
        ...remainingQuestions.slice(0, questionCount - selectedQuestions.length)
      ];

      // Shuffle if needed
      if (selectedQuestions.length > questionCount) {
        selectedQuestions = selectedQuestions
          .sort(() => Math.random() - 0.5)
          .slice(0, questionCount);
      }

      // Create the quiz
      const quiz = await prisma.quiz.create({
        data: {
          title,
          description: `AI-generated quiz for ${examCategory} - ${topics.join(', ')}`,
          durationMin,
          shuffle: true,
          isPublic: false,
          isPremium: false,
          createdById: req.user.userId,
          meta: {
            isAIGenerated: true,
            examCategory,
            topics,
            difficulty,
            includeWeakAreas,
            weakTopicsIncluded: weakTopics
          },
          questions: {
            create: selectedQuestions.map((question, index) => ({
              questionId: question.id,
              position: index
            }))
          }
        },
        include: {
          questions: {
            include: {
              question: {
                include: {
                  answerOptions: true,
                  topic: true
                }
              }
            },
            orderBy: { position: 'asc' }
          }
        }
      });

      res.status(201).json({
        message: 'Smart quiz generated successfully',
        quiz,
        analytics: {
          totalQuestions: selectedQuestions.length,
          weakTopicsIncluded: weakTopics.length,
          topicDistribution: selectedQuestions.reduce((acc, q) => {
            const topic = q.topic?.name || 'Unknown';
            acc[topic] = (acc[topic] || 0) + 1;
            return acc;
          }, {})
        }
      });
    } catch (error) {
      console.error('Generate smart quiz error:', error);
      res.status(500).json({ error: 'Failed to generate smart quiz' });
    }
  }

  async getQuizzes(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        examId,
        isPublic,
        isPremium,
        createdBy,
        search
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {};
      if (examId) where.examId = examId;
      if (isPublic !== undefined) where.isPublic = isPublic === 'true';
      if (isPremium !== undefined) where.isPremium = isPremium === 'true';
      if (createdBy === 'me') where.createdById = req.user.userId;
      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [quizzes, total] = await Promise.all([
        prisma.quiz.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            createdBy: {
              select: { id: true, name: true }
            },
            exam: {
              select: { id: true, name: true, category: true }
            },
            _count: {
              select: {
                questions: true,
                attempts: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.quiz.count({ where })
      ]);

      res.json({
        quizzes,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get quizzes error:', error);
      res.status(500).json({ error: 'Failed to get quizzes' });
    }
  }

  async getQuizById(req, res) {
    try {
      const { id } = req.params;

      const quiz = await prisma.quiz.findUnique({
        where: { id },
        include: {
          questions: {
            include: {
              question: {
                include: {
                  answerOptions: true,
                  topic: true
                }
              }
            },
            orderBy: { position: 'asc' }
          },
          exam: {
            select: { id: true, name: true, category: true }
          },
          createdBy: {
            select: { id: true, name: true }
          },
          _count: {
            select: { attempts: true }
          }
        }
      });

      if (!quiz) {
        return res.status(404).json({ error: 'Quiz not found' });
      }

      // Check if user has attempted this quiz
      const userAttempt = await prisma.quizAttempt.findFirst({
        where: {
          quizId: id,
          userId: req.user.userId
        },
        orderBy: { createdAt: 'desc' }
      });

      res.json({ 
        quiz,
        userAttempt: userAttempt ? {
          id: userAttempt.id,
          completedAt: userAttempt.completedAt,
          score: userAttempt.score
        } : null
      });
    } catch (error) {
      console.error('Get quiz error:', error);
      res.status(500).json({ error: 'Failed to get quiz' });
    }
  }

  async startQuizAttempt(req, res) {
    try {
      const { id } = req.params;

      // Check if quiz exists
      const quiz = await prisma.quiz.findUnique({
        where: { id },
        include: {
          questions: {
            include: {
              question: {
                include: {
                  answerOptions: true
                }
              }
            }
          }
        }
      });

      if (!quiz) {
        return res.status(404).json({ error: 'Quiz not found' });
      }

      // Create quiz attempt
      const attempt = await prisma.quizAttempt.create({
        data: {
          quizId: id,
          userId: req.user.userId,
          startedAt: new Date()
        }
      });

      // Return quiz questions without correct answers
      const questionsForAttempt = quiz.questions.map(qz => ({
        id: qz.question.id,
        title: qz.question.title,
        body: qz.question.body,
        questionType: qz.question.questionType,
        marks: qz.question.marks,
        position: qz.position,
        answerOptions: qz.question.answerOptions.map(opt => ({
          id: opt.id,
          content: opt.content,
          order: opt.order
        }))
      }));

      res.json({
        message: 'Quiz attempt started',
        attempt: {
          id: attempt.id,
          startedAt: attempt.startedAt
        },
        quiz: {
          id: quiz.id,
          title: quiz.title,
          durationMin: quiz.durationMin,
          questions: questionsForAttempt
        }
      });
    } catch (error) {
      console.error('Start quiz attempt error:', error);
      res.status(500).json({ error: 'Failed to start quiz attempt' });
    }
  }

  async submitQuizAttempt(req, res) {
    try {
      const { id } = req.params;
      const { answers } = req.body; // Array of { questionId, selectedOptionId, timeTakenSeconds }

      // Get the quiz attempt
      const attempt = await prisma.quizAttempt.findFirst({
        where: {
          id,
          userId: req.user.userId,
          completedAt: null
        },
        include: {
          quiz: {
            include: {
              questions: {
                include: {
                  question: {
                    include: {
                      answerOptions: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (!attempt) {
        return res.status(404).json({ error: 'Quiz attempt not found or already completed' });
      }

      let correctAnswers = 0;
      let totalMarks = 0;
      let scoredMarks = 0;

      // Process each answer
      for (const answer of answers) {
        const quizQuestion = attempt.quiz.questions.find(q => q.question.id === answer.questionId);
        if (!quizQuestion) continue;

        const question = quizQuestion.question;
        const correctOption = question.answerOptions.find(opt => opt.isCorrect);
        const isCorrect = correctOption && correctOption.id === answer.selectedOptionId;

        if (isCorrect) {
          correctAnswers++;
          scoredMarks += question.marks || 1;
        }
        totalMarks += question.marks || 1;

        // Save individual question attempt
        await prisma.userQuestionAttempt.create({
          data: {
            userId: req.user.userId,
            questionId: answer.questionId,
            selectedOptionId: answer.selectedOptionId,
            isCorrect,
            timeTakenSeconds: answer.timeTakenSeconds,
            quizAttemptId: attempt.id
          }
        });
      }

      // Calculate final score
      const scorePercentage = totalMarks > 0 ? (scoredMarks / totalMarks) * 100 : 0;

      // Update quiz attempt
      const completedAttempt = await prisma.quizAttempt.update({
        where: { id: attempt.id },
        data: {
          completedAt: new Date(),
          score: scorePercentage,
          rawResult: {
            correctAnswers,
            totalQuestions: attempt.quiz.questions.length,
            totalMarks,
            scoredMarks,
            answers
          }
        }
      });

      res.json({
        message: 'Quiz submitted successfully',
        result: {
          score: scorePercentage,
          correctAnswers,
          totalQuestions: attempt.quiz.questions.length,
          totalMarks,
          scoredMarks,
          completedAt: completedAttempt.completedAt
        }
      });
    } catch (error) {
      console.error('Submit quiz attempt error:', error);
      res.status(500).json({ error: 'Failed to submit quiz attempt' });
    }
  }

  async getQuizResults(req, res) {
    try {
      const { id } = req.params;

      const attempt = await prisma.quizAttempt.findFirst({
        where: {
          id,
          userId: req.user.userId
        },
        include: {
          quiz: {
            select: { id: true, title: true }
          },
          questionAttempts: {
            include: {
              question: {
                include: {
                  answerOptions: true,
                  topic: true
                }
              }
            }
          }
        }
      });

      if (!attempt) {
        return res.status(404).json({ error: 'Quiz attempt not found' });
      }

      // Prepare detailed results
      const questionResults = attempt.questionAttempts.map(qa => ({
        question: {
          id: qa.question.id,
          title: qa.question.title,
          body: qa.question.body,
          topic: qa.question.topic?.name,
          explanation: qa.question.explanation
        },
        userAnswer: qa.selectedOptionId,
        correctAnswer: qa.question.answerOptions.find(opt => opt.isCorrect)?.id,
        isCorrect: qa.isCorrect,
        timeTaken: qa.timeTakenSeconds,
        answerOptions: qa.question.answerOptions
      }));

      res.json({
        attempt: {
          id: attempt.id,
          score: attempt.score,
          startedAt: attempt.startedAt,
          completedAt: attempt.completedAt,
          rawResult: attempt.rawResult
        },
        quiz: attempt.quiz,
        questionResults
      });
    } catch (error) {
      console.error('Get quiz results error:', error);
      res.status(500).json({ error: 'Failed to get quiz results' });
    }
  }

  async getUserQuizHistory(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);

      const [attempts, total] = await Promise.all([
        prisma.quizAttempt.findMany({
          where: { userId: req.user.userId },
          skip,
          take: parseInt(limit),
          include: {
            quiz: {
              select: { id: true, title: true, durationMin: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.quizAttempt.count({
          where: { userId: req.user.userId }
        })
      ]);

      res.json({
        attempts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get user quiz history error:', error);
      res.status(500).json({ error: 'Failed to get quiz history' });
    }
  }
}

module.exports = new QuizController();