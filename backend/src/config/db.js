const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');

function secureDatabaseConfig(databaseUrl) {
  const url = new URL(databaseUrl);
  // pg-connection-string can override the ssl object when ssl options are in
  // DATABASE_URL. Remove them and apply the explicit CA-verified TLS config.
  for (const key of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey']) {
    url.searchParams.delete(key);
  }
  const caPath = path.resolve(
    process.env.DATABASE_SSL_CA_CERT_PATH || path.join(__dirname, '../../certs/prod-ca-2021.crt'),
  );
  const ca = fs.readFileSync(caPath, 'utf8');
  return {
    connectionString: url.toString(),
    ssl: { ca, rejectUnauthorized: true },
    connectionTimeoutMillis: 5000,
  };
}

const pool = new Pool(
  process.env.DATABASE_URL
    ? secureDatabaseConfig(process.env.DATABASE_URL)
    : { connectionTimeoutMillis: 3000 },
);

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.code || 'unknown');
});

module.exports = { pool };
