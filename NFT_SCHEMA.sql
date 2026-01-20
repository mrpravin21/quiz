-- Database Schema for NFT Metadata and Originality Checking
-- Run this SQL in your Supabase SQL editor to create the NFT-related tables
-- This extends the existing quiz_points table with NFT-specific tables

-- Enable pgvector extension for vector similarity search (image embeddings)
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. NFT Metadata Table
-- Stores NFT information for originality checking and quick queries
CREATE TABLE IF NOT EXISTS nfts (
  nft_principal_id TEXT PRIMARY KEY,  -- NFT canister Principal ID
  minted_by_principal TEXT NOT NULL,  -- Original minter's Principal ID
  name TEXT NOT NULL,
  image_hash TEXT,  -- SHA-256 hash of image bytes for quick lookup
  phash TEXT,  -- Perceptual hash for duplicate detection
  embedding VECTOR(512),  -- ML embedding (512 dimensions - adjust based on model)
  originality_score DECIMAL(5,2),  -- 0.00 to 100.00
  similarity_to_existing DECIMAL(5,2),  -- Highest similarity found (0.00 to 100.00)
  most_similar_nft_principal_id TEXT,  -- Reference to most similar NFT found
  is_verified BOOLEAN DEFAULT FALSE,  -- Originality check passed
  mint_status TEXT DEFAULT 'pending',  -- 'pending', 'approved', 'rejected', 'minted'
  rejection_reason TEXT,
  minted_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_nfts_minted_by ON nfts(minted_by_principal);
CREATE INDEX IF NOT EXISTS idx_nfts_image_hash ON nfts(image_hash);
CREATE INDEX IF NOT EXISTS idx_nfts_phash ON nfts(phash);
CREATE INDEX IF NOT EXISTS idx_nfts_mint_status ON nfts(mint_status);
CREATE INDEX IF NOT EXISTS idx_nfts_minted_at ON nfts(minted_at);

-- Vector similarity index for embeddings (using IVFFlat for approximate nearest neighbor search)
CREATE INDEX IF NOT EXISTS idx_nfts_embedding ON nfts 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);  -- Adjust 'lists' based on expected table size

-- 2. Originality Checks Table (Audit Log)
-- Tracks all originality checks (both approved and rejected)
CREATE TABLE IF NOT EXISTS originality_checks (
  check_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nft_principal_id TEXT,  -- NULL if check failed before minting
  minted_by_principal TEXT NOT NULL,  -- Principal who attempted to mint
  image_hash TEXT NOT NULL,  -- SHA-256 hash of the image
  phash TEXT NOT NULL,  -- Perceptual hash
  embedding VECTOR(512),  -- ML embedding
  originality_score DECIMAL(5,2),
  similarity_score DECIMAL(5,2),  -- Similarity to closest match
  similar_nft_principal_id TEXT,  -- Reference to similar NFT found (if any)
  check_result TEXT NOT NULL,  -- 'approved', 'rejected_duplicate', 'rejected_derivative', 'pending'
  rejection_reason TEXT,
  checked_at TIMESTAMP DEFAULT NOW(),
  -- Foreign key to nfts table (may be NULL if rejected before mint)
  FOREIGN KEY (nft_principal_id) REFERENCES nfts(nft_principal_id) ON DELETE SET NULL
);

-- Indexes for originality_checks
CREATE INDEX IF NOT EXISTS idx_checks_image_hash ON originality_checks(image_hash);
CREATE INDEX IF NOT EXISTS idx_checks_phash ON originality_checks(phash);
CREATE INDEX IF NOT EXISTS idx_checks_result ON originality_checks(check_result);
CREATE INDEX IF NOT EXISTS idx_checks_checked_at ON originality_checks(checked_at);
CREATE INDEX IF NOT EXISTS idx_checks_minted_by ON originality_checks(minted_by_principal);

-- 3. User Analytics Table (Optional - for caching stats)
-- This can be periodically updated from on-chain data
CREATE TABLE IF NOT EXISTS user_analytics (
  principal_id TEXT PRIMARY KEY,  -- User's Principal ID
  total_nfts_minted INT DEFAULT 0,
  total_nfts_owned INT DEFAULT 0,  -- Current ownership count (may be stale)
  total_nfts_sold INT DEFAULT 0,
  total_revenue BIGINT DEFAULT 0,  -- Total DANG tokens earned from sales
  first_mint_at TIMESTAMP,
  last_mint_at TIMESTAMP,
  last_updated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index for user_analytics
CREATE INDEX IF NOT EXISTS idx_user_analytics_last_updated ON user_analytics(last_updated);

-- Enable Row Level Security on all tables
ALTER TABLE nfts ENABLE ROW LEVEL SECURITY;
ALTER TABLE originality_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for nfts table
-- Allow public read access (NFT metadata should be publicly viewable)
CREATE POLICY "Allow public read access" ON nfts
  FOR SELECT
  USING (true);

-- Allow insert/update for API (authentication handled by API layer)
CREATE POLICY "Allow public insert" ON nfts
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update" ON nfts
  FOR UPDATE
  USING (true);

-- RLS Policies for originality_checks table
-- Allow public read access (transparency)
CREATE POLICY "Allow public read access" ON originality_checks
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert" ON originality_checks
  FOR INSERT
  WITH CHECK (true);

-- RLS Policies for user_analytics table
-- Allow public read access
CREATE POLICY "Allow public read access" ON user_analytics
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert" ON user_analytics
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update" ON user_analytics
  FOR UPDATE
  USING (true);

-- Helper function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on nfts table
CREATE TRIGGER update_nfts_updated_at
  BEFORE UPDATE ON nfts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to find similar NFTs by embedding (cosine similarity)
-- Returns NFTs with similarity above threshold
CREATE OR REPLACE FUNCTION find_similar_nfts(
  query_embedding VECTOR(512),
  similarity_threshold DECIMAL DEFAULT 0.85,
  limit_count INT DEFAULT 5
)
RETURNS TABLE (
  nft_principal_id TEXT,
  name TEXT,
  similarity_score DECIMAL,
  minted_by_principal TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    n.nft_principal_id,
    n.name,
    (1 - (n.embedding <=> query_embedding))::DECIMAL as similarity_score,
    n.minted_by_principal
  FROM nfts n
  WHERE n.embedding IS NOT NULL
    AND (1 - (n.embedding <=> query_embedding)) >= similarity_threshold
  ORDER BY n.embedding <=> query_embedding
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Helper function to increment user NFT count in analytics
-- This is called after successful NFT minting
CREATE OR REPLACE FUNCTION increment_user_nft_count(user_principal TEXT)
RETURNS void AS $$
BEGIN
  INSERT INTO user_analytics (principal_id, total_nfts_minted, first_mint_at, last_mint_at)
  VALUES (user_principal, 1, NOW(), NOW())
  ON CONFLICT (principal_id) DO UPDATE
  SET 
    total_nfts_minted = user_analytics.total_nfts_minted + 1,
    last_mint_at = NOW(),
    last_updated = NOW();
END;
$$ LANGUAGE plpgsql;
