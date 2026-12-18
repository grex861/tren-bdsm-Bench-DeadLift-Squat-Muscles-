const express = require('express');
const { asyncRoute } = require('../errors');
const { nutritionInput } = require('../validation');
const { calculateNutrition } = require('../services/nutrition');

function nutritionRoutes(auth) {
  const router = express.Router();
  router.use(auth);
  router.post('/calculate', asyncRoute(async (req, res) => res.json(calculateNutrition(nutritionInput(req.body)))));
  return router;
}

module.exports = { nutritionRoutes };
