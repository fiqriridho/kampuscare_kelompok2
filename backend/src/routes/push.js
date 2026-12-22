const express = require('express');
const authMiddleware = require('../middleware/auth');
const { upsertPushToken, deletePushToken } = require('../data/pushTokens');
const { isValidExpoPushToken } = require('../services/pushService');

const router = express.Router();

// POST /api/push/token — simpan/upsert Expo push token milik user login
router.post('/token', authMiddleware, async (req, res, next) => {
  try {
    const token = String(req.body?.token || '').trim();
    const platform = req.body?.platform;

    if (!isValidExpoPushToken(token)) {
      return res.status(400).json({ error: 'Format Expo push token tidak valid' });
    }

    const saved = await upsertPushToken({
      userId: req.user.userId,
      token,
      platform,
    });

    return res.json({
      message: 'Push token tersimpan',
      data: saved,
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/push/token — hapus Expo push token milik user login saat logout
router.delete('/token', authMiddleware, async (req, res, next) => {
  try {
    const rawToken = req.body?.token;
    const token = rawToken ? String(rawToken).trim() : null;

    const deletedCount = await deletePushToken({
      userId: req.user.userId,
      token,
    });

    return res.json({
      message: 'Push token dihapus',
      deleted: deletedCount,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
