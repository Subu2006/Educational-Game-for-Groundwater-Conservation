// client/src/services/api.js
// Client API Service communicating with Express backend

const API_BASE = '/api/v1';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('aquaflow_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);

  // If response is a file download / stream (e.g. gzip or csv)
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json') === false) {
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

export const api = {
  get: (endpoint, options) => request(endpoint, { method: 'GET', ...options }),
  post: (endpoint, body, options) => request(endpoint, { method: 'POST', body, ...options }),
  put: (endpoint, body, options) => request(endpoint, { method: 'PUT', body, ...options }),
  delete: (endpoint, options) => request(endpoint, { method: 'DELETE', ...options }),

  // File download helper for Gzip report
  downloadGzipReport: async (sessionId) => {
    const token = localStorage.getItem('aquaflow_token');
    const response = await fetch(`${API_BASE}/export/sessions/${sessionId}/gzip`, {
      headers: { ...(token && { Authorization: `Bearer ${token}` }) }
    });
    if (!response.ok) throw new Error('Failed to download compressed report');
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aquaflow-audit-${sessionId}.json.gz`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  // File download helper for CSV telemetry
  downloadCsvReport: async (sessionId) => {
    const token = localStorage.getItem('aquaflow_token');
    const response = await fetch(`${API_BASE}/export/sessions/${sessionId}/csv`, {
      headers: { ...(token && { Authorization: `Bearer ${token}` }) }
    });
    if (!response.ok) throw new Error('Failed to download CSV telemetry');
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aquaflow-telemetry-${sessionId}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
};
