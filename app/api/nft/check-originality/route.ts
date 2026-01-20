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

// Simple pHash implementation (placeholder - should use proper imagehash library)
// For production, use a library like 'imagehash' or call a Python service
async function generatePHash(imageBuffer: Buffer): Promise<string> {
  // TODO: Implement proper perceptual hash using imagehash library
  // For now, using a hash of the image data as placeholder
  // In production, use: const hash = await imagehash.generate(imageBuffer, 8);
  return crypto.createHash('sha256').update(imageBuffer).digest('hex').substring(0, 16);
}

// Placeholder for embedding generation
// TODO: Implement ML model inference (e.g., CLIP, ResNet-50)
// For now, returns null - embeddings should be generated using a proper ML model
async function generateEmbedding(imageBuffer: Buffer): Promise<number[] | null> {
  // TODO: Use ML model to generate 512-dimensional embedding
  // Example: const embedding = await clipModel.encodeImage(imageBuffer);
  // Return null for now - this will be implemented with proper ML service
  return null;
}

// POST: Check originality of an image before minting
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File | null;
    const mintedByPrincipal = formData.get('principalId') as string | null;
    const nftName = formData.get('name') as string | null;

    if (!imageFile || !mintedByPrincipal) {
      return NextResponse.json(
        { error: 'Image file and principalId are required' },
        { status: 400, headers: getCorsHeaders() }
      );
    }

    // Convert image file to buffer
    const arrayBuffer = await imageFile.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // Generate image hash (SHA-256) for quick lookup
    const imageHash = crypto.createHash('sha256').update(imageBuffer).digest('hex');
    
    console.log('Checking originality for image hash:', imageHash);

    // Check for exact duplicate by image hash
    // First, let's see if the table has any data at all
    const { count: totalCount } = await supabase
      .from('nfts')
      .select('*', { count: 'exact', head: true });
    
    console.log(`Total NFTs in database: ${totalCount}`);

    // Use limit(1) to get first match, then handle single result
    const { data: existingByHashList, error: hashError } = await supabase
      .from('nfts')
      .select('nft_principal_id, name, minted_by_principal')
      .eq('image_hash', imageHash)
      .limit(1);

    const existingByHash = existingByHashList && existingByHashList.length > 0 ? existingByHashList[0] : null;

    if (hashError) {
      console.error('Error querying by image hash:', hashError);
    }

    console.log('Existing NFT by hash:', existingByHash);
    console.log('Searched for image hash:', imageHash);

    if (existingByHash) {
      // Exact duplicate found
      const checkResult = {
        approved: false,
        reason: 'duplicate',
        message: 'An identical image already exists in the collection',
        existingNft: existingByHash,
        similarityScore: 100.0,
      };

      // Store check result
      await supabase.from('originality_checks').insert({
        minted_by_principal: mintedByPrincipal,
        image_hash: imageHash,
        phash: await generatePHash(imageBuffer),
        embedding: null,
        check_result: 'rejected_duplicate',
        rejection_reason: 'Exact duplicate image found',
        similarity_score: 100.0,
      });

      return NextResponse.json(checkResult, { headers: getCorsHeaders() });
    }

    // Generate perceptual hash
    const phash = await generatePHash(imageBuffer);
    
    console.log('Checking perceptual hash:', phash);

    // Check for perceptual duplicates (similar images)
    // Use limit(1) to get first match, then handle single result
    const { data: existingByPHashList, error: phashError } = await supabase
      .from('nfts')
      .select('nft_principal_id, name, phash')
      .eq('phash', phash)
      .limit(1);

    const existingByPHash = existingByPHashList && existingByPHashList.length > 0 ? existingByPHashList[0] : null;

    if (phashError) {
      console.error('Error querying by perceptual hash:', phashError);
    }

    console.log('Existing NFT by perceptual hash:', existingByPHash);

    if (existingByPHash) {
      // Perceptual duplicate found
      const checkResult = {
        approved: false,
        reason: 'duplicate',
        message: 'A very similar image already exists (perceptual hash match)',
        existingNft: existingByPHash,
        similarityScore: 95.0, // High similarity for pHash match
      };

      // Store check result
      await supabase.from('originality_checks').insert({
        minted_by_principal: mintedByPrincipal,
        image_hash: imageHash,
        phash: phash,
        embedding: null,
        check_result: 'rejected_duplicate',
        rejection_reason: 'Perceptual hash match - very similar image found',
        similarity_score: 95.0,
      });

      return NextResponse.json(checkResult, { headers: getCorsHeaders() });
    }

    // Generate embedding for similarity search (if available)
    const embedding = await generateEmbedding(imageBuffer);
    let similarityScore = 0;
    let mostSimilarNft = null;

    if (embedding) {
      // Search for similar NFTs using vector similarity
      // Note: This requires the embedding to be stored as a vector type in Supabase
      // For now, we'll skip embedding-based similarity if embedding is null
      try {
        const { data: similarNfts } = await supabase.rpc('find_similar_nfts', {
          query_embedding: embedding,
          similarity_threshold: 0.85, // 85% similarity threshold
          limit_count: 1,
        });

        if (similarNfts && similarNfts.length > 0) {
          mostSimilarNft = similarNfts[0];
          similarityScore = parseFloat(similarNfts[0].similarity_score) * 100;
        }
      } catch (error) {
        console.error('Error in vector similarity search:', error);
        // Continue without embedding-based similarity check
      }
    }

    // Determine originality score (100 - similarity)
    const originalityScore = Math.max(0, 100 - similarityScore);

    // Approval threshold: 70% originality (30% similarity allowed)
    const APPROVAL_THRESHOLD = 70;
    const approved = originalityScore >= APPROVAL_THRESHOLD;

    const checkResult = {
      approved,
      reason: approved ? 'original' : 'derivative',
      message: approved
        ? 'Image passed originality check'
        : `Image too similar to existing NFT (${similarityScore.toFixed(1)}% similarity). Originality score: ${originalityScore.toFixed(1)}%`,
      originalityScore: originalityScore.toFixed(2),
      similarityScore: similarityScore.toFixed(2),
      mostSimilarNft: mostSimilarNft,
      imageHash,
      phash,
      embeddingGenerated: embedding !== null,
    };

    // Store check result
    await supabase.from('originality_checks').insert({
      minted_by_principal: mintedByPrincipal,
      image_hash: imageHash,
      phash: phash,
      embedding: embedding,
      originality_score: parseFloat(originalityScore.toFixed(2)),
      similarity_score: parseFloat(similarityScore.toFixed(2)),
      similar_nft_principal_id: mostSimilarNft?.nft_principal_id || null,
      check_result: approved ? 'approved' : 'rejected_derivative',
      rejection_reason: approved ? null : checkResult.message,
    });

    return NextResponse.json(checkResult, { headers: getCorsHeaders() });

  } catch (error: any) {
    console.error('Error checking originality:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500, headers: getCorsHeaders() }
    );
  }
}
