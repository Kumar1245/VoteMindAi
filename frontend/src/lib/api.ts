import axios from 'axios';
import { useAuthStore } from '@/store/authStore';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('votemind.accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error);
    }

    const originalRequest = error.config;
    if (originalRequest.url?.includes('/auth/refresh') || originalRequest.headers?.['x-votemind-retry']) {
      useAuthStore.getState().clearSession();
      return Promise.reject(error);
    }

    try {
      const { data } = await api.post('/auth/refresh', undefined, {
        headers: { 'x-votemind-retry': '1' },
      });
      useAuthStore.getState().setSession(data.data);
      originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
      originalRequest.headers['x-votemind-retry'] = '1';
      return api(originalRequest);
    } catch (refreshError) {
      useAuthStore.getState().clearSession();
      return Promise.reject(refreshError);
    }
  },
);
