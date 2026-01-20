import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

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

// Simple pHash implementation (same as in check-originality)
async function generatePHash(imageBuffer: Buffer): Promise<string> {
  // TODO: Implement proper perceptual hash using imagehash library
  return crypto.createHash('sha256').update(imageBuffer).digest('hex').substring(0, 16);
}

// Placeholder for embedding generation
async function generateEmbedding(imageBuffer: Buffer): Promise<number[] | null> {
  // TODO: Use ML model to generate 512-dimensional embedding
  return null;
}

// POST: Store NFT metadata after successful minting
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      nftPrincipalId,
      mintedByPrincipal,
      name,
      imageData, // Base64 encoded image or image bytes
      imageHash,
      phash,
      embedding,
      originalityScore,
      similarityScore,
      mostSimilarNftPrincipalId,
    } = body;

    if (!nftPrincipalId || !mintedByPrincipal || !name) {
      return NextResponse.json(
        { error: 'nftPrincipalId, mintedByPrincipal, and name are required' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    // Generate hashes if not provided
    let finalImageHash = imageHash;
    let finalPHash = phash;
    let finalEmbedding = embedding;

    if (imageData) {
      // If imageData is provided, generate hashes from it
      const imageBuffer = Buffer.from(imageData, 'base64');
      finalImageHash = crypto.createHash('sha256').update(imageBuffer).digest('hex');
      finalPHash = await generatePHash(imageBuffer);
      if (!finalEmbedding) {
        finalEmbedding = await generateEmbedding(imageBuffer);
      }
      console.log('Generated hashes from imageData:', { imageHash: finalImageHash, phash: finalPHash });
    } else if (!imageHash) {
      console.warn('No imageData or imageHash provided - cannot store proper metadata for duplicate detection');
    }

    // Ensure we have image hash before storing (required for duplicate detection)
    if (!finalImageHash) {
      console.error('Cannot store NFT metadata without image hash');
      return NextResponse.json(
        { error: 'Image hash is required for duplicate detection' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    console.log('Storing NFT metadata:', { 
      nftPrincipalId, 
      name, 
      imageHash: finalImageHash,
      phash: finalPHash 
    });

    // Store NFT metadata
    const { data, error } = await supabase
      .from('nfts')
      .insert({
        nft_principal_id: nftPrincipalId,
        minted_by_principal: mintedByPrincipal,
        name: name,
        image_hash: finalImageHash,
        phash: finalPHash,
        embedding: finalEmbedding,
        originality_score: originalityScore ? parseFloat(originalityScore) : null,
        similarity_to_existing: similarityScore ? parseFloat(similarityScore) : null,
        most_similar_nft_principal_id: mostSimilarNftPrincipalId || null,
        is_verified: true,
        mint_status: 'minted',
      })
      .select()
      .single();

    if (error) {
      console.error('Error storing NFT metadata:', error);
      return NextResponse.json(
        { error: 'Failed to store NFT metadata', details: error.message },
        { status: 500, headers: getCorsHeaders() }
      );
    }

    console.log('NFT metadata stored successfully:', data);

    // Update user analytics (non-blocking - ignore errors)
    try {
      const { error: analyticsError } = await supabase.rpc('increment_user_nft_count', {
        user_principal: mintedByPrincipal,
      });
      if (analyticsError) {
        console.warn('Could not update user analytics:', analyticsError.message);
      }
    } catch (err: any) {
      // Ignore error if function doesn't exist yet or other issues
      console.warn('Could not update user analytics:', err?.message || err);
    }

    return NextResponse.json(
      {
        success: true,
        nft: data,
        message: 'NFT metadata stored successfully',
      },
      { headers: getCorsHeaders() }
    );

  } catch (error: any) {
    console.error('Error storing NFT metadata:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500, headers: getCorsHeaders() }
    );
  }
}
