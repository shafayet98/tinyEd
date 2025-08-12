const { OpenAI } = require('openai');

class ScriptWriterAgent {
  constructor() {
    this.name = 'Script Writer Agent';
    this.role = 'Educational Script Writer';
    this.goal = 'Transform structured content into an engaging, conversational 2-minute audio script';
    this.backstory = 'You are a master scriptwriter specializing in educational content. You have years of experience writing for educational shows, documentaries, and audio content. You know how to make complex topics accessible and engaging through storytelling, analogies, and conversational tone.';
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  /**
   * Main execution method for the Script Writer Agent
   * 
   * What it does:
   * - Transforms structured educational content into conversational audio script
   * - Creates engaging, TED-Ed style narrative for 2-minute audio
   * - Ensures proper word count and timing for audio format
   * - Validates and refines script quality before final output
   * 
   * How it works:
   * 1. Receives structured data with educational objectives and content
   * 2. Generates initial script using GPT with specific audio requirements
   * 3. Validates script length (280-320 words for ~2 minutes)
   * 4. Refines script if word count or timing is off target
   * 5. Analyzes script sections for structure validation
   * 6. Returns final script with metadata for audio production
   * 
   * @param {Object} structuredData - Educational structure from Content Strategist
   * @returns {Object} Enhanced data with final script and metadata
   */
  async execute(structuredData) {
    console.log(`✍️ Script Writer: Writing script for "${structuredData.topic}"`);
    
    try {
      // Generate the full script
      const script = await this.generateScript(structuredData);
      
      // Validate script timing and quality
      const validatedScript = await this.validateAndRefineScript(script, structuredData.topic);
      
      console.log(`✅ Script Writer: Completed script for "${structuredData.topic}"`);
      
      return {
        ...structuredData,
        finalScript: validatedScript.script,
        wordCount: validatedScript.wordCount,
        estimatedDuration: validatedScript.estimatedDuration,
        scriptSections: validatedScript.sections
      };
      
    } catch (error) {
      console.error('❌ Script Writer Error:', error.message);
      throw error;
    }
  }

  /**
   * Generates the complete educational audio script using GPT
   * 
   * What it does:
   * - Creates conversational script from structured educational content
   * - Follows TED-Ed style guidelines for engaging audio content
   * - Ensures script is optimized for audio-only format
   * - Incorporates storytelling elements and natural speech patterns
   * 
   * How it works:
   * 1. Constructs comprehensive prompt with all educational content
   * 2. Includes structure, objectives, facts, and interesting details
   * 3. Sets specific requirements:
   *    - 280-320 words for exactly 2 minutes
   *    - Conversational tone like talking to a friend
   *    - No visual references (audio-only)
   *    - Natural pauses and speech patterns
   * 4. Defines 4-section structure (Hook, Context, Core, Conclusion)
   * 5. Sends to GPT-3.5-turbo with high creativity temperature
   * 6. Returns raw script text ready for validation
   * 
   * @param {Object} data - Structured educational content with objectives
   * @returns {string} Generated educational audio script
   * @throws {Error} If script generation fails
   */
  async generateScript(data) {
    try {
      const prompt = `
You are writing a 2-minute educational audio script in the style of TED-Ed videos.

Topic: ${data.topic}
Category: ${data.category}

Content Structure:
${JSON.stringify(data.structure, null, 2)}

Learning Objectives:
${JSON.stringify(data.learningObjectives, null, 2)}

Key Messages:
${JSON.stringify(data.keyMessages, null, 2)}

Research Facts:
${JSON.stringify(data.keyFacts, null, 2)}

Interesting Details:
${JSON.stringify(data.interestingDetails, null, 2)}

REQUIREMENTS:
- Write EXACTLY 2 minutes of audio content (approximately 280-320 words)
- Use conversational, engaging tone like you're talking to a curious friend
- Include storytelling elements, analogies, or metaphors
- Make complex topics accessible to general audience
- No visual references (this is audio-only)
- Include natural speech patterns and brief pauses
- Hook the listener immediately
- End with a memorable takeaway

STRUCTURE TO FOLLOW:
1. Hook (30s): Start with a question, surprising fact, or intriguing scenario
2. Context (30s): Provide essential background and why it matters
3. Core Content (60s): Main educational points with examples and details

Write the complete script as natural speech. Make the speech fun and interesting.
Use [PAUSE] markers for brief pauses. Focus on making it sound like an enthusiastic educator speaking, not reading. 

Return ONLY the script text, no additional formatting or metadata.
`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.8,
        max_tokens: 1200
      });

      return completion.choices[0].message.content.trim();
      
    } catch (error) {
      console.error('Script generation error:', error.message);
      throw error;
    }
  }

  /**
   * Validates script quality and refines if necessary for optimal timing
   * 
   * What it does:
   * - Analyzes script word count and estimated audio duration
   * - Ensures script meets 2-minute target (280-320 words)
   * - Refines script if timing is off target
   * - Provides script section analysis for quality assurance
   * 
   * How it works:
   * 1. Counts words and calculates duration (150 words per minute)
   * 2. Checks if word count is within optimal range (250-350 words)
   * 3. Checks if duration is within target range (100-140 seconds)
   * 4. If out of range, calls refineScript to adjust length
   * 5. Recursively validates refined script until optimal
   * 6. Analyzes script sections for structure breakdown
   * 7. Returns validated script with metadata
   * 8. Falls back to original script if validation fails
   * 
   * @param {string} script - Generated script to validate
   * @param {string} topic - Topic name for refinement context
   * @returns {Object} Validated script with word count, duration, sections
   */
  async validateAndRefineScript(script, topic) {
    try {
      // Count words and estimate duration
      const words = script.split(/\s+/).filter(word => word.length > 0);
      const wordCount = words.length;
      const estimatedDuration = Math.round((wordCount / 150) * 60); // 150 words per minute average
      
      // If script is too long or too short, refine it
      if (wordCount < 250 || wordCount > 350 || estimatedDuration < 100 || estimatedDuration > 140) {
        console.log(`⚠️ Script needs refinement. Word count: ${wordCount}, Duration: ${estimatedDuration}s`);
        const refinedScript = await this.refineScript(script, topic, wordCount, estimatedDuration);
        return this.validateAndRefineScript(refinedScript, topic);
      }
      
      // Split script into sections for analysis
      const sections = this.analyzeScriptSections(script);
      
      return {
        script: script,
        wordCount: wordCount,
        estimatedDuration: estimatedDuration,
        sections: sections
      };
      
    } catch (error) {
      console.error('Script validation error:', error.message);
      // Return original script if validation fails
      const words = script.split(/\s+/).length;
      return {
        script: script,
        wordCount: words,
        estimatedDuration: Math.round((words / 150) * 60),
        sections: ['Introduction', 'Main Content', 'Conclusion']
      };
    }
  }

  /**
   * Refines script length to meet exact 2-minute timing requirements
   * 
   * What it does:
   * - Adjusts script length when word count is outside optimal range
   * - Expands short scripts with more details and examples
   * - Condenses long scripts while preserving key information
   * - Maintains educational value and conversational tone
   * 
   * How it works:
   * 1. Determines if script needs expansion (< 250 words) or condensing (> 350 words)
   * 2. Sets target word count based on current length:
   *    - Expand: 300-320 words for short scripts
   *    - Condense: 280-300 words for long scripts
   * 3. Constructs refinement prompt with specific instructions
   * 4. Sends to GPT with current script and target requirements
   * 5. Returns refined script or original if refinement fails
   * 6. Used iteratively until optimal word count is achieved
   * 
   * @param {string} script - Current script to refine
   * @param {string} topic - Topic for context in refinement
   * @param {number} currentWordCount - Current word count
   * @param {number} currentDuration - Current estimated duration in seconds
   * @returns {string} Refined script text
   */
  async refineScript(script, topic, currentWordCount, currentDuration) {
    try {
      const targetAction = currentWordCount < 250 ? 'expand' : 'condense';
      const targetWords = targetAction === 'expand' ? '300-320' : '280-300';
      
      const prompt = `
Please ${targetAction} this 2-minute educational audio script about "${topic}" to be exactly ${targetWords} words.

Current script (${currentWordCount} words, ~${currentDuration}s):
${script}

REQUIREMENTS:
- Target: ${targetWords} words for exactly 2 minutes
- Maintain educational value and engaging tone
- Keep the conversational style
- Preserve key information
- ${targetAction === 'expand' ? 'Add more examples, details, or explanations' : 'Remove unnecessary words while keeping all key points'}

Return ONLY the revised script text.
`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 1000
      });

      return completion.choices[0].message.content.trim();
      
    } catch (error) {
      console.error('Script refinement error:', error.message);
      return script; // Return original if refinement fails
    }
  }

  /**
   * Analyzes script structure and identifies educational sections
   * 
   * What it does:
   * - Breaks down script into logical sections for analysis
   * - Maps sentences to the 4-part educational structure
   * - Provides section breakdown for quality assurance
   * - Helps validate proper educational flow
   * 
   * How it works:
   * 1. Splits script into sentences using punctuation markers
   * 2. Filters out empty sentences and calculates total count
   * 3. If very short (≤4 sentences), returns single complete script
   * 4. Divides sentences into 4 equal sections:
   *    - Hook: Opening sentences to grab attention
   *    - Context: Background and setup sentences
   *    - Core Content: Main educational content sentences
   *    - Conclusion: Summary and takeaway sentences
   * 5. Returns array of section descriptions with sentence ranges
   * 
   * @param {string} script - Complete script to analyze
   * @returns {Array} Array of section descriptions with sentence ranges
   */
  analyzeScriptSections(script) {
    // Simple analysis to identify script sections
    const sentences = script.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const totalSentences = sentences.length;
    
    if (totalSentences <= 4) {
      return ['Complete Script'];
    }
    
    const sectionSize = Math.ceil(totalSentences / 4);
    return [
      `Hook (sentences 1-${sectionSize})`,
      `Context (sentences ${sectionSize + 1}-${sectionSize * 2})`,
      `Core Content (sentences ${sectionSize * 2 + 1}-${sectionSize * 3})`,
      `Conclusion (sentences ${sectionSize * 3 + 1}-${totalSentences})`
    ];
  }

  /**
   * Formats script for optimal audio generation
   * 
   * What it does:
   * - Cleans up script text for text-to-speech processing
   * - Replaces pause markers with natural speech pauses
   * - Normalizes whitespace for consistent audio output
   * - Prepares script for final audio production
   * 
   * How it works:
   * 1. Replaces [PAUSE] markers with ellipsis and space for natural pauses
   * 2. Normalizes multiple whitespace characters to single spaces
   * 3. Trims leading and trailing whitespace
   * 4. Returns clean script ready for TTS processing
   * 5. Used by Audio Producer Agent for final audio generation
   * 
   * @param {string} script - Raw script with pause markers
   * @returns {string} Cleaned script optimized for audio generation
   */
  formatScriptForAudio(script) {
    // Clean up script for audio generation
    return script
      .replace(/\[PAUSE\]/g, '... ') // Replace pause markers with brief pause
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }
}

module.exports = ScriptWriterAgent;
