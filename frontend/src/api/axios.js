import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gtf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Only clear an established session when a request carrying its token is rejected.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const headers = error.config?.headers;
    const sentToken = headers?.Authorization || headers?.get?.('Authorization');
    if (error.response?.status === 401 && sentToken) {
      localStorage.removeItem('gtf_token');
      localStorage.removeItem('gtf_user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default api;
