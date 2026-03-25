# 🍱 NutriSetu — India's Nutrition Intelligence Platform

Track Indian food, understand your nutrition, live healthier.

## What is NutriSetu?

NutriSetu is an India-first nutrition platform that tracks 80+ authentic Indian foods with 28 nutrients each, powered by ICMR-NIN IFCT 2017 data.

### Four Integrated Panels:
1. **Calorie & Nutrient Calculator** — Log meals with Indian portion sizes (bowls, katoris, pieces)
2. **Body & Nutrition Profile** — BMI, BMR, TDEE, personalized ICMR targets
3. **Cheat Day Analyzer** — Non-judgmental indulgence tracking with recovery plans
4. **Knowledge Centre & Diet Plans** — 12 articles + 6 diet plan templates

### Data Sources:
- **ICMR-NIN IFCT 2017** — India's official food composition tables
- **FSSAI** — Packaged food labeling data
- **USDA FoodData Central** — International food items
- Each food tagged with source + confidence score

## Deploy to Vercel (No Terminal Needed)

### Step 1: Upload to GitHub
1. Go to [github.com](https://github.com) → **New Repository** → Name it `nutrisetu`
2. Click **"uploading an existing file"** link
3. Drag and drop ALL files from this project
4. Click **Commit changes**

### Step 2: Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your `nutrisetu` GitHub repo
3. Framework: **Next.js** (auto-detected)
4. Click **Deploy**
5. Your site will be live at `nutrisetu.vercel.app` (or similar)

### Step 3: Custom Domain (Optional)
1. In Vercel dashboard → Settings → Domains
2. Add your domain (e.g., nutrisetu.com)

## Tech Stack
- Next.js 14 (App Router)
- React 18
- Tailwind CSS
- Recharts (charts/visualizations)
- No backend needed (guest mode)

## Future: Add Login & Sync
When ready to add user accounts:
1. Set up Supabase (free tier)
2. Run the SQL setup (included in codebase comments)
3. Add Supabase credentials
4. Users can then sync data across devices

## Disclaimer
NutriSetu provides estimated nutritional information for educational purposes only. It is not a substitute for professional medical advice. Nutrient values are estimates based on standardized databases and may vary. Always consult a qualified healthcare professional.

---
Built with ❤️ for India
