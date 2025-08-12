const ResearchAgent = require('../agents/researchAgent');
const ContentStrategistAgent = require('../agents/contentStrategistAgent');
const ScriptWriterAgent = require('../agents/scriptWriterAgent');
const AudioProducerAgent = require('../agents/audioProducerAgent');

class ContentGenerationCrew {
  constructor() {
    this.name = 'Educational Content Generation Crew';
    this.description = 'A multi-agent system for generating educational audio content';
    
    // Initialize agents
    this.researchAgent = new ResearchAgent();
    this.contentStrategistAgent = new ContentStrategistAgent();
    this.scriptWriterAgent = new ScriptWriterAgent();
    this.audioProducerAgent = new AudioProducerAgent();
    
    this.agents = [
      this.researchAgent,
      this.contentStrategistAgent,
      this.scriptWriterAgent,
      this.audioProducerAgent
    ];

    console.log('🚀 ContentGenerationCrew initialized with 4 agents');
  }

  async generateEducationalAudio(topic, category) {
    const startTime = Date.now();
    console.log(`\n🎯 Starting educational audio generation for: "${topic}" (${category})`);
    console.log('=' * 60);

    try {
      // Validate inputs
      this.validateInputs(topic, category);

      // Step 1: Research Phase
      console.log('\n📚 PHASE 1: Research & Data Gathering');
      const researchData = await this.executeResearchPhase(topic, category);

      // Step 2: Content Strategy Phase
      console.log('\n🎨 PHASE 2: Content Strategy & Structure');
      const structuredData = await this.executeContentStrategyPhase(researchData);

      // Step 3: Script Writing Phase
      console.log('\n✍️ PHASE 3: Script Writing & Optimization');
      const scriptData = await this.executeScriptWritingPhase(structuredData);

      // Step 4: Audio Production Phase
      console.log('\n🎵 PHASE 4: Audio Production & Generation');
      const finalResult = await this.executeAudioProductionPhase(scriptData);

      // Generate summary and metrics
      const completionTime = Date.now() - startTime;
      const summary = this.generateCompletionSummary(finalResult, completionTime);

      console.log('\n🎉 CONTENT GENERATION COMPLETED!');
      console.log('=' * 60);
      console.log(summary);

      return {
        success: true,
        topic: finalResult.topic,
        category: finalResult.category,
        audioUrl: finalResult.audioUrl,
        duration: finalResult.estimatedDuration,
        audioPath: finalResult.audioPath,
        metadata: {
          wordCount: finalResult.wordCount,
          processingTimeMs: completionTime,
          generatedAt: finalResult.generationTimestamp,
          agents: this.agents.map(agent => agent.name)
        },
        summary: summary
      };

    } catch (error) {
      const completionTime = Date.now() - startTime;
      console.error('\n❌ CONTENT GENERATION FAILED!');
      console.error('Error:', error.message);
      console.error(`Processing time: ${completionTime}ms`);
      
      throw new Error(`Content generation failed: ${error.message}`);
    }
  }

  async executeResearchPhase(topic, category) {
    try {
      console.log(`🔍 ${this.researchAgent.name} is researching: "${topic}"`);
      const researchData = await this.researchAgent.execute(topic, category);
      
      this.validateAgentOutput(researchData, 'research');
      console.log(`✅ Research completed. Found ${researchData.keyFacts.length} key facts`);
      
      return researchData;
    } catch (error) {
      console.error('Research phase failed:', error.message);
      throw new Error(`Research phase failed: ${error.message}`);
    }
  }

  async executeContentStrategyPhase(researchData) {
    try {
      console.log(`📋 ${this.contentStrategistAgent.name} is structuring content`);
      const structuredData = await this.contentStrategistAgent.execute(researchData);
      
      this.validateAgentOutput(structuredData, 'strategy');
      console.log(`✅ Content strategy completed. Created structure with ${structuredData.learningObjectives.length} learning objectives`);
      
      return structuredData;
    } catch (error) {
      console.error('Content strategy phase failed:', error.message);
      throw new Error(`Content strategy phase failed: ${error.message}`);
    }
  }

  async executeScriptWritingPhase(structuredData) {
    try {
      console.log(`✍️ ${this.scriptWriterAgent.name} is writing educational script`);
      const scriptData = await this.scriptWriterAgent.execute(structuredData);
      
      this.validateAgentOutput(scriptData, 'script');
      console.log(`✅ Script writing completed. Generated ${scriptData.wordCount} words (~${scriptData.estimatedDuration}s)`);
      
      return scriptData;
    } catch (error) {
      console.error('Script writing phase failed:', error.message);
      throw new Error(`Script writing phase failed: ${error.message}`);
    }
  }

  async executeAudioProductionPhase(scriptData) {
    try {
      console.log(`🎵 ${this.audioProducerAgent.name} is generating audio`);
      const finalResult = await this.audioProducerAgent.execute(scriptData);
      
      this.validateAgentOutput(finalResult, 'audio');
      console.log(`✅ Audio production completed. File: ${finalResult.audioUrl}`);
      
      return finalResult;
    } catch (error) {
      console.error('Audio production phase failed:', error.message);
      throw new Error(`Audio production phase failed: ${error.message}`);
    }
  }

  validateInputs(topic, category) {
    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      throw new Error('Topic is required and must be a non-empty string');
    }

    const validCategories = ['Technology', 'Science', 'Others'];
    if (!category || !validCategories.includes(category)) {
      throw new Error(`Category must be one of: ${validCategories.join(', ')}`);
    }

    if (topic.length > 100) {
      throw new Error('Topic must be 100 characters or less');
    }
  }

  validateAgentOutput(output, phase) {
    if (!output || typeof output !== 'object') {
      throw new Error(`${phase} phase produced invalid output`);
    }

    switch (phase) {
      case 'research':
        if (!output.topic || !output.keyFacts || !Array.isArray(output.keyFacts)) {
          throw new Error('Research phase missing required data');
        }
        break;

      case 'strategy':
        if (!output.structure || !output.learningObjectives) {
          throw new Error('Strategy phase missing required structure');
        }
        break;

      case 'script':
        if (!output.finalScript || !output.wordCount) {
          throw new Error('Script phase missing required script data');
        }
        if (output.wordCount < 200 || output.wordCount > 400) {
          console.warn(`⚠️ Script word count (${output.wordCount}) outside optimal range (200-400)`);
        }
        break;

      case 'audio':
        if (!output.audioUrl || !output.audioPath) {
          throw new Error('Audio phase missing required audio files');
        }
        break;
    }
  }

  generateCompletionSummary(result, processingTime) {
    return `
📊 GENERATION SUMMARY:
   Topic: ${result.topic}
   Category: ${result.category}
   Script: ${result.wordCount} words
   Duration: ~${result.estimatedDuration} seconds
   Processing Time: ${(processingTime / 1000).toFixed(2)}s
   Audio File: ${result.audioUrl}
   File Size: ${result.audioMetadata.fileSizeFormatted}

🤖 AGENTS INVOLVED:
   ${this.agents.map((agent, index) => `${index + 1}. ${agent.name}`).join('\n   ')}

✨ Ready for delivery!`;
  }

  async getCrewStatus() {
    return {
      name: this.name,
      agents: this.agents.map(agent => ({
        name: agent.name,
        role: agent.role,
        status: 'ready'
      })),
      totalAgents: this.agents.length,
      readyForExecution: true
    };
  }

  async testAllAgents() {
    console.log('🧪 Testing all agents...');
    const results = {};

    for (const agent of this.agents) {
      try {
        if (agent.name === 'Audio Producer Agent') {
          // Test ElevenLabs connection
          const isConnected = await agent.testElevenLabsConnection();
          results[agent.name] = isConnected ? 'connected' : 'connection_failed';
        } else {
          // For other agents, just check if they're properly initialized
          results[agent.name] = agent.name ? 'ready' : 'not_initialized';
        }
      } catch (error) {
        results[agent.name] = `error: ${error.message}`;
      }
    }

    return results;
  }
}

module.exports = ContentGenerationCrew;
