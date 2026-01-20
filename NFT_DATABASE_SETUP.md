# NFT Database Setup Guide

This guide explains how to set up the database tables for NFT originality checking and metadata storage in your Supabase project.

## Prerequisites

- Supabase project with PostgreSQL database
- Supabase project URL and anon key
- Access to Supabase SQL Editor

## Setup Steps

### 1. Enable pgvector Extension

The database schema uses the `pgvector` extension for vector similarity search (image embeddings). This extension should already be available in Supabase, but you can verify:

```sql
-- This is included in the schema file and will run automatically
CREATE EXTENSION IF NOT EXISTS vector;
```

### 2. Run the Database Schema

1. Open your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Open the file `NFT_SCHEMA.sql` from the quiz project root
4. Copy and paste the entire SQL script into the SQL Editor
5. Click **Run** to execute

This will create:
- `nfts` table - Stores NFT metadata and embeddings
- `originality_checks` table - Audit log of all originality checks
- `user_analytics` table - Cached user statistics
- Indexes for performance
- Helper functions for similarity search and analytics

### 3. Verify Tables Created

Run this query to verify the tables were created:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('nfts', 'originality_checks', 'user_analytics');
```

### 4. Verify pgvector Extension

```sql
SELECT * FROM pg_extension WHERE extname = 'vector';
```

### 5. Test the Helper Functions

```sql
-- Test find_similar_nfts function (will return empty until embeddings are added)
SELECT * FROM find_similar_nfts(
  (SELECT embedding FROM nfts LIMIT 1),
  0.85,
  5
);

-- Test increment_user_nft_count function
SELECT increment_user_nft_count('test-principal-id');
```

## Environment Variables

Make sure your Next.js quiz project has these environment variables set:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

These should already be set for the quiz functionality.

## API Endpoints

The following API endpoints are available in the quiz project:

### 1. Check Originality
- **Endpoint**: `POST /api/nft/check-originality`
- **Purpose**: Check if an image is original before minting
- **Body**: FormData with `image` (File), `principalId` (string), `name` (string)
- **Response**: 
  ```json
  {
    "approved": true/false,
    "reason": "original" | "duplicate" | "derivative",
    "message": "Description",
    "originalityScore": "85.50",
    "similarityScore": "14.50",
    "mostSimilarNft": {...},
    "imageHash": "...",
    "phash": "...",
    "embeddingGenerated": false
  }
  ```

### 2. Store NFT Metadata
- **Endpoint**: `POST /api/nft/store-metadata`
- **Purpose**: Store NFT metadata after successful minting
- **Body**: JSON with NFT details
- **Response**: 
  ```json
  {
    "success": true,
    "nft": {...},
    "message": "NFT metadata stored successfully"
  }
  ```

## Current Limitations

### Image Processing

The current implementation has placeholder functions for:

1. **pHash Generation**: Currently uses a simple hash. For production, use a proper perceptual hash library:
   - Python: `imagehash` library
   - Node.js: `sharp` + `imagehash` or call a Python microservice

2. **Embedding Generation**: Currently returns `null`. For production, you need:
   - ML model (e.g., CLIP, ResNet-50, EfficientNet)
   - Inference service (Python service, TensorFlow.js, or external API)

### Recommended Next Steps

1. **Set up pHash generation**:
   ```bash
   # Python service example
   pip install imagehash pillow
   ```

2. **Set up embedding generation**:
   - Option A: Python microservice with CLIP model
   - Option B: Use TensorFlow.js in Next.js (larger bundle size)
   - Option C: External ML API (e.g., Hugging Face Inference API)

3. **Update the API endpoints** to call these services:
   - Modify `generatePHash()` in `/app/api/nft/check-originality/route.ts`
   - Modify `generateEmbedding()` in both API routes

## Testing

### Test Originality Check

1. Start your quiz Next.js server:
   ```bash
   cd /path/to/quiz
   npm run dev
   ```

2. The NFT project will call this endpoint when minting. You can also test manually:

```bash
curl -X POST http://localhost:3000/api/nft/check-originality \
  -F "image=@test-image.png" \
  -F "principalId=test-principal" \
  -F "name=Test NFT"
```

### Test Metadata Storage

```bash
curl -X POST http://localhost:3000/api/nft/store-metadata \
  -H "Content-Type: application/json" \
  -d '{
    "nftPrincipalId": "test-nft-id",
    "mintedByPrincipal": "test-principal",
    "name": "Test NFT",
    "imageHash": "abc123",
    "phash": "def456"
  }'
```

## Integration with NFT Project

The NFT project's `Minter` component has been updated to:

1. **Optionally check originality** before minting (non-blocking)
2. **Store metadata** after successful minting (non-blocking)
3. **Display warnings** if originality check fails (but still allow minting)
4. **Maintain backward compatibility** - if API is unavailable, minting still works

### Configuration

The NFT project uses the `QUIZ_API_URL` environment variable (defaults to `http://localhost:3000`). This is already configured in `webpack.config.js`.

## Database Maintenance

### Monitor Table Sizes

```sql
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('nfts', 'originality_checks', 'user_analytics')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Clean Up Old Data (Optional)

```sql
-- Remove originality checks older than 1 year
DELETE FROM originality_checks 
WHERE checked_at < NOW() - INTERVAL '1 year';

-- Update user analytics from on-chain data (manual sync)
-- This would require querying the IC canisters and updating the table
```

## Troubleshooting

### Vector Index Not Working

If you get errors about vector operations:

```sql
-- Verify extension is enabled
\dx vector

-- Recreate index if needed
DROP INDEX IF EXISTS idx_nfts_embedding;
CREATE INDEX idx_nfts_embedding ON nfts 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);
```

### RLS Policies Blocking Access

If you get permission errors, check Row Level Security:

```sql
-- Check policies
SELECT * FROM pg_policies WHERE tablename IN ('nfts', 'originality_checks', 'user_analytics');

-- Temporarily disable RLS for testing (NOT recommended for production)
ALTER TABLE nfts DISABLE ROW LEVEL SECURITY;
```

### API Endpoints Not Found

Make sure:
1. Quiz Next.js server is running on port 3000
2. API routes are in `/app/api/nft/` directory
3. Environment variables are set correctly

## Production Considerations

1. **Enable RLS policies** properly (currently set to public for development)
2. **Set up proper authentication** for API endpoints
3. **Implement rate limiting** for originality checks
4. **Set up monitoring** for API performance
5. **Backup database** regularly
6. **Optimize vector index** based on actual table size
7. **Set up alerts** for database size/growth

## Support

For issues or questions:
1. Check Supabase logs in the dashboard
2. Check Next.js API route logs
3. Verify database tables and indexes
4. Test API endpoints independently
