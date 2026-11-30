// client/src/services/api.js
// Client API Service communicating with Express backend (JWT + HTTP-only cookies)

const API_BASE = '/api/v1';

let activeRefreshPromise = null;

async function attemptTokenRefresh() {
  if (!activeRefreshPromise) {
    activeRefreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json().catch(() => null);
        if (data?.token) {
          localStorage.setItem('aquaflow_token', data.token);
          return data.token;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        activeRefreshPromise = null;
      });
  }
  return activeRefreshPromise;
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('aquaflow_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  const config = {
    credentials: 'include',
    ...options,
    headers
  };

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  const base = options.apiRoot || API_BASE;
  let response = await fetch(`${base}${endpoint}`, config);

  if (
    response.status === 401 &&
    !options._retried &&
    base === API_BASE &&
    !endpoint.startsWith('/auth/login') &&
    !endpoint.startsWith('/auth/register') &&
    !endpoint.startsWith('/auth/refresh')
  ) {
    const newToken = await attemptTokenRefresh();
    if (newToken) {
      response = await fetch(`${base}${endpoint}`, {
        ...config,
        headers: { ...config.headers, Authorization: `Bearer ${newToken}` }
      });
    }
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    return response.blob();
  }

  const data = await response.json();

  if (!response.ok) {
    const errorMsg = data.error || data.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.details = data.details;
    throw error;
  }

  return data;
}

async function triggerBlobDownload(url, filename) {
  const token = localStorage.getItem('aquaflow_token');
  const response = await fetch(url, {
    credentials: 'include',
    headers: { ...(token && { Authorization: `Bearer ${token}` }) }
  });
  if (!response.ok) throw new Error('Failed to download report');
  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(blobUrl);
  document.body.removeChild(a);
}

export const api = {
  get: (endpoint, options) => request(endpoint, { method: 'GET', ...options }),
  post: (endpoint, body, options) => request(endpoint, { method: 'POST', body, ...options }),
  put: (endpoint, body, options) => request(endpoint, { method: 'PUT', body, ...options }),
  patch: (endpoint, body, options) => request(endpoint, { method: 'PATCH', body, ...options }),
  delete: (endpoint, options) => request(endpoint, { method: 'DELETE', ...options }),

  downloadGzipReport: (sessionId) =>
    triggerBlobDownload(`${API_BASE}/export/sessions/${sessionId}/gzip`, `aquaflow-audit-${sessionId}.json.gz`),

  downloadCsvReport: (sessionId) =>
    triggerBlobDownload(`${API_BASE}/export/sessions/${sessionId}/csv`, `aquaflow-telemetry-${sessionId}.csv`),

  downloadSessionHtmlReport: (sessionId) =>
    triggerBlobDownload(`${API_BASE}/export/sessions/${sessionId}/report.html`, `aquaquest-report-${sessionId}.html`),

  downloadClassroomCsv: (classroomId, code) =>
    triggerBlobDownload(`${API_BASE}/export/classrooms/${classroomId}/csv`, `cohort-${code || classroomId}-report.csv`),

  downloadAdminBackup: () =>
    triggerBlobDownload(`${API_BASE}/admin/backup`, `aquaquest-db-backup-${new Date().toISOString().slice(0, 10)}.json.gz`)
};
