// ฟังก์ชันส่งแจ้งเตือน: Apps Script เรียกมาที่นี่พร้อมรายชื่อเครื่องที่ลงทะเบียนไว้
const webpush = require('web-push');
const crypto = require('crypto');

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const b = req.body || {};
  if (!process.env.PUSH_SECRET || !sameSecret(b.secret, process.env.PUSH_SECRET)) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    return res.status(500).json({ error: 'missing VAPID keys' });
  }
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:sc.darulfurqan@gmail.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const payload = JSON.stringify({
    title: String(b.title || 'สภานักเรียน').slice(0, 120),
    body: String(b.body || '').slice(0, 200),
    url: typeof b.url === 'string' && b.url.charAt(0) === '/' ? b.url : '/'
  });
  const subs = Array.isArray(b.subs) ? b.subs : [];
  const gone = [];
  let sent = 0;
  let failed = 0;

  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
        { TTL: 86400 }
      );
      sent++;
    } catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) gone.push(s.endpoint);
      else failed++;
    }
  }));

  res.status(200).json({ sent: sent, failed: failed, gone: gone });
};
