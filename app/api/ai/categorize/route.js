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
      return NextResponse.json(
        { error: 'Hugging Face API key not configured' },
        { status: 500 }
      )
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
