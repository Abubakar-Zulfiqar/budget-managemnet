import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { expenses, income, categories } = await request.json()

    const HF_API_KEY = process.env.HUGGING_FACE_API_KEY

    if (!HF_API_KEY) {
      return NextResponse.json(
        { error: 'Hugging Face API key not configured' },
        { status: 500 }
      )
    }

    // Calculate spending summary
    const totalExpenses = expenses?.reduce((sum, exp) => sum + exp.amount, 0) || 0
    const totalIncome = income?.reduce((sum, inc) => sum + inc.amount, 0) || 0
    const balance = totalIncome - totalExpenses
    
    // Group expenses by category
    const categorySpending = {}
    expenses?.forEach(expense => {
      const categoryName = expense.categories?.name || 'Other'
      categorySpending[categoryName] = (categorySpending[categoryName] || 0) + expense.amount
    })
    
    const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0]

    // Create a context prompt for the AI
    const prompt = `Based on this financial data, provide 3 specific, actionable money-saving tips:

Total Income: PKR ${totalIncome.toFixed(2)}
Total Expenses: PKR ${totalExpenses.toFixed(2)}
Balance: PKR ${balance.toFixed(2)}
Highest spending category: ${topCategory?.[0] || 'N/A'} (PKR ${topCategory?.[1]?.toFixed(2) || 0})

Give practical tips to improve financial health. Format as numbered list.`

    // Use text generation model for insights
    const response = await fetch(
      'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2',
      {
        headers: {
          Authorization: `Bearer ${HF_API_KEY}`,
          'Content-Type': 'application/json',
        },
        method: 'POST',
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 250,
            temperature: 0.7,
            top_p: 0.95,
            return_full_text: false,
          },
        }),
      }
    )

    if (!response.ok) {
      const errorData = await response.text()
      console.error('Hugging Face API error:', errorData)
      
      // If model is loading, return a fallback
      if (response.status === 503) {
        return NextResponse.json({
          insights: generateFallbackInsights(totalExpenses, totalIncome, balance, topCategory),
          fallback: true,
        })
      }
      
      return NextResponse.json(
        { error: 'Failed to generate insights' },
        { status: response.status }
      )
    }

    const result = await response.json()
    
    return NextResponse.json({
      insights: result[0]?.generated_text || generateFallbackInsights(totalExpenses, totalIncome, balance, topCategory),
      summary: {
        totalExpenses,
        totalIncome,
        balance,
        topCategory: topCategory?.[0] || 'N/A',
        topCategoryAmount: topCategory?.[1] || 0,
      },
    })
  } catch (error) {
    console.error('Error in insights API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Fallback insights when AI model is unavailable
function generateFallbackInsights(totalExpenses, totalIncome, balance, topCategory) {
  const tips = []
  
  // Tip 1: Based on balance
  if (balance < 0) {
    tips.push('🚨 Your expenses exceed your income. Consider reducing non-essential spending to avoid debt.')
  } else if (balance < totalIncome * 0.2) {
    tips.push('💡 You\'re saving less than 20% of your income. Try to increase your savings rate for better financial security.')
  } else {
    tips.push('✅ Great job maintaining a positive balance! Consider investing your surplus for long-term growth.')
  }
  
  // Tip 2: Based on top spending category
  if (topCategory) {
    const categoryName = topCategory[0]
    const amount = topCategory[1]
    const percentage = ((amount / totalExpenses) * 100).toFixed(1)
    
    tips.push(`📊 ${categoryName} accounts for ${percentage}% of your spending (PKR ${amount.toFixed(2)}). Look for ways to optimize costs in this area.`)
  }
  
  // Tip 3: General saving tip
  if (totalExpenses > 0) {
    const savingGoal = (totalExpenses * 0.1).toFixed(2)
    tips.push(`💰 Try to reduce your monthly expenses by 10% (PKR ${savingGoal}). Small changes like cooking at home or using public transport can make a big difference.`)
  } else {
    tips.push('📝 Start tracking your expenses regularly to identify spending patterns and saving opportunities.')
  }
  
  return tips.join('\n\n')
}
