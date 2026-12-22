const {
  getPushTokensByUserId,
  getPushTokensByRole,
  deleteTokensByValues,
} = require('../data/pushTokens');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_PUSH_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;
const CHUNK_SIZE = 100;

const STATUS_LABELS = {
  menunggu: 'menunggu penanganan',
  diproses: 'sedang diproses',
  selesai: 'telah selesai',
};

function isValidExpoPushToken(token) {
  return typeof token === 'string' && EXPO_PUSH_TOKEN_REGEX.test(token.trim());
}

async function sendPushNotifications(messages) {
  const validMessages = (messages || []).filter((msg) => isValidExpoPushToken(msg?.to));
  if (validMessages.length === 0) {
    return;
  }

  const invalidTokens = [];

  for (let i = 0; i < validMessages.length; i += CHUNK_SIZE) {
    const chunk = validMessages.slice(i, i + CHUNK_SIZE);
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        console.error('[PushService] Gagal mengirim ke Expo Push API:', {
          status: response.status,
          payload,
        });
        continue;
      }

      const tickets = Array.isArray(payload?.data) ? payload.data : [];
      tickets.forEach((ticket, index) => {
        if (ticket?.status === 'error') {
          const errorCode = ticket?.details?.error;
          if (errorCode === 'DeviceNotRegistered') {
            invalidTokens.push(chunk[index].to);
          } else {
            console.warn('[PushService] Ticket error:', {
              token: chunk[index].to,
              message: ticket.message,
              error: errorCode,
            });
          }
        }
      });
    } catch (error) {
      console.error('[PushService] Error jaringan ke Expo Push API:', error.message);
    }
  }

  if (invalidTokens.length > 0) {
    try {
      await deleteTokensByValues(invalidTokens);
    } catch (error) {
      console.warn('[PushService] Gagal menghapus token kadaluarsa:', error.message);
    }
  }
}

async function notifyAdminsOfNewReport(report) {
  if (!report?.id) return;
  try {
    const tokens = await getPushTokensByRole('admin');
    if (tokens.length === 0) return;

    const messages = tokens.map((token) => ({
      to: token,
      sound: 'default',
      title: 'Laporan Baru Masuk',
      body: report.title || 'Ada laporan kerusakan baru yang perlu ditinjau.',
      channelId: 'new-report',
      data: {
        screen: 'ReportDetail',
        id: String(report.id),
      },
    }));

    await sendPushNotifications(messages);
  } catch (error) {
    console.warn('[PushService] Gagal mengirim notifikasi laporan baru:', error.message);
  }
}

async function notifyReporterOfStatusChange(report, newStatus) {
  if (!report?.id || !report?.user_id) return;
  try {
    const tokens = await getPushTokensByUserId(report.user_id);
    if (tokens.length === 0) return;

    const statusLabel = STATUS_LABELS[newStatus] || `diperbarui ke ${newStatus}`;
    const body = report.title
      ? `${report.title} — ${statusLabel}.`
      : `Laporan Anda ${statusLabel}.`;

    const messages = tokens.map((token) => ({
      to: token,
      sound: 'default',
      title: 'Status Laporan Diperbarui',
      body,
      channelId: 'report-status',
      data: {
        screen: 'ReportDetail',
        id: String(report.id),
      },
    }));

    await sendPushNotifications(messages);
  } catch (error) {
    console.warn('[PushService] Gagal mengirim notifikasi perubahan status:', error.message);
  }
}

module.exports = {
  isValidExpoPushToken,
  sendPushNotifications,
  notifyAdminsOfNewReport,
  notifyReporterOfStatusChange,
};
