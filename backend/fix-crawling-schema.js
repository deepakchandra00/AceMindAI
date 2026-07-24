require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function fixCrawlingSchema() {
  try {
    console.log('🔧 Fixing crawling schema...');

    // Create content_sources table if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS content_sources (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        source_type VARCHAR(50) NOT NULL CHECK (source_type IN ('rss', 'html', 'sitemap')),
        base_url TEXT NOT NULL,
        active BOOLEAN DEFAULT true,
        priority INTEGER DEFAULT 5,
        crawl_interval_hours INTEGER DEFAULT 24,
        rate_limit_delay INTEGER DEFAULT 2000,
        exam_category VARCHAR(100),
        last_crawl_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create crawl_runs table if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS crawl_runs (
        id SERIAL PRIMARY KEY,
        source_id INTEGER REFERENCES content_sources(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
        items_found INTEGER DEFAULT 0,
        error_message TEXT,
        started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      );
    `);

    // Create crawled_content table if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS crawled_content (
        id SERIAL PRIMARY KEY,
        run_id INTEGER REFERENCES crawl_runs(id) ON DELETE CASCADE,
        source_id INTEGER REFERENCES content_sources(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        title TEXT,
        content_hash VARCHAR(64) UNIQUE NOT NULL,
        raw_content JSONB,
        content_type VARCHAR(50) DEFAULT 'article',
        processing_status VARCHAR(20) DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processed', 'failed')),
        published_at TIMESTAMP,
        crawled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create processed_content table if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS processed_content (
        id SERIAL PRIMARY KEY,
        crawled_content_id INTEGER REFERENCES crawled_content(id) ON DELETE CASCADE,
        exam_id INTEGER,
        subject_id INTEGER,
        content_type VARCHAR(50),
        processed_text TEXT,
        quality_score DECIMAL(3,2) DEFAULT 0.5,
        auto_approved BOOLEAN DEFAULT false,
        manual_review_required BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Add priority column if it doesn't exist
    await pool.query(`
      ALTER TABLE content_sources 
      ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 5;
    `);

    // Insert some default content sources
    await pool.query(`
      INSERT INTO content_sources (name, source_type, base_url, exam_category, priority) 
      VALUES 
        ('Current Affairs RSS', 'rss', 'https://feeds.feedburner.com/ndtv/Lsgd', 'General', 8),
        ('Education News', 'rss', 'https://www.thehindu.com/news/national/feeder/default.rss', 'General', 7),
        ('UPSC Updates', 'html', 'https://www.upsc.gov.in/', 'UPSC', 9)
      ON CONFLICT DO NOTHING;
    `);

    console.log('✅ Crawling schema fixed successfully');
  } catch (error) {
    console.error('❌ Error fixing crawling schema:', error);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  fixCrawlingSchema();
}

module.exports = fixCrawlingSchema;