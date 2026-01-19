import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// CORS headers helper
function getCorsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

// Handle OPTIONS request for CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: getCorsHeaders(),
  });
}

// POST: Submit quiz results and save points
export async function POST(request: Request) {
  try {
    const { principalId, score, totalQuestions } = await request.json();

    if (!principalId || score === undefined || !totalQuestions) {
      return NextResponse.json(
        { error: 'principalId, score, and totalQuestions are required' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    // Calculate points: 1 point per correct answer
    const pointsEarned = score;

    // Get current points
    const { data: existing } = await supabase
      .from('quiz_points')
      .select('*')
      .eq('principal_id', principalId)
      .maybeSingle();

    const currentPoints = existing?.points || 0;
    const newPoints = currentPoints + pointsEarned;

    // Update or insert points
    const { error } = await supabase
      .from('quiz_points')
      .upsert({
        principal_id: principalId,
        points: newPoints,
        last_updated: new Date().toISOString()
      }, {
        onConflict: 'principal_id'
      });

    if (error) {
      console.error('Error saving points:', error);
      return NextResponse.json(
        { error: 'Failed to save points' },
        { status: 500, headers: getCorsHeaders() }
      );
    }

    return NextResponse.json(
      {
        success: true,
        pointsEarned,
        totalPoints: newPoints,
        previousPoints: currentPoints
      },
      { headers: getCorsHeaders() }
    );

  } catch (error: any) {
    console.error('Error submitting quiz:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getCorsHeaders() }
    );
  }
}
