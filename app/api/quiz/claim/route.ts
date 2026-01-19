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

// POST: Reset points after successful token claim
export async function POST(request: Request) {
  try {
    const { principalId, amount } = await request.json();

    if (!principalId || amount === undefined) {
      return NextResponse.json(
        { error: 'principalId and amount are required' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    // Get current points
    const { data: existing } = await supabase
      .from('quiz_points')
      .select('*')
      .eq('principal_id', principalId)
      .maybeSingle();

    if (!existing || existing.points < amount) {
      return NextResponse.json(
        { error: 'Insufficient points' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    const remainingPoints = existing.points - amount;

    // Update points (subtract claimed amount)
    const { error } = await supabase
      .from('quiz_points')
      .update({
        points: remainingPoints,
        last_updated: new Date().toISOString()
      })
      .eq('principal_id', principalId);

    if (error) {
      console.error('Error resetting points:', error);
      return NextResponse.json(
        { error: 'Failed to reset points' },
        { status: 500, headers: getCorsHeaders() }
      );
    }

    return NextResponse.json(
      {
        success: true,
        pointsRemaining: remainingPoints,
        pointsClaimed: amount
      },
      { headers: getCorsHeaders() }
    );

  } catch (error: any) {
    console.error('Error claiming points:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getCorsHeaders() }
    );
  }
}
