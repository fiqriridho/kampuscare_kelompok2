const REPORTS = [];
let nextReportId = 1;

function createReport(report) {
  const now = new Date().toISOString();
  const initialStatus = report.status || 'menunggu';
  const created = {
    id: nextReportId++,
    status: initialStatus,
    created_at: now,
    ...report,
    history: [
      {
        status: initialStatus,
        note: report.note || null,
        created_at: now,
      },
    ],
  };
  REPORTS.unshift(created);
  return created;
}

function getAllReports(filter = {}) {
  const options = typeof filter === 'string' ? { status: filter } : filter || {};
  const { status, userId } = options;

  return REPORTS.filter((report) => {
    if (userId !== undefined && userId !== null && String(report.user_id) !== String(userId)) {
      return false;
    }
    if (status && status !== 'semua' && report.status !== status) {
      return false;
    }
    return true;
  });
}

function getReportById(id) {
  return REPORTS.find((report) => String(report.id) === String(id)) || null;
}

function updateReport(id, updates) {
  const report = getReportById(id);
  if (!report) return null;

  const previousStatus = report.status;
  Object.assign(report, updates);

  if (updates.status && updates.status !== previousStatus) {
    if (!Array.isArray(report.history)) {
      report.history = [];
    }
    report.history.push({
      status: updates.status,
      note: updates.note !== undefined ? updates.note : report.note || null,
      created_at: new Date().toISOString(),
    });
  }

  return report;
}

module.exports = {
  createReport,
  getAllReports,
  getReportById,
  updateReport,
};
