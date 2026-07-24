const Joi = require('joi');

const validateInstitute = (data) => {
  const schema = Joi.object({
    name: Joi.string().min(3).max(255).required(),
    contactEmail: Joi.string().email().required(),
    contactPhone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(20),
    description: Joi.string().max(1000),
    adminEmail: Joi.string().email(),
    adminName: Joi.string().min(2).max(100)
  });
  return schema.validate(data);
};

const validateBatch = (data) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(255).required(),
    code: Joi.string().max(50),
    description: Joi.string().max(1000),
    capacity: Joi.number().integer().min(1).max(1000),
    startDate: Joi.date(),
    endDate: Joi.date().greater(Joi.ref('startDate')),
    tags: Joi.array().items(Joi.string().max(50))
  });
  return schema.validate(data);
};

const validateStudentImport = (data) => {
  const schema = Joi.object({
    students: Joi.array().items(
      Joi.object({
        firstName: Joi.string().min(2).max(100).required(),
        lastName: Joi.string().max(100),
        email: Joi.string().email().required(),
        phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(20),
        rollNumber: Joi.string().max(50),
        batchId: Joi.number().integer()
      })
    ).min(1).max(500).required()
  });
  return schema.validate(data);
};

const validateAssignment = (data) => {
  const schema = Joi.object({
    title: Joi.string().min(3).max(255).required(),
    description: Joi.string().max(1000),
    problemText: Joi.string().min(10).required(),
    dueDate: Joi.date().greater('now'),
    maxScore: Joi.number().integer().min(1).max(1000).default(100),
    batchIds: Joi.array().items(Joi.number().integer())
  });
  return schema.validate(data);
};

module.exports = {
  validateInstitute,
  validateBatch,
  validateStudentImport,
  validateAssignment
};