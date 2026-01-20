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

// GET: Debug endpoint to check database state
export async function GET(request: Request) {
  try {
    // Get total count
    const { count: totalCount } = await supabase
      .from('nfts')
      .select('*', { count: 'exact', head: true });

    // Get all NFTs with their hashes
    const { data: nfts, error } = await supabase
      .from('nfts')
      .select('nft_principal_id, name, image_hash, phash, mint_status, minted_at')
      .order('minted_at', { ascending: false })
      .limit(10);

    if (error) {
      return NextResponse.json(
        { error: 'Database error', details: error.message },
        { status: 500, headers: getCorsHeaders() }
      );
    }

    return NextResponse.json(
      {
        totalNFTs: totalCount || 0,
        recentNFTs: nfts || [],
        message: 'Database debug information',
      },
      { headers: getCorsHeaders() }
    );

  } catch (error: any) {
    console.error('Error in debug endpoint:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500, headers: getCorsHeaders() }
    );
  }
}
