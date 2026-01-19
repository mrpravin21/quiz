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

// POST: Start quiz session with Principal ID
export async function POST(request: Request) {
  try {
    const { principalId } = await request.json();

    if (!principalId) {
      return NextResponse.json(
        { error: 'Principal ID required' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    // Check if points record exists, create if not
    const { data: existing } = await supabase
      .from('quiz_points')
      .select('*')
      .eq('principal_id', principalId)
      .maybeSingle();

    if (!existing) {
      // Create new record with 0 points
      const { error: insertError } = await supabase
        .from('quiz_points')
        .insert({
          principal_id: principalId,
          points: 0
        });

      if (insertError) {
        console.error('Error creating points record:', insertError);
        return NextResponse.json(
          { error: 'Failed to create session' },
          { status: 500, headers: getCorsHeaders() }
        );
      }
    }

    // Generate a session ID (simple UUID-like string)
    const sessionId = crypto.randomUUID();

    return NextResponse.json(
      {
        success: true,
        sessionId,
        principalId,
        points: existing?.points || 0
      },
      { headers: getCorsHeaders() }
    );

  } catch (error: any) {
    console.error('Error starting quiz session:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getCorsHeaders() }
    );
  }
}
