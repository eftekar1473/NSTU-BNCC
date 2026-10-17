/**
 * NSTU BNCC — PostgreSQL Database Migration Runner
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function runMigrations() {
  console.log('--- NSTU BNCC PostgreSQL Migration Runner ---');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    const client = await pool.connect();
    console.log('Connected to PostgreSQL successfully.');

    const migrationsDir = __dirname;
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      console.log(`Executing migration: ${file}...`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
      await client.query(sql);
      console.log(`  ✔ Applied ${file}`);
    }

    client.release();
    console.log('All migrations applied successfully.');
  } catch (err) {
    console.error('Migration failed or PostgreSQL not available:', err.message);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  runMigrations();
}

module.exports = runMigrations;
