// ═══════════════════════════════════════════════════════════════
// NUTRISETU — Calculation Engine
// Based on: ICMR-NIN RDA (2020), Mifflin-St Jeor equation
// ═══════════════════════════════════════════════════════════════

// ICMR-NIN Recommended Dietary Allowances (2020)
export function getRDA(age, sex, activityLevel) {
  const base = {
    cal: sex === "male" ? 2320 : 1900,
    pro: sex === "male" ? 54 : 46,
    carb: sex === "male" ? 310 : 255,
    fat: sex === "male" ? 65 : 52,
    fib: 30,
    sug: 25,
    sod: 2000,
    pot: 3510,
    calcium: 1000,
    iron: sex === "male" ? 17 : 21,
    mag: sex === "male" ? 340 : 310,
    zinc: sex === "male" ? 12 : 10,
    phos: 700,
    vitA: sex === "male" ? 1000 : 840,
    vitC: sex === "male" ? 80 : 65,
    fol: 300,
    chol: 300,
  };
  const mult = activityLevel === "sedentary" ? 1.0
    : activityLevel === "light" ? 1.1
    : activityLevel === "moderate" ? 1.15
    : activityLevel === "active" ? 1.25 : 1.35;
  base.cal = Math.round(base.cal * mult);
  base.carb = Math.round(base.carb * mult);
  if (age > 50) { base.cal = Math.round(base.cal * 0.9); base.calcium = 1200; }
  if (age < 18) { base.calcium = 1300; }
  return base;
}

// Mifflin-St Jeor BMR
export function calcBMR(weight, height, age, sex) {
  return sex === "male"
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;
}

// Total Daily Energy Expenditure
export function calcTDEE(bmr, activityLevel) {
  const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
  return bmr * (factors[activityLevel] || 1.55);
}

// BMI (kg/m²)
export function calcBMI(weight, height) {
  return weight / ((height / 100) ** 2);
}

// Asian BMI categories (WHO Asia-Pacific)
export function bmiCategory(bmi) {
  if (bmi < 18.5) return { label: "Underweight", color: "#4FC3F7" };
  if (bmi < 23) return { label: "Normal", color: "#43A047" };
  if (bmi < 25) return { label: "Overweight", color: "#FFB300" };
  return { label: "Obese", color: "#E53935" };
}

// Nutrient status classification
export function nutrientStatus(value, target) {
  if (target <= 0) return { label: "—", color: "#999" };
  const pct = (value / target) * 100;
  if (pct < 40) return { label: "Very Low", color: "#E53935" };
  if (pct < 70) return { label: "Low", color: "#FFB300" };
  if (pct < 95) return { label: "Moderate", color: "#42A5F5" };
  if (pct <= 130) return { label: "Good", color: "#43A047" };
  return { label: "High", color: "#E53935" };
}

// Calculate daily totals from meal data
export function calcDayTotals(dayMeals) {
  const keys = ["cal","pro","carb","fat","fib","sug","sod","pot","calcium","iron","mag","zinc","phos","vitA","vitC","fol","chol","satf"];
  const totals = {};
  keys.forEach(k => totals[k] = 0);
  if (!dayMeals) return totals;
  Object.values(dayMeals).forEach(items => {
    if (!items) return;
    items.forEach(item => {
      const mult = item.quantity || 1;
      keys.forEach(k => {
        if (item.food?.n?.[k]) totals[k] += item.food.n[k] * mult;
      });
    });
  });
  keys.forEach(k => totals[k] = Math.round(totals[k] * 10) / 10);
  return totals;
}
