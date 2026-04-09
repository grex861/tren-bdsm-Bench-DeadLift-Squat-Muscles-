const express = require('express');
const router = express.Router();

// ═══════════════════════════════════════════════════
// SPORTS SCIENCE FORMULAS & RECOMMENDATION ENGINE
// ═══════════════════════════════════════════════════

// ── Nutrition Formulas ──────────────────────────

/**
 * Mifflin-St Jeor Equation (most accurate for athletes)
 * Men:   10 * weight + 6.25 * height - 5 * age + 5
 * Women: 10 * weight + 6.25 * height - 5 * age - 161
 */
function calcBMR(weightKg, heightCm, age, gender) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return gender === 'female' ? base - 161 : base + 5;
}

/**
 * Harris-Benedict (revised 1984) — alternative formula
 * Used as cross-reference
 */
function calcHarrisBenedict(weightKg, heightCm, age, gender) {
  let base;
  if (gender === 'female') {
    base = 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.330 * age;
  } else {
    base = 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * age;
  }
  return base;
}

/**
 * Katch-McArdle Formula (requires body fat %)
 * BMR = 370 + (21.6 * lean mass in kg)
 * More accurate for lean athletes
 */
function calcKatchMcArdle(weightKg, bodyFatPercent) {
  const leanMass = weightKg * (1 - bodyFatPercent / 100);
  return 370 + 21.6 * leanMass;
}

// Activity level multipliers
const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

// ── Training Formulas ───────────────────────────

/**
 * Epley Formula — 1 Rep Max estimation
 * 1RM = weight * (1 + reps / 30)
 */
function calcOneRepMax(weight, reps) {
  return Math.round(weight * (1 + reps / 30));
}

/**
 * Brzycki Formula — alternative 1RM
 * 1RM = weight * (36 / (37 - reps))
 */
function calcBrzycki1RM(weight, reps) {
  return Math.round(weight * (36 / (37 - reps)));
}

/**
 * Wilks Score — strength comparison across bodyweights
 * Uses coefficient tables (simplified version)
 */
function calcWilksScore(bodyWeightKg, totalLiftedKg, gender) {
  // Simplified Wilks coefficient calculation
  const a = gender === 'male' ? -216.0475144 : 594.31747775582;
  const b = gender === 'male' ? 16.2606339 : -27.23842536447;
  const c = gender === 'male' ? -0.002388645 : 0.8211222687;
  const d = gender === 'male' ? -0.00113732 : -0.00930733913;
  const e = gender === 'male' ? 0.00000701863 : 0.00004731582;
  const f = gender === 'male' ? 0.00000001291 : -0.0000000816;

  const coeff = 500 / (a + b * bodyWeightKg + c * Math.pow(bodyWeightKg, 2) +
    d * Math.pow(bodyWeightKg, 3) + e * Math.pow(bodyWeightKg, 4) +
    f * Math.pow(bodyWeightKg, 5));

  return Math.round(totalLiftedKg * coeff * 10) / 10;
}

/**
 * Target Heart Rate Zones (Karvonen Formula)
 * THR = ((HRmax - HRrest) × %Intensity) + HRrest
 */
function calcHeartRateZones(age, restingHR) {
  const hrMax = 220 - age; // Simple max HR formula
  const hrr = hrMax - restingHR; // Heart rate reserve

  return {
    maxHR: hrMax,
    heartRateReserve: hrr,
    zone1_recovery: {
      min: Math.round(hrr * 0.5 + restingHR),
      max: Math.round(hrr * 0.6 + restingHR),
      label: 'Recovery / Warm-up'
    },
    zone2_fat_burn: {
      min: Math.round(hrr * 0.6 + restingHR),
      max: Math.round(hrr * 0.7 + restingHR),
      label: 'Fat Burning / Endurance'
    },
    zone3_aerobic: {
      min: Math.round(hrr * 0.7 + restingHR),
      max: Math.round(hrr * 0.8 + restingHR),
      label: 'Aerobic / Cardio'
    },
    zone4_anaerobic: {
      min: Math.round(hrr * 0.8 + restingHR),
      max: Math.round(hrr * 0.9 + restingHR),
      label: 'Anaerobic / Hard'
    },
    zone5_maximum: {
      min: Math.round(hrr * 0.9 + restingHR),
      max: Math.round(hrr * 1.0 + restingHR),
      label: 'Maximum Effort'
    }
  };
}

/**
 * Daily Water Intake Formula
 * Base: 30-35ml per kg bodyweight
 * Add 500ml per hour of training
 */
function calcWaterIntake(weightKg, trainingHoursPerDay = 1) {
  const base = weightKg * 33; // ml
  const training = trainingHoursPerDay * 500;
  return Math.round((base + training) / 100) / 10; // liters
}

// ═══════════════════════════════════════════════════
// COMPREHENSIVE Q&A KNOWLEDGE BASE
// ═══════════════════════════════════════════════════

const QNA_DATABASE = {
  // ── PROTEIN & NUTRITION ─────────────────────
  protein_intake: {
    keywords: ['protein', 'белок', 'протеин', 'how much protein', 'сколько белка', 'protein intake'],
    response: (ctx) => {
      const proteinPerKg = ctx.goal === 'cut' ? 2.2 : ctx.goal === 'bulk' ? 2.0 : 1.8;
      const total = Math.round(ctx.weightKg * proteinPerKg);
      return `💪 **Protein Intake Recommendation**

Based on your stats (${ctx.weightKg}kg, goal: ${ctx.goal}):

**Daily target: ${total}g protein** (${proteinPerKg}g per kg bodyweight)

📊 **Sports Science Formula:** 
- Cutting: 2.2g/kg (preserves muscle in deficit)
- Bulking: 2.0g/kg (adequate for growth)
- Maintenance: 1.8g/kg (sufficient for recovery)

🍽️ **Meal distribution:**
• 4-5 meals of ${Math.round(total/4)}-${Math.round(total/5)}g each
• 20-40g per meal is optimal for muscle protein synthesis
• Spread every 3-4 hours

🥩 **Best sources:** Chicken breast (31g/100g), eggs (6g each), Greek yogurt (10g/100g), whey protein (25g/scoop), fish, lean beef

⏰ **Timing tip:** Total daily intake matters MORE than timing. Hit your daily number first!`;
    }
  },

  calories_needed: {
    keywords: ['calories', 'калории', 'how many calories', 'сколько калорий', 'caloric', 'tdee', 'bmr', 'metabolism'],
    response: (ctx) => {
      if (!ctx.hasProfile) return null;
      const bmr = calcBMR(ctx.weightKg, ctx.heightCm, ctx.age, ctx.gender);
      const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[ctx.activityLevel || 'moderate']);

      let goalCalories;
      if (ctx.goal === 'cut') goalCalories = tdee - 500;
      else if (ctx.goal === 'bulk') goalCalories = tdee + 500;
      else goalCalories = tdee;

      return `🔥 **Your Calorie Targets**

📊 **Formulas used:**
• **BMR** (Mifflin-St Jeor): ${Math.round(bmr)} kcal — calories your body burns at rest
• **TDEE** (with ${ctx.activityLevel} activity): ${tdee} kcal — total daily energy expenditure

🎯 **For your goal (${ctx.goal}):**
• **Daily target: ${Math.round(goalCalories)} kcal**
${ctx.goal === 'cut' ? `• 500 kcal deficit for ~0.5kg/week fat loss` : ctx.goal === 'bulk' ? `• 500 kcal surplus for ~0.5kg/week muscle gain` : `• Maintenance for body recomposition`}

📋 **Macros:**
• Protein: ${Math.round(ctx.weightKg * (ctx.goal === 'cut' ? 2.2 : ctx.goal === 'bulk' ? 2.0 : 1.8))}g
• Fats: ${Math.round(ctx.weightKg * 1.0)}g
• Carbs: fill remaining calories`;
    }
  },

  macros: {
    keywords: ['macros', 'макросы', 'macronutrients', 'carbs', 'углеводы', 'fats', 'жиры', 'macro split'],
    response: (ctx) => {
      if (!ctx.hasProfile) return null;
      const protein = Math.round(ctx.weightKg * (ctx.goal === 'cut' ? 2.2 : ctx.goal === 'bulk' ? 2.0 : 1.8));
      const fats = Math.round(ctx.weightKg * 1.0);
      const bmr = calcBMR(ctx.weightKg, ctx.heightCm, ctx.age, ctx.gender);
      const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[ctx.activityLevel || 'moderate']);
      const targetCal = ctx.goal === 'bulk' ? tdee + 500 : ctx.goal === 'cut' ? tdee - 500 : tdee;
      const carbCal = targetCal - (protein * 4 + fats * 9);
      const carbs = Math.round(carbCal / 4);

      return `📊 **Your Macro Split**

🎯 **Daily targets:**
• **Protein:** ${protein}g (${protein * 4} kcal) — ${Math.round(protein * 4 / targetCal * 100)}%
• **Carbs:** ${carbs}g (${carbs * 4} kcal) — ${Math.round(carbs * 4 / targetCal * 100)}%
• **Fats:** ${fats}g (${fats * 9} kcal) — ${Math.round(fats * 9 / targetCal * 100)}%
• **Total:** ${targetCal} kcal

📐 **Formula breakdown:**
• Protein: ${ctx.goal === 'cut' ? 2.2 : ctx.goal === 'bulk' ? 2.0 : 1.8}g/kg (evidence-based)
• Fats: 1.0g/kg (hormone health minimum)
• Carbs: remaining calories (primary training fuel)

⚡ **Carbs are your friend!** They fuel intense training. Don't cut them too low unless dieting.`;
    }
  },

  water_intake: {
    keywords: ['water', 'вода', 'hydration', 'гидратация', 'how much water', 'сколько воды'],
    response: (ctx) => {
      const liters = calcWaterIntake(ctx.weightKg || 80, 1);
      return `💧 **Daily Water Intake**

📊 **Formula: 33ml × bodyweight + 500ml per training hour**

**Your target: ~${liters}L per day**

💡 **Tips:**
• Drink 500ml immediately after waking
• 500ml 30min before training
• 200-300ml every 15-20min during workout
• Pale yellow urine = good hydration
• Add electrolytes for sessions > 60min`;
    }
  },

  // ── TRAINING PROGRAMS ───────────────────────
  beginner_program: {
    keywords: ['beginner', 'новичок', 'starting', 'начинающий', 'first program', 'первая программа', 'where to start', 'с чего начать'],
    response: () => `🏋️ **Beginner Training Program (Full Body 3x/Week)**

📅 **Schedule:** Mon / Wed / Fri (rest days between)

**Workout A:**
• Squat: 3×5
• Bench Press: 3×8
• Barbell Row: 3×8
• Plank: 3×30sec

**Workout B:**
• Deadlift: 3×5
• Overhead Press: 3×8
• Pull-ups (assisted if needed): 3×max
• Dumbbell Curl: 3×12

🔄 **Alternate A-B-A one week, B-A-B next**

📊 **Progression:** Add 2.5kg to Squat/Deadlift, 1.25kg to upper body lifts each session.

⏱️ **Rest:** 2-3min between compound sets, 60-90sec for accessories

🔑 **Key principles:**
• Form FIRST — watch videos, record yourself
• Consistency > perfection
• Track every workout
• Eat enough to recover`
  },

  intermediate_program: {
    keywords: ['intermediate', 'средний', 'experienced', 'опытный', 'advanced program', 'продвинутая'],
    response: () => `🏋️ **Intermediate Program — Upper/Lower Split (4x/Week)**

📅 **Schedule:** Mon-Upper / Tue-Lower / Thu-Upper / Fri-Lower

**Upper A (Strength):**
• Bench Press: 4×5
• Barbell Row: 4×6
• Overhead Press: 3×8
• Weighted Dips: 3×8
• Face Pulls: 3×15

**Lower A (Strength):**
• Squat: 4×5
• Deadlift: 3×5
• Leg Press: 3×10
• Leg Curl: 3×12
• Calf Raises: 4×15

**Upper B (Hypertrophy):**
• Incline DB Press: 4×10
• Pull-ups: 4×max
• Lateral Raises: 3×15
• Cable Fly: 3×12
• Barbell Curl: 3×12

**Lower B (Hypertrophy):**
• Front Squat: 4×8
• Romanian Deadlift: 3×10
• Bulgarian Split Squat: 3×10/leg
• Leg Extension: 3×15
• Calf Raises: 4×15

📊 **Progression:** Double progression — hit top of rep range, then increase weight.`
  },

  workout_split: {
    keywords: ['split', 'сплит', 'ppl', 'push pull', 'bro split', 'workout split', 'разделение'],
    response: () => `📋 **Popular Workout Splits Compared**

**1️⃣ Full Body (3x/week) — Best for BEGINNERS**
• Every muscle 3x/week = frequent stimulation
• Great for learning movement patterns
• Flexible scheduling

**2️⃣ Upper/Lower (4x/week) — Best for INTERMEDIATE**
• More volume per session
• Better recovery between sessions
• Proven strength & size gains

**3️⃣ Push/Pull/Legs (6x/week) — Best for ADVANCED**
• Maximum volume per muscle group
• Requires great recovery capacity
• PPLPPLR schedule

**4️⃣ Bro Split (5x/week) — One body part per day**
• Popular but LESS optimal (muscle trained 1x/week)
• Research shows 2x/week frequency is superior
• Only use if you can't train more often

🔬 **Science says:** Train each muscle 2-3x/week minimum for optimal growth.`
  },

  // ── BIG THREE LIFTS ─────────────────────────
  bench_press: {
    keywords: ['bench', 'жим', 'bench press', 'жим лежа', 'chest'],
    response: () => `🏋️ **Bench Press — Complete Guide**

📐 **Setup:**
• Eyes under the bar
• Feet flat, drive through legs
• Shoulder blades retracted & depressed
• Slight arch in lower back
• Grip slightly wider than shoulder-width

📊 **Progression Plan:**
• **Beginner:** 3×5 (focus on form, add 1.25kg/session)
• **Intermediate:** 5×5 or 4×6-8
• **Advanced:** Periodize — heavy/light days

🔧 **Common Mistakes:**
✗ Bouncing bar off chest
✗ Flaring elbows at 90° (tuck to 45-75°)
✗ Not touching chest (full range of motion)
✗ Lifting butt off bench

💪 **Accessory Exercises:**
• Close-grip bench (triceps)
• Incline DB press (upper chest)
• Dumbbell fly (stretch)
• Dips (overall push)

📈 **Plateau buster:** Try 20-rep sets with lighter weight, or pause reps (1-sec pause on chest)`
  },

  deadlift: {
    keywords: ['deadlift', 'становая', 'тяга', 'pull', 'conventional', 'классическая'],
    response: () => `🏋️ **Deadlift — Complete Guide**

📐 **Setup (Conventional):**
• Feet hip-width, bar over mid-foot
• Grip just outside legs
• Shoulders slightly in front of bar
• Flat back, brace core
• Drive through whole foot

📊 **Progression:**
• **Beginner:** 3×5 (add 2.5kg/session — it adds up FAST)
• **Intermediate:** 1×5+ (one top set, same weight)
• **Advanced:** Periodize heavy/light weeks

🔧 **Form Cues:**
• "Pull the slack out" before lifting
• Push the floor away (don't pull with back)
• Bar stays close — should scrape shins and thighs
• Lock out by squeezing glutes, not leaning back

⚠️ **Safety:**
• NEVER round your lower back
• Use mixed grip or straps for heavy sets
• Warm up: empty bar × 10, 50% × 5, 70% × 3, then working sets

💪 **Accessories:**
• Romanian Deadlift (hamstrings)
• Deficit Deadlift (off the floor strength)
• Barbell Rows (upper back)
• Face Pulls (rear delts, posture)`
  },

  squat: {
    keywords: ['squat', 'присед', 'приседания', 'legs', 'ноги'],
    response: () => `🏋️ **Squat — Complete Guide**

📐 **Setup (Low Bar Back Squat):**
• Feet shoulder-width, toes slightly out
• Bar on rear delfs (not neck!)
• Unrack, step back 2 steps
• Brace: big breath into belly, tighten core

📊 **Descent:**
• Break at hips AND knees simultaneously
• Knees track over toes
• Go to parallel or below (hip crease below knee)
• Keep chest up, back tight

📊 **Ascent:**
• Drive through whole foot
• Chest and hips rise together
• Don't let knees cave in
• Exhale at the top

📊 **Programming:**
• **Beginner:** 3×5 (add 2.5kg/session)
• **Intermediate:** 4×6-8 or 5×5
• **Advanced:** Front squat variations, periodization

💪 **Accessories:**
• Front Squat (quad focus, upper back)
• Bulgarian Split Squat (single-leg, imbalances)
• Leg Press (volume without spine load)
• Leg Extension (quad isolation)

🔧 **Common issues:**
• Knees caving → use mini band above knees
• Heels lifting → work on ankle mobility, try weightlifting shoes
• Can't hit depth → work on hip mobility, try wider stance`
  },

  // ── 1RM & STRENGTH ──────────────────────────
  one_rep_max: {
    keywords: ['1rm', 'one rep max', 'one-rep max', 'максимум', 'max weight', 'силовые'],
    response: (ctx) => `🏋️ **1 Rep Max Estimation**

📊 **Epley Formula:** 1RM = weight × (1 + reps/30)

${ctx.weightLifted && ctx.repsDone ? 
  `Based on your ${ctx.repsDone} reps at ${ctx.weightLifted}kg:
  **Estimated 1RM: ~${calcOneRepMax(ctx.weightLifted, ctx.repsDone)}kg**
  (Brzycki: ${calcBrzycki1RM(ctx.weightLifted, ctx.repsDone)}kg)` :
  `To estimate your 1RM:
  • Do 3-10 reps at a heavy weight
  • Tell me the weight and reps
  • I'll calculate your estimated 1RM
  
  Example: "I did 80kg for 5 reps"`}

📋 **Training Percentages:**
• 90-100% 1RM: 1-2 reps (max strength)
• 80-90%: 3-5 reps (strength)
• 70-80%: 6-8 reps (strength + size)
• 65-75%: 8-12 reps (hypertrophy)
• 50-65%: 12-15+ reps (endurance)`
  },

  // ── RECOVERY & SLEEP ────────────────────────
  recovery: {
    keywords: ['recovery', 'восстановление', 'rest', 'отдых', 'overtraining', 'перетрен'],
    response: () => `😴 **Recovery — When Muscles Actually Grow**

📊 **Science facts:**
• Muscle protein synthesis lasts 24-48h after training
• Growth hormone peaks during deep sleep
• CNS recovery takes longer than muscular

💤 **Sleep Optimization:**
• **7-9 hours** — non-negotiable for athletes
• Same bedtime/wake time daily
• Cool, dark room (18-20°C)
• No screens 1h before bed
• Consider magnesium glycinate 400mg

📅 **Rest Day Guidelines:**
• Beginners: 1 rest day between sessions
• Intermediate: 2-3 rest days/week built into split
• Deload every 4-6 weeks (reduce volume 40-50%)

🔧 **Recovery Tools That Work:**
✅ Active recovery (light walking, stretching)
✅ Protein every 3-4 hours
✅ Carb refeed after hard sessions
✅ Cold shower (reduces inflammation)

❌ **Tools that DON'T work:**
✗ Foam rolling for "breaking up fascia" (myth)
✗ BCAAs if you already eat enough protein
✗ Stretching before lifting (reduces strength)`
  },

  sleep: {
    keywords: ['sleep', 'сон', 'insomnia', 'бессонница', 'bedtime'],
    response: () => `😴 **Sleep for Athletes — Performance Enhancement**

📊 **Research shows:**
• < 6 hours = 40% less muscle protein synthesis
• 8+ hours = +15% testosterone vs 5 hours
• Reaction time and focus severely impaired

🎯 **Action Plan:**
1. **Set consistent schedule** — same time every day
2. **Pre-bed routine** — 30min wind-down (read, stretch)
3. **Environment** — 18-20°C, blackout curtains, no phone
4. **Caffeine cutoff** — none after 2pm (6h half-life)
5. **Evening meal** — carbs 2h before bed aid sleep

💊 **Supplements (evidence-based):**
• Magnesium Glycinate: 400mg, 1h before bed
• Glycine: 3g before bed
• Melatonin: 0.5-1mg (only if circadian rhythm disrupted)

⚠️ Alcohol ruins REM sleep — avoid before bed even if it makes you drowsy`
  },

  // ── SUPPLEMENTS ─────────────────────────────
  supplements: {
    keywords: ['supplements', 'добавки', 'creatine', 'креатин', 'vitamins', 'витамины', 'should i take'],
    response: () => `💊 **Supplements — Evidence-Based Tier List**

🥇 **TIER 1 — Proven, Safe, Effective:**
• **Creatine Monohydrate** — 5g/day. Most researched supplement. +5-10% strength gains. Take daily, timing doesn't matter.
• **Whey Protein** — Convenient protein source. Not magic — food first.
• **Vitamin D3** — 2000-4000 IU/day. Most people are deficient. Critical for hormones.
• **Omega-3 (Fish Oil)** — 2-3g EPA+DHA. Reduces inflammation, joint health.

🥈 **TIER 2 — Some Evidence:**
• **Caffeine** — 3-6mg/kg, 30min pre-workout. Proven performance booster.
• **Beta-Alanine** — 3-5g/day. Helps for 1-4min efforts.
• **Magnesium** — 400mg. Sleep & recovery.
• **ZMA** — Only if deficient.

🥉 **TIER 3 — Meh, Save Your Money:**
• BCAAs (if eating enough protein)
• Glutamine (no evidence for healthy individuals)
• Testosterone boosters (don't work)
• Fat burners (mostly caffeine + marketing)

💰 **Best bang for buck:** Creatine + Vitamin D + Whey = ~$30/month`
  },

  creatine: {
    keywords: ['creatine', 'креатин'],
    response: () => `💊 **Creatine Monohydrate — The Gold Standard**

📊 **What the science says:**
• Most researched sports supplement (500+ studies)
• +5-10% strength increase in compound lifts
• Increases muscle water content (makes muscles look fuller)
• Safe long-term (20+ years of research)

📋 **How to take:**
• **5g per day, every day** (even rest days)
• No loading phase needed (muscles saturate in ~3 weeks)
• Timing doesn't matter — just be consistent
• Mix with water, juice, or protein shake

⚠️ **Side effects:**
• 1-2kg water weight gain in first week (normal!)
• Some people are "non-responders" (~20% of population)
• Stay hydrated — drink extra water

🏆 **Brand:** Any creatine monohydrate works. Don't buy fancy forms (HCL, nitrate, etc.) — marketing.`
  },

  // ── MOTIVATION & MINDSET ────────────────────
  motivation: {
    keywords: ['motivation', 'мотивация', 'lazy', 'лень', 'consistency', 'дисциплина', 'can\'t stick', 'бросаю'],
    response: () => `🔥 **Building Unbreakable Training Consistency**

📊 **The Truth:**
• Motivation is unreliable — it comes and goes
• **Discipline > Motivation** — show up even when you don't feel like it
• Willpower is a finite resource — build systems instead

🎯 **Practical Strategies:**

**1. The 5-Minute Rule:**
Commit to just 5 minutes. If you still want to quit after 5 min, you can. You won't.

**2. Habit Stacking:**
Always train at the same time. Attach it to an existing habit (e.g., after morning coffee → gym).

**3. Reduce Friction:**
• Pack gym bag the night before
• Choose a gym on your commute route
• Have a written program (don't think, just execute)

**4. Track Everything:**
• Log every workout
• Take weekly photos
• Numbers going up = visible progress = motivation

**5. Find Your "Why":**
Write it down. Put it on your phone wallpaper.

💡 **Remember:** The workout you DON'T want to do is the one you NEED to do most.`
  },

  plateau: {
    keywords: ['plateau', 'плато', 'stuck', 'застрял', 'not progressing', 'нет прогресса', 'stalled'],
    response: () => `📊 **Breaking Through a Plateau**

First — are you ACTUALLY plateaued?
• Missing 1-2 sessions = NOT a plateau
• Less than 2 weeks on same weight = NOT a plateau
• TRUE plateau = 3+ weeks, zero progress despite effort

🔧 **Solutions (try in order):**

**1. Deload Week (most common fix):**
• Reduce weight by 40-50% for 1 week
• Same exercises, same sets/reps, lighter weight
• Come back week 2 — you'll feel fresh and break through

**2. Change Rep Ranges:**
• Stuck at 100kg × 5? Try 80kg × 10 for 2 weeks
• Different stimulus → new adaptation

**3. Check Your Recovery:**
• Sleeping 7-9 hours?
• Eating enough calories?
• Too much life stress?

**4. Change Exercise Variation:**
• Bench → Incline DB Press for 2 weeks
• Squat → Front Squat
• Deadlift → Deficit Deadlift

**5. Caloric Intake:**
• Are you in too big of a deficit? Add 300 kcal
• Can't build strength without fuel

📈 **Realistic expectations:** Beginners add weight every session. Intermediates every week. Advanced every month.`
  },

  // ── BODY COMPOSITION ────────────────────────
  body_fat: {
    keywords: ['body fat', 'жир', 'bodyfat', 'fat loss', 'сжигание жира', 'cut', 'сушка'],
    response: (ctx) => `🔥 **Fat Loss / Cutting Guide**

📊 **Science-based approach:**

**Caloric Deficit:** 300-500 kcal below TDEE
• Results in ~0.5kg fat loss per week
• Aggressive cuts (> 1000 deficit) = muscle loss + metabolic slowdown

**Protein:** 2.2g/kg bodyweight (PRESERVES muscle in deficit)

**Training:** 
• Keep lifting heavy (don't switch to "light weight, high reps")
• Heavy weight tells body: "keep this muscle"
• Add 2-3 cardio sessions for extra calorie burn

📋 **What to expect:**
• Week 1-2: rapid drop (water weight)
• Week 3+: 0.3-0.7kg/week (real fat)
• Hunger increases as you get leaner (normal!)

⚠️ **Don't cut for more than 12-16 weeks** — take a 2-4 week maintenance break to reset hormones.`
  },

  bulking: {
    keywords: ['bulk', 'набор', 'muscle gain', 'набор массы', 'bulking', 'масса'],
    response: (ctx) => `💪 **Bulking / Muscle Gain Guide**

📊 **Lean Bulk vs Dirty Bulk:**
• **Lean bulk** (+300-500 kcal surplus): mostly muscle, minimal fat
• **Dirty bulk** (+1000+ kcal): more weight, but 50%+ is fat
• Research shows: extra calories don't = extra muscle past a point

**Caloric surplus:** 300-500 kcal above TDEE

**Protein:** 2.0g/kg (adequate, more isn't better for bulking)

**Training Focus:**
• Progressive overload is EVERYTHING
• Compound lifts: Bench, Squat, Deadlift, OHP, Rows
• 10-20 hard sets per muscle per week
• Rep range: 6-12 for hypertrophy

📋 **What to expect:**
• Beginners: 0.5-1kg/month muscle (first year = best gains)
• Intermediate: 0.25-0.5kg/month
• Advanced: 0.1-0.25kg/month

⚠️ **If you're gaining > 0.5kg/week, you're gaining too much fat**`
  },

  // ── CARDIO ──────────────────────────────────
  cardio: {
    keywords: ['cardio', 'кардио', 'running', 'бег', 'endurance', 'выносливость', 'heart rate'],
    response: (ctx) => `🏃 **Cardio for Lifters**

📊 **Why cardio matters even if you lift:**
• Better heart health = longer training career
• Improved recovery between sets
• Increased work capacity = more volume in gym

🎯 **Recommended:**
• **2-3 sessions/week, 20-40min**
• Zone 2 (60-70% max HR) — builds aerobic base, doesn't interfere with gains
• LISS (walking, cycling) preferred over HIIT for lifters

⚠️ **Cardio interferes with gains IF:**
• Done before lifting (do it after or separate day)
• Too much volume (> 4x/week)
• Too high intensity (HIIT = extra leg fatigue)

💡 **Best options for lifters:**
1. Incline walking (12-3-30 method: 12° incline, 3mph, 30min)
2. Cycling (low impact)
3. Rowing machine
4. Swimming

📊 **Heart Rate Zones** (for ${ctx.age || 25}yo):
${(() => {
  const age = ctx.age || 25;
  const hrMax = 220 - age;
  return `Max HR: ~${hrMax} bpm
• Zone 1 (Recovery): ${Math.round(hrMax*0.5)}-${Math.round(hrMax*0.6)} bpm
• Zone 2 (Fat Burn): ${Math.round(hrMax*0.6)}-${Math.round(hrMax*0.7)} bpm ← SWEET SPOT
• Zone 3 (Cardio): ${Math.round(hrMax*0.7)}-${Math.round(hrMax*0.8)} bpm
• Zone 4 (Hard): ${Math.round(hrMax*0.8)}-${Math.round(hrMax*0.9)} bpm`;
})()}`
  },

  // ── INJURY PREVENTION ───────────────────────
  warmup: {
    keywords: ['warmup', 'warm-up', 'разминка', 'warm up', 'before workout'],
    response: () => `🔥 **Proper Warm-Up Protocol**

📊 **Why warm up:**
• Increases muscle temperature → better performance
• Synovial fluid lubrication → joint health
• Neural activation → better muscle recruitment

📋 **Protocol (10-15 min):**

**1. General (3-5 min):**
• Light cardio — rowing, bike, jump rope
• Get slightly sweaty

**2. Dynamic Stretching (3-5 min):**
• Arm circles × 10
• Leg swings × 10 each
• Torso rotations × 10
• Hip circles × 10

**3. Specific Warm-Up Sets:**
• Empty bar × 10 reps
• 50% working weight × 5
• 70% working weight × 2
• Then start working sets

❌ **DON'T static stretch before lifting** — it reduces strength by 5-8%
✅ Static stretch AFTER workout for flexibility`
  },

  injury: {
    keywords: ['injury', 'травма', 'pain', 'боль', 'hurt', 'болит', 'sprain', 'strain'],
    response: () => `⚠️ **Injury Prevention & Management**

🛡️ **Prevention (90% of the game):**
• Warm up properly (see warmup protocol)
• Use proper form — video yourself
• Progressive overload, NOT ego lifting
• Deload every 4-6 weeks
• Sleep 7-9 hours

🔧 **If you feel pain:**

**GOOD pain:**
• Muscle burning during sets (lactic acid)
• DOMS 24-48h after training (normal)
• General fatigue after session

**BAD pain (STOP immediately):**
• Sharp, shooting pain
• Joint pain (knees, shoulders, elbows)
• Pain that doesn't go away after warming up

📋 **What to do if injured:**
1. **Rest** — don't train through it
2. **Ice** — 15-20min, 3-4x/day (first 48h)
3. **Compress & Elevate** if possible
4. **See a doctor/physio** — don't self-diagnose serious injuries
5. **Rehab properly** — don't rush back

⚠️ **I'm not a doctor.** If pain persists > 1 week, see a professional.`
  },

  // ── DIET SPECIFICS ──────────────────────────
  pre_workout_meal: {
    keywords: ['pre workout', 'перед тренировкой', 'before training', 'before workout', 'pre-workout'],
    response: () => `🍽️ **Pre-Workout Nutrition**

⏰ **Timing:**
• **Full meal:** 2-3 hours before training
• **Small snack:** 30-60 min before (if short on time)

📋 **Ideal Pre-Workout Meal (2-3h before):**
• Carbs: 40-60g (rice, oats, potatoes, fruit)
• Protein: 25-35g (chicken, fish, whey)
• Fats: keep low (slow digestion)
• Example: rice + chicken + banana

⚡ **Quick Pre-Workout Snack (30-60min before):**
• Banana + whey protein shake
• Rice cakes + honey
• Toast + jam

💊 **Pre-workout supplements:**
• Caffeine: 3-6mg/kg, 30min before (proven performance boost)
• Citrulline Malate: 6-8g (better pumps, +1-2 reps)
• Beta-Alanine: 3-5g (for 1-4 min efforts)

🚫 **Avoid:**
• High-fat meals before (sluggish digestion)
• High-fiber (bloating)
• Trying new foods on training day`
  },

  post_workout_meal: {
    keywords: ['post workout', 'после тренировки', 'after training', 'after workout', 'anabolic window'],
    response: () => `🍽️ **Post-Workout Nutrition**

⏰ **The "Anabolic Window" — The Truth:**
• It's NOT 30 minutes — you have 2-3 hours post-training
• Total daily protein matters MORE than timing
• But a post-workout meal within 1-2h is still good practice

📋 **Ideal Post-Workout Meal:**
• Protein: 30-40g (fast-absorbing: whey, chicken, fish)
• Carbs: 60-80g (replenish glycogen: rice, potatoes, pasta)
• Some fats are fine (don't need to avoid)
• Example: whey shake + rice + chicken + veggies

💡 **Practical approach:**
1. Train
2. Within 1-2h: eat a solid meal
3. Hit your daily protein & calorie targets

🥤 **If you can't eat solid food right away:**
• Whey protein shake + banana
• Chocolate milk (surprisingly good!)
• Greek yogurt + fruit`
  },

  // ── SPECIFIC MUSCLES ────────────────────────
  abs: {
    keywords: ['abs', 'пресс', 'six pack', 'кубики', 'core', 'кор'],
    response: () => `🎯 **Abs & Core Training**

📊 **The Truth About Abs:**
• Everyone has abs — they're hidden under fat
• You can't spot-reduce fat from belly (myth)
• Need ~12-15% bodyfat (men) or ~18-22% (women) to see them

🏋️ **Best Core Exercises:**
**1. Compound lifts** (already work core heavily):
• Squats, Deadlifts, OHP — all require massive core stability

**2. Direct core work (2-3x/week):**
• Hanging Leg Raises: 3×10-15
• Cable Crunches: 3×12-15
• Ab Wheel Rollout: 3×8-12
• Plank: 3×30-60sec

🍽️ **Abs are made in the kitchen:**
• Caloric deficit to reveal them
• High protein to maintain muscle
• Patience — it takes months

⚠️ **Don't overtrain abs:** They're muscles too, need 48h recovery. Training daily is counterproductive.`
  },

  arms: {
    keywords: ['arms', 'руки', 'biceps', 'бицепс', 'triceps', 'трицепс', 'bigger arms'],
    response: () => `💪 **Bigger Arms Guide**

📊 **Anatomy Reality:**
• Triceps = 2/3 of your arm size (not biceps!)
• Focus on triceps for bigger-looking arms

🏋️ **Best Exercises:**

**Triceps:**
• Close-Grip Bench Press: 4×6-8
• Skull Crushers: 3×10-12
• Cable Pushdowns: 3×12-15
• Dips: 3×8-12

**Biceps:**
• Barbell Curl: 3×8-12
• Incline DB Curl: 3×10-12
• Hammer Curl: 3×10-12 (brachialis = pushes biceps up)

📋 **Programming:**
• Train arms 2x/week
• After compound movements, not before
• Progressive overload applies to arms too!

💡 **Tip:** Compound lifts (bench, rows) already hit arms hard. Direct work is the cherry on top.`
  },

  shoulders: {
    keywords: ['shoulders', 'плечи', 'delts', 'дэльты', 'overhead', 'жим стоя'],
    response: () => `🏋️ **Shoulder Training Guide**

📊 **Three Heads of Delts:**
• **Front** — hit by all pressing (bench, OHP)
• **Side** — gives the WIDE look (most neglected)
• **Rear** — posture, shoulder health

🏋️ **Best Exercises:**

**Overall:**
• Overhead Press (Barbell or DB): 4×6-8
• Arnold Press: 3×8-10

**Side Delts (width):**
• Lateral Raises: 4×12-20 (yes, high reps work!)
• Cable Lateral Raises: 3×15

**Rear Delts:**
• Face Pulls: 3×15-20
• Reverse Pec Deck: 3×12-15
• Bent-over DB Raises: 3×12

⚠️ **Shoulder Health:**
• Face pulls EVERY workout (rear delts prevent injuries)
• External rotation work 2-3x/week
• Don't ego lift on OHP — form is critical`
  },

  back: {
    keywords: ['back', 'спина', 'lats', 'широчайшие', 'pull', 'тяга'],
    response: () => `🏋️ **Back Training Guide**

📊 **Key Muscles:**
• Lats (width) — pull-ups, pulldowns
• Rhomboids, Traps (thickness) — rows
• Rear Delts — face pulls

🏋️ **Best Exercises:**

**Width:**
• Pull-ups/Chin-ups: 4×max
• Lat Pulldown: 3×10-12
• Straight-Arm Pulldown: 3×12

**Thickness:**
• Barbell Row: 4×6-8
• DB Row: 3×8-10 each arm
• Cable Row: 3×10-12
• T-Bar Row: 3×8-10

📋 **Programming:**
• 10-20 sets per week
• Mix vertical pulls (width) + horizontal pulls (thickness)
• Use straps for heavy rows — grip shouldn't limit back growth

💡 **Mind-muscle cue:** "Pull with elbows, not hands"`
  },
};

// ═══════════════════════════════════════════════════
// INTENT MATCHING ENGINE
// ═══════════════════════════════════════════════════

function matchIntent(message, userContext) {
  const msg = message.toLowerCase().trim();
  let bestMatch = null;
  let bestScore = 0;

  for (const [intent, data] of Object.entries(QNA_DATABASE)) {
    for (const keyword of data.keywords) {
      if (msg.includes(keyword)) {
        const score = keyword.length; // longer keyword = more specific match
        if (score > bestScore) {
          bestScore = score;
          bestMatch = data;
        }
      }
    }
  }

  return bestMatch;
}

// ═══════════════════════════════════════════════════
// DEFAULT USER PROFILE
// ═══════════════════════════════════════════════════

const DEFAULT_PROFILE = {
  weightKg: 80,
  heightCm: 180,
  age: 25,
  gender: 'male',
  activityLevel: 'moderate',
  goal: 'maintenance',
  bodyFatPercent: 15,
  restingHR: 65,
};

// ═══════════════════════════════════════════════════
// API ENDPOINT
// ═══════════════════════════════════════════════════

// POST /api/recommendations/chat
router.post('/chat', async (req, res) => {
  try {
    const { message, user_context } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Build user context (from profile or defaults)
    const ctx = {
      weightKg: user_context?.weight_kg || DEFAULT_PROFILE.weightKg,
      heightCm: user_context?.height_cm || DEFAULT_PROFILE.heightCm,
      age: user_context?.age || DEFAULT_PROFILE.age,
      gender: user_context?.gender || DEFAULT_PROFILE.gender,
      activityLevel: user_context?.activity_level || DEFAULT_PROFILE.activityLevel,
      goal: user_context?.goal || DEFAULT_PROFILE.goal,
      bodyFatPercent: user_context?.body_fat_percent || DEFAULT_PROFILE.bodyFatPercent,
      restingHR: user_context?.resting_hr || DEFAULT_PROFILE.restingHR,
      weightLifted: user_context?.weight_lifted || null,
      repsDone: user_context?.reps_done || null,
      hasProfile: !!(user_context?.weight_kg && user_context?.height_cm && user_context?.age),
    };

    // Try to match intent
    const intent = matchIntent(message, ctx);

    if (intent) {
      const response = intent.response(ctx);
      if (response) {
        return res.json({ response, intent_matched: true });
      }
    }

    // No match — generate a helpful response based on context
    const defaultResponse = generateDefaultResponse(message, ctx);
    return res.json({ response: defaultResponse, intent_matched: false });

  } catch (err) {
    console.error('Recommendations error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

function generateDefaultResponse(message, ctx) {
  const msg = message.toLowerCase();

  // Check for profile data requests
  if (msg.includes('my') && (msg.includes('calories') || msg.includes('macros') || msg.includes('protein') || msg.includes('water'))) {
    if (!ctx.hasProfile) {
      return `⚠️ **I need your profile data to give personalized recommendations!**

Please update your profile with:
• Weight (kg)
• Height (cm)
• Age
• Gender

You can do this in the **Profile** section.

In the meantime, here are some general guidelines:
• Protein: 1.6-2.2g per kg of bodyweight
• Water: 30-35ml per kg of bodyweight
• Calories: depends on your activity level and goals

👉 Go to **📊 Profile** → **Profile Information** to fill in your data!`;
    }
  }

  // Greeting
  if (msg.match(/\b(hi|hello|hey|привет|здравствуй|хай|хеллоу|здрасте|good morning|good evening)\b/)) {
    const greetings = [
      `Hey there! 💪 I'm TREN, your personal fitness coach.

Ready to crush your goals today? I can help with:
🏋️ Training programs & exercise form
🍽️ Nutrition & macro calculations  
💊 Supplements that actually work
😴 Recovery & sleep optimization
🔥 Motivation & consistency tips

What's on your mind?`,
      `What's up! 🔥 TREN here, ready to help you level up your fitness game.

Whether you're just starting out or you're an experienced lifter, I've got science-backed advice tailored to YOU.

Ask me about:
• Workout programs (beginner to advanced)
• How much protein/carbs/fats you need
• Bench/Deadlift/Squat form tips
• Supplement recommendations
• And much more!

What do you need help with?`,
      `Hey! 👋 Welcome to TREN — your AI fitness coach powered by sports science.

I'm here to help you train smarter, eat better, and recover faster. No bro-science, just evidence-based recommendations.

Try asking:
• "Give me a beginner program"
• "How much protein do I need?"
• "What's the best workout split?"
• "How to deadlift properly?"

Let's get to work! 💪`
    ];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  // Thanks
  if (msg.match(/\b(thanks|thank you|спасибо|благодар|thx|ty|сенк|спс)\b/)) {
    const thanks = [
      `You're welcome! 💪 Keep showing up, stay consistent, and the results WILL come. I'm here whenever you need me!`,
      `Anytime! 🙌 Remember — the best workout is the one you actually do. Keep pushing!`,
      `No problem at all! 🔥 That's what I'm here for. Got any other questions?`,
      `Happy to help! 😊 Keep up the great work — you're on the right track!`,
      `Of course! 💯 Consistency + patience = results. You've got this! Ask me anything else.`
    ];
    return thanks[Math.floor(Math.random() * thanks.length)];
  }

  // How are you / what's up
  if (msg.match(/\b(how are you|how's it going|what's up|как дела|как ты|what's new)/) || msg.includes('how are you')) {
    const responses = [
      `I'm pumped and ready to help you crush your goals! 🔥 How about you — how's your training going?`,
      `Doing great! Just processed some fresh fitness research 📊 What can I help you with today?`,
      `All good here! 💪 Ready to drop some fitness knowledge on you. What's on your mind?`,
      `Living my best life — helping people get stronger is what I do! 😄 What do you need?`
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // Goodbye
  if (msg.match(/\b(bye|goodbye|see you|пока|до свидания|gotta go|see ya)/)) {
    const goodbyes = [
      `See ya! 👋 Remember — every workout counts. Come back anytime you need advice!`,
      `Catch you later! 🔥 Keep pushing and I'll be here when you need me.`,
      `Take care! 💪 Stay consistent and don't hesitate to reach out if you have questions!`,
      `Later! 😊 Good luck with your training — you've got this!`
    ];
    return goodbyes[Math.floor(Math.random() * goodbyes.length)];
  }

  // Encouragement / I'm struggling
  if (msg.match(/(struggle|hard|difficult|can't|don't want|give up|tired|exhausted|motivat|lazy|нет сил|устал|тяжело|не хочу)/)) {
    const encouragement = [
      `I hear you — we all have those days. 💭 Here's the thing:

**You don't need motivation. You need discipline.**

🔑 Try this:
1. Commit to just 5 minutes (you'll likely finish the workout)
2. Put on your favorite pump-up music
3. Remember WHY you started

Some of the best workouts come from the days you didn't want to go. 💪

Want me to help with something specific? Maybe a lighter workout or nutrition advice?`,
      `Listen — EVERY lifter, from beginner to pro, has days like this. It's NORMAL.

But here's what separates those who get results from those who don't:
**They show up anyway.**

Even at 50% effort. Even when it sucks. ESPECIALLY when it sucks.

🔥 Remember: The workout you DON'T want to do is the one you NEED most.

Want me to suggest a lighter session? Or maybe we should talk about recovery and whether you need a rest day?`
    ];
    return encouragement[Math.floor(Math.random() * encouragement.length)];
  }

  // Am I doing well / progress check
  if (msg.match(/(am i doing|am i on track|how am i|progress check|am i good|нормально ли|я на правильном)/)) {
    return `Great question! 📊 Here's how to know if you're on track:

**Signs you're progressing well:**
✅ Weight/reps going up (even small increases)
✅ Better energy during workouts
✅ Clothes fitting differently
✅ Better sleep & recovery
✅ Consistent training (2+ weeks)

**If you're NOT sure:**
• Track your workouts (write everything down)
• Take weekly progress photos
• Measure body weight weekly (same time, same conditions)

💡 **Remember:** Progress isn't always linear. Some weeks will be amazing, others will feel like steps back. Trust the process over MONTHS, not days.

Want specific advice? Tell me your stats and goals!`;
  }

  // Fallback — point to available topics
  return `🤔 Good question! Here's what I can help with:

🏋️ **Training:** "beginner program", "how to bench/squat/deadlift", "workout split", "1RM"
🍽️ **Nutrition:** "protein", "calories", "macros", "pre/post workout meal", "cutting", "bulking"
💊 **Supplements:** "creatine", "supplements", "vitamins"
😴 **Recovery:** "sleep", "rest", "injury", "warmup"
🔥 **Mindset:** "motivation", "plateau", "consistency"

💡 **For personalized advice**, make sure your profile is filled out (weight, height, age, gender)!

What would you like to know?`;
}

// POST /api/recommendations/generate — full personalized plan
router.post('/generate', async (req, res) => {
  try {
    const { user_context } = req.body;

    const ctx = {
      weightKg: user_context?.weight_kg || DEFAULT_PROFILE.weightKg,
      heightCm: user_context?.height_cm || DEFAULT_PROFILE.heightCm,
      age: user_context?.age || DEFAULT_PROFILE.age,
      gender: user_context?.gender || DEFAULT_PROFILE.gender,
      activityLevel: user_context?.activity_level || DEFAULT_PROFILE.activityLevel,
      goal: user_context?.goal || DEFAULT_PROFILE.goal,
      bodyFatPercent: user_context?.body_fat_percent || DEFAULT_PROFILE.bodyFatPercent,
      restingHR: user_context?.resting_hr || DEFAULT_PROFILE.restingHR,
      hasProfile: !!(user_context?.weight_kg && user_context?.height_cm && user_context?.age),
    };

    // Nutrition
    const bmr = calcBMR(ctx.weightKg, ctx.heightCm, ctx.age, ctx.gender);
    const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[ctx.activityLevel]);
    const goalCalories = ctx.goal === 'bulk' ? tdee + 500 : ctx.goal === 'cut' ? tdee - 500 : tdee;
    const protein = Math.round(ctx.weightKg * (ctx.goal === 'cut' ? 2.2 : ctx.goal === 'bulk' ? 2.0 : 1.8));
    const fats = Math.round(ctx.weightKg * 1.0);
    const carbs = Math.round((goalCalories - protein * 4 - fats * 9) / 4);
    const water = calcWaterIntake(ctx.weightKg, 1);

    // Training recommendation based on experience level
    let trainingProgram;
    if (!ctx.hasProfile) {
      trainingProgram = "Please fill in your profile data for personalized training recommendations.";
    } else {
      trainingProgram = ctx.goal === 'cut' 
        ? "Maintain heavy lifting (3-4x/week) + 2-3 cardio sessions for fat loss."
        : ctx.goal === 'bulk'
        ? "Focus on progressive overload: 4-5 days/week, compound movements, 10-20 sets per muscle."
        : "Balanced 3-4 days/week training for body recomposition.";
    }

    // Heart rate zones
    const hrZones = calcHeartRateZones(ctx.age, ctx.restingHR);

    // Default flag
    const isDefault = !ctx.hasProfile;

    res.json({
      is_default: isDefault,
      nutrition: {
        bmr: Math.round(bmr),
        tdee,
        goal_calories: Math.round(goalCalories),
        protein,
        carbs,
        fats,
        water_liters: water,
      },
      training: {
        recommendation: trainingProgram,
        heart_rate_zones: hrZones,
      },
      message: isDefault 
        ? "⚠️ These are DEFAULT recommendations. Please fill in your profile for personalized calculations."
        : "✅ Personalized recommendations based on your profile.",
    });

  } catch (err) {
    console.error('Generate recommendations error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
