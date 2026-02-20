import axios from 'axios';

function getDefaultApiBaseUrl() {
  if (typeof window === 'undefined') return 'http://localhost:3000/api';
  const { protocol, hostname } = window.location;
  return `${protocol}//${hostname}:3000/api`;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || getDefaultApiBaseUrl(),
  timeout: 10000,
});

export default api;
