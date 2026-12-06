const TOKEN_KEY = 'veriflow_token';
const USER_KEY = 'veriflow_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`/api${path}`, { ...options, headers });
  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) clearAuthSession();
    const err = new Error(data?.error?.message || `Request failed (${res.status})`);
    err.code = data?.error?.code;
    err.details = data?.error?.details;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  login: async (email, password) => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthSession(res.token, res.user);
    return res;
  },
  register: async (email, password, name, role) => { const res = await request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, name, role }) }); return res; },
  me: () => request('/auth/me'),

  // Projects & Targets
  listProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (payload) =>
    request('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  addTarget: (projectId, payload) =>
    request(`/projects/${projectId}/targets`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteTarget: (projectId, targetId) =>
    request(`/projects/${projectId}/targets/${targetId}`, { method: 'DELETE' }),

  // Test Runs
  listRuns: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
    ).toString();
    return request(`/runs${qs ? `?${qs}` : ''}`);
  },
  getRun: (id) => request(`/runs/${id}`),
  createRun: ({ projectId, targetId, adapterType, config = {} }) =>
    request('/runs', {
      method: 'POST',
      body: JSON.stringify({
        projectId,
        targetId,
        adapterType,
        config,
        idempotencyKey: crypto.randomUUID(),
      }),
    }),
  cancelRun: (id) => request(`/runs/${id}/cancel`, { method: 'POST' }),
};
