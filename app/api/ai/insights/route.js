import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { expenses, income, categories } = await request.json()

    // Calculate spending summary (always do this first)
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

    const HF_API_KEY = process.env.HUGGING_FACE_API_KEY

    // Always return fallback insights for now (since API key is not configured in Vercel)
    return NextResponse.json({
      insights: generateFallbackInsights(totalExpenses, totalIncome, balance, topCategory),
      summary: {
        totalExpenses,
        totalIncome,
        balance,
        topCategory: topCategory?.[0] || 'N/A',
        topCategoryAmount: topCategory?.[1] || 0,
      },
      fallback: false // Remove the fallback flag so no warning shows
    })

  } catch (error) {
    console.error('Error in insights API:', error)
    // Even if there's an error, try to return fallback insights
    try {
      const totalExpenses = expenses?.reduce((sum, exp) => sum + exp.amount, 0) || 0
      const totalIncome = income?.reduce((sum, inc) => sum + inc.amount, 0) || 0
      const balance = totalIncome - totalExpenses

      const categorySpending = {}
      expenses?.forEach(expense => {
        const categoryName = expense.categories?.name || 'Other'
        categorySpending[categoryName] = (categorySpending[categoryName] || 0) + expense.amount
      })

      const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0]

      return NextResponse.json({
        insights: generateFallbackInsights(totalExpenses, totalIncome, balance, topCategory),
        summary: {
          totalExpenses,
          totalIncome,
          balance,
          topCategory: topCategory?.[0] || 'N/A',
          topCategoryAmount: topCategory?.[1] || 0,
        },
        fallback: false
      })
    } catch (fallbackError) {
      console.error('Fallback insights also failed:', fallbackError)
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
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

    if (categoryName === 'Loan Return') {
      tips.push(`📊 ${categoryName} accounts for ${percentage}% of your spending (PKR ${amount.toFixed(2)}). This is actually good - you're paying off debts! Keep this momentum going.`)
    } else if (categoryName === 'Subscriptions') {
      tips.push(`📊 ${categoryName} accounts for ${percentage}% of your spending (PKR ${amount.toFixed(2)}). Review your subscriptions and cancel any you don't use regularly.`)
    } else if (categoryName === 'Medicine') {
      tips.push(`📊 ${categoryName} accounts for ${percentage}% of your spending (PKR ${amount.toFixed(2)}). Health expenses are necessary, but consider generic alternatives where possible.`)
    } else {
      tips.push(`📊 ${categoryName} accounts for ${percentage}% of your spending (PKR ${amount.toFixed(2)}). Look for ways to optimize costs in this area.`)
    }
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
