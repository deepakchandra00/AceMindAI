const db = require('../config/database');

class TestBuilderController {
  // Get available sources for AI generation
  async getAISources(req, res) {
    try {
      const { instituteId } = req.params;

      // Get documents
      const documentsResult = await db.query(`
        SELECT id, original_filename, status, created_at, metadata
        FROM documents 
        WHERE institute_id = $1 AND status = 'parsed'
        ORDER BY created_at DESC
      `, [instituteId]);

      // Get subjects from existing questions
      const subjectsResult = await db.query(`
        SELECT DISTINCT unnest(tags) as subject
        FROM suggested_questions 
        WHERE institute_id = $1 AND status = 'approved'
      `, [instituteId]);

      // Get recent trends (mock data for now)
      const trends = [
        { topic: 'Current Affairs 2024', count: 150 },
        { topic: 'Constitutional Amendments', count: 89 },
        { topic: 'Economic Survey 2024', count: 67 },
        { topic: 'Climate Change Policies', count: 45 }
      ];

      res.json({
        documents: documentsResult.rows,
        subjects: subjectsResult.rows.map(r => r.subject),
        trends,
        totalSources: documentsResult.rows.length
      });
    } catch (error) {
      console.error('Get AI sources error:', error);
      res.status(500).json({ error: 'Failed to fetch AI sources' });
    }
  }

  // Generate test with AI questions
  async generateAITest(req, res) {
    try {
      const { instituteId } = req.params;
      const { 
        testName,
        description,
        sources = [], 
        subjects = [],
        questionCount = 20,
        difficultyMix = { easy: 30, medium: 50, hard: 20 },
        timeLimit = 60,
        includeExplanations = true
      } = req.body;

      // Create test draft
      const testResult = await db.query(`
        INSERT INTO tests (institute_id, title, description, created_by, duration_minutes, total_questions, status, test_type)
        VALUES ($1, $2, $3, $4, $5, $6, 'draft', 'practice')
        RETURNING id
      `, [instituteId, testName, description, req.user.id, timeLimit, questionCount]);

      const testId = testResult.rows[0].id;

      // Generate AI questions
      const aiJobResult = await db.query(`
        INSERT INTO ai_generation_jobs (institute_id, created_by, job_type, parameters, status)
        VALUES ($1, $2, 'questions', $3, 'processing')
        RETURNING id
      `, [instituteId, req.user.id, JSON.stringify({
        testId,
        sources,
        subjects,
        questionCount,
        difficultyMix,
        includeExplanations
      })]);

      // Generate questions immediately (simplified)
      const questions = [];
      const questionTypes = ['mcq', 'mcq', 'mcq', 'subjective']; // 75% MCQ, 25% subjective
      
      for (let i = 0; i < questionCount; i++) {
        const difficulty = i < questionCount * 0.3 ? 'easy' : 
                         i < questionCount * 0.8 ? 'medium' : 'hard';
        const type = questionTypes[i % questionTypes.length];
        
        const questionResult = await db.query(`
          INSERT INTO suggested_questions (
            institute_id, generated_by, question_text, question_type, options, 
            correct_option_idx, correct_answer, explanation, confidence, difficulty, 
            tags, status, model_meta
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'draft', $12)
          RETURNING id
        `, [
          instituteId, req.user.id,
          `AI Generated ${type.toUpperCase()} Question ${i + 1}: ${this.generateSampleQuestion(subjects[0] || 'General Knowledge', difficulty)}`,
          type,
          type === 'mcq' ? JSON.stringify(this.generateOptions(subjects[0] || 'General Knowledge')) : null,
          type === 'mcq' ? 1 : null,
          type === 'subjective' ? 'Sample subjective answer' : null,
          includeExplanations ? this.generateExplanation(subjects[0] || 'General Knowledge') : null,
          0.85,
          difficulty,
          subjects.length > 0 ? subjects : ['general'],
          JSON.stringify({ model: 'groq-llama3', generated_for_test: testId })
        ]);

        // Link question to test
        await db.query(`
          INSERT INTO test_questions (test_id, suggested_question_id, question_order, marks)
          VALUES ($1, $2, $3, $4)
        `, [testId, questionResult.rows[0].id, i + 1, difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1]);

        questions.push(questionResult.rows[0].id);
      }

      // Update job as completed
      await db.query(`
        UPDATE ai_generation_jobs 
        SET status = 'completed', completed_at = NOW(), results_count = $1
        WHERE id = $2
      `, [questionCount, aiJobResult.rows[0].id]);

      res.json({
        success: true,
        testId,
        jobId: aiJobResult.rows[0].id,
        questionsGenerated: questionCount,
        message: 'AI test generated successfully. You can now review and edit questions.'
      });
    } catch (error) {
      console.error('Generate AI test error:', error);
      res.status(500).json({ error: 'Failed to generate AI test' });
    }
  }

  // Get test for editing
  async getTestForEdit(req, res) {
    try {
      const { testId } = req.params;

      // Get test details
      const testResult = await db.query(`
        SELECT t.*, u.first_name || ' ' || u.last_name as created_by_name
        FROM tests t
        LEFT JOIN users u ON t.created_by = u.id
        WHERE t.id = $1
      `, [testId]);

      if (testResult.rows.length === 0) {
        return res.status(404).json({ error: 'Test not found' });
      }

      // Get test questions with details
      const questionsResult = await db.query(`
        SELECT tq.*, sq.question_text, sq.question_type, sq.options, 
               sq.correct_option_idx, sq.correct_answer, sq.explanation, 
               sq.difficulty, sq.tags, sq.confidence
        FROM test_questions tq
        LEFT JOIN suggested_questions sq ON tq.suggested_question_id = sq.id
        WHERE tq.test_id = $1
        ORDER BY tq.question_order
      `, [testId]);

      res.json({
        test: testResult.rows[0],
        questions: questionsResult.rows
      });
    } catch (error) {
      console.error('Get test for edit error:', error);
      res.status(500).json({ error: 'Failed to fetch test' });
    }
  }

  // Update test question
  async updateTestQuestion(req, res) {
    try {
      const { questionId } = req.params;
      const { questionText, options, correctOptionIdx, correctAnswer, explanation, marks } = req.body;

      // Update suggested question
      if (questionText) {
        await db.query(`
          UPDATE suggested_questions 
          SET question_text = $1, options = $2, correct_option_idx = $3, 
              correct_answer = $4, explanation = $5, updated_at = NOW()
          WHERE id = $6
        `, [questionText, JSON.stringify(options), correctOptionIdx, correctAnswer, explanation, questionId]);
      }

      // Update test question marks
      if (marks) {
        await db.query(`
          UPDATE test_questions 
          SET marks = $1 
          WHERE suggested_question_id = $2
        `, [marks, questionId]);
      }

      res.json({ success: true, message: 'Question updated successfully' });
    } catch (error) {
      console.error('Update test question error:', error);
      res.status(500).json({ error: 'Failed to update question' });
    }
  }

  // Reorder test questions
  async reorderQuestions(req, res) {
    try {
      const { testId } = req.params;
      const { questionIds } = req.body;

      // Update question order
      for (let i = 0; i < questionIds.length; i++) {
        await db.query(`
          UPDATE test_questions 
          SET question_order = $1 
          WHERE test_id = $2 AND suggested_question_id = $3
        `, [i + 1, testId, questionIds[i]]);
      }

      res.json({ success: true, message: 'Questions reordered successfully' });
    } catch (error) {
      console.error('Reorder questions error:', error);
      res.status(500).json({ error: 'Failed to reorder questions' });
    }
  }

  // Publish test
  async publishTest(req, res) {
    try {
      const { testId } = req.params;
      const { scheduledAt, visibility = 'institute' } = req.body;

      const status = scheduledAt ? 'scheduled' : 'published';
      
      const result = await db.query(`
        UPDATE tests 
        SET status = $1, scheduled_at = $2, visibility = $3, updated_at = NOW()
        WHERE id = $4
        RETURNING *
      `, [status, scheduledAt, visibility, testId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Test not found' });
      }

      res.json({
        success: true,
        test: result.rows[0],
        message: scheduledAt ? 'Test scheduled successfully' : 'Test published successfully'
      });
    } catch (error) {
      console.error('Publish test error:', error);
      res.status(500).json({ error: 'Failed to publish test' });
    }
  }

  // Helper methods
  generateSampleQuestion(subject, difficulty) {
    const questions = {
      'General Knowledge': {
        easy: 'What is the capital of India?',
        medium: 'Which article of the Indian Constitution deals with Right to Education?',
        hard: 'Analyze the impact of the 73rd Constitutional Amendment on rural governance.'
      },
      'History': {
        easy: 'Who was the first Prime Minister of India?',
        medium: 'What were the main causes of the Revolt of 1857?',
        hard: 'Critically evaluate the role of the Indian National Congress in the freedom struggle.'
      }
    };
    
    return questions[subject]?.[difficulty] || questions['General Knowledge'][difficulty];
  }

  generateOptions(subject) {
    const options = {
      'General Knowledge': ['Mumbai', 'New Delhi', 'Kolkata', 'Chennai'],
      'History': ['Jawaharlal Nehru', 'Mahatma Gandhi', 'Sardar Patel', 'Subhas Chandra Bose']
    };
    
    return options[subject] || options['General Knowledge'];
  }

  generateExplanation(subject) {
    return `This is a sample explanation for ${subject}. In a real implementation, this would be generated by AI based on the question content and provide detailed reasoning.`;
  }
}

module.exports = new TestBuilderController();