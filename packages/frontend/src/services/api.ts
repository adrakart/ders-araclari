import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = '/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Handle 401 errors (token expired)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const { refreshToken, logout, setAuth } = useAuthStore.getState();

      if (refreshToken) {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
            refreshToken,
          });

          const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data.data;
          const { user } = useAuthStore.getState();

          if (user) {
            setAuth(user, newAccessToken, newRefreshToken);
          }

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }

          return api(originalRequest);
        } catch (refreshError) {
          logout();
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      } else {
        logout();
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; fullName: string; preferredLanguage?: string }) =>
    api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  logout: () => api.post('/auth/logout'),

  getMe: () => api.get('/auth/me'),

  updateMe: (data: { fullName?: string; preferredLanguage?: string }) =>
    api.put('/auth/me', data),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', data),
};

// Curriculum API
export const curriculumApi = {
  getSystems: () => api.get('/curriculum/systems'),

  getSubjects: (system: string) => api.get(`/curriculum/${system}/subjects`),

  getGrades: (system: string, subject: string) =>
    api.get(`/curriculum/${system}/${subject}/grades`),

  getUnits: (system: string, subject: string, grade: string) =>
    api.get(`/curriculum/${system}/${subject}/${grade}/units`),

  getOutcomes: (system: string, subject: string, grade: string, unit?: string) =>
    api.get(`/curriculum/${system}/${subject}/${grade}/outcomes`, {
      params: unit ? { unit } : undefined,
    }),

  searchOutcomes: (params: {
    q: string;
    system?: string;
    subject?: string;
    grade?: string;
    limit?: number;
  }) => api.get('/curriculum/search', { params }),
};

// Generation API
export const generationApi = {
  create: (data: {
    inputType: string;
    inputData: string;
    outputFormat: string;
    learningOutcomes: string[];
    parameters?: Record<string, unknown>;
  }) => api.post('/generate/content', data),

  getStatus: (id: string) => api.get(`/generate/${id}/status`),

  getResult: (id: string) => api.get(`/generate/${id}/result`),

  getHistory: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    format?: string;
  }) => api.get('/generate/history', { params }),

  regenerate: (id: string) => api.post(`/generate/${id}/regenerate`),

  delete: (id: string) => api.delete(`/generate/${id}`),

  getStats: () => api.get('/generate/stats'),
};

// File API
export const fileApi = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getFiles: () => api.get('/files'),

  deleteFile: (id: string) => api.delete(`/files/${id}`),
};

export default api;
