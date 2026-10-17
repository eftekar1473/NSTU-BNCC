# NSTU BNCC — Production Deployment Guide
**Document Version:** 2.2  
**Project:** NSTU BNCC Institutional Web Platform, Dynamic Event Builder, CMS & Admin Dashboard

---

## 1. Production Architecture Overview
The system employs a decoupled, robust 3-tier architecture:
* **Frontend:** Static HTML5, CSS3, Vanilla JavaScript (served via high-speed Edge CDN / Nginx / Express) with Bengali Unicode font rendering and responsive layouts.
* **Backend API:** Node.js + Express.js REST API with JWT server-side authentication, rate limiting, and input sanitization.
* **Database & Persistence:** 
  * Managed PostgreSQL with migrations `001_initial_schema.sql` and `002_event_builder_schema.sql`.
  * High-fidelity local file-backed JSON store at `backend/data/events_store.json` for zero-downtime offline persistence and instant local development.
* **Media & Video Delivery:** Uploaded event artwork and content photos stored in `uploads/` and served with secure path verification.
* **Dynamic Event Builder:** Multi-page drag-and-drop editorial layout system with pre-built starter templates (Editorial, Camp Diary, Photo Story, Event Report, Blank Canvas), A4 paginated print stylesheet, and PDF publishing.

---

## 2. Recommended Hosting Options & Cost Analysis
| Option | Component | Recommendation | Estimated Cost |
| :--- | :--- | :--- | :--- |
| **Option A (University Self-Hosted)** | Ubuntu VM on NSTU Data Center | Nginx Reverse Proxy + Node.js (PM2) + Local PostgreSQL | Free / Campus Infra |
| **Option B (Modern Cloud PaaS)** | Frontend on Cloudflare Pages/Vercel, Backend on Render/Railway, DB on Neon | Global Edge delivery with automatic SSL and zero DevOps overhead | $0 - $7/month |
| **Option C (Cloud VPS)** | DigitalOcean Droplet ($6/mo) | Docker Compose (Node.js + Postgres + Nginx) | $6/month |

---

## 3. Production Environment Variables (`.env`)
```ini
NODE_ENV=production
PORT=5000

# Managed PostgreSQL
DATABASE_URL=postgresql://<DB_USER>:<DB_PASSWORD>@<DB_HOST>:5432/<DB_NAME>?sslmode=require

# Generate and provide a unique random key (for example: openssl rand -hex 32)
JWT_SECRET=nstu_bncc_prod_secret_key_change_me
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@nstu.edu.bd
ADMIN_PASSWORD=change_this_to_a_strong_password

# File & Media Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=25

# Production CORS
ALLOWED_ORIGINS=https://bncc.nstu.edu.bd,https://www.bncc.nstu.edu.bd
```

---

## 4. Database Migrations & Persistence Setup
### Step 1: Run Schema Migrations
```bash
cd backend
npm run migrate
```
This executes all versioned SQL migrations in `backend/migrations/` in sequential order:
* `001_initial_schema.sql`: Core users, roles, news, notices, platoons, media, and audit logs.
* `002_event_builder_schema.sql`: Dynamic event articles, multi-page schemas, blocks, and indexes.

### Step 2: Persistent Storage Architecture
* **PostgreSQL:** When `DATABASE_URL` is configured and reachable, all event updates, pages, and blocks are mirrored to `event_articles`, `event_pages`, and `event_blocks`.
* **Local Disk Persistence:** `backend/data/events_store.json` provides atomic, zero-configuration file storage so that events and drafts persist permanently even when PostgreSQL is offline during development.

---

## 5. Domain & HTTPS Configuration (e.g. `bncc.nstu.edu.bd`)
1. Create a DNS `A` or `CNAME` record at NSTU IT Directorate pointing `bncc.nstu.edu.bd` to the server IP or Cloudflare CNAME.
2. Enable TLS 1.3 certificate via Let's Encrypt / Certbot:
   ```bash
   sudo certbot --nginx -d bncc.nstu.edu.bd
   ```

---

## 6. Large Hero Video & Poster Optimization
1. **Compress to VP9 WebM:**
   ```bash
   ffmpeg -i "Home page video.mp4" -c:v libvpx-vp9 -b:v 750k -an nstu-bncc-hero.webm
   ```
2. **Optimize H.264 MP4:**
   ```bash
   ffmpeg -i "Home page video.mp4" -c:v libx264 -crf 26 -preset slow -an nstu-bncc-hero-opt.mp4
   ```
3. Set aggressive cache headers on static media:
   `Cache-Control: public, max-age=31536000, immutable`

---

## 7. Dynamic Event Builder & Publishing Workflow
1. Log in to `/admin/login.html` with authorized credentials.
2. Navigate to **Dynamic Event Builder** (`/admin/events.html`).
3. Click **➕ Create New Event** to launch the template selection modal. Choose a starter template (e.g., Camp Diary, Editorial, Photo Story, Event Report, Blank Canvas).
4. In the visual canvas (`/admin/event-builder.html?id=...`), add/reorder pages, drag and drop blocks, customize headings, paragraphs, images, two-column grids, and the dedicated **কৃতজ্ঞতা (Acknowledgement)** block.
5. Upload a distinct cover wallpaper in the **Event Metadata** tab.
6. Preview in Desktop, Mobile, or A4 Paginated Print modes.
7. Click **Publish Event** to make it publicly readable on `/events` and `/events/{slug}`.
8. Visitors and admins can click **Download PDF / Print** to export the print-ready multi-page publication with full Bengali Unicode rendering.

---

## 8. Post-Deployment Smoke Tests
1. Run backend automated integration tests:
   ```bash
   cd backend
   npm test
   ```
2. Confirm all 55+ test suites pass with zero failures.
3. Open `events.html` and verify the dynamic published cards render with cover images.
4. Open `event-detail.html?slug=battalion-camp-2025` to verify all 5 pages and Bengali typography render cleanly.
5. Open `event-print.html?slug=battalion-camp-2025` and verify A4 paginated print layout.

---

## 9. Rollback & Recovery Procedures
* **Code Rollback:** Revert to previous Git release tag (`git checkout <tag> && pm2 reload nstu-bncc`).
* **Database Rollback:**
  ```bash
  gunzip < /backups/bncc_db_<date>.sql.gz | psql $DATABASE_URL
  ```
