const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/roleAuth');
const { findUserByEmail } = require('../data/users');
const {
  createReport,
  getAllReports,
  getReportById,
  updateReport,
} = require('../data/reports');

const router = express.Router();
const uploadRoot = path.join(__dirname, '../../uploads');
fs.mkdirSync(uploadRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadRoot,
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    callback(null, `report-${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype?.startsWith('image/')) {
      callback(new Error('File foto harus berupa gambar'));
      return;
    }
    callback(null, true);
  },
});

function optionalNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toNullableBoolean(value) {
  if (value === undefined || value === null || value === '') return null;
  return value === true || value === 'true' || value === '1';
}

function isOwnerOrAdmin(report, user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return String(report.user_id) === String(user.userId);
}

router.get('/', authMiddleware, (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const reports = getAllReports({
    status: req.query.status,
    userId: isAdmin ? undefined : req.user?.userId,
  });
  return res.json({ data: reports });
});

const parseReportUpload = (req, res, next) => {
  if (req.is('multipart/form-data')) {
    return upload.single('photo')(req, res, next);
  }
  return next();
};

router.post('/', authMiddleware, requireRole('mahasiswa'), parseReportUpload, (req, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const locationDetail = String(req.body?.location_detail || '').trim();
    const latitude = optionalNumber(req.body?.latitude);
    const longitude = optionalNumber(req.body?.longitude);

    if (!title || !description) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Title dan deskripsi laporan wajib diisi' });
    }

    if (description.length < 10) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Deskripsi laporan minimal 10 karakter' });
    }

    let uploadedPhotoFile = req.file;

    if (!uploadedPhotoFile && req.body?.photo_base64) {
      const match = String(req.body.photo_base64).match(/^data:(image\/[\w.+-]+);base64,(.+)$/);
      if (!match) {
        return res.status(400).json({ error: 'Format foto base64 tidak valid' });
      }

      const mimeType = match[1];
      if (!mimeType.startsWith('image/')) {
        return res.status(400).json({ error: 'File foto harus berupa gambar' });
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (!buffer.length) {
        return res.status(400).json({ error: 'Isi foto kosong atau tidak valid' });
      }

      const requestedName = path.basename(String(req.body.photo_name || 'photo.jpg'));
      const extension = path.extname(requestedName).toLowerCase() || '.jpg';
      const fileName = `report-${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`;
      const filePath = path.join(uploadRoot, fileName);
      fs.writeFileSync(filePath, buffer);
      uploadedPhotoFile = { filename: fileName, path: filePath };
    }

    if (!uploadedPhotoFile) {
      return res.status(400).json({ error: 'Foto kerusakan wajib dilampirkan' });
    }

    if (
      (req.body?.latitude !== undefined && latitude === null) ||
      (req.body?.longitude !== undefined && longitude === null)
    ) {
      if (uploadedPhotoFile.path && fs.existsSync(uploadedPhotoFile.path)) {
        fs.unlinkSync(uploadedPhotoFile.path);
      }
      return res.status(400).json({ error: 'Latitude atau longitude tidak valid' });
    }

    const report = createReport({
      user_id: req.user.userId,
      title,
      description,
      location_detail: locationDetail || null,
      latitude,
      longitude,
      location_address: String(req.body?.location_address || '').trim() || null,
      location_accuracy: optionalNumber(req.body?.location_accuracy),
      is_inside_campus: toNullableBoolean(req.body?.is_inside_campus),
      classroom_id: req.body?.classroom_id ? String(req.body.classroom_id) : null,
      reporter_name: req.user.email,
      photo_url: `/uploads/${uploadedPhotoFile.filename}`,
    });

    return res.status(201).json({ data: report });
  } catch (error) {
    if (req.file?.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {}
    }
    throw error;
  }
});

const ALLOWED_TRANSITIONS = {
  menunggu: ['diproses'],
  diproses: ['selesai'],
  selesai: [],
};

router.patch('/:id', authMiddleware, async (req, res) => {
  const user = await findUserByEmail(req.user.email);
  if (user?.profile.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya admin yang dapat memperbarui laporan' });
  }
  const report = getReportById(req.params.id);
  if (!report) {
    return res.status(404).json({ error: 'Laporan tidak ditemukan' });
  }

  const updates = {};
  const allowedStatuses = ['menunggu', 'diproses', 'selesai'];
  if (req.body.status !== undefined) {
    const nextStatus = String(req.body.status).toLowerCase();
    if (!allowedStatuses.includes(nextStatus)) {
      return res.status(400).json({ error: 'Status laporan tidak valid' });
    }

    if (nextStatus !== report.status) {
      const validNext = ALLOWED_TRANSITIONS[report.status] || [];
      if (!validNext.includes(nextStatus)) {
        return res.status(409).json({
          error: `Transisi status dari '${report.status}' ke '${nextStatus}' tidak diperbolehkan`,
        });
      }

      if (nextStatus === 'selesai' && !report.evidence_photo_url) {
        return res.status(409).json({
          error: 'Foto bukti perbaikan wajib diunggah sebelum menyelesaikan laporan',
        });
      }
    }

    updates.status = nextStatus;
  }

  if (req.body.note !== undefined) {
    updates.note = String(req.body.note);
  }

  return res.json({ data: updateReport(req.params.id, updates) });
});

router.post('/:id/evidence-photo', authMiddleware, upload.single('photo'), async (req, res) => {
  const user = await findUserByEmail(req.user.email);
  if (user?.profile.role !== 'admin') {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(403).json({ error: 'Hanya admin yang dapat mengunggah bukti perbaikan' });
  }
  const report = getReportById(req.params.id);
  if (!report) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(404).json({ error: 'Laporan tidak ditemukan' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Foto bukti wajib dilampirkan' });
  }

  const evidencePhotoUrl = `/uploads/${req.file.filename}`;
  updateReport(req.params.id, { evidence_photo_url: evidencePhotoUrl });
  return res.json({ evidence_photo_url: evidencePhotoUrl });
});

router.get('/:id/history', authMiddleware, (req, res) => {
  const report = getReportById(req.params.id);
  if (!report) {
    return res.status(404).json({ error: 'Laporan tidak ditemukan' });
  }
  if (!isOwnerOrAdmin(report, req.user)) {
    return res.status(403).json({ error: 'Akses ditolak: Anda tidak memiliki izin melihat riwayat laporan ini' });
  }
  const history = Array.isArray(report.history) && report.history.length > 0
    ? report.history
    : [
        {
          status: report.status,
          note: report.note || null,
          created_at: report.created_at,
        },
      ];
  return res.json({ data: history });
});

router.get('/:id/photo', authMiddleware, (req, res) => {
  const report = getReportById(req.params.id);
  if (!report) {
    return res.status(404).json({ error: 'Laporan tidak ditemukan' });
  }
  if (!isOwnerOrAdmin(report, req.user)) {
    return res.status(403).json({ error: 'Akses ditolak: Anda tidak memiliki izin melihat foto laporan ini' });
  }
  if (!report.photo_url) {
    return res.status(404).json({ error: 'Foto laporan tidak ditemukan' });
  }

  const fileName = path.basename(report.photo_url);
  const filePath = path.join(uploadRoot, fileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File foto tidak ditemukan di server' });
  }

  return res.sendFile(filePath);
});

module.exports = router;
