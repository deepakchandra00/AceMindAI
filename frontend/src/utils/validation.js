// Form validation utilities

export const validateQuestionGenerate = (formData) => {
  const errors = {};
  
  if (!formData.topic?.trim()) {
    errors.topic = 'Topic is required';
  }
  
  if (!formData.subject?.trim()) {
    errors.subject = 'Subject is required';
  }
  
  if (!formData.difficulty || formData.difficulty < 1 || formData.difficulty > 5) {
    errors.difficulty = 'Difficulty must be between 1 and 5';
  }
  
  if (!formData.examCategoryId) {
    errors.examCategoryId = 'Exam category is required';
  }
  
  if (!formData.count || formData.count < 1 || formData.count > 20) {
    errors.count = 'Count must be between 1 and 20';
  }
  
  return errors;
};

export const validateTestCreation = (formData) => {
  const errors = {};
  
  if (!formData.title?.trim()) {
    errors.title = 'Title is required';
  }
  
  if (!formData.testType) {
    errors.testType = 'Test type is required';
  }
  
  if (!formData.examCategoryId) {
    errors.examCategoryId = 'Exam category is required';
  }
  
  if (!formData.questionIds || formData.questionIds.length === 0) {
    errors.questionIds = 'At least one question is required';
  }
  
  if (formData.isScheduled && !formData.scheduledAt) {
    errors.scheduledAt = 'Scheduled date is required when test is scheduled';
  }
  
  return errors;
};

// Fix form data before sending to API
export const sanitizeQuestionGenerateData = (formData) => {
  return {
    topic: formData.topic?.trim(),
    subject: formData.subject?.trim(),
    difficulty: parseInt(formData.difficulty),
    count: parseInt(formData.count),
    examCategoryId: parseInt(formData.examCategoryId) || 1 // Default to 1 if not provided
  };
};

export const sanitizeTestCreationData = (formData) => {
  return {
    ...formData,
    examCategoryId: parseInt(formData.examCategoryId) || 1,
    durationMinutes: parseInt(formData.durationMinutes) || 60,
    totalMarks: parseInt(formData.totalMarks) || 0,
    passingMarks: parseInt(formData.passingMarks) || 0,
    scheduledAt: formData.isScheduled && formData.scheduledAt ? formData.scheduledAt : null
  };
};

export default {
  validateQuestionGenerate,
  validateTestCreation,
  sanitizeQuestionGenerateData,
  sanitizeTestCreationData
};