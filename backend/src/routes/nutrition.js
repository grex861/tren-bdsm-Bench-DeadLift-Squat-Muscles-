const express = require('express');

const router = express.Router();

/**
 * Calculate BMR using Mifflin-St Jeor equation
 * Men:   10 * weight(kg) + 6.25 * height(cm) - 5 * age(years) + 5
 * Women: 10 * weight(kg) + 6.25 * height(cm) - 5 * age(years) - 161
 */
function calculateBMR(weightKg, heightCm, age, gender) {
  let bmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  bmr += gender === 'male' ? 5 : -161;
  return Math.round(bmr);
}

/**
 * Calculate macros based on TDEE and goal
 * Returns protein, carbs, fats in grams
 */
function calculateMacros(tdee, weightKg, goal) {
  let proteinRatio, fatRatio, carbRatio;

  switch (goal) {
    case 'cut':
      proteinRatio = 2.2; // g per kg bodyweight
      fatRatio = 0.8;
      carbRatio = (tdee - (weightKg * proteinRatio * 4 + weightKg * fatRatio * 9)) / (4 * weightKg);
      break;
    case 'bulk':
      proteinRatio = 2.0;
      fatRatio = 1.0;
      carbRatio = (tdee + 500 - (weightKg * proteinRatio * 4 + weightKg * fatRatio * 9)) / (4 * weightKg);
      break;
    default: // maintenance
      proteinRatio = 1.8;
      fatRatio = 1.0;
      carbRatio = (tdee - (weightKg * proteinRatio * 4 + weightKg * fatRatio * 9)) / (4 * weightKg);
  }

  return {
    protein: Math.round(weightKg * proteinRatio),
    fats: Math.round(weightKg * fatRatio),
    carbs: Math.round(weightKg * carbRatio),
  };
}

// POST /api/nutrition/calculate
router.post('/calculate', (req, res) => {
  const { weight_kg, height_cm, age, gender, activity_level, goal } = req.body;

  if (!weight_kg || !height_cm || !age || !gender || !activity_level) {
    return res.status(400).json({
      error: 'weight_kg, height_cm, age, gender, and activity_level are required',
    });
  }

  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };

  if (!activityMultipliers[activity_level]) {
    return res.status(400).json({
      error: `Invalid activity_level. Must be one of: ${Object.keys(activityMultipliers).join(', ')}`,
    });
  }

  const bmr = calculateBMR(weight_kg, height_cm, age, gender);
  const tdee = Math.round(bmr * activityMultipliers[activity_level]);
  const macros = calculateMacros(tdee, weight_kg, goal || 'maintenance');

  res.json({
    bmr,
    tdee,
    macros,
    goal: goal || 'maintenance',
    message: 'Here is your recommended daily nutrition plan.',
  });
});

module.exports = router;
