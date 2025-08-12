const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

class Config {
  constructor() {
    this.validateEnvironment();
  }

  // Server Configuration
  get PORT() {
    return process.env.PORT || 3000;
  }

  get NODE_ENV() {
    return process.env.NODE_ENV || 'development';
  }

  // OpenAI Configuration
  get OPENAI_API_KEY() {
    return process.env.OPENAI_API_KEY;
  }

  // ElevenLabs Configuration
  get ELEVENLABS_API_KEY() {
    return process.env.ELEVENLABS_API_KEY;
  }

  get ELEVENLABS_VOICE_ID() {
    return process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL'; // Default Bella voice
  }

  // CrewAI Configuration
  get CREW_AI_LOG_LEVEL() {
    return process.env.CREW_AI_LOG_LEVEL || 'INFO';
  }

  // Application Configuration
  get AUDIO_DIR() {
    return path.join(__dirname, '../../audio');
  }

  get LOG_DIR() {
    return path.join(__dirname, '../../logs');
  }

  // Content Generation Settings
  get TARGET_DURATION_SECONDS() {
    return 120; // 2 minutes
  }

  get TARGET_WORD_COUNT() {
    return { min: 280, max: 320 };
  }

  get WORDS_PER_MINUTE() {
    return 150; // Average speaking rate
  }

  // Supported Categories
  get VALID_CATEGORIES() {
    return [
      {
        id: 'Technology',
        name: 'Technology',
        description: 'Tech innovations, programming, AI, and digital trends',
        keywords: ['technology', 'programming', 'ai', 'software', 'hardware', 'innovation']
      },
      {
        id: 'Science',
        name: 'Science',
        description: 'Physics, chemistry, biology, and scientific discoveries',
        keywords: ['science', 'physics', 'chemistry', 'biology', 'research', 'discovery']
      },
      {
        id: 'Others',
        name: 'Others',
        description: 'History, arts, culture, and general knowledge',
        keywords: ['history', 'culture', 'art', 'literature', 'philosophy', 'general']
      }
    ];
  }

  // API Rate Limits
  get RATE_LIMITS() {
    return {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 10 // Limit each IP to 10 requests per windowMs
    };
  }

  validateEnvironment() {
    const requiredVars = [
      'OPENAI_API_KEY',
      'ELEVENLABS_API_KEY'
    ];

    const missingVars = requiredVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
      console.warn('⚠️  Missing environment variables:', missingVars.join(', '));
      console.warn('⚠️  Please check your .env file');
      
      if (this.NODE_ENV === 'production') {
        throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
      }
    }
  }

  isValid() {
    return this.OPENAI_API_KEY && this.ELEVENLABS_API_KEY;
  }

  getPublicConfig() {
    return {
      categories: this.VALID_CATEGORIES,
      targetDuration: this.TARGET_DURATION_SECONDS,
      limits: {
        maxTopicLength: 100,
        processingTimeoutMs: 300000 // 5 minutes
      }
    };
  }
}

// Export singleton instance
module.exports = new Config();
