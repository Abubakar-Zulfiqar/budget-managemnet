import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { text, categories } = await request.json()

    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      )
    }

    const HF_API_KEY = process.env.HUGGING_FACE_API_KEY

    if (!HF_API_KEY) {
      // Fallback to rule-based categorization when API key is not available
      const fallbackCategories = categories || [
        'Food & Dining',
        'Transportation',
        'Shopping',
        'Entertainment',
        'Bills & Utilities',
        'Healthcare',
        'Education',
        'Travel',
        'Other',
      ]

      // Simple rule-based categorization
      const textLower = text.toLowerCase()
      let suggestedCategory = 'Other'
      let confidence = 0.3

      if (textLower.includes('food') || textLower.includes('restaurant') || textLower.includes('lunch') || textLower.includes('dinner') || textLower.includes('breakfast')) {
        suggestedCategory = 'Food & Dining'
        confidence = 0.8
      } else if (textLower.includes('transport') || textLower.includes('uber') || textLower.includes('taxi') || textLower.includes('gas') || textLower.includes('fuel')) {
        suggestedCategory = 'Transportation'
        confidence = 0.8
      } else if (textLower.includes('shop') || textLower.includes('store') || textLower.includes('mall') || textLower.includes('amazon')) {
        suggestedCategory = 'Shopping'
        confidence = 0.7
      } else if (textLower.includes('movie') || textLower.includes('entertainment') || textLower.includes('game') || textLower.includes('netflix')) {
        suggestedCategory = 'Entertainment'
        confidence = 0.7
      } else if (textLower.includes('bill') || textLower.includes('utility') || textLower.includes('electric') || textLower.includes('water') || textLower.includes('internet')) {
        suggestedCategory = 'Bills & Utilities'
        confidence = 0.8
      } else if (textLower.includes('health') || textLower.includes('doctor') || textLower.includes('medicine') || textLower.includes('pharmacy')) {
        suggestedCategory = 'Healthcare'
        confidence = 0.8
      } else if (textLower.includes('education') || textLower.includes('school') || textLower.includes('course') || textLower.includes('book')) {
        suggestedCategory = 'Education'
        confidence = 0.7
      } else if (textLower.includes('travel') || textLower.includes('hotel') || textLower.includes('flight') || textLower.includes('vacation')) {
        suggestedCategory = 'Travel'
        confidence = 0.8
      }

      return NextResponse.json({
        category: suggestedCategory,
        confidence: confidence,
        suggestions: [
          { category: suggestedCategory, confidence: confidence },
          { category: 'Other', confidence: 0.2 }
        ],
        fallback: true
      })
    }

    // Use zero-shot classification to categorize the expense
    const response = await fetch(
      'https://api-inference.huggingface.co/models/facebook/bart-large-mnli',
      {
        headers: {
          Authorization: `Bearer ${HF_API_KEY}`,
          'Content-Type': 'application/json',
        },
        method: 'POST',
        body: JSON.stringify({
          inputs: text,
          parameters: {
            candidate_labels: categories || [
              'Food & Dining',
              'Transportation',
              'Shopping',
              'Entertainment',
              'Bills & Utilities',
              'Healthcare',
              'Education',
              'Travel',
              'Other',
            ],
          },
        }),
      }
    )

    if (!response.ok) {
      const errorData = await response.text()
      console.error('Hugging Face API error:', errorData)

      // If model is loading, return a message
      if (response.status === 503) {
        return NextResponse.json(
          { error: 'Model is loading, please try again in a few seconds', loading: true },
          { status: 503 }
        )
      }

      return NextResponse.json(
        { error: 'Failed to categorize expense' },
        { status: response.status }
      )
    }

    const result = await response.json()

    // Return the top category suggestion
    return NextResponse.json({
      category: result.labels[0],
      confidence: result.scores[0],
      suggestions: result.labels.slice(0, 3).map((label, idx) => ({
        category: label,
        confidence: result.scores[idx],
      })),
    })
  } catch (error) {
    console.error('Error in categorize API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
