const db = require('../config/database');

async function findUserByEmail(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }

  const normalized = email.trim().toLowerCase();
  const { rows } = await db.query(
    `SELECT id, name, nim, email, password_hash, major, avatar_url, role
     FROM users
     WHERE LOWER(email) = $1
     LIMIT 1`,
    [normalized]
  );

  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];

  return {
    id: user.id,
    email: user.email,
    password_hash: user.password_hash,
    role: user.role,
    profile: {
      id: user.id,
      name: user.name,
      nim: user.nim,
      major: user.major,
      email: user.email,
      avatar: user.avatar_url,
      role: user.role,
    },
  };
}

async function emailOrNimExists(email, nim) {
  const { rows } = await db.query(
    `SELECT id FROM users WHERE LOWER(email) = $1 OR nim = $2 LIMIT 1`,
    [email, nim]
  );

  return rows.length > 0;
}

async function createUser({ name, nim, email, passwordHash, major, avatarUrl }) {
  const { rows } = await db.query(
    `INSERT INTO users (name, nim, email, password_hash, major, avatar_url, role)
     VALUES ($1, $2, $3, $4, $5, $6, 'mahasiswa')
     RETURNING id, name, nim, email, major, avatar_url, role`,
    [name, nim, email, passwordHash, major, avatarUrl]
  );

  const created = rows[0];

  return {
    id: created.id,
    profile: {
      id: created.id,
      name: created.name,
      nim: created.nim,
      major: created.major,
      email: created.email,
      avatar: created.avatar_url,
      role: created.role,
    },
  };
}

module.exports = {
  findUserByEmail,
  emailOrNimExists,
  createUser,
};
