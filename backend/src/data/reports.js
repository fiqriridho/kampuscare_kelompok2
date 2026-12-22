const db = require('../config/database');

function parseId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }
  return numericId;
}

async function createReport(report) {
  const client = await db.connect();
  const initialStatus = report.status || 'menunggu';
  const classroomId = report.classroom_id ? parseId(report.classroom_id) : null;

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO reports (
        user_id,
        classroom_id,
        title,
        description,
        location_detail,
        latitude,
        longitude,
        location_address,
        location_accuracy,
        is_inside_campus,
        reporter_name,
        status,
        note,
        photo_url,
        evidence_photo_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
      [
        report.user_id,
        classroomId,
        report.title,
        report.description,
        report.location_detail || null,
        report.latitude ?? null,
        report.longitude ?? null,
        report.location_address || null,
        report.location_accuracy ?? null,
        report.is_inside_campus ?? null,
        report.reporter_name || null,
        initialStatus,
        report.note || null,
        report.photo_url || null,
        report.evidence_photo_url || null,
      ]
    );

    const created = rows[0];

    const { rows: historyRows } = await client.query(
      `INSERT INTO report_history (report_id, changed_by, old_status, new_status, note)
       VALUES ($1, $2, NULL, $3, $4)
       RETURNING id, report_id, changed_by, old_status, new_status, new_status AS status, note, created_at`,
      [created.id, report.user_id, initialStatus, report.note || null]
    );

    await client.query('COMMIT');

    return {
      ...created,
      history: historyRows,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getAllReports(filter = {}) {
  const options = typeof filter === 'string' ? { status: filter } : filter || {};
  const { status, userId, limit, offset } = options;

  const conditions = [];
  const params = [];

  if (userId !== undefined && userId !== null) {
    params.push(userId);
    conditions.push(`r.user_id = $${params.length}`);
  }

  if (status && status !== 'semua') {
    params.push(String(status).toLowerCase());
    conditions.push(`r.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let paginationClause = '';
  const parsedLimit = Number(limit);
  const parsedOffset = Number(offset);
  if (Number.isInteger(parsedLimit) && parsedLimit > 0) {
    const safeLimit = Math.min(parsedLimit, 100);
    params.push(safeLimit);
    paginationClause += ` LIMIT $${params.length}`;

    if (Number.isInteger(parsedOffset) && parsedOffset >= 0) {
      params.push(parsedOffset);
      paginationClause += ` OFFSET $${params.length}`;
    }
  }

  const { rows } = await db.query(
    `SELECT r.*, c.name AS classroom_name
     FROM reports r
     LEFT JOIN classrooms c ON r.classroom_id = c.id
     ${whereClause}
     ORDER BY r.created_at DESC, r.id DESC${paginationClause}`,
    params
  );

  return rows;
}

async function getReportById(id) {
  const numericId = parseId(id);
  if (!numericId) return null;

  const { rows } = await db.query(
    `SELECT r.*, c.name AS classroom_name
     FROM reports r
     LEFT JOIN classrooms c ON r.classroom_id = c.id
     WHERE r.id = $1
     LIMIT 1`,
    [numericId]
  );

  if (rows.length === 0) {
    return null;
  }

  const report = rows[0];

  const { rows: historyRows } = await db.query(
    `SELECT id, report_id, changed_by, old_status, new_status, new_status AS status, note, created_at
     FROM report_history
     WHERE report_id = $1
     ORDER BY created_at ASC, id ASC`,
    [numericId]
  );

  report.history =
    historyRows.length > 0
      ? historyRows
      : [
          {
            status: report.status,
            new_status: report.status,
            note: report.note || null,
            created_at: report.created_at,
          },
        ];

  return report;
}

async function updateReport(id, updates, changedBy = null) {
  const numericId = parseId(id);
  if (!numericId) return null;

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const { rows: existingRows } = await client.query(
      `SELECT * FROM reports WHERE id = $1 FOR UPDATE`,
      [numericId]
    );

    if (existingRows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const current = existingRows[0];
    const setClauses = ['updated_at = NOW()'];
    const params = [];

    if (updates.status !== undefined) {
      params.push(updates.status);
      setClauses.push(`status = $${params.length}`);
    }

    if (updates.note !== undefined) {
      params.push(updates.note);
      setClauses.push(`note = $${params.length}`);
    }

    if (updates.evidence_photo_url !== undefined) {
      params.push(updates.evidence_photo_url);
      setClauses.push(`evidence_photo_url = $${params.length}`);
    }

    params.push(numericId);

    await client.query(
      `UPDATE reports SET ${setClauses.join(', ')} WHERE id = $${params.length}`,
      params
    );

    if (updates.status && updates.status !== current.status) {
      const historyNote = updates.note !== undefined ? updates.note : current.note || null;
      await client.query(
        `INSERT INTO report_history (report_id, changed_by, old_status, new_status, note)
         VALUES ($1, $2, $3, $4, $5)`,
        [numericId, changedBy, current.status, updates.status, historyNote]
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return getReportById(numericId);
}

module.exports = {
  createReport,
  getAllReports,
  getReportById,
  updateReport,
};
