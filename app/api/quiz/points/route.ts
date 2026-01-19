import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// CORS headers helper
function getCorsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*', // Allow all origins for development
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

// GET: Get points for a Principal ID
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const principalId = searchParams.get('principalId');

    if (!principalId) {
      return NextResponse.json(
        { error: 'Principal ID required' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    // Check if points record exists
    const { data, error } = await supabase
      .from('quiz_points')
      .select('*')
      .eq('principal_id', principalId)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Database error' },
        { status: 500, headers: getCorsHeaders() }
      );
    }

    // Return points (0 if no record exists)
    return NextResponse.json(
      {
        principalId,
        points: data?.points || 0,
        lastUpdated: data?.last_updated || null,
        createdAt: data?.created_at || null
      },
      { headers: getCorsHeaders() }
    );

  } catch (error: any) {
    console.error('Error fetching points:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getCorsHeaders() }
    );
  }
}
