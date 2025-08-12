const axios = require('axios');
const fs = require('fs');
const path = require('path');

class AudioProducerAgent {
  constructor() {
    this.name = 'Audio Producer Agent';
    this.role = 'Audio Content Producer';
    this.goal = 'Convert educational scripts into high-quality audio using ElevenLabs TTS';
    this.backstory = 'You are an audio production specialist with expertise in text-to-speech technology and audio optimization. You ensure every audio output is clear, engaging, and professionally produced.';
    this.elevenlabsApiKey = process.env.ELEVENLABS_API_KEY;
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL'; // Default Bella voice
    this.audioDir = path.join(__dirname, '../../audio');
    
    // Ensure audio directory exists
    this.ensureAudioDirectory();
  }

  /**
   * Main execution method for the Audio Producer Agent
   * 
   * What it does:
   * - Converts educational script into high-quality audio using ElevenLabs TTS
   * - Optimizes script for text-to-speech pronunciation
   * - Generates and saves MP3 audio file
   * - Provides audio metadata and URL for frontend access
   * 
   * How it works:
   * 1. Validates ElevenLabs API configuration exists
   * 2. Optimizes script text for better TTS pronunciation
   * 3. Calls ElevenLabs API to generate audio from script
   * 4. Generates unique filename based on topic and timestamp
   * 5. Saves audio buffer to local filesystem
   * 6. Extracts metadata (file size, duration, format)
   * 7. Returns enhanced data with audio URL and metadata
   * 
   * @param {Object} scriptData - Final script data from Script Writer Agent
   * @returns {Object} Complete data with audio URL and metadata
   * @throws {Error} If ElevenLabs API key missing or audio generation fails
   */
  async execute(scriptData) {
    console.log(`🎵 Audio Producer: Generating audio for "${scriptData.topic}"`);
    
    try {
      // Validate ElevenLabs configuration
      if (!this.elevenlabsApiKey) {
        throw new Error('ElevenLabs API key not configured');
      }

      // Format script for optimal TTS
      const optimizedScript = this.optimizeScriptForTTS(scriptData.finalScript);
      
      // Generate audio using ElevenLabs
      const audioBuffer = await this.generateAudio(optimizedScript);
      
      // Save audio file
      const audioFilename = this.generateFilename(scriptData.topic);
      const audioPath = await this.saveAudioFile(audioBuffer, audioFilename);
      
      // Get audio metadata
      const audioMetadata = await this.getAudioMetadata(audioPath);
      
      console.log(`✅ Audio Producer: Completed audio generation for "${scriptData.topic}"`);
      
      return {
        ...scriptData,
        audioUrl: `/audio/${audioFilename}`,
        audioPath: audioPath,
        audioMetadata: audioMetadata,
        generationTimestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Audio Producer Error:', error.message);
      throw error;
    }
  }

  /**
   * Generates audio from text using ElevenLabs Text-to-Speech API
   * 
   * What it does:
   * - Sends optimized script text to ElevenLabs TTS service
   * - Configures voice settings for educational content
   * - Handles API communication and error responses
   * - Returns audio data as buffer for file saving
   * 
   * How it works:
   * 1. Constructs ElevenLabs API URL with configured voice ID
   * 2. Prepares request data with text and voice settings:
   *    - Model: eleven_monolingual_v1 for English content
   *    - Stability: 0.5 for consistent voice quality
   *    - Similarity: 0.8 for voice authenticity
   *    - Style: 0.2 for neutral educational tone
   *    - Speaker boost: true for clear audio
   * 3. Sends POST request with API key authentication
   * 4. Handles different error types (API, network, general)
   * 5. Returns audio buffer or throws descriptive error
   * 
   * @param {string} text - Optimized script text for TTS
   * @returns {Buffer} Audio data buffer in MP3 format
   * @throws {Error} If API call fails or returns non-200 status
   */
  async generateAudio(text) {
    try {
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${this.voiceId}`;
      
      const requestData = {
        text: text,
        model_id: "eleven_monolingual_v1",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8,
          style: 0.2,
          use_speaker_boost: true
        }
      };

      console.log(`🔊 Sending TTS request to ElevenLabs...`);
      
      const response = await axios.post(url, requestData, {
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': this.elevenlabsApiKey
        },
        responseType: 'arraybuffer',
        timeout: 60000 // 60 second timeout
      });

      if (response.status === 200) {
        console.log(`✅ Audio generated successfully`);
        return Buffer.from(response.data);
      } else {
        throw new Error(`ElevenLabs API returned status ${response.status}`);
      }
      
    } catch (error) {
      if (error.response) {
        console.error('ElevenLabs API Error:', error.response.status, error.response.data);
        throw new Error(`ElevenLabs API error: ${error.response.status}`);
      } else if (error.request) {
        console.error('Network error:', error.message);
        throw new Error('Network error communicating with ElevenLabs');
      } else {
        console.error('Audio generation error:', error.message);
        throw error;
      }
    }
  }

  /**
   * Saves audio buffer to local filesystem as MP3 file
   * 
   * What it does:
   * - Writes audio data buffer to disk as MP3 file
   * - Creates file in designated audio directory
   * - Provides file path for URL generation and metadata
   * - Handles file system errors gracefully
   * 
   * How it works:
   * 1. Constructs full file path using audio directory and filename
   * 2. Uses Node.js fs.promises.writeFile for async file writing
   * 3. Writes binary audio buffer directly to disk
   * 4. Logs successful save with full file path
   * 5. Returns file path for further processing
   * 6. Throws descriptive error if file save fails
   * 
   * @param {Buffer} audioBuffer - Binary audio data from ElevenLabs
   * @param {string} filename - Generated unique filename for the audio
   * @returns {string} Full path to saved audio file
   * @throws {Error} If file save operation fails
   */
  async saveAudioFile(audioBuffer, filename) {
    try {
      const filePath = path.join(this.audioDir, filename);
      await fs.promises.writeFile(filePath, audioBuffer);
      console.log(`💾 Audio saved to: ${filePath}`);
      return filePath;
    } catch (error) {
      console.error('File save error:', error.message);
      throw new Error(`Failed to save audio file: ${error.message}`);
    }
  }

  /**
   * Optimizes script text for better text-to-speech pronunciation
   * 
   * What it does:
   * - Transforms script text for optimal TTS pronunciation
   * - Handles abbreviations, numbers, and punctuation
   * - Adds natural pauses and breathing spaces
   * - Ensures clear and professional audio output
   * 
   * How it works:
   * 1. Replaces [PAUSE] markers with natural speech pauses (periods)
   * 2. Adds consistent spacing after punctuation marks
   * 3. Transforms common abbreviations for better pronunciation:
   *    - DNA → D.N.A., AI → A.I., API → A.P.I., etc.
   * 4. Handles 4-digit years (1969 → "19 69" for better pronunciation)
   * 5. Normalizes whitespace to single spaces
   * 6. Trims leading/trailing whitespace
   * 7. Returns optimized text ready for TTS processing
   * 
   * @param {string} script - Raw script text with pause markers
   * @returns {string} Optimized script for text-to-speech
   */
  optimizeScriptForTTS(script) {
    return script
      // Replace pause markers with natural breaks
      .replace(/\[PAUSE\]/g, '. ')
      // Add natural breathing spaces
      .replace(/([.!?])\s+/g, '$1 ')
      // Handle abbreviations for better pronunciation
      .replace(/\bDNA\b/g, 'D.N.A.')
      .replace(/\bRNA\b/g, 'R.N.A.')
      .replace(/\bAI\b/g, 'A.I.')
      .replace(/\bAPI\b/g, 'A.P.I.')
      .replace(/\bURL\b/g, 'U.R.L.')
      .replace(/\bHTTP\b/g, 'H.T.T.P.')
      .replace(/\bCEO\b/g, 'C.E.O.')
      .replace(/\bCTO\b/g, 'C.T.O.')
      // Handle numbers for better pronunciation
      .replace(/(\d{4})/g, (match) => {
        // Convert years like 1969 to "nineteen sixty-nine"
        const year = parseInt(match);
        if (year >= 1000 && year <= 2100) {
          return match.replace(/(\d{2})(\d{2})/, '$1 $2');
        }
        return match;
      })
      // Clean up extra whitespace
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Generates unique filename for audio file based on topic
   * 
   * What it does:
   * - Creates filesystem-safe filename from topic title
   * - Adds timestamp for uniqueness and chronological ordering
   * - Ensures consistent naming convention across all audio files
   * - Prevents filename conflicts and special character issues
   * 
   * How it works:
   * 1. Converts topic to lowercase for consistency
   * 2. Removes special characters (keeps only letters, numbers, spaces)
   * 3. Replaces spaces with underscores for filesystem compatibility
   * 4. Truncates to 50 characters to prevent overly long filenames
   * 5. Appends current timestamp for uniqueness
   * 6. Adds .mp3 extension for proper file type identification
   * 7. Returns complete filename ready for file saving
   * 
   * @param {string} topic - Educational topic title
   * @returns {string} Unique filename in format: sanitized_topic_timestamp.mp3
   */
  generateFilename(topic) {
    const sanitized = topic
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 50);
    
    const timestamp = Date.now();
    return `${sanitized}_${timestamp}.mp3`;
  }

  /**
   * Ensures audio directory exists for file storage
   * 
   * What it does:
   * - Checks if audio storage directory exists
   * - Creates directory structure if missing
   * - Sets up proper file storage location for generated audio
   * - Ensures system can save audio files successfully
   * 
   * How it works:
   * 1. Checks if audio directory path exists on filesystem
   * 2. If missing, creates directory with recursive option
   * 3. Recursive option creates parent directories if needed
   * 4. Logs directory creation for debugging purposes
   * 5. Called during agent initialization to setup storage
   * 6. Prevents file save errors due to missing directories
   * 
   * @returns {void} No return value, creates directory as side effect
   */
  ensureAudioDirectory() {
    if (!fs.existsSync(this.audioDir)) {
      fs.mkdirSync(this.audioDir, { recursive: true });
      console.log(`📁 Created audio directory: ${this.audioDir}`);
    }
  }

  /**
   * Extracts metadata from saved audio file
   * 
   * What it does:
   * - Gathers file information for API response and logging
   * - Provides file size, creation time, and format details
   * - Handles metadata extraction errors gracefully
   * - Returns structured metadata object for frontend use
   * 
   * How it works:
   * 1. Uses fs.promises.stat to get file system statistics
   * 2. Extracts file size in bytes and creation timestamp
   * 3. Formats file size into human-readable format (KB, MB, etc.)
   * 4. Sets standard format (MP3) and estimated duration
   * 5. Returns structured metadata object
   * 6. Falls back to default values if metadata extraction fails
   * 7. Used for API response and system monitoring
   * 
   * @param {string} audioPath - Full path to saved audio file
   * @returns {Object} Audio metadata with size, creation time, format
   */
  async getAudioMetadata(audioPath) {
    try {
      const stats = await fs.promises.stat(audioPath);
      return {
        fileSize: stats.size,
        fileSizeFormatted: this.formatFileSize(stats.size),
        created: stats.birthtime,
        format: 'mp3',
        estimatedDuration: '~2 minutes'
      };
    } catch (error) {
      console.error('Metadata extraction error:', error.message);
      return {
        fileSize: 0,
        fileSizeFormatted: 'Unknown',
        created: new Date(),
        format: 'mp3',
        estimatedDuration: '~2 minutes'
      };
    }
  }

  /**
   * Formats file size from bytes to human-readable format
   * 
   * What it does:
   * - Converts byte count to appropriate unit (KB, MB, GB)
   * - Provides user-friendly file size representation
   * - Handles different file size ranges automatically
   * - Returns formatted string for display purposes
   * 
   * How it works:
   * 1. Handles zero bytes case as special condition
   * 2. Uses 1024 as conversion factor (binary prefixes)
   * 3. Defines size unit array: Bytes, KB, MB, GB
   * 4. Calculates appropriate unit index using logarithm
   * 5. Divides bytes by appropriate power of 1024
   * 6. Rounds to 2 decimal places for readability
   * 7. Combines number with unit string for final format
   * 
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted file size (e.g., "1.23 MB", "456 KB")
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Tests connection to ElevenLabs API for system validation
   * 
   * What it does:
   * - Validates ElevenLabs API connectivity and authentication
   * - Checks if API key is working and service is available
   * - Provides system health check for audio generation capability
   * - Used for debugging and system monitoring
   * 
   * How it works:
   * 1. Makes test request to ElevenLabs voices endpoint
   * 2. Uses configured API key for authentication
   * 3. Sets 10-second timeout for connection test
   * 4. Checks response status for successful connection
   * 5. Logs success or failure for debugging
   * 6. Returns boolean indicating connection status
   * 7. Used by main crew for agent testing endpoint
   * 
   * @returns {boolean} True if connection successful, false otherwise
   */
  async testElevenLabsConnection() {
    try {
      const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
        headers: {
          'xi-api-key': this.elevenlabsApiKey
        },
        timeout: 10000
      });
      
      if (response.status === 200) {
        console.log('✅ ElevenLabs API connection successful');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ ElevenLabs API connection failed:', error.message);
      return false;
    }
  }

  /**
   * Retrieves available voices from ElevenLabs for voice selection
   * 
   * What it does:
   * - Fetches list of available TTS voices from ElevenLabs
   * - Provides voice options for different audio styles
   * - Enables voice customization for different content types
   * - Used for system configuration and voice management
   * 
   * How it works:
   * 1. Calls ElevenLabs voices API with authentication
   * 2. Extracts voice information from API response
   * 3. Maps voice data to simplified format:
   *    - voice_id: Unique identifier for TTS requests
   *    - name: Human-readable voice name
   *    - category: Voice type/style category
   * 4. Returns array of available voice options
   * 5. Falls back to empty array if API call fails
   * 6. Can be used to dynamically select voices for different content
   * 
   * @returns {Array} Array of voice objects with id, name, category
   */
  async getAvailableVoices() {
    try {
      const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
        headers: {
          'xi-api-key': this.elevenlabsApiKey
        }
      });
      
      return response.data.voices.map(voice => ({
        voice_id: voice.voice_id,
        name: voice.name,
        category: voice.category
      }));
    } catch (error) {
      console.error('Error fetching voices:', error.message);
      return [];
    }
  }
}

module.exports = AudioProducerAgent;
