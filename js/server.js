'use strict';
/* =====================================================================================
 * MKTHUB — Live Backend Connector (Google Apps Script Web App)
 * GANTI nilai API_ENDPOINT di bawah dengan URL /exec hasil Deploy Web App Apps Script.
 * ===================================================================================== */
const API_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxqtdugaVoVFmjYvii8KDFWdVGCVv2X8ql7sbvEk9jk23ipTxrKJ-hDp1mN7I2LyjuV/exec';
const API_TIMEOUT_MS = 25000;
const TOKKEY = 'g88hub.token';
const LOOK_MAX = 4;

/* Kompatibilitas dengan main.js & page-admin.js */
function loadDB() {}
function flushDB() { return true; }

async function api(name, payload) {
  if (!API_ENDPOINT || API_ENDPOINT.includes('TEMPEL_URL')) {
    return { ok: false, error: 'URL backend Apps Script belum diisi di js/server.js.', code: 'NO_ENDPOINT' };
  }
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), API_TIMEOUT_MS) : null;
  try {
    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      redirect: 'follow',
      /* Wajib text/plain agar tidak memicu CORS OPTIONS preflight di Google Apps Script */
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: name,
        token: store.get(TOKKEY) || '',
        payload: payload || {}
      }),
      signal: ctrl ? ctrl.signal : undefined
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); }
    catch (parseErr) {
      return { ok: false, error: 'Respons server bukan JSON yang valid (cek akses deploy "Anyone").', code: 'BAD_RESPONSE' };
    }
    if (!json || typeof json !== 'object') {
      return { ok: false, error: 'Respons server kosong.', code: 'EMPTY' };
    }
    if (!json.ok && json.code === 'UNAUTH') {
      document.dispatchEvent(new CustomEvent('g88:unauth', { detail: json.error || 'Sesi berakhir. Silakan masuk lagi.' }));
    }
    return json;
  } catch (e) {
    if (e && e.name === 'AbortError') {
      return { ok: false, error: 'Server lambat merespons (timeout). Coba lagi beberapa detik.', code: 'TIMEOUT' };
    }
    return { ok: false, error: 'Tidak bisa terhubung ke server: ' + ((e && e.message) || 'periksa koneksi internet'), code: 'NETWORK' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
