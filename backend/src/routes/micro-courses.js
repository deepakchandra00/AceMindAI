const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const aiService = require('../services/aiService');

const router = express.Router();

// Get all courses
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  const { subject, difficulty, page = 1, limit = 12 } = req.query;
  const offset = (page - 1) * limit;

  let whereConditions = ['is_published = true'];
  let queryParams = [];
  let paramIndex = 1;

  if (subject) {
    whereConditions.push(`subject ILIKE $${paramIndex}`);
    queryParams.push(`%${subject}%`);
    paramIndex++;
  }

  if (difficulty) {
    whereConditions.push(`difficulty_level = $${paramIndex}`);
    queryParams.push(difficulty);
    paramIndex++;
  }

  const whereClause = whereConditions.join(' AND ');

  const result = await db.query(`
    SELECT mc.*, 
           u.first_name || ' ' || u.last_name as instructor_name,
           (SELECT COUNT(*) FROM course_enrollments WHERE course_id = mc.id) as enrollment_count,
           (SELECT progress_percentage FROM course_enrollments WHERE course_id = mc.id AND user_id = $${paramIndex}) as user_progress
    FROM micro_courses mc
    LEFT JOIN users u ON mc.created_by = u.id
    WHERE ${whereClause}
    ORDER BY mc.created_at DESC
    LIMIT $${paramIndex + 1} OFFSET $${paramIndex + 2}
  `, [...queryParams, req.user.id, limit, offset]);

  res.json({ courses: result.rows });
}));

// Get course details
router.get('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const courseResult = await db.query(`
    SELECT mc.*, 
           u.first_name || ' ' || u.last_name as instructor_name,
           ce.progress_percentage, ce.current_chapter, ce.current_lesson,
           ce.completed_checkpoints, ce.enrolled_at
    FROM micro_courses mc
    LEFT JOIN users u ON mc.created_by = u.id
    LEFT JOIN course_enrollments ce ON mc.id = ce.course_id AND ce.user_id = $2
    WHERE mc.id = $1 AND mc.is_published = true
  `, [id, userId]);

  if (courseResult.rows.length === 0) {
    return res.status(404).json({ error: 'Course not found' });
  }

  // Get video lessons
  const lessonsResult = await db.query(`
    SELECT * FROM video_lessons 
    WHERE course_id = $1 
    ORDER BY chapter_number, lesson_number
  `, [id]);

  res.json({
    course: courseResult.rows[0],
    lessons: lessonsResult.rows
  });
}));

// Enroll in course
router.post('/:id/enroll', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // Check if course exists
  const courseResult = await db.query(`
    SELECT id FROM micro_courses WHERE id = $1 AND is_published = true
  `, [id]);

  if (courseResult.rows.length === 0) {
    return res.status(404).json({ error: 'Course not found' });
  }

  // Enroll user
  await db.query(`
    INSERT INTO course_enrollments (user_id, course_id)
    VALUES ($1, $2)
    ON CONFLICT (user_id, course_id) DO NOTHING
  `, [userId, id]);

  res.json({ message: 'Enrolled successfully' });
}));

// Update progress
router.post('/:id/progress', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { chapter, lesson, checkpointId, progressPercentage } = req.body;
  const userId = req.user.id;

  let updateFields = [];
  let queryParams = [userId, id];
  let paramIndex = 3;

  if (chapter !== undefined) {
    updateFields.push(`current_chapter = $${paramIndex}`);
    queryParams.push(chapter);
    paramIndex++;
  }

  if (lesson !== undefined) {
    updateFields.push(`current_lesson = $${paramIndex}`);
    queryParams.push(lesson);
    paramIndex++;
  }

  if (progressPercentage !== undefined) {
    updateFields.push(`progress_percentage = $${paramIndex}`);
    queryParams.push(progressPercentage);
    paramIndex++;
  }

  updateFields.push(`last_accessed_at = CURRENT_TIMESTAMP`);

  let checkpointUpdate = '';
  if (checkpointId) {
    checkpointUpdate = `, completed_checkpoints = array_append(completed_checkpoints, $${paramIndex})`;
    queryParams.push(checkpointId);
  }

  await db.query(`
    UPDATE course_enrollments 
    SET ${updateFields.join(', ')} ${checkpointUpdate}
    WHERE user_id = $1 AND course_id = $2
  `, queryParams);

  res.json({ message: 'Progress updated' });
}));

// Create course (instructor/admin only)
router.post('/', authenticateToken, requireRole('admin', 'institute'), asyncHandler(async (req, res) => {
  const {
    title, description, subject, difficultyLevel, estimatedDurationHours,
    courseStructure, prerequisites, learningObjectives
  } = req.body;

  if (!title || !subject || !courseStructure) {
    return res.status(400).json({ error: 'Title, subject, and course structure are required' });
  }

  const result = await db.query(`
    INSERT INTO micro_courses (
      title, description, subject, difficulty_level, estimated_duration_hours,
      course_structure, prerequisites, learning_objectives, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING id
  `, [
    title, description, subject, difficultyLevel || 1, estimatedDurationHours,
    JSON.stringify(courseStructure), prerequisites, learningObjectives, req.user.id
  ]);

  res.status(201).json({
    message: 'Course created successfully',
    courseId: result.rows[0].id
  });
}));

// Add video lesson
router.post('/:id/lessons', authenticateToken, requireRole('admin', 'institute'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    chapterNumber, lessonNumber, title, videoUrl, durationSeconds,
    transcript, chapterMarkers, thumbnailUrl, isFree
  } = req.body;

  if (!chapterNumber || !lessonNumber || !title || !videoUrl) {
    return res.status(400).json({ error: 'Chapter number, lesson number, title, and video URL are required' });
  }

  const result = await db.query(`
    INSERT INTO video_lessons (
      course_id, chapter_number, lesson_number, title, video_url,
      duration_seconds, transcript, chapter_markers, thumbnail_url, is_free
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id
  `, [
    id, chapterNumber, lessonNumber, title, videoUrl,
    durationSeconds, transcript, JSON.stringify(chapterMarkers),
    thumbnailUrl, isFree || false
  ]);

  res.status(201).json({
    message: 'Video lesson added successfully',
    lessonId: result.rows[0].id
  });
}));

// Get user's enrolled courses
router.get('/user/enrolled', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await db.query(`
    SELECT mc.id, mc.title, mc.subject, mc.difficulty_level,
           ce.progress_percentage, ce.current_chapter, ce.current_lesson,
           ce.last_accessed_at, ce.enrolled_at,
           u.first_name || ' ' || u.last_name as instructor_name
    FROM course_enrollments ce
    JOIN micro_courses mc ON ce.course_id = mc.id
    LEFT JOIN users u ON mc.created_by = u.id
    WHERE ce.user_id = $1
    ORDER BY ce.last_accessed_at DESC
  `, [userId]);

  res.json({ enrolledCourses: result.rows });
}));

// Generate course content with AI
router.post('/generate', authenticateToken, requireRole('admin', 'institute'), asyncHandler(async (req, res) => {
  const { subject, topic, difficultyLevel, chapterCount } = req.body;

  if (!subject || !topic) {
    return res.status(400).json({ error: 'Subject and topic are required' });
  }

  try {
    const courseStructure = await generateCourseStructure(subject, topic, difficultyLevel, chapterCount);
    
    res.json({
      generatedStructure: courseStructure,
      message: 'Course structure generated successfully'
    });
  } catch (error) {
    console.error('Error generating course:', error);
    res.status(500).json({ error: 'Failed to generate course structure' });
  }
}));

// Helper function to generate course structure
async function generateCourseStructure(subject, topic, difficulty, chapterCount = 5) {
  const prompt = `Create a structured micro-course for ${subject} on topic "${topic}".
  Difficulty level: ${difficulty}/5
  Number of chapters: ${chapterCount}
  
  Return JSON with:
  {
    "title": "Course Title",
    "description": "Course description",
    "chapters": [
      {
        "number": 1,
        "title": "Chapter Title",
        "description": "Chapter description",
        "lessons": [
          {
            "number": 1,
            "title": "Lesson Title",
            "description": "Lesson description",
            "estimatedMinutes": 15
          }
        ],
        "checkpoint": {
          "title": "Checkpoint Title",
          "questions": ["Question 1", "Question 2"]
        }
      }
    ],
    "prerequisites": ["Prerequisite 1"],
    "learningObjectives": ["Objective 1", "Objective 2"]
  }`;

  try {
    const response = await aiService.generateContent(prompt);
    return JSON.parse(response);
  } catch (error) {
    // Fallback structure
    return {
      title: `${topic} Fundamentals`,
      description: `A comprehensive course on ${topic} in ${subject}`,
      chapters: Array.from({ length: chapterCount }, (_, i) => ({
        number: i + 1,
        title: `Chapter ${i + 1}: ${topic} Basics`,
        description: `Introduction to key concepts in chapter ${i + 1}`,
        lessons: [
          {
            number: 1,
            title: `Lesson 1: Overview`,
            description: `Overview of chapter ${i + 1} concepts`,
            estimatedMinutes: 15
          }
        ],
        checkpoint: {
          title: `Chapter ${i + 1} Quiz`,
          questions: [`What is the main concept in chapter ${i + 1}?`]
        }
      })),
      prerequisites: [`Basic ${subject} knowledge`],
      learningObjectives: [`Understand ${topic}`, `Apply ${topic} concepts`]
    };
  }
}

module.exports = router;