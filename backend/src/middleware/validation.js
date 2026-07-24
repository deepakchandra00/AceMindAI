const Joi = require('joi');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }
    next();
  };
};

// Common validation schemas
const schemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50),
    phone: Joi.string().pattern(/^[0-9]{10}$/),
    role: Joi.string().valid('student', 'institute').default('student'),
    instituteCode: Joi.string().when('role', {
      is: 'student',
      then: Joi.optional(),
      otherwise: Joi.forbidden()
    })
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  createQuestion: Joi.object({
    questionText: Joi.string().required(),
    questionType: Joi.string().valid('mcq', 'subjective', 'coding', 'true_false').required(),
    options: Joi.array().when('questionType', {
      is: 'mcq',
      then: Joi.array().items(Joi.string()).min(2).max(6).required(),
      otherwise: Joi.optional()
    }),
    correctAnswer: Joi.string().required(),
    explanation: Joi.string(),
    difficultyLevel: Joi.number().integer().min(1).max(5).required(),
    examCategoryId: Joi.number().integer().required(),
    subject: Joi.string().required(),
    topic: Joi.string(),
    year: Joi.number().integer().min(1990).max(new Date().getFullYear()),
    source: Joi.string()
  }),

  createTest: Joi.object({
    title: Joi.string().required(),
    description: Joi.string(),
    testType: Joi.string().valid('practice', 'mock', 'daily', 'group', 'live').required(),
    examCategoryId: Joi.number().integer().required(),
    durationMinutes: Joi.number().integer().min(1).max(480),
    totalMarks: Joi.number().integer().min(1),
    passingMarks: Joi.number().integer().min(0),
    isScheduled: Joi.boolean().default(false),
    scheduledAt: Joi.date().when('isScheduled', {
      is: true,
      then: Joi.required(),
      otherwise: Joi.optional()
    }),
    questionIds: Joi.array().items(
      Joi.object({
        id: Joi.number().integer().required(),
        marks: Joi.number().integer().min(1).default(1)
      })
    ).min(1).required(),
    settings: Joi.object()
  }),

  createInstitute: Joi.object({
    name: Joi.string().required(),
    code: Joi.string().alphanum().min(3).max(20).required(),
    description: Joi.string(),
    contactEmail: Joi.string().email().required(),
    contactPhone: Joi.string().pattern(/^[0-9+\-\s()]+$/),
    address: Joi.string()
  }),

  updateProfile: Joi.object({
    firstName: Joi.string().min(2).max(50),
    lastName: Joi.string().min(2).max(50),
    phone: Joi.string().pattern(/^[0-9]{10}$/),
    preferences: Joi.object()
  }),

  createContent: Joi.object({
    title: Joi.string().required(),
    content: Joi.string().required(),
    contentType: Joi.string().valid('news', 'concept', 'market_update', 'tip').required(),
    category: Joi.string(),
    tags: Joi.array().items(Joi.string()),
    sourceUrl: Joi.string().uri(),
    imageUrl: Joi.string().uri(),
    isFeatured: Joi.boolean().default(false),
    publishDate: Joi.date()
  }),

  submitAnswer: Joi.object({
    questionId: Joi.number().integer().required(),
    answer: Joi.string().required(),
    timeSpent: Joi.number().integer().min(0)
  }),

  aiAsk: Joi.object({
    question: Joi.string().required(),
    context: Joi.string()
  }),

  studyPlan: Joi.object({
    examType: Joi.string().required(),
    targetDate: Joi.date().greater('now').required(),
    studyHoursPerDay: Joi.number().min(1).max(16).default(4),
    focusAreas: Joi.array().items(Joi.string())
  })
};

module.exports = {
  validate,
  schemas
};