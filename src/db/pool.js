const { Pool } = require('pg');

// Konfiguracja dla Supabase (production) i lokalnego Dockera (development)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/wedding_rsvp',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

module.exports = pool;
