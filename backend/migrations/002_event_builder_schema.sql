-- NSTU BNCC Dynamic Event Builder & Multi-Page Publishing System Schema
-- Migration 002: Dynamic Event Builder Schema

-- Extend or create event_articles table
CREATE TABLE IF NOT EXISTS event_articles (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  event_date VARCHAR(100),
  category VARCHAR(100) DEFAULT 'Camp',
  short_description TEXT,
  venue VARCHAR(255),
  cover_image_url TEXT,
  status VARCHAR(20) DEFAULT 'draft', -- 'draft', 'published', 'unpublished'
  template_key VARCHAR(50) DEFAULT 'blank', -- 'editorial', 'camp_diary', 'photo_story', 'report', 'blank'
  author VARCHAR(150),
  seo_title VARCHAR(255),
  seo_description TEXT,
  pages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  published_at TIMESTAMP WITH TIME ZONE
);

-- Normalized child tables for enterprise reporting and page indexing
CREATE TABLE IF NOT EXISTS event_pages (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES event_articles(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL DEFAULT 1,
  title VARCHAR(255),
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_blocks (
  id SERIAL PRIMARY KEY,
  page_id INTEGER REFERENCES event_pages(id) ON DELETE CASCADE,
  block_type VARCHAR(50) NOT NULL,
  order_index INTEGER DEFAULT 0,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  layout_settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_event_articles_slug ON event_articles(slug);
CREATE INDEX IF NOT EXISTS idx_event_articles_status ON event_articles(status);
CREATE INDEX IF NOT EXISTS idx_event_articles_category ON event_articles(category);
CREATE INDEX IF NOT EXISTS idx_event_articles_published_at ON event_articles(published_at);
CREATE INDEX IF NOT EXISTS idx_event_pages_event_id ON event_pages(event_id);
CREATE INDEX IF NOT EXISTS idx_event_blocks_page_id ON event_blocks(page_id);
