const axios = require('axios');
const cheerio = require('cheerio');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

class CrawlingService {
  constructor() {
    this.isRunning = false;
    this.currentJobs = new Map();
  }

  async startDailyCrawl() {
    if (this.isRunning) {
      console.log('Crawl already running');
      return;
    }

    this.isRunning = true;
    console.log('🚀 Starting daily content crawl...');

    try {
      // Get active sources
      const sources = await pool.query(`
        SELECT * FROM content_sources 
        WHERE active = true 
        AND (last_crawl_at IS NULL OR last_crawl_at < NOW() - INTERVAL '1 hour' * crawl_interval_hours)
        ORDER BY priority DESC, last_crawl_at ASC NULLS FIRST
      `);

      console.log(`📊 Found ${sources.rows.length} sources to crawl`);

      for (const source of sources.rows) {
        await this.crawlSource(source);
        // Add delay between sources to be polite
        await this.delay(source.rate_limit_delay || 2000);
      }

      console.log('✅ Daily crawl completed');
    } catch (error) {
      console.error('❌ Daily crawl failed:', error);
    } finally {
      this.isRunning = false;
    }
  }

  async crawlSource(source) {
    const runId = await this.createCrawlRun(source.id);
    
    try {
      console.log(`🔍 Crawling ${source.name}...`);
      
      let items = [];
      
      switch (source.source_type) {
        case 'rss':
          items = await this.crawlRSS(source);
          break;
        case 'html':
          items = await this.crawlHTML(source);
          break;
        case 'sitemap':
          items = await this.crawlSitemap(source);
          break;
        default:
          throw new Error(`Unsupported source type: ${source.source_type}`);
      }

      await this.processCrawledItems(runId, source, items);
      await this.completeCrawlRun(runId, items.length);
      
      // Update last crawl time
      await pool.query(
        'UPDATE content_sources SET last_crawl_at = NOW() WHERE id = $1',
        [source.id]
      );

      console.log(`✅ Completed crawling ${source.name}: ${items.length} items`);
    } catch (error) {
      console.error(`❌ Failed to crawl ${source.name}:`, error);
      await this.failCrawlRun(runId, error.message);
    }
  }

  async crawlRSS(source) {
    const response = await axios.get(source.base_url, {
      timeout: 30000,
      headers: {
        'User-Agent': 'AceMind-Bot/1.0 (Educational Content Crawler)'
      }
    });

    const $ = cheerio.load(response.data, { xmlMode: true });
    const items = [];

    $('item').each((i, elem) => {
      const $item = $(elem);
      items.push({
        title: $item.find('title').text().trim(),
        url: $item.find('link').text().trim(),
        description: $item.find('description').text().trim(),
        published_at: new Date($item.find('pubDate').text()),
        content_type: 'article'
      });
    });

    return items;
  }

  async crawlHTML(source) {
    const response = await axios.get(source.base_url, {
      timeout: 30000,
      headers: {
        'User-Agent': 'AceMind-Bot/1.0 (Educational Content Crawler)'
      }
    });

    const $ = cheerio.load(response.data);
    const items = [];

    // Extract articles/news items based on common patterns
    const selectors = [
      'article',
      '.news-item',
      '.article-item',
      '.content-item',
      '[class*="news"]',
      '[class*="article"]'
    ];

    for (const selector of selectors) {
      $(selector).each((i, elem) => {
        const $elem = $(elem);
        const title = $elem.find('h1, h2, h3, .title, [class*="title"]').first().text().trim();
        const link = $elem.find('a').first().attr('href');
        
        if (title && link) {
          items.push({
            title,
            url: this.resolveURL(source.base_url, link),
            description: $elem.find('p, .summary, [class*="summary"]').first().text().trim(),
            content_type: 'article'
          });
        }
      });
      
      if (items.length > 0) break; // Found items with this selector
    }

    return items.slice(0, 50); // Limit to 50 items per crawl
  }

  async crawlSitemap(source) {
    const response = await axios.get(source.base_url, {
      timeout: 30000,
      headers: {
        'User-Agent': 'AceMind-Bot/1.0 (Educational Content Crawler)'
      }
    });

    const $ = cheerio.load(response.data, { xmlMode: true });
    const items = [];

    $('url').each((i, elem) => {
      const $url = $(elem);
      const loc = $url.find('loc').text().trim();
      const lastmod = $url.find('lastmod').text().trim();
      
      if (loc) {
        items.push({
          url: loc,
          published_at: lastmod ? new Date(lastmod) : new Date(),
          content_type: 'page'
        });
      }
    });

    return items.slice(0, 100); // Limit to 100 URLs per sitemap crawl
  }

  async processCrawledItems(runId, source, items) {
    for (const item of items) {
      try {
        // Generate content hash
        const contentHash = this.generateHash(item.title + item.url + item.description);
        
        // Check if already exists
        const existing = await pool.query(
          'SELECT id FROM crawled_content WHERE content_hash = $1',
          [contentHash]
        );

        if (existing.rows.length === 0) {
          // Insert new content
          await pool.query(`
            INSERT INTO crawled_content (
              run_id, source_id, url, title, content_hash, 
              raw_content, content_type, published_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          `, [
            runId, source.id, item.url, item.title, contentHash,
            JSON.stringify(item), item.content_type, item.published_at || new Date()
          ]);

          // Queue for processing
          await this.queueForProcessing(contentHash, source);
        }
      } catch (error) {
        console.error('Error processing item:', error);
      }
    }
  }

  async queueForProcessing(contentHash, source) {
    // Simple processing - in production, use a proper queue like BullMQ
    try {
      const content = await pool.query(
        'SELECT * FROM crawled_content WHERE content_hash = $1',
        [contentHash]
      );

      if (content.rows.length > 0) {
        const item = content.rows[0];
        
        // Basic classification based on source
        let examId = null;
        let subjectId = null;
        
        if (source.exam_category === 'UPSC') examId = 1;
        else if (source.exam_category === 'SSC') examId = 2;
        else if (source.exam_category === 'Banking') examId = 3;

        // Determine content type and quality
        const contentType = this.classifyContent(item.title, item.raw_content);
        const qualityScore = this.calculateQualityScore(item);

        // Insert processed content
        await pool.query(`
          INSERT INTO processed_content (
            crawled_content_id, exam_id, subject_id, content_type,
            processed_text, quality_score, auto_approved, manual_review_required
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [
          item.id, examId, subjectId, contentType,
          item.title + '\n\n' + (JSON.parse(item.raw_content).description || ''),
          qualityScore, qualityScore > 0.8, qualityScore <= 0.8
        ]);

        // Update processing status
        await pool.query(
          'UPDATE crawled_content SET processing_status = $1 WHERE id = $2',
          ['processed', item.id]
        );
      }
    } catch (error) {
      console.error('Error in processing queue:', error);
    }
  }

  classifyContent(title, rawContent) {
    const titleLower = title.toLowerCase();
    
    if (titleLower.includes('question') || titleLower.includes('quiz') || titleLower.includes('test')) {
      return 'question';
    } else if (titleLower.includes('news') || titleLower.includes('update') || titleLower.includes('current')) {
      return 'news';
    } else {
      return 'article';
    }
  }

  calculateQualityScore(item) {
    let score = 0.5; // Base score
    
    // Title quality
    if (item.title && item.title.length > 10) score += 0.2;
    
    // Content quality
    const content = JSON.parse(item.raw_content);
    if (content.description && content.description.length > 50) score += 0.2;
    
    // URL quality
    if (item.url && !item.url.includes('404') && !item.url.includes('error')) score += 0.1;
    
    return Math.min(score, 1.0);
  }

  async createCrawlRun(sourceId) {
    const result = await pool.query(
      'INSERT INTO crawl_runs (source_id) VALUES ($1) RETURNING id',
      [sourceId]
    );
    return result.rows[0].id;
  }

  async completeCrawlRun(runId, itemsFound) {
    await pool.query(`
      UPDATE crawl_runs 
      SET status = 'completed', completed_at = NOW(), items_found = $1
      WHERE id = $2
    `, [itemsFound, runId]);
  }

  async failCrawlRun(runId, errorMessage) {
    await pool.query(`
      UPDATE crawl_runs 
      SET status = 'failed', completed_at = NOW(), error_message = $1
      WHERE id = $2
    `, [errorMessage, runId]);
  }

  generateHash(content) {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  resolveURL(base, relative) {
    try {
      return new URL(relative, base).href;
    } catch {
      return relative;
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Admin methods
  async getCrawlStatus() {
    const result = await pool.query(`
      SELECT 
        cs.name,
        cs.active,
        cs.last_crawl_at,
        COUNT(cr.id) as total_runs,
        COUNT(CASE WHEN cr.status = 'completed' THEN 1 END) as successful_runs,
        COUNT(CASE WHEN cr.status = 'failed' THEN 1 END) as failed_runs
      FROM content_sources cs
      LEFT JOIN crawl_runs cr ON cs.id = cr.source_id
      GROUP BY cs.id, cs.name, cs.active, cs.last_crawl_at
      ORDER BY cs.last_crawl_at DESC NULLS LAST
    `);

    return result.rows;
  }

  async getRecentContent(limit = 50) {
    const result = await pool.query(`
      SELECT 
        cc.*,
        cs.name as source_name,
        pc.content_type as processed_type,
        pc.quality_score
      FROM crawled_content cc
      JOIN content_sources cs ON cc.source_id = cs.id
      LEFT JOIN processed_content pc ON cc.id = pc.crawled_content_id
      ORDER BY cc.crawled_at DESC
      LIMIT $1
    `, [limit]);

    return result.rows;
  }
}

module.exports = new CrawlingService();