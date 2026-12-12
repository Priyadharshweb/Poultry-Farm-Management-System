import axios from 'axios';

/** Base URL comes from VITE_API_BASE_URL (see .env). */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace(/\/$/, '');

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

/**
 * Converts any axios failure into a predictable shape:
 *   { status, message, details, network }
 * `details` is the per-field map the backend sends with HTTP 400 (ApiError.details).
 */
export function normalizeError(err) {
  if (err && err.__normalized) return err;
  const out = { __normalized: true, status: 0, message: 'Unexpected error', details: null, network: false };
  if (err?.response) {
    const body = err.response.data || {};
    out.status = err.response.status;
    out.message = body.message || err.response.statusText || `Request failed (${out.status})`;
    out.details = body.details || null;
  } else if (err?.code === 'ECONNABORTED') {
    out.network = true;
    out.message = 'The backend took too long to respond.';
  } else if (err?.request) {
    out.network = true;
    out.message = `Cannot reach the backend at ${API_BASE_URL}. Make sure the Spring Boot application is running on port 8080.`;
  } else if (err?.message) {
    out.message = err.message;
  }
  return out;
}

/* ---------- authentication (added): the token is attached to every request ---------- */
let authToken = null;
let unauthorizedHandler = null;
export const setAuthToken = (t) => { authToken = t || null; };
export const setUnauthorizedHandler = (fn) => { unauthorizedHandler = fn; };

client.interceptors.request.use((cfg) => {
  if (authToken) cfg.headers.Authorization = `Bearer ${authToken}`;
  return cfg;
});

client.interceptors.response.use(
  (r) => r,
  (e) => {
    const err = normalizeError(e);
    // An expired / revoked session ends the login. A wrong password on the login form is NOT a session problem.
    const url = String(e?.config?.url || '');
    if (err.status === 401 && !url.startsWith('/auth/login')) unauthorizedHandler?.();
    return Promise.reject(err);
  },
);

/** Drops empty filter values so they are not sent as `?farmId=`. */
export function cleanParams(params = {}) {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') out[k] = v;
  });
  return out;
}

/** Standard REST helpers for a collection exposed by the backend. */
export function crud(path) {
  return {
    list: (params) => client.get(path, { params: cleanParams(params) }).then((r) => r.data),
    get: (id) => client.get(`${path}/${id}`).then((r) => r.data),
    create: (body) => client.post(path, body).then((r) => r.data),
    update: (id, body) => client.put(`${path}/${id}`, body).then((r) => r.data),
    remove: (id) => client.delete(`${path}/${id}`).then(() => true),
  };
}

export function readOnly(path) {
  const { list, get } = crud(path);
  return { list, get };
}

export default client;
