// const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const Joi = require('joi');

const createUserSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  phone: Joi.string().pattern(/^[0-9]{10}$/),
  role: Joi.string().valid('USER', 'INSTRUCTOR', 'COACH', 'ADMIN').required()
});

class AdminController {
  async getDashboardStats(req, res) {
    try {
      const [
        totalUsers,
        totalQuestions,
        totalQuizzes,
        totalExams,
        recentUsers,
        recentQuestions,
        usersByRole,
        questionsByCategory
      ] = await Promise.all([
        prisma.user.count(),
        prisma.question.count(),
        prisma.quiz.count(),
        prisma.exam.count(),
        prisma.user.count({
          where: {
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
            }
          }
        }),
        prisma.question.count({
          where: {
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          }
        }),
        prisma.user.groupBy({
          by: ['role'],
          _count: { role: true }
        }),
        prisma.exam.groupBy({
          by: ['category'],
          _count: { category: true }
        })
      ]);

      res.json({
        stats: {
          totalUsers,
          totalQuestions,
          totalQuizzes,
          totalExams,
          recentUsers,
          recentQuestions
        },
        charts: {
          usersByRole: usersByRole.map(item => ({
            role: item.role,
            count: item._count.role
          })),
          questionsByCategory: questionsByCategory.map(item => ({
            category: item.category,
            count: item._count.category
          }))
        }
      });
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      res.status(500).json({ error: 'Failed to get dashboard stats' });
    }
  }

  async getUsers(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        role,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {};
      if (role) where.role = role;
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ];
      }

      const orderBy = {};
      orderBy[sortBy] = sortOrder;

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            profile: true,
            _count: {
              select: {
                quizAttempts: true,
                questionAttempts: true
              }
            }
          },
          orderBy
        }),
        prisma.user.count({ where })
      ]);

      res.json({
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ error: 'Failed to get users' });
    }
  }

  async createUser(req, res) {
    try {
      const { error, value } = createUserSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { name, email, password, phone, role } = value;

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email }
      });

      if (existingUser) {
        return res.status(409).json({ error: 'User already exists' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 12);

      // Create user with profile
      const user = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          phone,
          role,
          profile: {
            create: {
              preferences: {}
            }
          }
        },
        include: {
          profile: true
        }
      });

      res.status(201).json({
        message: 'User created successfully',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt
        }
      });
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({ error: 'Failed to create user' });
    }
  }

  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const { name, email, phone, role } = req.body;

      const updatedUser = await prisma.user.update({
        where: { id },
        data: {
          name,
          email,
          phone,
          role
        },
        include: {
          profile: true
        }
      });

      res.json({
        message: 'User updated successfully',
        user: updatedUser
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ error: 'Failed to update user' });
    }
  }

  async deleteUser(req, res) {
    try {
      const { id } = req.params;

      await prisma.user.delete({
        where: { id }
      });

      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ error: 'Failed to delete user' });
    }
  }

  async getSystemSettings(req, res) {
    try {
      const settings = await prisma.appSetting.findMany({
        orderBy: { key: 'asc' }
      });

      const settingsMap = settings.reduce((acc, setting) => {
        acc[setting.key] = setting.value;
        return acc;
      }, {});

      res.json({ settings: settingsMap });
    } catch (error) {
      console.error('Get system settings error:', error);
      res.status(500).json({ error: 'Failed to get system settings' });
    }
  }

  async updateSystemSetting(req, res) {
    try {
      const { key, value } = req.body;

      const setting = await prisma.appSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value }
      });

      res.json({
        message: 'Setting updated successfully',
        setting
      });
    } catch (error) {
      console.error('Update system setting error:', error);
      res.status(500).json({ error: 'Failed to update system setting' });
    }
  }

  async getContentFlags(req, res) {
    try {
      const { page = 1, limit = 20, resolved } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {};
      if (resolved !== undefined) where.resolved = resolved === 'true';

      const [flags, total] = await Promise.all([
        prisma.contentFlag.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            reporter: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.contentFlag.count({ where })
      ]);

      res.json({
        flags,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get content flags error:', error);
      res.status(500).json({ error: 'Failed to get content flags' });
    }
  }

  async resolveContentFlag(req, res) {
    try {
      const { id } = req.params;
      const { action, notes } = req.body;

      const flag = await prisma.contentFlag.update({
        where: { id },
        data: {
          resolved: true,
          resolvedBy: req.user.userId,
          meta: {
            action,
            notes,
            resolvedAt: new Date()
          }
        }
      });

      res.json({
        message: 'Content flag resolved successfully',
        flag
      });
    } catch (error) {
      console.error('Resolve content flag error:', error);
      res.status(500).json({ error: 'Failed to resolve content flag' });
    }
  }

  async getAnalytics(req, res) {
    try {
      const { period = '7d' } = req.query;
      
      let dateFilter;
      switch (period) {
        case '1d':
          dateFilter = new Date(Date.now() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          dateFilter = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      }

      const [
        userRegistrations,
        quizAttempts,
        questionAttempts,
        topPerformers,
        popularExams
      ] = await Promise.all([
        prisma.user.count({
          where: { createdAt: { gte: dateFilter } }
        }),
        prisma.quizAttempt.count({
          where: { createdAt: { gte: dateFilter } }
        }),
        prisma.userQuestionAttempt.count({
          where: { attemptAt: { gte: dateFilter } }
        }),
        prisma.user.findMany({
          take: 10,
          include: {
            _count: {
              select: {
                quizAttempts: true,
                questionAttempts: true
              }
            }
          },
          orderBy: {
            quizAttempts: {
              _count: 'desc'
            }
          }
        }),
        prisma.exam.findMany({
          take: 10,
          include: {
            _count: {
              select: {
                questions: true,
                quizzes: true
              }
            }
          },
          orderBy: {
            questions: {
              _count: 'desc'
            }
          }
        })
      ]);

      res.json({
        analytics: {
          userRegistrations,
          quizAttempts,
          questionAttempts,
          topPerformers: topPerformers.map(user => ({
            id: user.id,
            name: user.name,
            email: user.email,
            quizAttempts: user._count.quizAttempts,
            questionAttempts: user._count.questionAttempts
          })),
          popularExams: popularExams.map(exam => ({
            id: exam.id,
            name: exam.name,
            category: exam.category,
            questionsCount: exam._count.questions,
            quizzesCount: exam._count.quizzes
          }))
        }
      });
    } catch (error) {
      console.error('Get analytics error:', error);
      res.status(500).json({ error: 'Failed to get analytics' });
    }
  }

  async bulkImportQuestions(req, res) {
    try {
      const { questions, examId } = req.body;

      if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: 'Questions array is required' });
      }

      const createdQuestions = [];
      
      for (const questionData of questions) {
        const question = await prisma.question.create({
          data: {
            title: questionData.title,
            body: questionData.body,
            questionType: questionData.questionType || 'MCQ',
            difficulty: questionData.difficulty,
            explanation: questionData.explanation,
            examId,
            createdById: req.user.userId,
            answerOptions: {
              create: questionData.options?.map((option, index) => ({
                content: option.content,
                isCorrect: option.isCorrect,
                order: index
              })) || []
            }
          },
          include: {
            answerOptions: true
          }
        });
        createdQuestions.push(question);
      }

      res.json({
        message: `${createdQuestions.length} questions imported successfully`,
        questions: createdQuestions
      });
    } catch (error) {
      console.error('Bulk import questions error:', error);
      res.status(500).json({ error: 'Failed to import questions' });
    }
  }

  async exportData(req, res) {
    try {
      const { type, format = 'json' } = req.query;

      let data;
      switch (type) {
        case 'users':
          data = await prisma.user.findMany({
            include: { profile: true }
          });
          break;
        case 'questions':
          data = await prisma.question.findMany({
            include: { answerOptions: true, exam: true }
          });
          break;
        case 'quizzes':
          data = await prisma.quiz.findMany({
            include: { questions: true, exam: true }
          });
          break;
        default:
          return res.status(400).json({ error: 'Invalid export type' });
      }

      if (format === 'csv') {
        // Convert to CSV format (simplified)
        const csv = data.map(item => Object.values(item).join(',')).join('\n');
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=${type}.csv`);
        return res.send(csv);
      }

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=${type}.json`);
      res.json(data);
    } catch (error) {
      console.error('Export data error:', error);
      res.status(500).json({ error: 'Failed to export data' });
    }
  }
}

module.exports = new AdminController();