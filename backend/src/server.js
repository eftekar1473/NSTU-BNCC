/**
 * NSTU BNCC — HTTP Server Entrypoint
 */

require('dotenv').config();
const app = require('./app');
const db = require('./config/db');
const runMigrations = require('../migrations/run_migrations');
const activityService = require('./services/activity.service');
const achievementService = require('./services/achievement.service');
const eventService = require('./services/event.service');
const siteService = require('./services/site.service');

const PORT = process.env.PORT || 5000;

async function bootstrapDatabase() {
  if (process.env.DATABASE_URL) {
    try {
      console.log('[Bootstrap] Checking PostgreSQL connectivity & migrations...');
      await runMigrations();
      console.log('[Bootstrap] Hydrating services from PostgreSQL...');
      await Promise.all([
        activityService.hydrateFromDatabase(),
        achievementService.hydrateFromDatabase(),
        eventService.hydrateFromDatabase(),
        siteService.hydrateFromDatabase()
      ]);
      console.log('[Bootstrap] Database synchronization complete.');
    } catch (err) {
      console.warn('[Bootstrap Warning] Database hydration skipped or failed:', err.message);
    }
  }
}

const server = app.listen(PORT, async () => {
  console.log(`=======================================================`);
  console.log(`  🎖️  NSTU BNCC Web Platform & CMS — Version 2.1`);
  console.log(`  🌐  Server running on http://localhost:${PORT}`);
  console.log(`  💻  Public Portal:    http://localhost:${PORT}/index.html`);
  console.log(`  🔒  Admin Dashboard:  http://localhost:${PORT}/admin/login.html`);
  console.log(`  📡  API v1 Base:      http://localhost:${PORT}/api/v1`);
  console.log(`=======================================================`);

  // Run database bootstrap asynchronously
  bootstrapDatabase().catch(e => console.warn('[Bootstrap Async Error]:', e.message));
});

module.exports = server;
