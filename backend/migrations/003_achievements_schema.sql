-- NSTU BNCC Achievements Schema
-- Migration 003: Cadet and Regimental Achievements

CREATE TABLE IF NOT EXISTS achievements (
  id SERIAL PRIMARY KEY,
  award_name VARCHAR(255),
  award_for VARCHAR(255),
  recipient_name VARCHAR(255),
  recipient_rank VARCHAR(100),
  camp_name VARCHAR(255),
  date DATE,
  date_display VARCHAR(100),
  category VARCHAR(100) DEFAULT 'General',
  awarded_by VARCHAR(255),
  description TEXT,
  image_url TEXT,
  card_image_url TEXT,
  status VARCHAR(20) DEFAULT 'published',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Ensure all necessary columns exist if table was previously created with older 001 schema
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS award_name VARCHAR(255);
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS award_for VARCHAR(255);
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS recipient_name VARCHAR(255);
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS recipient_rank VARCHAR(100);
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS camp_name VARCHAR(255);
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS date_display VARCHAR(100);
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'General';
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS awarded_by VARCHAR(255);
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS card_image_url TEXT;
ALTER TABLE achievements ALTER COLUMN title DROP NOT NULL;
ALTER TABLE achievements ALTER COLUMN description DROP NOT NULL;

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_achievements_date ON achievements(date DESC);
CREATE INDEX IF NOT EXISTS idx_achievements_camp ON achievements(camp_name);
CREATE INDEX IF NOT EXISTS idx_achievements_category ON achievements(category);
CREATE INDEX IF NOT EXISTS idx_achievements_status ON achievements(status);
