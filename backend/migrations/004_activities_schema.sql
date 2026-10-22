-- NSTU BNCC Activities Schema Update
-- Migration 004: Activities Card Data & Wallpaper

CREATE TABLE IF NOT EXISTS activities (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  category VARCHAR(100) NOT NULL,
  short_description TEXT,
  wallpaper_url TEXT,
  badge VARCHAR(100),
  frequency VARCHAR(100),
  status VARCHAR(20) DEFAULT 'published',
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Ensure all necessary columns exist if table was previously created with older schema
ALTER TABLE activities ADD COLUMN IF NOT EXISTS short_description TEXT;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS wallpaper_url TEXT;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS badge VARCHAR(100);
ALTER TABLE activities ADD COLUMN IF NOT EXISTS frequency VARCHAR(100);
ALTER TABLE activities ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;
ALTER TABLE activities ALTER COLUMN category TYPE VARCHAR(100);
ALTER TABLE activities ALTER COLUMN description DROP NOT NULL;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_activities_category ON activities(category);
CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
CREATE INDEX IF NOT EXISTS idx_activities_order ON activities(order_index ASC);
