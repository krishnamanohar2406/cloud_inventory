import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = import.meta.env.VITE_API_TOKEN;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const responseData = error.response?.data;
    const message = responseData?.message || error.message || 'An unexpected error occurred';
    const normalizedError = new Error(message);
    normalizedError.status = error.response?.status;
    normalizedError.errors = responseData?.errors || [];
    return Promise.reject(normalizedError);
  },
);

export const createResource = (resource) => api.post('/resources', resource);

export const getHealth = () => api.get('/health');

export const listResources = (params = {}, config = {}) => api.get('/resources', {
  ...config,
  params,
});

export const getResourceSummary = () => api.get('/resources/summary');

export const getResource = (id) => api.get(`/resources/${encodeURIComponent(id)}`);

export const updateResource = (id, resource) => api.put(
  `/resources/${encodeURIComponent(id)}`,
  resource,
);

export const changeResourceStatus = (id, status) => api.patch(
  `/resources/${encodeURIComponent(id)}/status`,
  { status },
);

export const deleteResource = (id) => api.delete(`/resources/${encodeURIComponent(id)}`);

export default api;
