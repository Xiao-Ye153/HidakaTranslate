/**
 * TranslateManga
 * Creator: IzzXd
 * Base: https://translatemanga.net
 * Saluran: https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325
 * Note: pliss guys jangan di klaim 100% buatan lu, lu boleh kok modifikasi trs share lagi tapi tolong jangan ilangin header creator sama ch-nya
 */
// Dimodifikasi untuk Hidaka Translate: rotasi proxy dan mode CLI dihapus.

const fs = require('fs');
const crypto = require('crypto');

const _p = ["fJMupwGtP5IrlSHzB608x3nEdfsErTvFeMd081GnP5Ap", "w3XyVqs9w32RI6cD+GrEeJYnpgT4PsEolCOiAao8xw=="];
const _k = [0x4d, 0xa1, 0x17, 0xc3, 0x62, 0x9e, 0x0b, 0xf4];

function _ld() {
    const raw = Buffer.from(_p.join(''), 'base64');
    return Buffer.from(raw.map((b, i) => b ^ _k[i % _k.length])).toString('utf8');
}
function _hd() {
    const m = fs.readFileSync(__filename, 'utf8').match(/^\s*\/\*\*[\s\S]*?\*\//);
    if (!m) return '';
    const lines = m[0].split('\n').map(l => l.replace(/^\s*\*?\s*/, '').replace(/\s+/g, ''));
    const pick = ['Creator:', 'Saluran:', 'Note:'].map(k => lines.find(l => l.startsWith(k)));
    return pick.some(x => !x) ? '' : crypto.createHash('sha256').update(pick.join('')).digest('hex');
}
function _ck() {
    if (_hd() !== _ld()) throw new Error('ctx invalid');
}

const BASE = 'https://translatemanga.net';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function api(path, body, extra = {}) {
    const res = await fetch(BASE + path, {
        method: 'POST',
        headers: { 'User-Agent': UA, Referer: BASE + '/', Origin: BASE, 'Content-Type': 'application/json', ...extra },
        body: JSON.stringify(body)
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) {}
    if (!res.ok || !json) {
        const err = new Error((json && (json.error || json.message)) || `HTTP ${res.status}`);
        err.status = res.status;
        throw err;
    }
    return json;
}

const pickUrl = d => d.imageUrl || d.translatedImageUrl || d.resultUrl || d.url;

async function translate(buf, targetLanguage, contentType) {
    _ck();
    const r = await api('/api/upload-image', { contentType, fileSize: buf.length, targetLanguage, translationModel: 'default' });
    const put = await fetch(r.originalUploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: buf });
    if (!put.ok) throw new Error(`Upload gagal: HTTP ${put.status}`);

    const first = await api('/api/fasttranslator',
        { recordId: r.recordId, uploadTicket: r.uploadTicket, invokeSource: 'web', outputMode: r.outputMode || 'image' },
        { 'x-translation-trace-id': r.recordId });
    if (pickUrl(first)) return pickUrl(first);

    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
        await new Promise(ok => setTimeout(ok, 2500));
        try {
            const p = await api(`/api/translate-image-record/${encodeURIComponent(r.recordId)}/result`, { uploadTicket: r.uploadTicket, passive: true });
            if (pickUrl(p)) return pickUrl(p);
        } catch (_) {}
    }
    throw new Error('Waktu terjemahan habis');
}

module.exports = { translate };
