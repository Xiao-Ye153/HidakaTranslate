// Proxy gambar hasil terjemahan supaya bisa disimpan ke riwayat dan ZIP (menghindari blokir CORS).
module.exports = async (req, res) => {
  let u;
  try { u = new URL(req.query.u); } catch { return res.status(400).json({ error: 'URL tidak valid' }); }
  const h = u.hostname;
  if (u.protocol !== 'https:' || /^(localhost|.*\.(local|internal))$/i.test(h) || /^[\d.]+$/.test(h) || h.includes(':'))
    return res.status(400).json({ error: 'URL ditolak' });
  try {
    const r = await fetch(u, { redirect: 'error' });
    const t = r.headers.get('content-type') || '';
    if (!r.ok || !t.startsWith('image/')) return res.status(502).json({ error: 'Bukan gambar' });
    res.setHeader('Content-Type', t);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
