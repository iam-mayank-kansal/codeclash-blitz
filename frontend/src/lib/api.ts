import axios from 'axios';

const resolveBackendBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) return process.env.NEXT_PUBLIC_BACKEND_URL;
  if (typeof window !== 'undefined') {
    return window.location.port === '3100' ? 'http://localhost:4100' : 'http://localhost:4000';
  }
  return 'http://localhost:4000';
};

export const api = axios.create({
  baseURL: resolveBackendBaseUrl(),
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Inject auth token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('codeclash-auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        const token  = parsed?.state?.token;
        if (token) config.headers.Authorization = `Bearer ${token}`;
      }
    } catch { /* ignore */ }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    return Promise.reject(err);
  },
);
