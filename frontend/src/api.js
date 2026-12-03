// npm run dev talks to the backend on port 8000; the built site is served by Django itself.
const API = import.meta.env.DEV ? 'http://localhost:8000/api' : '/api';

function messageFrom(data) {
  if (!data) return 'Something went wrong. Refresh the page and try again.';
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  const first = Object.values(data)[0];
  return Array.isArray(first) ? first[0] : String(first);
}

export class ApiError extends Error {
  constructor(status, data) {
    super(messageFrom(data));
    this.status = status;
    this.data = data;
  }
}

function csrfToken() {
  const match = document.cookie.match(/(?:^|; )csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export async function ensureCsrf() {
  try {
    await fetch(`${API}/auth/csrf/`, { credentials: 'include' });
  } catch (e) {
    /* the next request reports the connection problem */
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRFToken'] = csrfToken();
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new ApiError(0, { detail: 'Cannot reach the server. Check that the backend is running on port 8000.' });
  }
  if (res.status === 204) return null;
  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export function fieldErrors(error) {
  if (error && error.status === 400 && error.data && typeof error.data === 'object') {
    const out = {};
    Object.entries(error.data).forEach(([k, v]) => {
      out[k] = Array.isArray(v) ? v[0] : String(v);
    });
    return out;
  }
  return {};
}
