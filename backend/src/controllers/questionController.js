// const prisma = require('../config/prisma');
const aiService = require('../services/aiService');
const Joi = require('joi');

const createQuestionSchema = Joi.object({
  title: Joi.string().required(),
  body: Joi.string().required(),
  questionType: Joi.string().valid('MCQ', 'INTEGER', 'TEXT', 'ASSERTION_REASON', 'CASE_STUDY', 'CODING').default('MCQ'),
  difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD'),
  marks: Joi.number().positive(),
  examId: Joi.string(),
  topicId: Joi.string(),
  explanation: Joi.string(),
  tags: Joi.array().items(Joi.string()),
  answerOptions: Joi.array().items(Joi.object({
    content: Joi.string().required(),
    isCorrect: Joi.boolean().required(),
    order: Joi.number().integer()
  }))
});

const generateQuestionsSchema = Joi.object({
  examCategory: Joi.string().valid('UPSC', 'SSC', 'BANKING', 'RAILWAYS', 'IIT_JEE', 'NEET', 'AIIMS', 'CAT', 'GATE', 'CLAT', 'STATE_PSC', 'OTHER').required(),
  topic: Joi.string().required(),
  difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD').default('MEDIUM'),
  count: Joi.number().integer().min(1).max(50).default(10),
  questionType: Joi.string().valid('MCQ', 'INTEGER', 'TEXT', 'ASSERTION_REASON', 'CASE_STUDY', 'CODING').default('MCQ')
});

class QuestionController {
  async createQuestion(req, res) {
    try {
      const { error, value } = createQuestionSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { title, body, questionType, difficulty, marks, examId, topicId, explanation, tags, answerOptions } = value;

      const question = await prisma.question.create({
        data: {
          title,
          body,
          questionType,
          difficulty,
          marks,
          examId,
          topicId,
          explanation,
          tags,
          createdById: req.user.userId,
          answerOptions: {
            create: answerOptions?.map((option, index) => ({
              content: option.content,
              isCorrect: option.isCorrect,
              order: option.order || index
            })) || []
          }
        },
        include: {
          answerOptions: true,
          exam: true,
          topic: true,
          createdBy: {
            select: { id: true, name: true }
          }
        }
      });

      res.status(201).json({
        message: 'Question created successfully',
        question
      });
    } catch (error) {
      console.error('Create question error:', error);
      res.status(500).json({ error: 'Failed to create question' });
    }
  }

  async generateQuestions(req, res) {
    try {
      const { error, value } = generateQuestionsSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { examCategory, topic, difficulty, count, questionType } = value;

      // Generate questions using AI
      const generatedQuestions = await aiService.generateQuestions({
        examCategory,
        topic,
        difficulty,
        count,
        questionType
      });

      // Save generated questions to database
      const savedQuestions = [];
      for (const genQuestion of generatedQuestions) {
        const question = await prisma.question.create({
          data: {
            title: genQuestion.title,
            body: genQuestion.body,
            questionType: genQuestion.questionType,
            difficulty: genQuestion.difficulty,
            explanation: genQuestion.explanation,
            isAIgenerated: true,
            tags: genQuestion.tags,
            createdById: req.user.userId,
            answerOptions: {
              create: genQuestion.options?.map((option, index) => ({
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
        savedQuestions.push(question);
      }

      res.json({
        message: `${count} questions generated successfully`,
        questions: savedQuestions
      });
    } catch (error) {
      console.error('Generate questions error:', error);
      res.status(500).json({ error: 'Failed to generate questions' });
    }
  }

  async getQuestions(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        examId,
        topicId,
        difficulty,
        questionType,
        isAIgenerated,
        search
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {};
      if (examId) where.examId = examId;
      if (topicId) where.topicId = topicId;
      if (difficulty) where.difficulty = difficulty;
      if (questionType) where.questionType = questionType;
      if (isAIgenerated !== undefined) where.isAIgenerated = isAIgenerated === 'true';
      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { body: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [questions, total] = await Promise.all([
        prisma.question.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            answerOptions: true,
            exam: { select: { id: true, name: true, category: true } },
            topic: { select: { id: true, name: true } },
            createdBy: { select: { id: true, name: true } }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.question.count({ where })
      ]);

      res.json({
        questions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get questions error:', error);
      res.status(500).json({ error: 'Failed to get questions' });
    }
  }

  async getQuestionById(req, res) {
    try {
      const { id } = req.params;

      const question = await prisma.question.findUnique({
        where: { id },
        include: {
          answerOptions: true,
          exam: { select: { id: true, name: true, category: true } },
          topic: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true } },
          userAttempts: {
            where: { userId: req.user.userId },
            orderBy: { attemptAt: 'desc' },
            take: 1
          }
        }
      });

      if (!question) {
        return res.status(404).json({ error: 'Question not found' });
      }

      res.json({ question });
    } catch (error) {
      console.error('Get question error:', error);
      res.status(500).json({ error: 'Failed to get question' });
    }
  }

  async updateQuestion(req, res) {
    try {
      const { id } = req.params;
      const { error, value } = createQuestionSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { title, body, questionType, difficulty, marks, examId, topicId, explanation, tags, answerOptions } = value;

      // Check if user owns the question or is admin
      const existingQuestion = await prisma.question.findUnique({
        where: { id },
        select: { createdById: true }
      });

      if (!existingQuestion) {
        return res.status(404).json({ error: 'Question not found' });
      }

      if (existingQuestion.createdById !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Not authorized to update this question' });
      }

      // Update question and answer options
      const updatedQuestion = await prisma.question.update({
        where: { id },
        data: {
          title,
          body,
          questionType,
          difficulty,
          marks,
          examId,
          topicId,
          explanation,
          tags,
          answerOptions: {
            deleteMany: {},
            create: answerOptions?.map((option, index) => ({
              content: option.content,
              isCorrect: option.isCorrect,
              order: option.order || index
            })) || []
          }
        },
        include: {
          answerOptions: true,
          exam: true,
          topic: true
        }
      });

      res.json({
        message: 'Question updated successfully',
        question: updatedQuestion
      });
    } catch (error) {
      console.error('Update question error:', error);
      res.status(500).json({ error: 'Failed to update question' });
    }
  }

  async deleteQuestion(req, res) {
    try {
      const { id } = req.params;

      // Check if user owns the question or is admin
      const existingQuestion = await prisma.question.findUnique({
        where: { id },
        select: { createdById: true }
      });

      if (!existingQuestion) {
        return res.status(404).json({ error: 'Question not found' });
      }

      if (existingQuestion.createdById !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Not authorized to delete this question' });
      }

      await prisma.question.delete({
        where: { id }
      });

      res.json({ message: 'Question deleted successfully' });
    } catch (error) {
      console.error('Delete question error:', error);
      res.status(500).json({ error: 'Failed to delete question' });
    }
  }

  async submitAnswer(req, res) {
    try {
      const { questionId } = req.params;
      const { selectedOptionId, selectedOptions, timeTakenSeconds } = req.body;

      // Get question with correct answers
      const question = await prisma.question.findUnique({
        where: { id: questionId },
        include: {
          answerOptions: true
        }
      });

      if (!question) {
        return res.status(404).json({ error: 'Question not found' });
      }

      // Determine if answer is correct
      let isCorrect = false;
      if (question.questionType === 'MCQ' && selectedOptionId) {
        const selectedOption = question.answerOptions.find(opt => opt.id === selectedOptionId);
        isCorrect = selectedOption?.isCorrect || false;
      }

      // Save user attempt
      const attempt = await prisma.userQuestionAttempt.create({
        data: {
          userId: req.user.userId,
          questionId,
          selectedOptionId,
          selectedOptions,
          isCorrect,
          timeTakenSeconds
        }
      });

      res.json({
        message: 'Answer submitted successfully',
        attempt: {
          id: attempt.id,
          isCorrect,
          timeTakenSeconds: attempt.timeTakenSeconds
        },
        explanation: question.explanation
      });
    } catch (error) {
      console.error('Submit answer error:', error);
      res.status(500).json({ error: 'Failed to submit answer' });
    }
  }

  async getPastQuestions(req, res) {
    try {
      const {
        examCategory,
        year,
        page = 1,
        limit = 20
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {
        examPaper: {
          isNot: null
        }
      };

      if (examCategory) {
        where.exam = {
          category: examCategory
        };
      }

      if (year) {
        where.examPaper = {
          year: parseInt(year)
        };
      }

      const [questions, total] = await Promise.all([
        prisma.question.findMany({
          where,
          skip,
          take: parseInt(limit),
          include: {
            answerOptions: true,
            exam: { select: { id: true, name: true, category: true } },
            examPaper: { select: { year: true, session: true } }
          },
          orderBy: [
            { examPaper: { year: 'desc' } },
            { createdAt: 'desc' }
          ]
        }),
        prisma.question.count({ where })
      ]);

      res.json({
        questions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      console.error('Get past questions error:', error);
      res.status(500).json({ error: 'Failed to get past questions' });
    }
  }
}

module.exports = new QuestionController();