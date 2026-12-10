const { translate } = require('../lib/translatemanga');
const LANGS = ['Indonesian', 'English', 'Malay', 'Japanese', 'Korean'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Pakai POST' });
  const { image, lang } = req.body || {};
  if (typeof image !== 'string' || !image || !LANGS.includes(lang)) return res.status(400).json({ error: 'Gambar atau bahasa tidak valid' });
  try {
    const url = await translate(Buffer.from(image, 'base64'), lang, 'image/jpeg');
    res.status(200).json({ url });
  } catch (e) {
    const limit = [402, 403, 429].includes(e.status);
    res.status(limit ? 429 : 502).json({ error: limit ? 'Kuota layanan terjemahan habis. Coba lagi nanti.' : e.message });
  }
};
