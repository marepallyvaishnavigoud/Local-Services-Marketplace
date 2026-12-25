const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const BCRYPT_ROUNDS = 12;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('not-a-real-user-password', BCRYPT_ROUNDS);

function safeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    const error = new Error('JWT configuration is unavailable');
    error.status = 500;
    error.publicMessage = 'Authentication is not configured';
    throw error;
  }
  return secret;
}

async function register({ name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash, role],
    );
    const user = result.rows[0];

    if (role === 'provider') {
      await client.query(
        `INSERT INTO provider_profiles (user_id, business_name)
         VALUES ($1, $2)`,
        [user.id, `${name}'s Services`],
      );
    }

    await client.query('COMMIT');
    return safeUser(user);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') {
      const duplicate = new Error('An account with this email already exists');
      duplicate.status = 409;
      duplicate.publicMessage = duplicate.message;
      throw duplicate;
    }
    throw error;
  } finally {
    client.release();
  }
}

async function login({ email, password }) {
  const result = await pool.query(
    `SELECT id, name, email, role, password_hash, created_at
     FROM users WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];
  const passwordMatches = user
    ? await bcrypt.compare(password, user.password_hash)
    : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);

  if (!user || !passwordMatches) {
    const error = new Error('Invalid email or password');
    error.status = 401;
    error.publicMessage = error.message;
    throw error;
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d', algorithm: 'HS256' },
  );
  return { token, user: safeUser(user) };
}

async function getUserById(id) {
  const result = await pool.query(
    `SELECT id, name, email, role, created_at FROM users WHERE id = $1`,
    [id],
  );
  return result.rows[0] ? safeUser(result.rows[0]) : null;
}

module.exports = { getUserById, getJwtSecret, login, register };
