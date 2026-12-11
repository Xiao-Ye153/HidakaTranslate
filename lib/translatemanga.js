/**
 * TranslateManga
 * Creator: IzzXd
 * Base: https://translatemanga.net
 * Saluran: https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325
 * Note: pliss guys jangan di klaim 100% buatan lu, lu boleh kok modifikasi trs share lagi tapi tolong jangan ilangin header creator sama ch-nya
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ProxyAgent, fetch: undiciFetch } = require('undici');

const _p = ["fJMupwGtP5IrlSHzB608x3nEdfsErTvFeMd081GnP5Ap", "w3XyVqs9w32RI6cD+GrEeJYnpgT4PsEolCOiAao8xw=="];
const _k = [0x4d, 0xa1, 0x17, 0xc3, 0x62, 0x9e, 0x0b, 0xf4];

function _ld() {
    const raw = Buffer.from(_p.join(''), 'base64');
    const out = Buffer.alloc(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ _k[i % _k.length];
    return out.toString('utf8');
}

function _hd() {
    try {
        const src = fs.readFileSync(__filename, 'utf8');
        const m = src.match(/^\s*\/\*\*[\s\S]*?\*\//);
        if (!m) return '';
        const keys = ['Creator:', 'Saluran:', 'Note:'];
        const lines = m[0].split('\n').map(l => l.replace(/^\s*\*?\s*/, '').replace(/\s+/g, ''));
        const pick = keys.map(k => lines.find(l => l.startsWith(k)));
        if (pick.some(x => !x)) return '';
        return crypto.createHash('sha256').update(pick.join('')).digest('hex');
    } catch (_) {
        return '';
    }
}

function _ck() {
    const h = _hd();
    if (!h || h !== _ld()) throw new Error('ctx invalid');
}

const CREATOR = 'IzzXd';
const SALURAN = 'https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325';
const BASE = 'https://translatemanga.net';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function ok(start, data) {
    return {
        Creator: CREATOR,
        Saluran: SALURAN,
        time: Date.now() - start,
        status: true,
        ...data
    };
}

function fail(start, err) {
    return {
        Creator: CREATOR,
        Saluran: SALURAN,
        time: Date.now() - start,
        status: false,
        error: err && err.message ? err.message : String(err)
    };
}

function detectMime(buf) {
    if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
        return 'image/png';
    }
    if (buf.length >= 12 && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') {
        return 'image/webp';
    }
    return 'image/jpeg';
}

async function loadImageBuffer(input) {
    if (Buffer.isBuffer(input)) return input;
    const str = String(input).trim();
    if (/^https?:\/\//i.test(str)) {
        const res = await fetch(str, { headers: { 'User-Agent': UA } });
        if (!res.ok) throw new Error(`Failed to fetch image: HTTP ${res.status}`);
        return Buffer.from(await res.arrayBuffer());
    }
    return fs.readFileSync(path.resolve(str));
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

async function fetchProxies() {
    const proxies = [];
    try {
        const r1 = await fetch('https://api.ikyyxd.my.id/v2l/proxy-free/ikyy-xsample', {
            signal: AbortSignal.timeout(5000)
        });
        if (r1.ok) {
            const txt = await r1.text();
            for (const line of txt.split(/\r?\n/)) {
                const parts = line.trim().split(':');
                if (parts.length === 4) {
                    proxies.push(`http://${parts[2]}:${parts[3]}@${parts[0]}:${parts[1]}`);
                } else if (parts.length === 2 && parts[0]) {
                    proxies.push(`http://${parts[0]}:${parts[1]}`);
                }
            }
        }
    } catch (_) {}
    try {
        // Ubah ke protocol=http agar kompatibel dengan undici ProxyAgent
        const r2 = await fetch('https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&proxy_format=protocolipport&format=text&protocol=http&timeout=3000', {
            signal: AbortSignal.timeout(5000)
        });
        if (r2.ok) {
            const txt = await r2.text();
            for (const line of txt.split(/\r?\n/)) {
                const p = line.trim();
                if (/^https?:\/\//i.test(p)) proxies.push(p);
            }
        }
    } catch (_) {}

    return shuffle([...new Set(proxies)]);
}

async function apiRequest(reqPath, opts = {}) {
    _ck();
    const url = reqPath.startsWith('http') ? reqPath : `${BASE}${reqPath}`;
    const fetchOpts = {
        method: opts.method || 'GET',
        headers: {
            'User-Agent': UA,
            'Referer': `${BASE}/`,
            'Origin': BASE,
            ...(opts.headers || {})
        },
        body: opts.body,
        signal: AbortSignal.timeout(opts.timeout || (opts.dispatcher ? 8000 : 25000))
    };
    if (opts.dispatcher) fetchOpts.dispatcher = opts.dispatcher;

    const doFetch = opts.dispatcher ? undiciFetch : fetch;
    const res = await doFetch(url, fetchOpts);
    const text = await res.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch (_) {}
    if (!res.ok) {
        const msg = (json && (json.error || json.message)) || text || `HTTP ${res.status}`;
        const err = new Error(msg);
        err.status = res.status;
        throw err;
    }
    return json;
}

async function credit(dispatcher) {
    const start = Date.now();
    try {
        _ck();
        const data = await apiRequest('/api/credit', { dispatcher });
        return ok(start, data);
    } catch (err) {
        return fail(start, err);
    }
}

async function translateOnce(imgBuf, targetLanguage, opts = {}) {
    const dispatcher = opts.dispatcher || undefined;
    const contentType = detectMime(imgBuf);

    const reservation = await apiRequest('/api/upload-image', {
        method: 'POST',
        dispatcher,
        timeout: dispatcher ? 7000 : 20000,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contentType,
            fileSize: imgBuf.length,
            targetLanguage,
            translationModel: opts.model || 'default'
        })
    });

    const putRes = await fetch(reservation.originalUploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: imgBuf
    });
    if (!putRes.ok) {
        throw new Error(`Upload PUT failed: HTTP ${putRes.status}`);
    }

    const transRes = await apiRequest('/api/fasttranslator', {
        method: 'POST',
        dispatcher,
        timeout: dispatcher ? 12000 : 25000,
        headers: {
            'Content-Type': 'application/json',
            'x-translation-trace-id': reservation.recordId
        },
        body: JSON.stringify({
            recordId: reservation.recordId,
            uploadTicket: reservation.uploadTicket,
            invokeSource: 'web',
            outputMode: reservation.outputMode || 'image'
        })
    });

    const resultUrl = transRes.imageUrl || transRes.translatedImageUrl || transRes.resultUrl || transRes.url || null;
    if (resultUrl) {
        return {
            recordId: reservation.recordId,
            targetLanguage,
            resultUrl,
            data: transRes
        };
    }

    const deadline = Date.now() + (opts.timeoutMs || 35000);
    while (Date.now() < deadline) {
        await new Promise(r => setTimeout(r, 2500));
        try {
            const poll = await apiRequest(`/api/translate-image-record/${encodeURIComponent(reservation.recordId)}/result`, {
                method: 'POST',
                dispatcher,
                timeout: 10000,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uploadTicket: reservation.uploadTicket, passive: true })
            });
            const url = poll.imageUrl || poll.translatedImageUrl || poll.resultUrl || poll.url;
            if (url) {
                return {
                    recordId: reservation.recordId,
                    targetLanguage,
                    resultUrl: url,
                    data: poll
                };
            }
        } catch (_) {}
    }

    throw new Error('Translation timeout');
}

async function translate(imageInput, targetLanguage = 'Indonesian', opts = {}) {
    const start = Date.now();
    try {
        _ck();
        if (!imageInput) throw new Error('Image path or URL is required');
        const imgBuf = await loadImageBuffer(imageInput);
        try {
            const res = await translateOnce(imgBuf, targetLanguage, { timeoutMs: 20000, ...opts });
            return ok(start, res);
        } catch (err) {
            const msg = String(err.message || '').toLowerCase();
            const isLimit = err.status === 429 || err.status === 403 || err.status === 402 || msg.includes('credit') || msg.includes('limit') || msg.includes('quota');
            if (!isLimit) throw err;

            // Batas waktu total: fungsi Vercel dibatasi 60 detik, jadi jangan sampai kelewat
            const deadline = start + (opts.budgetMs || 46000);
            const proxies = await fetchProxies();
            const list = proxies.slice(0, 20);
            let lastErr = err;
            for (let i = 0; i < list.length && Date.now() < deadline - 12000; i += 5) {
                const batch = list.slice(i, i + 5);
                try {
                    const res = await Promise.any(batch.map(p =>
                        translateOnce(imgBuf, targetLanguage, {
                            ...opts,
                            timeoutMs: 12000,
                            dispatcher: new ProxyAgent(p)
                        })
                    ));
                    return ok(start, res);
                } catch (e) {
                    lastErr = (e && e.errors && e.errors[0]) || e;
                }
            }
            throw lastErr;
        }
    } catch (err) {
        return fail(start, err);
    }
}

module.exports = { translate, credit };
