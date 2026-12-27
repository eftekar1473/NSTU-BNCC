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
  if (!process.env.DATABASE_URL) return;
  try {
    console.log('[Bootstrap] Checking PostgreSQL connectivity & migrations...');
    await runMigrations();
    const conn = await db.checkConnection();
    if (!conn.connected) {
      console.warn('[Bootstrap Warning] PostgreSQL not reachable, skipping hydration:', conn.error);
      return;
    }
    console.log('[Bootstrap] Hydrating services from PostgreSQL...');
    await Promise.all([
      db.hydrateFromDatabase(),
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

let server = null;

async function startServer() {
  await bootstrapDatabase().catch(e => console.warn('[Bootstrap Error]:', e.message));

  server = app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`  🎖️  NSTU BNCC Web Platform & CMS — Version 2.1`);
    console.log(`  🌐  Server running on http://localhost:${PORT}`);
    console.log(`  💻  Public Portal:    http://localhost:${PORT}/index.html`);
    console.log(`  🔒  Admin Dashboard:  http://localhost:${PORT}/admin/login.html`);
    console.log(`  📡  API v1 Base:      http://localhost:${PORT}/api/v1`);
    console.log(`=======================================================`);
  });

  return server;
}

const serverReady = startServer();

module.exports = { app, serverReady, getServer: () => server };
