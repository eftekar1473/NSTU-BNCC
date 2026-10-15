# NSTU BNCC — Official Web Portal & Content Management System

**Associated Institution:** Noakhali Science and Technology University  
**Contingents:** Army Wing (Platoon-1 Male & Platoon-2 Female)  
**System Architecture:** HTML5 + CSS3 + Vanilla JavaScript (Frontend) | Node.js + Express.js + PostgreSQL (Backend)  
**Version:** 2.1 (Full Implementation)

---

## 🌟 Key Features
- **Cinematic Homepage Video Hero:** Full-width background video (`nstu-bncc-hero.mp4`) with high-contrast dark overlay, muted autoplay, continuous looping, and instant 87 KB WebP fallback poster.
- **Accessibility & Motion Safeguards:** Full WCAG 2.1 AA compliance, keyboard navigation, and automatic pause/poster fallback for `prefers-reduced-motion: reduce`.
- **Complete Public Website (13 Pages):**
  - [Home](frontend/index.html)
  - [About](frontend/about.html)
  - [Platoons](frontend/platoons.html)
  - [Activities](frontend/activities.html)
  - [Events](frontend/events.html)
  - [News & Media](frontend/news.html)
  - [Notices & Circulars](frontend/notices.html)
  - [Achievements](frontend/achievements.html)
  - [Gallery & Lightbox](frontend/gallery.html)
  - [Recruitment](frontend/recruitment.html)
  - [Contact Us](frontend/contact.html)
  - [Privacy Policy](frontend/privacy.html)
  - [Accessibility Statement](frontend/accessibility.html)
  - [404 Error Page](frontend/404.html)
- **Role-Based Admin CMS & Dashboard:**
  - Secure Login (`frontend/admin/login.html`)
  - Overview Analytics (`frontend/admin/index.html`)
  - Dynamic Hero Media Manager (`frontend/admin/settings.html`)
  - News & Notice Publishing (`frontend/admin/news.html`, `notices.html`)
  - Events & Calendar Management (`frontend/admin/events.html`)
  - Media Library (`frontend/admin/gallery.html`)
  - Inquiries Inbox (`frontend/admin/contact-messages.html`)
  - User Roles & Immutable Audit Logs (`frontend/admin/users.html`)
- **Robust REST API (`/api/v1/*`):** Parameterized queries, JWT session authentication, file-upload validation, and centralized error handling.

---

## 🚀 How to Run Locally

### Method 1: Full-Stack Mode (Frontend + API + CMS)
1. Open PowerShell or Terminal in the project root:
   ```bash
   cd backend
   npm start
   ```
2. Open your browser and navigate to:
   - **Public Website:** `http://localhost:5000` or `http://localhost:5000/index.html`
   - **Admin CMS Dashboard:** `http://localhost:5000/admin/login.html`
   - **Public API Base:** `http://localhost:5000/api/v1/site-settings`

### Method 2: Standalone Static Frontend Mode
You can open any HTML file directly from the `frontend/` directory (e.g. `frontend/index.html`) in Google Chrome, Microsoft Edge, or Firefox. The client-side scripts feature intelligent fallbacks, ensuring seamless navigation and interactive filtering even when running purely offline.

---

## 🔐 Local Admin Setup
Admin login is disabled until you configure a password. In `backend/`, copy `.env.example` to `.env`, set `ADMIN_PASSWORD` to a strong password, and set `JWT_SECRET` to a random value before starting the server. Keep `.env` private; it is excluded from Git.

On Node.js, generate a JWT secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 🧪 Running Automated Tests
The system includes an automated integration test suite validating public endpoints, video assets, authentication, contact forms, and admin privileges:
```bash
cd backend
npm test
```
*Current Status: 16 / 16 Passed (100% Success).*

---

## 📁 Directory Structure
```text
NSTU BNCC/
├── frontend/
│   ├── index.html               # Main Homepage with Video Hero
│   ├── about.html               # Mission, Vision & History
│   ├── platoons.html            # Platoon-1 & Platoon-2
│   ├── activities.html          # Training & Drill Modules
│   ├── events.html              # Scheduled & Past Events
│   ├── news.html                # Dispatches with Category Filters
│   ├── notices.html             # Official Circulars
│   ├── achievements.html        # Verified Awards & Recognitions
│   ├── gallery.html             # Photo & Video Album Lightbox
│   ├── recruitment.html         # Enrolment Guidelines
│   ├── contact.html             # Inquiry Form & Location
│   ├── privacy.html             # Privacy Disclosures
│   ├── accessibility.html       # WCAG AA Compliance Statement
│   ├── 404.html                 # Custom Error Page
│   ├── admin/                   # CMS Admin Screens
│   │   ├── login.html
│   │   ├── index.html
│   │   ├── news.html
│   │   ├── notices.html
│   │   ├── events.html
│   │   ├── gallery.html
│   │   ├── settings.html        # Hero Video Manager
│   │   ├── contact-messages.html
│   │   └── users.html
│   └── assets/
│       ├── css/ (main.css, admin.css)
│       ├── js/  (main.js, hero-video.js, admin.js)
│       ├── images/ (bncc.png)
│       └── media/  (nstu-bncc-hero.mp4, nstu-bncc-hero-poster.webp)
├── backend/
│   ├── src/
│   │   ├── app.js               # Express application
│   │   ├── server.js            # Server entrypoint
│   │   ├── config/ (db.js)      # PostgreSQL Pool + Dev Fallback
│   │   ├── middleware/ (auth.js, upload.js)
│   │   └── routes/ (public.routes.js, auth.routes.js, admin.routes.js)
│   ├── migrations/ (001_initial_schema.sql)
│   ├── tests/ (api.test.js)
│   └── package.json
└── docs/
    └── deployment-guide.md      # Production Deployment Architecture
```
