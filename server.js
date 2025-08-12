const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./src/utils/config');
const logger = require('./src/utils/logger');
const ContentGenerationCrew = require('./src/crew/contentGenerationCrew');

// Initialize Express app
const app = express();
const PORT = config.PORT;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static audio files
app.use('/audio', express.static(path.join(__dirname, 'audio')));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Request logging middleware
app.use((req, res, next) => {
  const startTime = Date.now();
  logger.logApiRequest(req.method, req.path, req.ip, req.get('User-Agent'));
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    logger.logApiResponse(req.method, req.path, res.statusCode, duration);
  });
  
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Main content generation endpoint
app.post('/generate-audio', async (req, res) => {
  try {
    const { topic, category } = req.body;

    // Validate input
    if (!topic || !category) {
      return res.status(400).json({
        error: 'Topic and category are required',
        received: { topic, category }
      });
    }

    // Validate category
    const validCategories = config.VALID_CATEGORIES.map(cat => cat.id);
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        error: 'Invalid category',
        validCategories: config.VALID_CATEGORIES,
        received: category
      });
    }

    logger.logContentGeneration(topic, category, 'started');

    // Initialize and run the crew
    const crew = new ContentGenerationCrew();
    const result = await crew.generateEducationalAudio(topic, category);

    logger.logContentGeneration(topic, category, 'completed', {
      duration: result.duration,
      processingTime: result.metadata.processingTimeMs
    });

    res.json({
      success: true,
      topic,
      category,
      audioUrl: result.audioUrl,
      duration: result.duration,
      metadata: result.metadata,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    logger.logContentGeneration(topic, category, 'failed', { error: error.message });
    logger.error('Error in content generation:', error);
    res.status(500).json({
      error: 'Internal server error during content generation',
      message: error.message
    });
  }
});

// Get available categories
app.get('/categories', (req, res) => {
  res.json({
    categories: config.VALID_CATEGORIES
  });
});

// Get application configuration
app.get('/config', (req, res) => {
  res.json(config.getPublicConfig());
});

// Test agents endpoint (for debugging)
app.get('/test-agents', async (req, res) => {
  try {
    const crew = new ContentGenerationCrew();
    const testResults = await crew.testAllAgents();
    res.json({
      success: true,
      agentTests: testResults,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Agent testing failed:', error);
    res.status(500).json({
      error: 'Agent testing failed',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Serve the main app for any non-API routes (SPA support)
app.get('*', (req, res, next) => {
  // Skip API routes and static files
  if (req.path.startsWith('/api') || 
      req.path.startsWith('/audio') || 
      req.path.startsWith('/health') ||
      req.path.startsWith('/categories') ||
      req.path.startsWith('/config') ||
      req.path.startsWith('/test-agents') ||
      req.path.startsWith('/generate-audio')) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 404 handler for API routes only
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.originalUrl
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`TinyEd backend server running on port ${PORT}`);
  logger.info(`Environment: ${config.NODE_ENV}`);
  logger.info(`Audio files served from: /audio`);
  
  if (!config.isValid()) {
    logger.warn('⚠️  Server started with missing API keys. Some features may not work.');
  }
});

module.exports = app;
