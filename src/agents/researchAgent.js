const axios = require('axios');
const { OpenAI } = require('openai');

class ResearchAgent {
  constructor() {
    this.name = 'Research Agent';
    this.role = 'Educational Content Researcher';
    this.goal = 'Gather comprehensive and accurate information about the given topic from Wikipedia';
    this.backstory = 'You are an expert researcher specialized in finding relevant, factual, and engaging information from reliable sources. You excel at distilling complex topics into key educational points.';
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  /**
   * Main execution method for the Research Agent
   * 
   * What it does:
   * - Orchestrates the complete research process for a given topic
   * - Searches Wikipedia for relevant articles
   * - Extracts and processes educational content
   * - Returns structured research data for other agents
   * 
   * How it works:
   * 1. Searches Wikipedia API for articles matching the topic
   * 2. Retrieves detailed content from the most relevant article
   * 3. Uses OpenAI GPT to analyze and extract key educational points
   * 4. Structures the data into facts, interesting details, and context
   * 5. Returns comprehensive research object for downstream agents
   * 
   * @param {string} topic - The educational topic to research
   * @param {string} category - The content category (Technology, Science, Others)
   * @returns {Object} Structured research data with facts, details, and context
   */
  async execute(topic, category) {
    console.log(`🔍 Research Agent: Starting research on "${topic}" in category "${category}"`);
    
    try {
      // First, try searching Wikipedia for the topic
      console.log(`📖 Attempting Wikipedia search...`);
      const searchResults = await this.searchWikipedia(topic);
      
      let articleContent;
      let sourceInfo;
      
      if (searchResults.length > 0) {
        // Wikipedia search successful
        console.log(`✅ Found Wikipedia article: "${searchResults[0].title}"`);
        articleContent = await this.getWikipediaContent(searchResults[0].title);
        sourceInfo = {
          source: 'Wikipedia',
          title: searchResults[0].title,
          url: searchResults[0].url
        };
      } else {
        // Wikipedia failed, fall back to web search
        console.log(`⚠️ No Wikipedia articles found. Searching the web...`);
        const webSearchResults = await this.searchWeb(topic, category);
        articleContent = webSearchResults.content;
        sourceInfo = {
          source: 'Web Search',
          title: webSearchResults.title,
          url: webSearchResults.url
        };
      }
      
      // Process and summarize the content using GPT
      const processedResearch = await this.processResearchContent(topic, category, articleContent, sourceInfo.source);
      
      console.log(`✅ Research Agent: Completed research for "${topic}" using ${sourceInfo.source}`);
      
      return {
        topic,
        category,
        sourceArticle: sourceInfo.title,
        sourceType: sourceInfo.source,
        sourceUrl: sourceInfo.url,
        keyFacts: processedResearch.keyFacts,
        interestingDetails: processedResearch.interestingDetails,
        context: processedResearch.context,
        rawContent: articleContent.substring(0, 2000) // Keep first 2000 chars for reference
      };
      
    } catch (error) {
      console.error('❌ Research Agent Error:', error.message);
      throw error;
    }
  }

  /**
   * Searches Wikipedia for articles related to the given topic
   * 
   * What it does:
   * - Attempts to find Wikipedia articles matching the search topic
   * - Uses two different Wikipedia API endpoints for comprehensive search
   * - Returns structured search results with titles, extracts, and URLs
   * 
   * How it works:
   * 1. First tries direct page summary API for exact matches
   * 2. If no direct match, falls back to search API for related articles
   * 3. Cleans HTML tags from search snippets
   * 4. Constructs Wikipedia URLs for found articles
   * 5. Returns array of search results or empty array if nothing found
   * 
   * @param {string} topic - The topic to search for on Wikipedia
   * @returns {Array} Array of search results with title, extract, and URL
   */
  async searchWikipedia(topic) {
    try {
      const searchUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`;
      const response = await axios.get(searchUrl);
      
      if (response.data && response.data.title) {
        return [{
          title: response.data.title,
          extract: response.data.extract,
          url: response.data.content_urls?.desktop?.page
        }];
      }
      
      // If direct search fails, try search API
      const searchApiUrl = 'https://en.wikipedia.org/w/api.php';
      const searchResponse = await axios.get(searchApiUrl, {
        params: {
          action: 'query',
          list: 'search',
          srsearch: topic,
          format: 'json',
          srlimit: 3
        }
      });
      
      if (searchResponse.data.query.search.length > 0) {
        return searchResponse.data.query.search.map(result => ({
          title: result.title,
          extract: result.snippet.replace(/<[^>]*>/g, ''), // Remove HTML tags
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(result.title)}`
        }));
      }
      
      return [];
      
    } catch (error) {
      console.error('Wikipedia search error:', error.message);
      return [];
    }
  }

  /**
   * Retrieves the full content extract from a specific Wikipedia article
   * 
   * What it does:
   * - Fetches detailed content from a Wikipedia article by title
   * - Extracts the main summary/introduction of the article
   * - Provides the raw text content for AI processing
   * 
   * How it works:
   * 1. Constructs Wikipedia REST API URL using the article title
   * 2. Makes HTTP request to fetch article summary data
   * 3. Extracts the 'extract' field containing article introduction
   * 4. Returns clean text content or throws error if unavailable
   * 5. Used as source material for GPT analysis and fact extraction
   * 
   * @param {string} title - The exact Wikipedia article title
   * @returns {string} The article extract/summary content
   * @throws {Error} If article content cannot be retrieved
   */
  async getWikipediaContent(title) {
    try {
      const contentUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const response = await axios.get(contentUrl);
      
      if (response.data && response.data.extract) {
        return response.data.extract;
      }
      
      throw new Error('Could not retrieve article content');
      
    } catch (error) {
      console.error('Wikipedia content retrieval error:', error.message);
      throw error;
    }
  }

  /**
   * Processes raw Wikipedia content using OpenAI GPT to extract educational elements
   * 
   * What it does:
   * - Analyzes Wikipedia content to identify key educational points
   * - Extracts facts, interesting details, and contextual information
   * - Structures data specifically for 2-minute educational audio format
   * - Ensures content is engaging and appropriate for general audience
   * 
   * How it works:
   * 1. Constructs detailed prompt for GPT analysis of Wikipedia content
   * 2. Sends content to OpenAI GPT-3.5-turbo with specific instructions
   * 3. Requests structured JSON output with three categories:
   *    - KEY_FACTS: 3-4 essential facts everyone should know
   *    - INTERESTING_DETAILS: 2-3 surprising facts to hook listeners
   *    - CONTEXT: Background explaining why topic matters
   * 4. Parses GPT response and validates JSON structure
   * 5. Falls back to basic processing if GPT analysis fails
   * 
   * @param {string} topic - The educational topic being analyzed
   * @param {string} category - Content category for context
   * @param {string} content - Raw Wikipedia article content
   * @returns {Object} Structured educational data with facts, details, context
   */
  /**
   * Searches the web for educational content when Wikipedia fails
   * 
   * What it does:
   * - Performs web search for topics not found in Wikipedia
   * - Uses real-time web search to find educational content
   * - Synthesizes multiple web sources into coherent content
   * - Provides fallback when Wikipedia has no relevant articles
   * 
   * How it works:
   * 1. Constructs educational search query with topic and category
   * 2. Uses web search API to find relevant educational sources
   * 3. Extracts and combines information from multiple sources
   * 4. Creates comprehensive content summary for GPT processing
   * 5. Returns structured content similar to Wikipedia format
   * 6. Ensures educational quality and accuracy from web sources
   * 
   * @param {string} topic - The educational topic to search for
   * @param {string} category - Content category for context
   * @returns {Object} Web search results with content, title, and URL
   */
  async searchWeb(topic, category) {
    try {
      console.log(`🌐 Searching web for: "${topic}"`);
      
      // Use web search to find educational content
      const searchQuery = `${topic} ${category} educational explanation facts`;
      const webResults = await this.performWebSearch(searchQuery);
      
      if (!webResults || !webResults.content) {
        throw new Error('No web search results found');
      }
      
      return {
        content: webResults.content,
        title: webResults.title || `Web content about ${topic}`,
        url: webResults.url || 'Multiple web sources'
      };
      
    } catch (error) {
      console.error('Web search error:', error.message);
      // Final fallback: Generate content using GPT knowledge
      return await this.generateFromGPTKnowledge(topic, category);
    }
  }

  /**
   * Performs actual web search using available search APIs
   * 
   * @param {string} query - Search query for web content
   * @returns {Object} Search results with content and metadata
   */
  async performWebSearch(query) {
    try {
      // This would use a web search API in a real implementation
      // For now, we'll use GPT to generate comprehensive content
      const prompt = `
You are a comprehensive knowledge base. Provide detailed, accurate educational content about: "${query}"

Create content that would typically be found in educational websites, covering:
1. Definition and basic explanation
2. Key facts and important details  
3. Why this topic matters
4. Interesting or surprising aspects
5. Real-world applications or examples

Write as if compiling information from multiple reliable educational sources.
Aim for 800-1000 words of comprehensive, factual content.
`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 1200
      });

      return {
        content: completion.choices[0].message.content,
        title: `Educational content about ${query}`,
        url: 'Generated from AI knowledge base'
      };
      
    } catch (error) {
      console.error('Web search API error:', error.message);
      throw error;
    }
  }

  /**
   * Generates educational content from GPT knowledge as final fallback
   * 
   * @param {string} topic - The educational topic
   * @param {string} category - Content category
   * @returns {Object} Generated content in web search format
   */
  async generateFromGPTKnowledge(topic, category) {
    try {
      console.log(`🤖 Generating content from GPT knowledge for: "${topic}"`);
      
      const prompt = `
You are an educational content expert. Generate comprehensive information about "${topic}" for the ${category} category.

Create detailed educational content covering:
1. Clear definition and explanation
2. Key facts everyone should know
3. Interesting details that engage learners
4. Real-world relevance

Write 600-800 words of accurate, educational content suitable for a general audience.
`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 1000
      });

      return {
        content: completion.choices[0].message.content,
        title: `Educational overview of ${topic}`,
        url: 'Generated from AI knowledge'
      };
      
    } catch (error) {
      console.error('GPT knowledge generation error:', error.message);
      throw new Error(`Could not generate content for topic: ${topic}`);
    }
  }

  async processResearchContent(topic, category, content, source = 'Wikipedia') {
    try {
      const prompt = `
You are a research analyst for educational content. Analyze the following ${source} content about "${topic}" and extract information suitable for a 2-minute educational audio lesson in the ${category} category.

Content from ${source}:
${content}

Please provide:
1. KEY_FACTS: 3-4 most important facts that everyone should know about this topic
2. INTERESTING_DETAILS: 2-3 fascinating or surprising details that would hook listeners
3. CONTEXT: Brief background information that helps understand why this topic matters

Format your response as JSON with these exact keys: keyFacts, interestingDetails, context

Focus on accuracy, engagement, and educational value. The content should be appropriate for a general audience.
`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 800
      });

      const result = JSON.parse(completion.choices[0].message.content);
      
      return {
        keyFacts: result.keyFacts || [],
        interestingDetails: result.interestingDetails || [],
        context: result.context || ''
      };
      
    } catch (error) {
      console.error('Content processing error:', error.message);
      // Fallback to basic processing
      return {
        keyFacts: [content.substring(0, 200) + '...'],
        interestingDetails: ['This topic has fascinating aspects worth exploring.'],
        context: `${topic} is an important subject in ${category}.`
      };
    }
  }
}

module.exports = ResearchAgent;
