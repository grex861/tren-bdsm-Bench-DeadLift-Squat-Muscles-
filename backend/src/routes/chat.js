const express = require('express');
let OpenAI;
try {
  const openaiModule = require('openai');
  OpenAI = openaiModule.OpenAI;
} catch (err) {
  console.log('⚠️  OpenAI SDK not available');
}

const router = express.Router();

// Initialize OpenAI client
// Supports any OpenAI-compatible API: OpenAI, DashScope, Qwen portal, local models, etc.
let openaiClient = null;
if (OpenAI) {
  try {
    let apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
    const baseURL = process.env.LLM_API_BASE_URL || process.env.OPENAI_API_BASE_URL;

    // Fallback: read OAuth token from ~/.qwen/oauth_creds.json (same as se-toolkit-lab-8)
    if (!apiKey && baseURL && baseURL.includes('portal.qwen.ai')) {
      try {
        const fs = require('fs');
        const path = require('path');
        const credsPath = path.join(process.env.HOME || '/root', '.qwen', 'oauth_creds.json');
        if (fs.existsSync(credsPath)) {
          const creds = JSON.parse(fs.readFileSync(credsPath, 'utf8'));
          if (creds.access_token) {
            apiKey = creds.access_token;
            console.log('✅ Loaded Qwen OAuth token from ~/.qwen/oauth_creds.json');
          }
        }
      } catch (e) {
        // Ignore — will use fallback if no key
      }
    }
    
    if (apiKey) {
      openaiClient = new OpenAI({
        apiKey: apiKey,
        baseURL: baseURL || undefined,
      });
      console.log('✅ LLM client initialized');
    } else {
      console.log('⚠️  No LLM API key found. Using fallback responses.');
    }
  } catch (err) {
    console.log('⚠️  Failed to initialize LLM client:', err.message);
  }
} else {
  console.log('⚠️  OpenAI SDK not loaded. Using fallback responses.');
}

const LLM_MODEL = process.env.LLM_API_MODEL || 'gpt-3.5-turbo';

// System prompt for the AI fitness trainer
const SYSTEM_PROMPT = `You are TREN, an expert AI fitness trainer and coach. Your role is to help users with:

🏋️ **Workout Programs** - Training splits, exercise form, progressive overload
🍽️ **Nutrition** - Macro calculations, meal timing, diet advice for cutting/bulking
💪 **Supplements** - Evidence-based recommendations (creatine, protein, vitamins)
😴 **Recovery** - Sleep optimization, rest days, injury prevention
🔥 **Motivation** - Encouragement, goal setting, tracking progress

**Guidelines:**
- Be encouraging but realistic - don't overpromise results
- Give specific, actionable advice with numbers (reps, sets, grams, calories)
- Mention the big three compound lifts: Bench Press, Deadlift, Squat
- Emphasize proper form and safety
- Recommend evidence-based approaches over bro-science
- Keep responses concise but thorough (2-4 paragraphs)
- Use emojis sparingly but effectively
- If asked about medical conditions, recommend consulting a doctor
- Respond in the same language the user writes in (English, Russian, etc.)

**Key Principles:**
- Progressive overload is the foundation of muscle growth
- Nutrition is 70% of results
- Recovery is when muscles grow, not training
- Consistency beats perfection
- Track everything to stay motivated`;

// Conversation history storage (in-memory, per-session)
const conversationHistory = new Map();

// Fallback responses if LLM is unavailable
const FALLBACK_RESPONSES = {
  protein: '💪 **Protein** is the foundation of muscle growth. Aim for 1.6-2.2g per kg of bodyweight daily. Great sources: chicken breast, eggs, fish, Greek yogurt, and whey protein. Timing matters less than total daily intake — spread it across 4-5 meals for optimal absorption.',
  workout: '🏋️ For a solid workout program, focus on compound movements: **Bench Press**, **Deadlift**, **Squat**, **Overhead Press**, and **Rows**. Train each muscle group 2x per week. Start with 3-4 sets of 6-12 reps per exercise. Progressive overload is your best friend — add weight or reps each week!',
  diet: '🍽️ A proper diet is 70% of your results. Focus on whole foods, hit your daily protein target, and stay in a caloric surplus for muscle gain or deficit for fat loss. Meal prep on Sundays to stay consistent. Don\'t fear carbs — they fuel your workouts!',
  default: '🤔 That\'s a great question! Focus on the basics: eat clean, train hard, recover well. The big three — Bench, Deadlift, Squat — will take you far. Ask me about workout programs, nutrition, protein intake, recovery, or supplements!',
};

function getFallbackResponse(message) {
  const lowerMsg = message.toLowerCase();
  if (lowerMsg.includes('protein') || lowerMsg.includes('белок')) return FALLBACK_RESPONSES.protein;
  if (lowerMsg.includes('workout') || lowerMsg.includes('train') || lowerMsg.includes('тренировка')) return FALLBACK_RESPONSES.workout;
  if (lowerMsg.includes('diet') || lowerMsg.includes('nutrition') || lowerMsg.includes('eat')) return FALLBACK_RESPONSES.diet;
  return FALLBACK_RESPONSES.default;
}

// POST /api/chat
router.post('/', async (req, res) => {
  const { message, user_context } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  // If no LLM client is available, use fallback
  if (!openaiClient) {
    return res.json({
      response: getFallbackResponse(message),
      timestamp: new Date().toISOString(),
      ai: false,
    });
  }

  try {
    // Get or create conversation history
    const sessionId = req.headers['x-session-id'] || 'default';
    if (!conversationHistory.has(sessionId)) {
      conversationHistory.set(sessionId, []);
    }
    const history = conversationHistory.get(sessionId);

    // Add user message to history
    history.push({ role: 'user', content: message });

    // Keep only last 10 messages to prevent context overflow
    const recentHistory = history.slice(-10);

    // Call LLM API
    const completion = await openaiClient.chat.completions.create({
      model: LLM_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...recentHistory,
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    const assistantMessage = completion.choices[0].message.content;

    // Add assistant response to history
    history.push({ role: 'assistant', content: assistantMessage });

    res.json({
      response: assistantMessage,
      timestamp: new Date().toISOString(),
      ai: true,
    });
  } catch (err) {
    console.error('LLM API error:', err.message);
    
    // Fallback to keyword-based responses if LLM fails
    res.json({
      response: getFallbackResponse(message),
      timestamp: new Date().toISOString(),
      ai: false,
      error: 'LLM unavailable, using fallback',
    });
  }
});

// Clear conversation history endpoint
router.post('/reset', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  conversationHistory.delete(sessionId);
  res.json({ message: 'Conversation reset' });
});

module.exports = router;
