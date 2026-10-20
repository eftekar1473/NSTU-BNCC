-- NSTU BNCC Achievements Schema
-- Migration 003: Cadet and Regimental Achievements

CREATE TABLE IF NOT EXISTS achievements (
  id SERIAL PRIMARY KEY,
  award_name VARCHAR(255) NOT NULL,
  award_for VARCHAR(255),
  recipient_name VARCHAR(255) NOT NULL,
  recipient_rank VARCHAR(100),
  camp_name VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  date_display VARCHAR(100),
  category VARCHAR(100) DEFAULT 'General',
  awarded_by VARCHAR(255),
  description TEXT,
  image_url TEXT,
  card_image_url TEXT,
  status VARCHAR(20) DEFAULT 'published', -- 'published', 'draft'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_achievements_date ON achievements(date DESC);
CREATE INDEX IF NOT EXISTS idx_achievements_camp ON achievements(camp_name);
CREATE INDEX IF NOT EXISTS idx_achievements_category ON achievements(category);
CREATE INDEX IF NOT EXISTS idx_achievements_status ON achievements(status);
