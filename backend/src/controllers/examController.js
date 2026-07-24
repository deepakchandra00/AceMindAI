// const prisma = require('../config/prisma');
const Joi = require('joi');

const createExamSchema = Joi.object({
  name: Joi.string().required(),
  slug: Joi.string().required(),
  category: Joi.string().valid('UPSC', 'SSC', 'BANKING', 'RAILWAYS', 'IIT_JEE', 'NEET', 'AIIMS', 'CAT', 'GATE', 'CLAT', 'STATE_PSC', 'OTHER').required(),
  description: Joi.string(),
  syllabus: Joi.object(),
  isActive: Joi.boolean().default(true)
});

const createExamPaperSchema = Joi.object({
  examId: Joi.string().required(),
  year: Joi.number().integer().min(2000).max(new Date().getFullYear()).required(),
  session: Joi.string(),
  sourceUrl: Joi.string().uri()
});

class ExamController {
  async createExam(req, res) {
    try {
      const { error, value } = createExamSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { name, slug, category, description, syllabus, isActive } = value;

      // Check if slug already exists
      const existingExam = await prisma.exam.findUnique({
        where: { slug }
      });

      if (existingExam) {
        return res.status(409).json({ error: 'Exam with this slug already exists' });
      }

      const exam = await prisma.exam.create({
        data: {
          name,
          slug,
          category,
          description,
          syllabus,
          isActive,
          createdById: req.user.userId
        },
        include: {
          createdBy: {
            select: { id: true, name: true }
          }
        }
      });

      res.status(201).json({
        message: 'Exam created successfully',
        exam
      });
    } catch (error) {
      console.error('Create exam error:', error);
      res.status(500).json({ error: 'Failed to create exam' });
    }
  }

  async getExams(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        category,
        isActive,
        search
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {};
      if (category) where.category = category;
      if (isActive !== undefined) where.isActive = isActive === 'true';
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [exams, total] = await Promise.all([
        prisma.exam.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            createdBy: {
              select: { id: true, name: true }
            },
            _count: {
              select: {
                questions: true,
                papers: true,
                lessons: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.exam.count({ where })
      ]);

      res.json({
        exams,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get exams error:', error);
      res.status(500).json({ error: 'Failed to get exams' });
    }
  }

  async getExamById(req, res) {
    try {
      const { id } = req.params;

      const exam = await prisma.exam.findUnique({
        where: { id },
        include: {
          createdBy: {
            select: { id: true, name: true }
          },
          papers: {
            orderBy: { year: 'desc' }
          },
          _count: {
            select: {
              questions: true,
              lessons: true,
              mockTests: true
            }
          }
        }
      });

      if (!exam) {
        return res.status(404).json({ error: 'Exam not found' });
      }

      res.json({ exam });
    } catch (error) {
      console.error('Get exam error:', error);
      res.status(500).json({ error: 'Failed to get exam' });
    }
  }

  async updateExam(req, res) {
    try {
      const { id } = req.params;
      const { error, value } = createExamSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { name, slug, category, description, syllabus, isActive } = value;

      // Check if user can update exam
      const existingExam = await prisma.exam.findUnique({
        where: { id },
        select: { createdById: true }
      });

      if (!existingExam) {
        return res.status(404).json({ error: 'Exam not found' });
      }

      if (existingExam.createdById !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Not authorized to update this exam' });
      }

      const updatedExam = await prisma.exam.update({
        where: { id },
        data: {
          name,
          slug,
          category,
          description,
          syllabus,
          isActive
        },
        include: {
          createdBy: {
            select: { id: true, name: true }
          }
        }
      });

      res.json({
        message: 'Exam updated successfully',
        exam: updatedExam
      });
    } catch (error) {
      console.error('Update exam error:', error);
      res.status(500).json({ error: 'Failed to update exam' });
    }
  }

  async deleteExam(req, res) {
    try {
      const { id } = req.params;

      // Check if user can delete exam
      const existingExam = await prisma.exam.findUnique({
        where: { id },
        select: { createdById: true }
      });

      if (!existingExam) {
        return res.status(404).json({ error: 'Exam not found' });
      }

      if (existingExam.createdById !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Not authorized to delete this exam' });
      }

      await prisma.exam.delete({
        where: { id }
      });

      res.json({ message: 'Exam deleted successfully' });
    } catch (error) {
      console.error('Delete exam error:', error);
      res.status(500).json({ error: 'Failed to delete exam' });
    }
  }

  async createExamPaper(req, res) {
    try {
      const { error, value } = createExamPaperSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { examId, year, session, sourceUrl } = value;

      // Check if exam exists
      const exam = await prisma.exam.findUnique({
        where: { id: examId }
      });

      if (!exam) {
        return res.status(404).json({ error: 'Exam not found' });
      }

      const examPaper = await prisma.examPaper.create({
        data: {
          examId,
          year,
          session,
          sourceUrl
        },
        include: {
          exam: {
            select: { id: true, name: true, category: true }
          }
        }
      });

      res.status(201).json({
        message: 'Exam paper created successfully',
        examPaper
      });
    } catch (error) {
      console.error('Create exam paper error:', error);
      res.status(500).json({ error: 'Failed to create exam paper' });
    }
  }

  async getExamPapers(req, res) {
    try {
      const { examId } = req.params;
      const { year, page = 1, limit = 20 } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = { examId };
      if (year) where.year = parseInt(year);

      const [papers, total] = await Promise.all([
        prisma.examPaper.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            exam: {
              select: { id: true, name: true, category: true }
            },
            _count: {
              select: { questions: true }
            }
          },
          orderBy: { year: 'desc' }
        }),
        prisma.examPaper.count({ where })
      ]);

      res.json({
        papers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get exam papers error:', error);
      res.status(500).json({ error: 'Failed to get exam papers' });
    }
  }

  async getExamCategories(req, res) {
    try {
      const categories = [
        { value: 'UPSC', label: 'UPSC Civil Services' },
        { value: 'SSC', label: 'Staff Selection Commission' },
        { value: 'BANKING', label: 'Banking Exams' },
        { value: 'RAILWAYS', label: 'Railway Recruitment' },
        { value: 'IIT_JEE', label: 'IIT JEE' },
        { value: 'NEET', label: 'NEET' },
        { value: 'AIIMS', label: 'AIIMS' },
        { value: 'CAT', label: 'Common Admission Test' },
        { value: 'GATE', label: 'Graduate Aptitude Test' },
        { value: 'CLAT', label: 'Common Law Admission Test' },
        { value: 'STATE_PSC', label: 'State Public Service Commission' },
        { value: 'OTHER', label: 'Other Exams' }
      ];

      res.json({ categories });
    } catch (error) {
      console.error('Get exam categories error:', error);
      res.status(500).json({ error: 'Failed to get exam categories' });
    }
  }

  async getUserExamProfile(req, res) {
    try {
      const { examId } = req.params;

      const profile = await prisma.userExamProfile.findUnique({
        where: {
          userId_examId: {
            userId: req.user.userId,
            examId
          }
        },
        include: {
          exam: {
            select: { id: true, name: true, category: true }
          }
        }
      });

      res.json({ profile });
    } catch (error) {
      console.error('Get user exam profile error:', error);
      res.status(500).json({ error: 'Failed to get user exam profile' });
    }
  }

  async updateUserExamProfile(req, res) {
    try {
      const { examId } = req.params;
      const { targetDate, dailyGoalMin, progress } = req.body;

      const profile = await prisma.userExamProfile.upsert({
        where: {
          userId_examId: {
            userId: req.user.userId,
            examId
          }
        },
        update: {
          targetDate: targetDate ? new Date(targetDate) : null,
          dailyGoalMin,
          progress,
          lastActiveAt: new Date()
        },
        create: {
          userId: req.user.userId,
          examId,
          targetDate: targetDate ? new Date(targetDate) : null,
          dailyGoalMin,
          progress,
          lastActiveAt: new Date()
        },
        include: {
          exam: {
            select: { id: true, name: true, category: true }
          }
        }
      });

      res.json({
        message: 'Exam profile updated successfully',
        profile
      });
    } catch (error) {
      console.error('Update user exam profile error:', error);
      res.status(500).json({ error: 'Failed to update user exam profile' });
    }
  }
}

module.exports = new ExamController();