'use strict';
/* =====================================================================================
 * MKTHUB — Live Backend Connector v2.1 (Fast Read Cache + Request Deduplication)
 * PENTING: GANTI API_ENDPOINT di bawah dengan URL /exec kamu yang SUDAH ADA
 * (jangan tertimpa placeholder!).
 * ===================================================================================== */
const API_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxqtdugaVoVFmjYvii8KDFWdVGCVv2X8ql7sbvEk9jk23ipTxrKJ-hDp1mN7I2LyjuV/exec';
const API_TIMEOUT_MS = 25000;
const TOKKEY = 'g88hub.token';
const LOOK_MAX = 4;
const LOOK_LS_KEY = 'g88hub.cache.look_v2';

/* TTL cache baca di browser (milidetik). Otomatis dibersihkan setiap kali ada aksi tulis. */
const READ_TTL_MS = {
  'public.look': 300000,
  'config.get': 120000,
  'tpl.list': 120000,
  'asset.list': 120000,
  'auth.me': 60000,
  'home.summary': 45000,
  'wa.queue.list': 45000,
  'wa.contacts.list': 45000,
  'wa.logs.list': 45000,
  'drive.state': 45000,
  'pipe.list': 45000,
  'insight.list': 45000,
  'event.list': 45000,
  'student.list': 45000,
  'class.list': 45000,
  'class.detail': 45000,
  'alumni.list': 45000,
  'users.list': 45000,
  'audit.list': 30000
};
const READ_NO_INVALIDATE = new Set(['drive.route', 'class.audit']);

const _apiCache = new Map();
const _inFlight = new Map();

function clearApiCache(clearLook) {
  _apiCache.clear();
  if (clearLook) {
    try { localStorage.removeItem(LOOK_LS_KEY); } catch (ignore) {}
  }
}
window.clearApiCache = clearApiCache;

function readLookLS() {
  try {
    const raw = localStorage.getItem(LOOK_LS_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || Date.now() > obj.exp) { localStorage.removeItem(LOOK_LS_KEY); return null; }
    return obj.json;
  } catch (e) { return null; }
}

function writeLookLS(jsonStr) {
  try {
    localStorage.setItem(LOOK_LS_KEY, JSON.stringify({ exp: Date.now() + READ_TTL_MS['public.look'], json: jsonStr }));
  } catch (ignore) {}
}

/* Kompatibilitas dengan main.js & page-admin.js */
function loadDB() {}
function flushDB() { return true; }

async function api(name, payload) {
  if (!API_ENDPOINT || API_ENDPOINT.includes('TEMPEL_URL')) {
    return { ok: false, error: 'URL backend Apps Script belum diisi di js/server.js.', code: 'NO_ENDPOINT' };
  }
  const token = store.get(TOKKEY) || '';
  const bodyObj = payload || {};
  const ttl = READ_TTL_MS[name] || 0;
  const isRead = ttl > 0 || READ_NO_INVALIDATE.has(name);
  const key = (name === 'public.look' ? 'pub|' : token + '|') + name + '|' + JSON.stringify(bodyObj);

  /* 1. Cek cache memori (0ms instant switch antar menu!) */
  if (ttl > 0) {
    const hit = _apiCache.get(key);
    if (hit && Date.now() < hit.exp) {
      return JSON.parse(hit.json);
    }
    if (name === 'public.look') {
      const lsJson = readLookLS();
      if (lsJson) {
        _apiCache.set(key, { exp: Date.now() + ttl, json: lsJson });
        return JSON.parse(lsJson);
      }
    }
    /* 2. Gabungkan request identik yang sedang berjalan */
    if (_inFlight.has(key)) {
      return _inFlight.get(key).then(s => JSON.parse(s));
    }
  }

  const runFetch = (async () => {
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), API_TIMEOUT_MS) : null;
    try {
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: name, token, payload: bodyObj }),
        signal: ctrl ? ctrl.signal : undefined
      });
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); }
      catch (parseErr) {
        return JSON.stringify({ ok: false, error: 'Respons server bukan JSON yang valid (cek akses deploy "Anyone").', code: 'BAD_RESPONSE' });
      }
      if (!json || typeof json !== 'object') {
        return JSON.stringify({ ok: false, error: 'Respons server kosong.', code: 'EMPTY' });
      }
      if (!json.ok && json.code === 'UNAUTH') {
        clearApiCache(false);
        document.dispatchEvent(new CustomEvent('g88:unauth', { detail: json.error || 'Sesi berakhir. Silakan masuk lagi.' }));
        return JSON.stringify(json);
      }
      const serialized = JSON.stringify(json);
      if (json.ok) {
        if (ttl > 0) {
          _apiCache.set(key, { exp: Date.now() + ttl, json: serialized });
          if (name === 'public.look') writeLookLS(serialized);
        } else if (!isRead) {
          /* Setiap aksi simpan/edit/login/logout langsung mengosongkan cache baca */
          clearApiCache(name === 'look.set' || name === 'backup.restore');
        }
      }
      return serialized;
    } catch (e) {
      if (e && e.name === 'AbortError') {
        return JSON.stringify({ ok: false, error: 'Server lambat merespons (timeout). Coba lagi beberapa detik.', code: 'TIMEOUT' });
      }
      return JSON.stringify({ ok: false, error: 'Tidak bisa terhubung ke server: ' + ((e && e.message) || 'periksa koneksi internet'), code: 'NETWORK' });
    } finally {
      if (timer) clearTimeout(timer);
      if (ttl > 0) _inFlight.delete(key);
    }
  })();

  if (ttl > 0) _inFlight.set(key, runFetch);
  const rawRes = await runFetch;
  return JSON.parse(rawRes);
}
