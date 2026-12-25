const fs = require('node:fs/promises');
const path = require('node:path');
require('dotenv').config();
const { pool } = require('../src/config/db');

async function main() {
  const migrationPath = path.join(__dirname, '..', 'database', 'migrations', '002_provider_categories.sql');
  const sql = await fs.readFile(migrationPath, 'utf8');
  await pool.query(sql);
  console.log('Provider category migration applied.');
}

main()
  .catch((error) => {
    console.error(`Provider category migration failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
