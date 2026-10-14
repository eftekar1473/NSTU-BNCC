# NSTU BNCC — Production Deployment Guide
**Document Version:** 2.1  
**Project:** NSTU BNCC Institutional Web Platform, CMS & Admin Dashboard

---

## 1. Production Architecture Overview
The system employs a decoupled, robust 3-tier architecture:
* **Frontend:** Static HTML5, CSS3, Vanilla JavaScript (served via high-speed Edge CDN / Nginx / Express).
* **Backend API:** Node.js + Express.js REST API with JWT server-side authentication, rate limiting, and input sanitization.
* **Database:** Managed PostgreSQL (AWS RDS / Neon / Supabase / DigitalOcean Managed DB) with version-controlled migrations.
* **Media & Video Delivery:** Object Storage (Cloudflare R2, AWS S3) fronted by Cloudflare CDN for caching the 10 MB activity video and WebP posters.

---

## 2. Recommended Hosting Options & Cost Analysis
| Option | Component | Recommendation | Estimated Cost |
| :--- | :--- | :--- | :--- |
| **Option A (University Self-Hosted)** | Ubuntu VM on NSTU Data Center | Nginx Reverse Proxy + Node.js (PM2) + Local PostgreSQL | Free / Campus Infra |
| **Option B (Modern Cloud PaaS)** | Frontend on Cloudflare Pages, Backend on Render/Railway, DB on Neon | Global Edge delivery with automatic SSL and zero DevOps overhead | $0 - $7/month |
| **Option C (Cloud VPS)** | DigitalOcean Droplet ($6/mo) | Docker Compose (Node.js + Postgres + Nginx) | $6/month |

---

## 3. Production Environment Variables (`.env`)
```ini
NODE_ENV=production
PORT=5000

# Managed PostgreSQL
DATABASE_URL=postgresql://<DB_USER>:<DB_PASSWORD>@<DB_HOST>:5432/<DB_NAME>?sslmode=require

# Generate and provide a unique random key (for example: openssl rand -hex 32)
JWT_SECRET=
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@nstu.edu.bd
ADMIN_PASSWORD=

# File & Media Storage
UPLOAD_DIR=/var/data/nstu-bncc/uploads
MAX_FILE_SIZE_MB=25

# Production CORS
ALLOWED_ORIGINS=https://bncc.nstu.edu.bd,https://www.bncc.nstu.edu.bd
```

---

## 4. Database Migration & Automated Backups
### Step 1: Run Schema Migration
```bash
cd backend
psql $DATABASE_URL -f migrations/001_initial_schema.sql
```
### Step 2: Seed Initial Accounts
```bash
npm run seed
```
### Step 3: Automated Daily Backups
Add a daily cron job on the server:
```bash
0 2 * * * pg_dump $DATABASE_URL | gzip > /backups/bncc_db_$(date +\%F).sql.gz
```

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

## 7. Post-Deployment Smoke Tests
1. Visit `https://bncc.nstu.edu.bd/` — confirm hero video plays muted, overlay is present, and reduced-motion fallback works.
2. Check all 13 public routes (`about.html`, `platoons.html`, etc.).
3. Submit a test message on `contact.html` — confirm status message and DB entry.
4. Log into `admin/login.html` and verify the Hero Media settings can be toggled.

---

## 8. Rollback & Recovery Procedures
* **Code Rollback:** Revert to previous Git release tag (`git checkout <tag> && pm2 reload nstu-bncc`).
* **Database Rollback:**
  ```bash
  gunzip < /backups/bncc_db_<date>.sql.gz | psql $DATABASE_URL
  ```
