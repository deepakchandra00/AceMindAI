const cron = require('node-cron');
const axios = require('axios');
const cheerio = require('cheerio');
const db = require('../config/database');
const aiService = require('../services/aiService');

class CronJobService {
  constructor() {
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;

    console.log('🕐 Starting cron jobs...');

    // Daily content generation - runs at 6 AM every day
    cron.schedule('0 6 * * *', async () => {
      console.log('🤖 Running daily content generation...');
      await this.generateDailyContent();
    });

    // Question bank update - runs at 2 AM every day
    cron.schedule('0 2 * * *', async () => {
      console.log('📚 Running question bank update...');
      await this.updateQuestionBank();
    });

    // User progress cleanup - runs weekly on Sunday at 3 AM
    cron.schedule('0 3 * * 0', async () => {
      console.log('🧹 Running weekly cleanup...');
      await this.weeklyCleanup();
    });

    // Send daily reminders - runs at 9 AM every day
    cron.schedule('0 9 * * *', async () => {
      console.log('📧 Sending daily reminders...');
      await this.sendDailyReminders();
    });

    // Generate performance reports - runs at 11 PM every day
    cron.schedule('0 23 * * *', async () => {
      console.log('📊 Generating performance reports...');
      await this.generatePerformanceReports();
    });
  }

  async generateDailyContent() {
    try {
      const topics = [
        { type: 'news', topic: 'Current Affairs India', category: 'Current Affairs' },
        { type: 'news', topic: 'Economic Updates', category: 'Economics' },
        { type: 'concept', topic: 'Mathematics Formula', category: 'Mathematics' },
        { type: 'concept', topic: 'Science Fact', category: 'Science' },
        { type: 'tip', topic: 'Study Strategy', category: 'Study Tips' },
        { type: 'news', topic: 'Government Schemes', category: 'Polity' }
      ];

      for (const item of topics) {
        try {
          const content = await aiService.generateDailyContent(item.type, item.topic);
          const embedding = await aiService.generateEmbedding(content);

          let title;
          switch (item.type) {
            case 'news':
              title = `Today's Update: ${item.topic}`;
              break;
            case 'concept':
              title = `Quick Learn: ${item.topic}`;
              break;
            case 'tip':
              title = `Pro Tip: ${item.topic}`;
              break;
            default:
              title = `Daily: ${item.topic}`;
          }

          await db.query(
            `INSERT INTO daily_content (title, content, content_type, category, publish_date, embedding)
             VALUES ($1, $2, $3, $4, CURRENT_DATE, $5)`,
            [title, content, item.type, item.category, JSON.stringify(embedding)]
          );

          console.log(`✅ Generated ${item.type} content for ${item.topic}`);
        } catch (error) {
          console.error(`❌ Failed to generate content for ${item.topic}:`, error.message);
        }
      }

      // Generate market updates
      await this.generateMarketUpdates();

    } catch (error) {
      console.error('Error in daily content generation:', error);
    }
  }

  async generateMarketUpdates() {
    try {
      // Fetch Indian stock market data (mock implementation)
      const marketData = await this.fetchMarketData();
      
      const marketSummary = `
        Indian Stock Market Update:
        • Sensex: ${marketData.sensex} (${marketData.sensexChange})
        • Nifty: ${marketData.nifty} (${marketData.niftyChange})
        • Top Gainer: ${marketData.topGainer}
        • Top Loser: ${marketData.topLoser}
        • Key News: ${marketData.keyNews}
      `;

      const embedding = await aiService.generateEmbedding(marketSummary);

      await db.query(
        `INSERT INTO daily_content (title, content, content_type, category, publish_date, embedding)
         VALUES ($1, $2, $3, $4, CURRENT_DATE, $5)`,
        ['Stock Market Update', marketSummary, 'market_update', 'Economics', JSON.stringify(embedding)]
      );

      console.log('✅ Generated market update');
    } catch (error) {
      console.error('❌ Failed to generate market update:', error.message);
    }
  }

  async fetchMarketData() {
    // Mock market data - in production, integrate with real market APIs
    return {
      sensex: '65,245.32',
      sensexChange: '+0.85%',
      nifty: '19,512.45',
      niftyChange: '+0.92%',
      topGainer: 'Reliance Industries (+2.3%)',
      topLoser: 'HDFC Bank (-1.2%)',
      keyNews: 'RBI maintains repo rate at 6.5%, inflation concerns persist'
    };
  }

  async updateQuestionBank() {
    try {
      // Crawl questions from public sources (mock implementation)
      const sources = [
        { url: 'https://example-upsc-questions.com', category: 'UPSC' },
        { url: 'https://example-ssc-questions.com', category: 'SSC' },
        { url: 'https://example-banking-questions.com', category: 'Banking' }
      ];

      for (const source of sources) {
        try {
          const questions = await this.crawlQuestions(source.url, source.category);
          
          for (const question of questions) {
            // Check if question already exists
            const existing = await db.query(
              'SELECT id FROM questions WHERE question_text = $1',
              [question.text]
            );

            if (existing.rows.length === 0) {
              const embedding = await aiService.generateEmbedding(question.text);

              await db.query(
                `INSERT INTO questions (
                  question_text, question_type, options, correct_answer, explanation,
                  difficulty_level, exam_category_id, subject, topic, source, embedding
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
                [
                  question.text, question.type, JSON.stringify(question.options),
                  question.correctAnswer, question.explanation, question.difficulty,
                  question.categoryId, question.subject, question.topic,
                  source.url, JSON.stringify(embedding)
                ]
              );
            }
          }

          console.log(`✅ Updated questions from ${source.category}`);
        } catch (error) {
          console.error(`❌ Failed to crawl ${source.category}:`, error.message);
        }
      }

    } catch (error) {
      console.error('Error in question bank update:', error);
    }
  }

  async crawlQuestions(url, category) {
    // Mock implementation - in production, implement actual web scraping
    // This would use cheerio to parse HTML and extract questions
    
    const mockQuestions = [
      {
        text: `Which of the following is the capital of ${category} state?`,
        type: 'mcq',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'Option A',
        explanation: 'This is the correct answer because...',
        difficulty: 3,
        categoryId: 1,
        subject: 'Geography',
        topic: 'Indian States'
      }
    ];

    return mockQuestions;
  }

  async weeklyCleanup() {
    try {
      // Clean up old notifications (older than 30 days)
      await db.query(
        'DELETE FROM notifications WHERE created_at < CURRENT_DATE - INTERVAL \'30 days\''
      );

      // Clean up incomplete test attempts (older than 7 days)
      await db.query(
        'DELETE FROM test_attempts WHERE is_completed = false AND created_at < CURRENT_DATE - INTERVAL \'7 days\''
      );

      // Update user streaks
      await this.updateUserStreaks();

      console.log('✅ Weekly cleanup completed');
    } catch (error) {
      console.error('Error in weekly cleanup:', error);
    }
  }

  async updateUserStreaks() {
    try {
      // Reset streaks for users who haven't been active
      await db.query(`
        UPDATE user_progress 
        SET streak_days = 0 
        WHERE last_activity_date < CURRENT_DATE - INTERVAL '2 days'
      `);

      // Update streaks for active users
      const activeUsers = await db.query(`
        SELECT DISTINCT user_id 
        FROM test_attempts 
        WHERE DATE(created_at) = CURRENT_DATE - INTERVAL '1 day'
      `);

      for (const user of activeUsers.rows) {
        await db.query(`
          UPDATE user_progress 
          SET streak_days = streak_days + 1,
              last_activity_date = CURRENT_DATE
          WHERE user_id = $1
        `, [user.user_id]);
      }

      console.log('✅ User streaks updated');
    } catch (error) {
      console.error('Error updating user streaks:', error);
    }
  }

  async sendDailyReminders() {
    try {
      // Get users who haven't been active in the last 24 hours
      const inactiveUsers = await db.query(`
        SELECT u.id, u.email, u.first_name, up.streak_days
        FROM users u
        LEFT JOIN user_progress up ON u.id = up.user_id
        WHERE u.is_active = true 
          AND u.role = 'student'
          AND (up.last_activity_date IS NULL OR up.last_activity_date < CURRENT_DATE - INTERVAL '1 day')
        LIMIT 100
      `);

      for (const user of inactiveUsers.rows) {
        // Create notification
        await db.query(`
          INSERT INTO notifications (user_id, title, message, type, data)
          VALUES ($1, $2, $3, $4, $5)
        `, [
          user.id,
          'Daily Practice Reminder',
          `Hi ${user.first_name}! Don't break your ${user.streak_days || 0}-day streak. Practice some questions today!`,
          'reminder',
          JSON.stringify({ type: 'daily_practice' })
        ]);

        // TODO: Send email notification
        // await this.sendEmailReminder(user);
      }

      console.log(`✅ Sent reminders to ${inactiveUsers.rows.length} users`);
    } catch (error) {
      console.error('Error sending daily reminders:', error);
    }
  }

  async generatePerformanceReports() {
    try {
      // Generate daily performance summary for institutes
      const institutes = await db.query('SELECT id, name FROM institutes WHERE is_active = true');

      for (const institute of institutes.rows) {
        const stats = await db.query(`
          SELECT 
            COUNT(DISTINCT u.id) as active_students,
            COUNT(ta.id) as tests_taken,
            AVG(ta.percentage) as avg_score,
            COUNT(DISTINCT CASE WHEN ta.created_at >= CURRENT_DATE THEN u.id END) as today_active
          FROM users u
          LEFT JOIN test_attempts ta ON u.id = ta.user_id AND ta.created_at >= CURRENT_DATE - INTERVAL '1 day'
          WHERE u.institute_id = $1 AND u.role = 'student'
        `, [institute.id]);

        // Create notification for institute admin
        const adminResult = await db.query(
          'SELECT id FROM users WHERE institute_id = $1 AND role = $2',
          [institute.id, 'institute']
        );

        if (adminResult.rows.length > 0) {
          await db.query(`
            INSERT INTO notifications (user_id, title, message, type, data)
            VALUES ($1, $2, $3, $4, $5)
          `, [
            adminResult.rows[0].id,
            'Daily Performance Report',
            `Today's Summary: ${stats.rows[0].today_active} active students, ${stats.rows[0].tests_taken} tests taken, ${Math.round(stats.rows[0].avg_score || 0)}% avg score`,
            'report',
            JSON.stringify({ type: 'daily_report', stats: stats.rows[0] })
          ]);
        }
      }

      console.log('✅ Generated performance reports');
    } catch (error) {
      console.error('Error generating performance reports:', error);
    }
  }

  stop() {
    this.isRunning = false;
    console.log('🛑 Cron jobs stopped');
  }
}

const cronJobService = new CronJobService();

module.exports = cronJobService;