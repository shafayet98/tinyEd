# TinyEd - Educational Audio Generation Backend

A multi-agent system that generates educational audio content inspired by TED-Ed videos. Built with Node.js and powered by AI agents using CrewAI architecture.

## 🎯 Features

- **Multi-Agent System**: 4 specialized AI agents working together
- **Wikipedia Research**: Automatic fact gathering from reliable sources
- **Educational Content**: 2-minute structured audio lessons
- **Voice Generation**: High-quality TTS using ElevenLabs
- **Three Categories**: Technology, Science, and Others
- **RESTful API**: Simple integration with frontend applications

## 🤖 Agent Architecture

### 1. Research Agent 🔍
- **Role**: Educational Content Researcher
- **Task**: Gather comprehensive information from Wikipedia
- **Output**: Key facts, interesting details, and context

### 2. Content Strategist Agent 📋
- **Role**: Educational Content Strategist  
- **Task**: Structure research into engaging 2-minute narrative
- **Output**: Learning objectives, content structure, timing

### 3. Script Writer Agent ✍️
- **Role**: Educational Script Writer
- **Task**: Transform structure into conversational audio script
- **Output**: 280-320 word script optimized for 2-minute audio

### 4. Audio Producer Agent 🎵
- **Role**: Audio Content Producer
- **Task**: Convert script to high-quality audio using ElevenLabs
- **Output**: MP3 audio file with metadata

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- OpenAI API key
- ElevenLabs API key

### Installation

1. **Clone and install dependencies**
```bash
git clone <repository-url>
cd tinyEd
npm install
```

2. **Environment Setup**
```bash
cp env.example .env
# Edit .env with your API keys
```

3. **Required Environment Variables**
```env
OPENAI_API_KEY=your_openai_api_key_here
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
ELEVENLABS_VOICE_ID=your_preferred_voice_id
PORT=3000
NODE_ENV=development
```

4. **Start the server**
```bash
# Development
npm run dev

# Production
npm start
```

## 📡 API Endpoints

### Generate Educational Audio
```http
POST /generate-audio
Content-Type: application/json

{
  "topic": "Artificial Intelligence",
  "category": "Technology"
}
```

**Response:**
```json
{
  "success": true,
  "topic": "Artificial Intelligence",
  "category": "Technology",
  "audioUrl": "/audio/artificial_intelligence_1703123456789.mp3",
  "duration": 120,
  "metadata": {
    "wordCount": 295,
    "processingTimeMs": 45000,
    "generatedAt": "2023-12-20T15:30:45.123Z"
  }
}
```

### Get Available Categories
```http
GET /categories
```

### Health Check
```http
GET /health
```

### Test Agents (Debug)
```http
GET /test-agents
```

## 🎨 Content Categories

### Technology
- Programming, AI, software
- Hardware innovations
- Digital trends and tools

### Science  
- Physics, chemistry, biology
- Scientific discoveries
- Research breakthroughs

### Others
- History and culture
- Arts and literature
- Philosophy and general knowledge

## ⚙️ Configuration

### Audio Settings
- **Target Duration**: 2 minutes (120 seconds)
- **Word Count**: 280-320 words
- **Speaking Rate**: 150 words per minute
- **Format**: MP3
- **Quality**: High (ElevenLabs TTS)

### Performance
- **Processing Time**: ~5 minutes per audio
- **Rate Limiting**: 10 requests per 15 minutes per IP
- **File Storage**: Local filesystem (`/audio` directory)

## 🔧 Development

### Project Structure
```
tinyEd/
├── src/
│   ├── agents/           # AI agent implementations
│   │   ├── researchAgent.js
│   │   ├── contentStrategistAgent.js
│   │   ├── scriptWriterAgent.js
│   │   └── audioProducerAgent.js
│   ├── crew/             # Multi-agent orchestration
│   │   └── contentGenerationCrew.js
│   └── utils/            # Configuration and utilities
│       ├── config.js
│       └── logger.js
├── audio/                # Generated audio files
├── logs/                 # Application logs
├── server.js             # Main server file
└── package.json
```

### Logging
- **Combined logs**: `logs/combined.log`
- **Error logs**: `logs/error.log`
- **Agent logs**: `logs/agents.log`
- **Console output**: Development mode only

### Testing Agents
```bash
curl http://localhost:3000/test-agents
```

## 🔐 Security

- Environment variables for API keys
- Input validation and sanitization
- Rate limiting on API endpoints
- Error message sanitization in production

## 📈 Monitoring

The system provides comprehensive logging for:
- Agent execution and performance
- API requests and responses
- Content generation metrics
- Error tracking and debugging

## 🤝 Frontend Integration

The backend is designed to work with any frontend framework. Example usage:

```javascript
const response = await fetch('http://localhost:3000/generate-audio', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    topic: 'Quantum Computing',
    category: 'Technology'
  })
});

const result = await response.json();
// Audio available at: result.audioUrl
```

## 🛠️ Troubleshooting

### Common Issues

1. **Missing API Keys**
   - Check `.env` file configuration
   - Verify OpenAI and ElevenLabs API keys

2. **Audio Generation Fails**
   - Test ElevenLabs connection: `GET /test-agents`
   - Check API key permissions and quota

3. **Wikipedia Search Issues**
   - Verify internet connectivity
   - Check if Wikipedia API is accessible

4. **Performance Issues**
   - Monitor logs for bottlenecks
   - Consider API rate limits

### Debug Mode
Set `LOG_LEVEL=debug` in `.env` for detailed logging.

## 📄 License

MIT License - see LICENSE file for details.

---

Built with ❤️ for educational content creation
