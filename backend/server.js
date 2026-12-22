const express = require('express');
const cors = require('cors');
const path = require('path');
const { PORT, NODE_ENV, ALLOWED_ORIGINS } = require('./src/config/env');
const authRoutes = require('./src/routes/auth');
const roomsRoutes = require('./src/routes/rooms');
const reportsRoutes = require('./src/routes/reports');
const pushRoutes = require('./src/routes/push');

const app = express();

app.set('trust proxy', 1);

const defaultDevOrigins = [
  'http://localhost:8081',
  'http://localhost:19006',
  'http://localhost:19000',
  'http://127.0.0.1:8081',
  'http://127.0.0.1:19006',
  'http://127.0.0.1:19000',
];

const allowedOrigins = new Set([...defaultDevOrigins, ...ALLOWED_ORIGINS]);

app.use(
  cors({
    origin: (origin, callback) => {
      // Mobile native (React Native / Android / iOS), curl, dan test runner tidak mengirim Origin
      if (!origin || allowedOrigins.has(origin) || NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Origin tidak diizinkan oleh kebijakan CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true }));

// Static fallback untuk file upload lokal saat Storage cloud tidak dikonfigurasi
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Public health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'kampuscare-backend',
    timestamp: new Date().toISOString(),
  });
});

// Auth routes (POST /api/auth/register, POST /api/auth/login, GET /api/auth/me, POST /api/auth/logout)
app.use('/api/auth', authRoutes);

// Protected rooms route (GET /api/rooms)
app.use('/api/rooms', roomsRoutes);

// Protected reports routes (/api/reports)
app.use('/api/reports', reportsRoutes);

// Protected push notification token routes (/api/push)
app.use('/api/push', pushRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan' });
});

// Global error handler (tidak membocorkan detail stack/query internal pada error 500)
app.use((err, req, res, next) => {
  console.error('[Backend Error]', {
    method: req.method,
    url: req.originalUrl,
    message: err?.message,
    name: err?.name,
  });

  if (err?.name === 'MulterError') {
    return res.status(400).json({
      error: `Upload foto gagal: ${err.message}`,
    });
  }

  if (err?.message === 'File foto harus berupa gambar') {
    return res.status(400).json({ error: err.message });
  }

  if (err?.message === 'Origin tidak diizinkan oleh kebijakan CORS') {
    return res.status(403).json({ error: err.message });
  }

  return res.status(500).json({
    error: 'Terjadi kesalahan internal server',
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server berjalan di port ${PORT}`);
  });
}

module.exports = app;
