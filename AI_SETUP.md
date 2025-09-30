# AI Integration Setup Guide

This guide explains how to set up AI features in your budget management app using free AI services.

## 🎯 AI Features Included

1. **AI Expense Categorization** - Automatically suggests categories for expenses based on the description
2. **Financial Insights** - AI-generated personalized money-saving tips based on spending patterns
3. **Smart Analysis** - Analyzes income, expenses, and provides actionable recommendations

## 🚀 Setup Instructions

### Step 1: Get Hugging Face API Key (Free)

1. Go to [Hugging Face](https://huggingface.co/) and create a free account
2. Navigate to [Settings → Access Tokens](https://huggingface.co/settings/tokens)
3. Click "New token"
4. Give it a name (e.g., "Budget App AI")
5. Select "Read" permissions (free tier)
6. Copy the generated token

### Step 2: Configure Environment Variables

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Open `.env.local` and add your Hugging Face API key:
   ```env
   HUGGING_FACE_API_KEY=hf_your_actual_api_key_here
   ```

3. Make sure your Supabase credentials are also in the file:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   HUGGING_FACE_API_KEY=hf_your_api_key
   ```

### Step 3: Deploy to Vercel (with AI features)

1. Push your code to GitHub:
   ```bash
   git add .
   git commit -m "Add AI features"
   git push
   ```

2. In your [Vercel Dashboard](https://vercel.com/dashboard):
   - Go to your project settings
   - Navigate to "Environment Variables"
   - Add the `HUGGING_FACE_API_KEY` variable
   - Redeploy your app

## 🧠 How It Works

### AI Expense Categorization

The app uses **Facebook's BART-large-mnli** model for zero-shot classification:
- When you add a note like "Lunch at McDonald's"
- Click the AI button next to the note field
- AI analyzes the text and suggests the most appropriate category
- The category dropdown auto-selects the suggestion

**API Endpoint:** `/api/ai/categorize`

### Financial Insights

The app uses **Mistral-7B-Instruct** model for generating insights:
- Analyzes your total income, expenses, and balance
- Identifies your highest spending category
- Generates 3 personalized, actionable money-saving tips
- Falls back to rule-based insights if the model is loading

**API Endpoint:** `/api/ai/insights`

## 💡 Usage Tips

### Expense Categorization
1. Go to Expenses page
2. Click "Add Expense"
3. Enter a descriptive note (e.g., "Grocery shopping at Walmart", "Netflix subscription")
4. Click the "AI" button with sparkles ✨
5. AI will suggest the best category and auto-select it

### Financial Insights
1. On the Dashboard, look for the "AI Financial Insights" card
2. Click "Generate Insights"
3. Wait a few seconds for AI to analyze your finances
4. Review personalized tips and recommendations

## 🆓 Free Tier Limits

### Hugging Face Free Tier
- **Rate Limit:** ~30,000 characters/month
- **Models:** Access to thousands of free models
- **Cold Start:** Models may take 10-20 seconds to load on first use
- **Cost:** $0 - Completely free

**Tip:** If you see "Model is loading" message, wait a few seconds and try again. The model needs to warm up on first use.

## 🛠️ Troubleshooting

### "Model is loading" error
- **Cause:** Hugging Face models "sleep" when not in use
- **Solution:** Wait 10-20 seconds and click "Try Again" or "Refresh Insights"
- **Prevention:** Models stay warm for ~1 hour after first use

### "API key not configured" error
- **Cause:** Environment variable not set correctly
- **Solution:** 
  1. Check `.env.local` has `HUGGING_FACE_API_KEY=hf_...`
  2. Restart your dev server: `npm run dev`
  3. For Vercel: Add env variable in dashboard and redeploy

### "Failed to categorize" error
- **Cause:** Rate limit exceeded or API error
- **Solution:**
  1. Check your Hugging Face account usage
  2. Try again in a few minutes
  3. Upgrade to Hugging Face Pro ($9/month) for unlimited requests

### Fallback Insights
If the AI model fails, the app automatically shows rule-based insights:
- Checks if expenses exceed income
- Analyzes savings rate
- Identifies top spending category
- Provides general saving tips

## 🚀 Advanced: Using Other AI Models

You can easily switch to other models by editing the API routes:

### For Categorization (`app/api/ai/categorize/route.js`)
Try other classification models:
- `facebook/bart-large-mnli` (current, good for general classification)
- `distilbert-base-uncased-finetuned-sst-2-english` (faster, sentiment)

### For Insights (`app/api/ai/insights/route.js`)
Try other text generation models:
- `mistralai/Mistral-7B-Instruct-v0.2` (current, good quality)
- `HuggingFaceH4/zephyr-7b-beta` (alternative)
- `google/flan-t5-large` (faster, smaller)

Just replace the model URL in the fetch call:
```javascript
'https://api-inference.huggingface.co/models/YOUR_MODEL_NAME'
```

## 📊 AI Model Performance

| Feature | Model | Response Time | Accuracy |
|---------|-------|---------------|----------|
| Categorization | BART-large-mnli | 1-3s | ~90% |
| Insights | Mistral-7B | 3-5s | High |
| Fallback | Rule-based | <100ms | Medium |

## 🎓 Learn More

- [Hugging Face Documentation](https://huggingface.co/docs)
- [Zero-Shot Classification](https://huggingface.co/tasks/zero-shot-classification)
- [Text Generation](https://huggingface.co/tasks/text-generation)
- [Inference API Pricing](https://huggingface.co/pricing)

## 💬 Support

If you encounter issues:
1. Check the browser console for detailed error messages
2. Verify your API key is valid
3. Check Hugging Face API status
4. Create an issue on GitHub

---

**🎉 Congratulations!** You've successfully integrated free AI features into your budget management app!
