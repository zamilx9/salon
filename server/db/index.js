const { Pool } = require('pg');

// Setup PostgreSQL connection pool with max 10-20 connections (we choose 15)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/aura_salon',
  max: 15, // Capped between 10-20 connections
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection cannot be established
});

// Log pool stats or errors
pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client:', err);
});

module.exports = {
  // Direct query helper
  query: (text, params) => {
    return pool.query(text, params);
  },
  // Export pool directly for transaction support if needed
  pool
};
