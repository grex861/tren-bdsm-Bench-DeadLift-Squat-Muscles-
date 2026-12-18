const express = require('express');
const { asyncRoute } = require('../errors');
const { nutritionInput } = require('../validation');
const { calculateNutrition } = require('../services/nutrition');

function recommendationsRoutes(auth, chatRouter) {
  const router = express.Router();
  // Retain the former chat URL while all clients share one implementation.
  router.use('/chat', chatRouter);
  router.post('/generate', auth, asyncRoute(async (req, res) => {
    const profile = nutritionInput(req.body?.user_context || req.user);
    const plan = calculateNutrition(profile);
    res.json({ ...plan, nutrition: { ...plan, goal_calories: plan.target_calories, ...plan.macros }, is_default: false });
  }));
  return router;
}

module.exports = { recommendationsRoutes };
