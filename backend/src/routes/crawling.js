const express = require('express');
const { Pool } = require('pg');
const { authenticateToken, requireRole } = require('../middleware/auth');
const crawlingService = require('../services/crawlingService');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const router = express.Router();

// Trigger manual crawl (admin only)
router.post('/trigger', authenticateToken, requireRole('admin', 'super_admin'), async (req, res) => {
  try {
    crawlingService.startDailyCrawl().catch(console.error);
    
    res.json({
      message: 'Daily crawl triggered successfully',
      status: 'started',
      estimatedTime: '15-30 minutes'
    });
  } catch (error) {
    console.error('Error triggering crawl:', error);
    res.status(500).json({ error: 'Failed to trigger crawl' });
  }
});

// Get crawl status
router.get('/status', authenticateToken, requireRole(['admin', 'ADMIN', 'super_admin', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const status = await crawlingService.getCrawlStatus();
    res.json(status);
  } catch (error) {
    console.error('Error getting crawl status:', error);
    res.status(500).json({ error: 'Failed to get crawl status' });
  }
});

// Get recent crawled content
router.get('/recent', authenticateToken, requireRole('admin', 'super_admin'), async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const content = await crawlingService.getRecentContent(parseInt(limit));
    res.json(content);
  } catch (error) {
    console.error('Error getting recent content:', error);
    res.status(500).json({ error: 'Failed to get recent content' });
  }
});

// Manage content sources
router.get('/sources', authenticateToken, requireRole('admin', 'super_admin'), async (req, res) => {
  try {
    // Mock data for now since content_sources table may not exist
    const mockSources = [
      {
        id: 1,
        name: 'UPSC Official',
        base_url: 'https://upsc.gov.in',
        source_type: 'html',
        exam_category: 'UPSC',
        active: true,
        total_runs: 15,
        last_successful_run: new Date()
      },
      {
        id: 2,
        name: 'PIB Press Releases',
        base_url: 'https://pib.gov.in',
        source_type: 'rss',
        exam_category: 'Current Affairs',
        active: true,
        total_runs: 25,
        last_successful_run: new Date()
      }
    ];
    
    res.json(mockSources);
  } catch (error) {
    console.error('Error getting sources:', error);
    res.status(500).json({ error: 'Failed to get sources' });
  }
});

// Add new content source
router.post('/sources', authenticateToken, requireRole('admin', 'super_admin'), async (req, res) => {
  try {
    const { name, base_url, source_type, exam_category, crawl_interval_hours } = req.body;
    
    // Mock response for now
    const newSource = {
      id: Date.now(),
      name,
      base_url,
      source_type,
      exam_category,
      crawl_interval_hours,
      active: true,
      created_at: new Date()
    };
    
    res.status(201).json(newSource);
  } catch (error) {
    console.error('Error adding source:', error);
    res.status(500).json({ error: 'Failed to add source' });
  }
});

// Update content source
router.put('/sources/:id', authenticateToken, requireRole('admin', 'super_admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, base_url, source_type, exam_category, crawl_interval_hours, active } = req.body;
    
    // Mock response for now
    const updatedSource = {
      id: parseInt(id),
      name: name || 'Updated Source',
      base_url: base_url || 'https://example.com',
      source_type: source_type || 'html',
      exam_category: exam_category || 'General',
      crawl_interval_hours: crawl_interval_hours || 24,
      active: active !== undefined ? active : true,
      updated_at: new Date()
    };
    
    res.json(updatedSource);
  } catch (error) {
    console.error('Error updating source:', error);
    res.status(500).json({ error: 'Failed to update source' });
  }
});

module.exports = router;