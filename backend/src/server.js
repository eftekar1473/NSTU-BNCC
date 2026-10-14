/**
 * NSTU BNCC — HTTP Server Entrypoint
 */

require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  🎖️  NSTU BNCC Web Platform & CMS — Version 2.1`);
  console.log(`  🌐  Server running on http://localhost:${PORT}`);
  console.log(`  💻  Public Portal:    http://localhost:${PORT}/index.html`);
  console.log(`  🔒  Admin Dashboard:  http://localhost:${PORT}/admin/login.html`);
  console.log(`  📡  API v1 Base:      http://localhost:${PORT}/api/v1`);
  console.log(`=======================================================`);
});

module.exports = server;
