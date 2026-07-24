const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const aiService = require('../services/aiService');

const router = express.Router();

// Get AI-powered recommendations
router.get('/recommendations', authenticateToken, asyncHandler(async (req, res) => {
  const { type = 'questions', limit = 10 } = req.query;

  try {
    // Get user's performance data
    const userStats = await db.query(
      `SELECT 
         SUM(total_questions_attempted) as total_questions,
         SUM(correct_answers) as correct_answers,
         AVG(accuracy_percentage) as accuracy,
         MAX(streak_days) as streak,
         ARRAY_AGG(DISTINCT subject) FILTER (WHERE accuracy_percentage < 60) as weak_areas,
         ARRAY_AGG(DISTINCT subject) FILTER (WHERE accuracy_percentage >= 80) as strong_areas
       FROM user_progress
       WHERE user_id = $1`,
      [req.user.id]
    );

    const stats = userStats.rows[0];

    if (type === 'questions') {
      // Recommend questions based on weak areas
      let recommendedQuestions = [];

      if (stats.weak_areas && stats.weak_areas.length > 0) {
        const weakSubjects = stats.weak_areas.filter(area => area !== null);
        
        if (weakSubjects.length > 0) {
          const questionsResult = await db.query(
            `SELECT q.id, q.question_text, q.question_type, q.options, 
                    q.difficulty_level, q.subject, q.topic, ec.name as exam_category_name
             FROM questions q
             LEFT JOIN exam_categories ec ON q.exam_category_id = ec.id
             WHERE q.subject = ANY($1) AND q.is_active = true
             ORDER BY RANDOM()
             LIMIT $2`,
            [weakSubjects, limit]
          );
          recommendedQuestions = questionsResult.rows;
        }
      }

      // If no weak areas or no questions found, recommend general questions
      if (recommendedQuestions.length === 0) {
        const generalResult = await db.query(
          `SELECT q.id, q.question_text, q.question_type, q.options,
                  q.difficulty_level, q.subject, q.topic, ec.name as exam_category_name
           FROM questions q
           LEFT JOIN exam_categories ec ON q.exam_category_id = ec.id
           WHERE q.is_active = true
           ORDER BY RANDOM()
           LIMIT $1`,
          [limit]
        );
        recommendedQuestions = generalResult.rows;
      }

      res.json({
        type: 'questions',
        recommendations: recommendedQuestions,
        reason: stats.weak_areas && stats.weak_areas.length > 0 
          ? `Based on your weak areas: ${stats.weak_areas.join(', ')}`
          : 'General practice questions'
      });

    } else if (type === 'content') {
      // Recommend daily content based on user interests
      const contentResult = await db.query(
        `SELECT id, title, content, content_type, category, publish_date
         FROM daily_content
         WHERE publish_date >= CURRENT_DATE - INTERVAL '7 days'
         ORDER BY is_featured DESC, created_at DESC
         LIMIT $1`,
        [limit]
      );

      res.json({
        type: 'content',
        recommendations: contentResult.rows,
        reason: 'Latest educational content and updates'
      });

    } else {
      res.status(400).json({ error: 'Invalid recommendation type' });
    }

  } catch (error) {
    console.error('Error getting recommendations:', error);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
}));

// Get AI performance analysis
router.get('/analysis', authenticateToken, asyncHandler(async (req, res) => {
  try {
    // Get comprehensive user stats
    const userStats = await db.query(
      `SELECT 
         COALESCE(SUM(total_questions_attempted), 0) as total_questions,
         COALESCE(SUM(correct_answers), 0) as correct_answers,
         COALESCE(AVG(accuracy_percentage), 0) as accuracy,
         COALESCE(MAX(streak_days), 0) as streak,
         ARRAY_AGG(DISTINCT subject) FILTER (WHERE accuracy_percentage < 60 AND subject IS NOT NULL) as weak_areas,
         ARRAY_AGG(DISTINCT subject) FILTER (WHERE accuracy_percentage >= 80 AND subject IS NOT NULL) as strong_areas
       FROM user_progress
       WHERE user_id = $1`,
      [req.user.id]
    );

    const stats = userStats.rows[0];

    // Get recent test performance
    const recentTests = await db.query(
      `SELECT percentage, submitted_at
       FROM test_attempts
       WHERE user_id = $1 AND is_completed = true
       ORDER BY submitted_at DESC
       LIMIT 10`,
      [req.user.id]
    );

    const userStatsForAI = {
      totalQuestions: parseInt(stats.total_questions) || 0,
      correctAnswers: parseInt(stats.correct_answers) || 0,
      accuracy: parseFloat(stats.accuracy) || 0,
      streak: parseInt(stats.streak) || 0,
      weakAreas: stats.weak_areas || [],
      strongAreas: stats.strong_areas || [],
      recentTestScores: recentTests.rows.map(t => parseFloat(t.percentage))
    };

    // Generate AI analysis
    const analysis = await aiService.analyzePerformance(userStatsForAI);

    res.json({
      user_stats: userStatsForAI,
      ai_analysis: analysis,
      generated_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error generating AI analysis:', error);
    res.status(500).json({ error: 'Failed to generate analysis' });
  }
}));

// Ask AI a question (RAG with question bank)
router.post('/ask', authenticateToken, asyncHandler(async (req, res) => {
  const { question, context } = req.body;

  if (!question) {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    // Generate embedding for the question
    const questionEmbedding = await aiService.generateEmbedding(question);

    // Find similar questions in the database
    const similarQuestions = await db.query(
      `SELECT q.question_text, q.correct_answer, q.explanation, q.subject, q.topic,
              (1 - (q.embedding <=> $1::vector)) as similarity
       FROM questions q
       WHERE q.is_active = true
         AND q.embedding IS NOT NULL
         AND (1 - (q.embedding <=> $1::vector)) > 0.6
       ORDER BY q.embedding <=> $1::vector
       LIMIT 5`,
      [JSON.stringify(questionEmbedding)]
    );

    // Get relevant daily content
    const relevantContent = await db.query(
      `SELECT title, content, category,
              (1 - (embedding <=> $1::vector)) as similarity
       FROM daily_content
       WHERE embedding IS NOT NULL
         AND (1 - (embedding <=> $1::vector)) > 0.6
       ORDER BY embedding <=> $1::vector
       LIMIT 3`,
      [JSON.stringify(questionEmbedding)]
    );

    // Prepare context for AI
    let aiContext = `User question: ${question}\n\n`;
    
    if (context) {
      aiContext += `Additional context: ${context}\n\n`;
    }

    if (similarQuestions.rows.length > 0) {
      aiContext += `Related questions from our database:\n`;
      similarQuestions.rows.forEach((q, index) => {
        aiContext += `${index + 1}. ${q.question_text}\n`;
        aiContext += `   Answer: ${q.correct_answer}\n`;
        if (q.explanation) {
          aiContext += `   Explanation: ${q.explanation}\n`;
        }
        aiContext += `   Subject: ${q.subject}, Topic: ${q.topic}\n\n`;
      });
    }

    if (relevantContent.rows.length > 0) {
      aiContext += `Related educational content:\n`;
      relevantContent.rows.forEach((c, index) => {
        aiContext += `${index + 1}. ${c.title} (${c.category})\n`;
        aiContext += `   ${c.content}\n\n`;
      });
    }

    // Generate AI response using Groq
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'mixtral-8x7b-32768',
        messages: [
          {
            role: 'system',
            content: 'You are an expert tutor helping students with exam preparation. Use the provided context to give accurate, helpful answers. If you don\'t have enough information, say so clearly.'
          },
          {
            role: 'user',
            content: aiContext
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      })
    });

    const aiResponse = await response.json();
    const answer = aiResponse.choices[0].message.content;

    res.json({
      question,
      answer,
      sources: {
        similar_questions: similarQuestions.rows.length,
        relevant_content: relevantContent.rows.length
      },
      context_used: similarQuestions.rows.length > 0 || relevantContent.rows.length > 0
    });

  } catch (error) {
    console.error('Error in AI ask:', error);
    res.status(500).json({ error: 'Failed to get AI response' });
  }
}));

// Generate personalized study plan
router.post('/study-plan', authenticateToken, asyncHandler(async (req, res) => {
  const { examType, targetDate, studyHoursPerDay, focusAreas } = req.body;

  if (!examType || !targetDate) {
    return res.status(400).json({ error: 'Exam type and target date are required' });
  }

  try {
    // Get user's current performance
    const userProgress = await db.query(
      `SELECT subject, accuracy_percentage, total_questions_attempted
       FROM user_progress
       WHERE user_id = $1
       ORDER BY accuracy_percentage ASC`,
      [req.user.id]
    );

    // Calculate days until exam
    const daysUntilExam = Math.ceil((new Date(targetDate) - new Date()) / (1000 * 60 * 60 * 24));

    if (daysUntilExam <= 0) {
      return res.status(400).json({ error: 'Target date must be in the future' });
    }

    // Get exam category
    const examCategory = await db.query(
      'SELECT id, name FROM exam_categories WHERE code = $1 OR name ILIKE $2',
      [examType, `%${examType}%`]
    );

    if (examCategory.rows.length === 0) {
      return res.status(404).json({ error: 'Exam type not found' });
    }

    // Prepare data for AI
    const studyPlanPrompt = `Create a personalized study plan for ${examType} exam:

Target Date: ${targetDate}
Days Available: ${daysUntilExam}
Study Hours Per Day: ${studyHoursPerDay || 4}
Focus Areas: ${focusAreas ? focusAreas.join(', ') : 'All subjects'}

Current Performance:
${userProgress.rows.map(p => `- ${p.subject}: ${p.accuracy_percentage}% accuracy (${p.total_questions_attempted} questions attempted)`).join('\n')}

Please create a week-by-week study plan with:
1. Daily study schedule
2. Subject-wise time allocation
3. Revision strategy
4. Mock test schedule
5. Weak area improvement plan

Format as a structured plan with clear milestones.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'mixtral-8x7b-32768',
        messages: [
          {
            role: 'system',
            content: 'You are an expert study planner for competitive exams. Create detailed, practical study plans based on user data.'
          },
          {
            role: 'user',
            content: studyPlanPrompt
          }
        ],
        temperature: 0.5,
        max_tokens: 2000
      })
    });

    const aiResponse = await response.json();
    const studyPlan = aiResponse.choices[0].message.content;

    res.json({
      exam_type: examType,
      target_date: targetDate,
      days_until_exam: daysUntilExam,
      study_hours_per_day: studyHoursPerDay || 4,
      study_plan: studyPlan,
      user_performance: userProgress.rows,
      generated_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error generating study plan:', error);
    res.status(500).json({ error: 'Failed to generate study plan' });
  }
}));

// Get AI insights for institute (institute/admin only)
router.get('/insights/institute/:instituteId', authenticateToken, asyncHandler(async (req, res) => {
  const { instituteId } = req.params;

  // Check permissions
  if (req.user.role === 'institute' && req.user.institute_id !== parseInt(instituteId)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  try {
    // Get institute performance data
    const instituteStats = await db.query(
      `SELECT 
         COUNT(DISTINCT u.id) as total_students,
         AVG(up.accuracy_percentage) as avg_accuracy,
         SUM(up.total_questions_attempted) as total_questions,
         COUNT(DISTINCT ta.id) as total_test_attempts,
         AVG(ta.percentage) as avg_test_score
       FROM users u
       LEFT JOIN user_progress up ON u.id = up.user_id
       LEFT JOIN test_attempts ta ON u.id = ta.user_id AND ta.is_completed = true
       WHERE u.institute_id = $1 AND u.role = 'student' AND u.is_active = true`,
      [instituteId]
    );

    // Get subject-wise performance
    const subjectStats = await db.query(
      `SELECT 
         up.subject,
         COUNT(DISTINCT up.user_id) as students,
         AVG(up.accuracy_percentage) as avg_accuracy,
         SUM(up.total_questions_attempted) as total_questions
       FROM user_progress up
       JOIN users u ON up.user_id = u.id
       WHERE u.institute_id = $1 AND u.role = 'student'
       GROUP BY up.subject
       ORDER BY avg_accuracy ASC`,
      [instituteId]
    );

    const insights = {
      overall_performance: instituteStats.rows[0],
      subject_performance: subjectStats.rows,
      recommendations: []
    };

    // Generate AI recommendations based on data
    if (subjectStats.rows.length > 0) {
      const weakSubjects = subjectStats.rows
        .filter(s => parseFloat(s.avg_accuracy) < 60)
        .map(s => s.subject);

      if (weakSubjects.length > 0) {
        insights.recommendations.push({
          type: 'improvement',
          message: `Focus on improving performance in: ${weakSubjects.join(', ')}`,
          priority: 'high'
        });
      }

      const strongSubjects = subjectStats.rows
        .filter(s => parseFloat(s.avg_accuracy) >= 80)
        .map(s => s.subject);

      if (strongSubjects.length > 0) {
        insights.recommendations.push({
          type: 'maintain',
          message: `Maintain excellent performance in: ${strongSubjects.join(', ')}`,
          priority: 'medium'
        });
      }
    }

    res.json(insights);

  } catch (error) {
    console.error('Error generating institute insights:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
}));

module.exports = router;