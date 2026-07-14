import express from 'express';
import cors from 'cors';
import { WorkBuddyAgent } from './agent.js';
import { getRecommendations } from './tools.js';

const PORT = parseInt(process.env.AGENT_PORT || '3001', 10);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

const agent = new WorkBuddyAgent(OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_MODEL);

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    agent: OPENAI_API_KEY ? 'AI-powered' : 'rule-based',
    model: OPENAI_MODEL,
  });
});

// Chat endpoint
app.post('/chat', async (req, res) => {
  const { message } = req.body;

  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: '请提供 message 参数' });
    return;
  }

  try {
    const response = await agent.chat(message);
    res.json(response);
  } catch (err) {
    console.error('Agent chat error:', err);
    res.status(500).json({ error: 'Agent 响应失败' });
  }
});

// Recommendations endpoint
app.get('/recommendations', async (_req, res) => {
  try {
    const products = await getRecommendations();
    res.json({ products });
  } catch (err) {
    console.error('Recommendations error:', err);
    res.status(500).json({ error: '获取推荐失败' });
  }
});

const server = app.listen(PORT, () => {
  console.log(`🤖 WorkBuddy Agent running at http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
  console.log(`🧠 Mode: ${OPENAI_API_KEY ? `AI (${OPENAI_MODEL})` : 'Rule-based fallback'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 Agent shutting down...');
  server.close(() => process.exit(0));
});
process.on('SIGINT', () => {
  console.log('🛑 Agent shutting down...');
  server.close(() => process.exit(0));
});

export default app;
