// ฟังก์ชันรับการลงทะเบียนเครื่อง แล้วส่งต่อไปเก็บในชีตผ่าน Apps Script
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const body = req.body || {};
  const sub = body.sub || {};
  if (!sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    return res.status(400).json({ error: 'bad subscription' });
  }
  let host = '';
  try { host = new URL(sub.endpoint).hostname; } catch (e) { return res.status(400).json({ error: 'bad endpoint' }); }
  // รับเฉพาะบริการแจ้งเตือนของ Google / Apple / Mozilla / Microsoft
  if (!/(googleapis\.com|push\.apple\.com|mozilla\.(com|org)|notify\.windows\.com)$/.test(host)) {
    return res.status(400).json({ error: 'endpoint not allowed' });
  }
  if (!process.env.GAS_URL || !process.env.PUSH_SECRET) {
    return res.status(500).json({ error: 'server not configured' });
  }
  try {
    const r = await fetch(process.env.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        secret: process.env.PUSH_SECRET,
        action: 'subscribe',
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
        ua: String(body.ua || '').slice(0, 200)
      })
    });
    const text = await r.text();
    let j = null;
    try { j = JSON.parse(text); } catch (e) { /* ignore */ }
    if (!j || !j.ok) return res.status(502).json({ error: 'apps script rejected', detail: text.slice(0, 200) });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ error: 'cannot reach apps script' });
  }
};
