const { translate } = require('../lib/translatemanga');
const LANGS = ['Indonesian', 'English', 'Malay', 'Japanese', 'Korean'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Pakai POST' });
  const { image, lang } = req.body || {};
  if (typeof image !== 'string' || !image || !LANGS.includes(lang)) {
    return res.status(400).json({ error: 'Gambar atau bahasa tidak valid' });
  }

  try {
    const result = await Promise.race([
      translate(Buffer.from(image, 'base64'), lang),
      new Promise((_, no) => setTimeout(() => {
        const t = new Error('Layanan terjemahan lagi lambat/penuh. Coba ulangi sebentar lagi.');
        t.status = 504; no(t);
      }, 54000))
    ]);
    if (!result.status || !result.resultUrl) {
      const msg = String(result.error || 'Gagal menerjemahkan gambar');
      const isLimit = /402|403|429|credit|limit|quota/i.test(msg);
      return res.status(isLimit ? 429 : 502).json({
        error: isLimit ? 'Kuota layanan terjemahan habis. Coba lagi nanti.' : msg
      });
    }

    return res.status(200).json({ url: result.resultUrl });
  } catch (e) {
    const limit = [402, 403, 429].includes(e.status);
    return res.status(limit ? 429 : (e.status === 504 ? 504 : 502)).json({
      error: limit ? 'Kuota layanan terjemahan habis. Coba lagi nanti.' : e.message
    });
  }
};
