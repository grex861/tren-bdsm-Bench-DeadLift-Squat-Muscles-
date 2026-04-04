const express = require('express');

const router = express.Router();

/**
 * AI Fitness Trainer Chatbot
 * Rule-based responses for fitness questions
 * Future: integrate with LLM API
 */
const TRAINER_RESPONSES = {
  protein: {
    keywords: ['protein', 'белок', 'белки'],
    response:
      '💪 **Protein** is the foundation of muscle growth. Aim for 1.6-2.2g per kg of bodyweight daily. Great sources: chicken breast, eggs, fish, Greek yogurt, and whey protein. Timing matters less than total daily intake — spread it across 4-5 meals for optimal absorption.',
  },
  workout: {
    keywords: ['workout', 'тренировка', 'тренировки', 'train', 'work out'],
    response:
      '🏋️ For a solid workout program, focus on compound movements: **Bench Press**, **Deadlift**, **Squat**, **Overhead Press**, and **Rows**. Train each muscle group 2x per week. Start with 3-4 sets of 6-12 reps per exercise. Progressive overload is your best friend — add weight or reps each week!',
  },
  diet: {
    keywords: ['diet', 'диет', 'nutrition', 'питание', 'eat', 'food', 'еда'],
    response:
      '🍽️ A proper diet is 70% of your results. Focus on whole foods, hit your daily protein target, and stay in a caloric surplus for muscle gain or deficit for fat loss. Meal prep on Sundays to stay consistent. Don\'t fear carbs — they fuel your workouts!',
  },
  recovery: {
    keywords: ['recover', 'восстанов', 'rest', 'отдых', 'sleep', 'сон'],
    response:
      '😴 Recovery is where the magic happens. Aim for 7-9 hours of sleep, stay hydrated (3+ liters of water daily), and take rest days seriously. Your muscles grow when you rest, not when you train. Consider foam rolling and stretching on rest days.',
  },
  supplement: {
    keywords: ['supplement', 'добавк', 'creatine', 'креатин', 'vitamin'],
    response:
      '💊 Core supplements worth your money: **Creatine Monohydrate** (5g daily), **Whey Protein** (if you struggle to hit protein goals), **Vitamin D3** (especially in winter), and **Omega-3**. Everything else is secondary. Focus on real food first!',
  },
  motivation: {
    keywords: ['motivat', 'мотивац', 'lazy', 'лень', 'tired', 'устал', 'give up', 'сдам'],
    response:
      '🔥 Listen up! Every champion started exactly where you are. The iron doesn\'t care about your excuses. Show up, put in the work, and trust the process. Track your progress — seeing those numbers go up IS the best motivation. You\'ve got this! 💪',
  },
  bench: {
    keywords: ['bench', 'жим', 'chest', 'грудь', 'грудн'],
    response:
      '🏋️ **Bench Press** is the king of upper body exercises. Keep your feet planted, retract your shoulder blades, and drive through your heels. Aim for a slight arch. Grip slightly wider than shoulder width. Work on your weak points: close grip for triceps, incline for upper chest.',
  },
  deadlift: {
    keywords: ['deadlift', 'станов', 'тяги'],
    response:
      '💀 **Deadlift** works your entire posterior chain. Start with feet hip-width, grip just outside your knees. Keep the bar close to your body, chest up, and drive through the floor. Brace your core like you\'re about to take a punch. Hip hinge is a fundamental movement pattern — master it!',
  },
  squat: {
    keywords: ['squat', 'присед', 'leg', 'ног'],
    response:
      '🦵 **Squats** are non-negotiable for leg development. Feet shoulder-width apart, toes slightly pointed out. Go to parallel or below if your mobility allows. Keep your chest up and knees tracking over your toes. Don\'t skip leg day — squats also boost overall testosterone!',
  },
};

const DEFAULT_RESPONSES = [
  '🤔 That\'s a great question! While I think about it, focus on the basics: eat clean, train hard, recover well. The big three — Bench, Deadlift, Squat — will take you far. Ask me about any of these!',
  '💪 I\'m here to help you reach your fitness goals. Try asking about: workout programs, nutrition, protein intake, recovery, supplements, or specific exercises like bench press, deadlift, and squats!',
  '🏋️ As your fitness coach, I recommend mastering the fundamentals first. Want to know about training splits? Nutrition plans? Recovery strategies? Just ask!',
];

function getTrainerResponse(message) {
  const lowerMsg = message.toLowerCase();

  for (const category of Object.values(TRAINER_RESPONSES)) {
    for (const keyword of category.keywords) {
      if (lowerMsg.includes(keyword)) {
        return category.response;
      }
    }
  }

  return DEFAULT_RESPONSES[Math.floor(Math.random() * DEFAULT_RESPONSES.length)];
}

// POST /api/chat
router.post('/', (req, res) => {
  const { message, user_context } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const response = getTrainerResponse(message);

  res.json({
    response,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
