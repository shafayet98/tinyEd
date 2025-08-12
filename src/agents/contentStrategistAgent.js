const { OpenAI } = require('openai');

class ContentStrategistAgent {
  constructor() {
    this.name = 'Content Strategist Agent';
    this.role = 'Educational Content Strategist';
    this.goal = 'Structure research data into an engaging 2-minute educational narrative';
    this.backstory = 'You are an expert in educational content design with deep knowledge of learning psychology and storytelling. You excel at creating compelling learning experiences that are both informative and memorable.';
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  /**
   * Main execution method for the Content Strategist Agent
   * 
   * What it does:
   * - Takes research data and structures it into an educational narrative
   * - Creates learning objectives and key messages for the content
   * - Designs the flow and timing for a 2-minute audio lesson
   * - Prepares structured data for the script writer
   * 
   * How it works:
   * 1. Receives research data with facts, details, and context
   * 2. Uses GPT to create educational structure with 4 main sections
   * 3. Defines clear learning objectives (what listeners will learn)
   * 4. Identifies key messages to emphasize throughout content
   * 5. Creates narrative arc and timing breakdown for each section
   * 6. Returns enhanced data object with educational structure
   * 
   * @param {Object} researchData - Structured research from Research Agent
   * @returns {Object} Enhanced data with educational structure and objectives
   */
  async execute(researchData) {
    console.log(`📋 Content Strategist: Creating structure for "${researchData.topic}"`);
    
    try {
      // Create educational structure
      const contentStructure = await this.createContentStructure(researchData);
      
      console.log(`✅ Content Strategist: Completed structure for "${researchData.topic}"`);
      
      return {
        ...researchData,
        structure: contentStructure.structure,
        learningObjectives: contentStructure.learningObjectives,
        keyMessages: contentStructure.keyMessages,
        narrative: contentStructure.narrative,
        timing: contentStructure.timing
      };
      
    } catch (error) {
      console.error('❌ Content Strategist Error:', error.message);
      throw error;
    }
  }

  /**
   * Creates educational content structure using GPT analysis
   * 
   * What it does:
   * - Transforms research data into a structured educational format
   * - Designs a 4-section narrative arc for optimal learning
   * - Creates specific learning objectives and key messages
   * - Plans timing and flow for engaging 2-minute audio
   * 
   * How it works:
   * 1. Constructs detailed prompt with research data and requirements
   * 2. Sends to GPT-3.5-turbo with instructions for TED-Ed style structure
   * 3. Requests JSON output with specific educational components:
   *    - STRUCTURE: 4 sections (Hook, Context, Core Content, Conclusion)
   *    - LEARNING_OBJECTIVES: What listeners will learn
   *    - KEY_MESSAGES: Most important points to emphasize
   *    - NARRATIVE: Overall story arc connecting sections
   *    - TIMING: Detailed breakdown of section timing
   * 4. Validates GPT response and ensures required fields exist
   * 5. Falls back to default structure if GPT analysis fails
   * 
   * @param {Object} researchData - Research data from previous agent
   * @returns {Object} Educational structure with objectives, messages, timing
   */
  async createContentStructure(researchData) {
    try {
      const prompt = `
You are an educational content strategist creating a structure for a 2-minute educational audio lesson. 

Topic: ${researchData.topic}
Category: ${researchData.category}
Source: ${researchData.sourceArticle}

Research Data:
Key Facts: ${JSON.stringify(researchData.keyFacts)}
Interesting Details: ${JSON.stringify(researchData.interestingDetails)}
Context: ${researchData.context}

Create a compelling 2-minute educational audio structure following this format:

STRUCTURE (4 sections, each ~30 seconds):
1. Hook (0-30s): Attention-grabbing opening
2. Context (30-60s): Essential background 
3. Core Content (60-90s): Main educational points
4. Conclusion (90-120s): Summary and takeaway

LEARNING_OBJECTIVES: 2-3 specific things listeners will learn
KEY_MESSAGES: 3-4 most important points to emphasize
NARRATIVE: Overall story arc that connects the sections
TIMING: Detailed breakdown of what happens when

Make it engaging like TED-Ed videos: use storytelling, analogies, and surprising facts. 
Ensure it's educational but not boring. Target general audience.

Format as JSON with keys: structure, learningObjectives, keyMessages, narrative, timing
`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.8,
        max_tokens: 1000
      });

      const result = JSON.parse(completion.choices[0].message.content);
      
      // Validate structure
      if (!result.structure || !result.learningObjectives) {
        throw new Error('Invalid structure generated');
      }
      
      return {
        structure: result.structure || this.getDefaultStructure(),
        learningObjectives: result.learningObjectives || [],
        keyMessages: result.keyMessages || [],
        narrative: result.narrative || 'A structured educational journey through the topic.',
        timing: result.timing || this.getDefaultTiming()
      };
      
    } catch (error) {
      console.error('Content structure creation error:', error.message);
      // Fallback to default structure
      return this.getDefaultStructure();
    }
  }

  /**
   * Provides fallback default structure when GPT analysis fails
   * 
   * What it does:
   * - Returns a basic educational structure template
   * - Ensures the system continues working even if GPT fails
   * - Provides standard 4-section format for educational content
   * 
   * How it works:
   * 1. Defines basic structure with Hook, Context, Core Content, Conclusion
   * 2. Sets generic learning objectives for any topic
   * 3. Provides placeholder key messages
   * 4. Creates standard narrative progression
   * 5. Sets timing breakdown for 2-minute format
   * 6. Used as backup when createContentStructure encounters errors
   * 
   * @returns {Object} Default educational structure template
   */
  getDefaultStructure() {
    return {
      structure: {
        hook: 'An engaging opening that captures attention',
        context: 'Essential background information',
        coreContent: 'Main educational points and facts',
        conclusion: 'Summary and memorable takeaway'
      },
      learningObjectives: [
        'Understand the basic concept',
        'Learn key facts',
        'Appreciate the significance'
      ],
      keyMessages: [
        'Main point 1',
        'Main point 2', 
        'Main point 3'
      ],
      narrative: 'A clear educational progression from introduction to conclusion.',
      timing: {
        'hook': '0-30 seconds',
        'context': '30-60 seconds',
        'coreContent': '60-90 seconds',
        'conclusion': '90-120 seconds'
      }
    };
  }

  /**
   * Provides default timing structure for educational content
   * 
   * What it does:
   * - Returns standard timing breakdown for 2-minute audio format
   * - Ensures consistent timing structure across all content
   * - Used as fallback when main structure creation fails
   * 
   * How it works:
   * 1. Defines 4 equal sections of ~30 seconds each
   * 2. Hook: 0-30s for grabbing attention
   * 3. Context: 30-60s for background information
   * 4. Core Content: 60-90s for main educational points
   * 5. Conclusion: 90-120s for summary and takeaway
   * 
   * @returns {Object} Default timing structure object
   */
  getDefaultTiming() {
    return {
      'hook': '0-30 seconds',
      'context': '30-60 seconds', 
      'coreContent': '60-90 seconds',
      'conclusion': '90-120 seconds'
    };
  }

  /**
   * Validates educational structure contains required sections
   * 
   * What it does:
   * - Checks if structure has all necessary educational components
   * - Ensures data integrity before passing to next agent
   * - Validates presence of core structure sections
   * 
   * How it works:
   * 1. Defines array of required section names
   * 2. Checks if structure object contains all required sections
   * 3. Validates that each section has content
   * 4. Returns boolean indicating structure validity
   * 5. Used for quality assurance of generated structures
   * 
   * @param {Object} structure - Educational structure to validate
   * @returns {boolean} True if structure is valid, false otherwise
   */
  validateStructure(structure) {
    const requiredSections = ['hook', 'context', 'coreContent', 'conclusion'];
    return requiredSections.every(section => 
      structure.structure && structure.structure[section]
    );
  }
}

module.exports = ContentStrategistAgent;
