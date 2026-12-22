const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/roleAuth');
const { findUserByEmail } = require('../data/users');
const {
  localUploadRoot,
  uploadImageToStorage,
  deleteImageFromStorage,
} = require('../config/storage');
const {
  createReport,
  getAllReports,
  getReportById,
  updateReport,
} = require('../data/reports');
const {
  notifyAdminsOfNewReport,
  notifyReporterOfStatusChange,
} = require('../services/pushService');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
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

router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const reports = await getAllReports({
      status: req.query.status,
      userId: isAdmin ? undefined : req.user?.userId,
      limit: req.query.limit,
      offset: req.query.offset,
    });
    return res.json({ data: reports });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const report = await getReportById(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Laporan tidak ditemukan' });
    }
    if (!isOwnerOrAdmin(report, req.user)) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki izin melihat detail laporan ini',
      });
    }
    return res.json({ data: report });
  } catch (error) {
    return next(error);
  }
});

const parseReportUpload = (req, res, next) => {
  if (req.is('multipart/form-data')) {
    return upload.single('photo')(req, res, next);
  }
  return next();
};

router.post('/', authMiddleware, requireRole('mahasiswa'), parseReportUpload, async (req, res, next) => {
  let uploadedPhotoUrl = null;

  try {
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const locationDetail = String(req.body?.location_detail || '').trim();
    const latitude = optionalNumber(req.body?.latitude);
    const longitude = optionalNumber(req.body?.longitude);

    if (!title || !description) {
      return res.status(400).json({ error: 'Title dan deskripsi laporan wajib diisi' });
    }

    if (description.length < 10) {
      return res.status(400).json({ error: 'Deskripsi laporan minimal 10 karakter' });
    }

    if (
      (req.body?.latitude !== undefined && latitude === null) ||
      (req.body?.longitude !== undefined && longitude === null)
    ) {
      return res.status(400).json({ error: 'Latitude atau longitude tidak valid' });
    }

    let photoPayload = null;

    if (req.file) {
      photoPayload = {
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        originalName: req.file.originalname || 'photo.jpg',
      };
    } else if (req.body?.photo_base64) {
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

      photoPayload = {
        buffer,
        mimeType,
        originalName: path.basename(String(req.body.photo_name || 'photo.jpg')),
      };
    }

    if (!photoPayload) {
      return res.status(400).json({ error: 'Foto kerusakan wajib dilampirkan' });
    }

    uploadedPhotoUrl = await uploadImageToStorage({
      ...photoPayload,
      folder: 'reports',
    });

    const report = await createReport({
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
      photo_url: uploadedPhotoUrl,
    });

    // Fire-and-forget: gagal push tidak menggagalkan pembuatan laporan
    void notifyAdminsOfNewReport(report);

    return res.status(201).json({ data: report });
  } catch (error) {
    if (uploadedPhotoUrl) {
      await deleteImageFromStorage(uploadedPhotoUrl);
    }
    return next(error);
  }
});

const ALLOWED_TRANSITIONS = {
  menunggu: ['diproses'],
  diproses: ['selesai'],
  selesai: [],
};

router.patch('/:id', authMiddleware, async (req, res, next) => {
  try {
    const user = await findUserByEmail(req.user.email);
    if (user?.profile.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya admin yang dapat memperbarui laporan' });
    }

    const report = await getReportById(req.params.id);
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

    const updatedReport = await updateReport(req.params.id, updates, req.user.userId);

    if (updates.status && updates.status !== report.status) {
      // Fire-and-forget: gagal push tidak menggagalkan update status
      void notifyReporterOfStatusChange(updatedReport || report, updates.status);
    }

    return res.json({ data: updatedReport });
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/evidence-photo', authMiddleware, upload.single('photo'), async (req, res, next) => {
  let uploadedEvidenceUrl = null;

  try {
    const user = await findUserByEmail(req.user.email);
    if (user?.profile.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya admin yang dapat mengunggah bukti perbaikan' });
    }

    const report = await getReportById(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Laporan tidak ditemukan' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Foto bukti wajib dilampirkan' });
    }

    uploadedEvidenceUrl = await uploadImageToStorage({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname || 'evidence.jpg',
      folder: 'evidence',
    });

    await updateReport(
      req.params.id,
      { evidence_photo_url: uploadedEvidenceUrl },
      req.user.userId
    );

    if (report.evidence_photo_url && report.evidence_photo_url !== uploadedEvidenceUrl) {
      await deleteImageFromStorage(report.evidence_photo_url);
    }

    return res.json({ evidence_photo_url: uploadedEvidenceUrl });
  } catch (error) {
    if (uploadedEvidenceUrl) {
      await deleteImageFromStorage(uploadedEvidenceUrl);
    }
    return next(error);
  }
});

router.get('/:id/history', authMiddleware, async (req, res, next) => {
  try {
    const report = await getReportById(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Laporan tidak ditemukan' });
    }
    if (!isOwnerOrAdmin(report, req.user)) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki izin melihat riwayat laporan ini',
      });
    }
    const history =
      Array.isArray(report.history) && report.history.length > 0
        ? report.history
        : [
            {
              status: report.status,
              note: report.note || null,
              created_at: report.created_at,
            },
          ];
    return res.json({ data: history });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id/photo', authMiddleware, async (req, res, next) => {
  try {
    const report = await getReportById(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Laporan tidak ditemukan' });
    }
    if (!isOwnerOrAdmin(report, req.user)) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki izin melihat foto laporan ini',
      });
    }
    if (!report.photo_url) {
      return res.status(404).json({ error: 'Foto laporan tidak ditemukan' });
    }

    if (/^https?:\/\//i.test(report.photo_url)) {
      return res.redirect(302, report.photo_url);
    }

    const fileName = path.basename(report.photo_url);
    const filePath = path.join(localUploadRoot, fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File foto tidak ditemukan di server' });
    }

    return res.sendFile(filePath);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
