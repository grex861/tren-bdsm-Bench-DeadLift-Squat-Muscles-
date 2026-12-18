const { HttpError } = require('../errors');

const ACTIVITY_MULTIPLIERS = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
const GOAL_OFFSETS = { maintenance: 0, cut: -500, bulk: 500 };

function calculateNutrition(profile) {
  const { weight_kg: weight, height_cm: height, age, gender, goal = 'maintenance', activity_level: activity = 'moderate' } = profile;
  const bmr = Math.round(10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161));
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activity]);
  const targetCalories = tdee + GOAL_OFFSETS[goal];
  const protein = Math.round(weight * (goal === 'cut' ? 2.2 : goal === 'bulk' ? 2 : 1.8));
  const fats = Math.round(weight * (goal === 'cut' ? 0.8 : 1));
  const carbs = Math.round((targetCalories - protein * 4 - fats * 9) / 4);
  if (!Number.isFinite(targetCalories) || bmr <= 0 || targetCalories <= 0 || carbs < 0) {
    throw new HttpError(422, 'Для этих параметров выбранная цель даёт некорректный рацион. Уточните данные или цель.', undefined, 'UNSUITABLE_PLAN');
  }
  return {
    bmr, tdee, target_calories: targetCalories, goal, activity_level: activity,
    macros: { protein, fats, carbs },
    macro_calories: protein * 4 + fats * 9 + carbs * 4,
    adjustment: GOAL_OFFSETS[goal],
    formula: 'Mifflin–St Jeor',
    message: 'Ориентировочный расчёт для взрослых. Он не заменяет индивидуальную консультацию специалиста.',
  };
}

module.exports = { calculateNutrition, ACTIVITY_MULTIPLIERS, GOAL_OFFSETS };
