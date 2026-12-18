const { calculateNutrition } = require('./nutrition');

const GOALS = { cut: 'снижение веса', bulk: 'набор массы', maintenance: 'поддержание веса' };
const hasProfile = (profile) => Boolean(profile.weight_kg && profile.height_cm && profile.age && profile.gender);

function offlineReply(message, profile) {
  const text = message.toLowerCase();
  const russian = /[а-яё]/i.test(message);
  if (/бол[ьи]|травм|диагноз|лекарств|pain|injur|medical/.test(text)) {
    return russian ? 'При боли, травме или заболевании обсудите нагрузку и питание с врачом. Я могу объяснить общие принципы тренировок, но не поставить диагноз или назначить лечение.' : 'For pain, injury, or a medical condition, discuss exercise and nutrition with a qualified clinician. I can explain general training principles, but cannot diagnose or prescribe treatment.';
  }
  if (/калор|питан|бел[ок]|белк|протеин|макро|жир|углевод|calor|nutri|protein|macro|bulk|cut|diet/.test(text)) {
    if (!hasProfile(profile)) return russian ? 'Для расчёта заполните вес, рост, возраст и пол для формулы в профиле. Укажите цель и активность — тогда чат и калькулятор покажут одинаковые значения.' : 'Complete your weight, height, age, formula sex, goal, and activity in Profile. The coach and nutrition calculator will then use the same calculation.';
    try {
      const plan = calculateNutrition(profile);
      if (!russian) return `Your estimated target is **${plan.target_calories} kcal/day**.\n\nProtein: **${plan.macros.protein} g**, fats: **${plan.macros.fats} g**, carbohydrates: **${plan.macros.carbs} g**.\n\nEstimated resting energy: ${plan.bmr} kcal; TDEE: ${plan.tdee} kcal; goal adjustment: ${plan.adjustment} kcal.\n\nThis is an adult planning estimate, not a medical prescription. Check the full calculation in Nutrition.`;
      return `Для цели «${GOALS[profile.goal]}» ориентир — **${plan.target_calories} ккал в день**.\n\nБелки: **${plan.macros.protein} г**, жиры: **${plan.macros.fats} г**, углеводы: **${plan.macros.carbs} г**.\n\nОсновной обмен: ${plan.bmr} ккал. С учётом активности: ${plan.tdee} ккал. Поправка цели: ${plan.adjustment > 0 ? '+' : ''}${plan.adjustment} ккал.\n\nЭто оценка для планирования, не медицинское назначение. Подробный расчёт доступен в разделе «Питание».`;
    } catch {
      return russian ? 'Для указанных параметров нельзя составить корректный расчёт. Проверьте профиль и выбранную цель.' : 'These parameters do not produce a suitable estimate. Review your profile and selected goal.';
    }
  }
  if (/сон|восстан|отдых|recovery|sleep|rest/.test(text)) return russian ? '**Восстановление — часть плана.**\n\nЧередуйте нагрузку и отдых, сохраняйте регулярное время сна и записывайте самочувствие в заметках к замерам. Если усталость накапливается, пересмотрите нагрузку с тренером.\n\nОценивайте тенденцию за несколько недель, а не только результат одной тренировки.' : '**Recovery is part of the plan.**\n\nAlternate training and rest, keep a consistent sleep schedule, and record how you feel. Review persistent fatigue with your coach. Look at trends over several weeks rather than one session.';
  if (/замер|прогресс|вес|измер|progress|weight|track/.test(text)) return russian ? '**Отслеживайте тенденцию.**\n\nДелайте замеры в сопоставимых условиях и добавляйте короткую заметку. На графике можно сравнить вес, талию и другие показатели за выбранный период.\n\nПосле нового замера вес и рост автоматически обновятся в профиле. Удаление замера не откатывает текущие данные профиля.' : '**Track the trend.**\n\nTake measurements under comparable conditions and add a short note. Compare weight, waist, and other measurements in Progress. A new measurement updates your profile weight and height; deleting it does not revert your current profile.';
  if (/тренир|программ|присед|жим|тяга|workout|train|squat|bench|deadlift|program/.test(text)) return russian ? '**Начните с понятной структуры.**\n\nВыберите посильные движения для основных групп мышц, запишите упражнения, подходы и повторения. Освойте технику с тренером и повышайте нагрузку постепенно.\n\nСопоставляйте план с восстановлением и самочувствием. Для персонального подбора упражнений сообщите опыт, доступное оборудование и ограничения; в справочном режиме я могу объяснить только общие принципы.' : '**Start with a clear structure.**\n\nChoose manageable movements for the main muscle groups and record exercises, sets, and repetitions. Learn technique with a coach and progress gradually. Match the plan to your recovery, experience, equipment, and limitations; offline mode provides general guidance.';
  if (/привет|здравств|hello|\bhi\b|\bhey\b/.test(text)) return russian ? `Привет${profile.username ? ', ' + profile.username : ''}! Я помогу разобраться с питанием, тренировками и прогрессом.\n\nСпросите «Сколько калорий мне нужно?» — расчёт будет основан на вашем профиле. Сейчас включён **справочный режим**: ответы формируются без внешнего AI-сервиса.` : 'Hello! I can help explain nutrition, training, and progress. Ask “How many calories do I need?” to use your saved profile. **Offline mode** uses local reference responses, without an external AI service.';
  return russian ? 'В справочном режиме я отвечаю по темам **питание**, **тренировки**, **восстановление** и **прогресс**.\n\nПопробуйте: «Сколько белка мне нужно?», «Как отслеживать прогресс?» или «С чего начать тренировки?». Для свободного диалога администратор может подключить AI-сервис.' : 'Offline mode covers **nutrition**, **training**, **recovery**, and **progress**. Try “How much protein do I need?” or “How do I track progress?”. An administrator can connect an AI provider for open-ended conversations.';
}

module.exports = { offlineReply, hasProfile };
