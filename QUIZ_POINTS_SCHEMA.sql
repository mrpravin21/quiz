-- Database Schema for Quiz Points Tracking
-- Run this SQL in your Supabase SQL editor to create the quiz_points table

CREATE TABLE IF NOT EXISTS quiz_points (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  principal_id TEXT UNIQUE NOT NULL,
  points INTEGER DEFAULT 0,
  last_updated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_quiz_points_principal_id ON quiz_points(principal_id);

-- Enable Row Level Security (optional, but recommended)
ALTER TABLE quiz_points ENABLE ROW LEVEL SECURITY;

-- Policy: Allow read access for everyone (API will be public)
CREATE POLICY "Allow public read access" ON quiz_points
  FOR SELECT
  USING (true);

-- Policy: Allow insert/update for everyone (API will handle authentication if needed)
CREATE POLICY "Allow public insert" ON quiz_points
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update" ON quiz_points
  FOR UPDATE
  USING (true);
