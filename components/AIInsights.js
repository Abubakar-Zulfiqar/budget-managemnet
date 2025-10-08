'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Sparkles, RefreshCw, TrendingUp, AlertCircle } from 'lucide-react'
import { fetchWithAuth } from '@/lib/api-utils'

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

export default function AIInsights({ expenses, income }) {
  const [generateInsights, setGenerateInsights] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['ai-insights', expenses, income],
    queryFn: async () => {
      try {
        const response = await fetchWithAuth('/api/ai/insights', {
          method: 'POST',
          body: JSON.stringify({ expenses, income }),
        })

        if (!response.ok) {
          // If the response is not ok, try to get the error message
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
          throw new Error(errorData.error || 'Failed to generate insights')
        }

        return response.json()
      } catch (error) {
        console.error('AI Insights Error:', error)
        // Return fallback insights even if the request fails
        const totalExpenses = expenses?.reduce((sum, exp) => sum + exp.amount, 0) || 0
        const totalIncome = income?.reduce((sum, inc) => sum + inc.amount, 0) || 0
        const balance = totalIncome - totalExpenses

        const categorySpending = {}
        expenses?.forEach(expense => {
          const categoryName = expense.categories?.name || 'Other'
          categorySpending[categoryName] = (categorySpending[categoryName] || 0) + expense.amount
        })

        const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0]

        return {
          insights: generateFallbackInsights(totalExpenses, totalIncome, balance, topCategory),
          summary: {
            totalExpenses,
            totalIncome,
            balance,
            topCategory: topCategory?.[0] || 'N/A',
            topCategoryAmount: topCategory?.[1] || 0,
          },
          fallback: true
        }
      }
    },
    enabled: generateInsights,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  })

  const handleGenerateInsights = () => {
    setGenerateInsights(true)
  }

  const handleRefreshInsights = async () => {
    setIsRefreshing(true)
    try {
      await refetch()
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-purple-600" />
          AI Financial Insights
        </CardTitle>
        <CardDescription>
          Get personalized money-saving tips powered by AI
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!generateInsights ? (
          <div className="text-center py-6">
            <div className="mx-auto w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mb-4">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Let AI analyze your spending patterns and suggest ways to save money
            </p>
            <Button
              onClick={handleGenerateInsights}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Generate Insights
            </Button>
          </div>
        ) : (isLoading || isRefreshing) ? (
          <div className="text-center py-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-sm text-muted-foreground">
              {isRefreshing ? 'Refreshing insights...' : 'AI is analyzing your finances...'}
            </p>
          </div>
        ) : error ? (
          <div className="text-center py-6">
            <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
            <p className="text-sm text-red-600 mb-4">
              {error.message || 'Failed to generate insights'}
            </p>
            <Button
              onClick={() => refetch()}
              variant="outline"
              size="sm"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {data?.fallback && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 mb-4">
                <p className="text-xs text-yellow-800 dark:text-yellow-200">
                  ⚡ AI model is warming up. Showing rule-based insights for now.
                </p>
              </div>
            )}

            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 whitespace-pre-line text-sm">
                {data?.insights}
              </div>
            </div>

            {data?.summary && (
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-xs text-muted-foreground">Total Income</p>
                  <p className="text-lg font-semibold text-green-600">
                    PKR {data.summary.totalIncome.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Expenses</p>
                  <p className="text-lg font-semibold text-red-600">
                    PKR {data.summary.totalExpenses.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Balance</p>
                  <p className={`text-lg font-semibold ${data.summary.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    PKR {data.summary.balance.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Top Category</p>
                  <p className="text-sm font-medium truncate">
                    {data.summary.topCategory}
                  </p>
                </div>
              </div>
            )}

            <Button
              onClick={handleRefreshInsights}
              variant="outline"
              size="sm"
              className="w-full mt-2"
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh Insights
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
