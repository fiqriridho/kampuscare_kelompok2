const db = require('../config/database');

const VALID_PLATFORMS = new Set(['android', 'ios', 'web', 'unknown']);

function normalizePlatform(platform) {
  const value = String(platform || '').trim().toLowerCase();
  return VALID_PLATFORMS.has(value) ? value : 'unknown';
}

async function upsertPushToken({ userId, token, platform }) {
  const normalizedPlatform = normalizePlatform(platform);
  const { rows } = await db.query(
    `INSERT INTO push_tokens (user_id, expo_push_token, platform, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (expo_push_token)
     DO UPDATE SET
       user_id = EXCLUDED.user_id,
       platform = EXCLUDED.platform,
       updated_at = NOW()
     RETURNING id, user_id, expo_push_token, platform, updated_at`,
    [userId, token, normalizedPlatform]
  );
  return rows[0] || null;
}

async function deletePushToken({ userId, token }) {
  if (token) {
    const result = await db.query(
      'DELETE FROM push_tokens WHERE user_id = $1 AND expo_push_token = $2',
      [userId, token]
    );
    return result.rowCount;
  }

  const result = await db.query('DELETE FROM push_tokens WHERE user_id = $1', [userId]);
  return result.rowCount;
}

async function deleteTokensByValues(tokens) {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return 0;
  }

  const result = await db.query(
    'DELETE FROM push_tokens WHERE expo_push_token = ANY($1::text[])',
    [tokens]
  );
  return result.rowCount;
}

async function getPushTokensByUserId(userId) {
  const { rows } = await db.query(
    'SELECT expo_push_token FROM push_tokens WHERE user_id = $1',
    [userId]
  );
  return rows.map((row) => row.expo_push_token);
}

async function getPushTokensByRole(role) {
  const { rows } = await db.query(
    `SELECT pt.expo_push_token
     FROM push_tokens pt
     INNER JOIN users u ON u.id = pt.user_id
     WHERE u.role = $1`,
    [role]
  );
  return rows.map((row) => row.expo_push_token);
}

module.exports = {
  upsertPushToken,
  deletePushToken,
  deleteTokensByValues,
  getPushTokensByUserId,
  getPushTokensByRole,
};
