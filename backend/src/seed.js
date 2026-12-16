require('dotenv').config();

const bcrypt = require('bcrypt');
const pool = require('./config/database');

// Creates only the platform owner. Shops are created by their owners through sign-up.
const username = (process.env.PLATFORM_USERNAME || 'platform').toLowerCase();
const password = process.env.PLATFORM_PASSWORD || (pool.isLocalDatabase ? 'Platform123!' : '');

async function seed() {
  try {
    if (!pool.isLocalDatabase && (password.length < 12 || password === 'Platform123!')) {
      throw new Error('Set PLATFORM_PASSWORD to a new password of at least 12 characters.');
    }
    await pool.query(
      `INSERT INTO admins (name, username, password_hash) VALUES ('Platform owner', $1, $2) ON CONFLICT (username) DO NOTHING`,
      [username, await bcrypt.hash(password, 12)],
    );
    console.log('Database seed completed.');
  } catch (error) {
    console.error('Database seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
