import { apiClient } from './axios.js';

export const authApi = {
  register(data) {
    return apiClient.post('/auth/register', data);
  },

  verifyEmail(data) {
    return apiClient.post('/auth/verify-email', data);
  },

  resendOtp(data) {
    return apiClient.post('/auth/resend-otp', data);
  },

  login(data) {
    return apiClient.post('/auth/login', data);
  },

  refreshToken() {
    return apiClient.post('/auth/refresh-token');
  },

  logout() {
    return apiClient.post('/auth/logout');
  },

  logoutAll() {
    return apiClient.post('/auth/logout-all');
  },

  getMe() {
    return apiClient.get('/auth/get-me');
  },

  getSessions() {
    return apiClient.get('/auth/sessions');
  },

  forgotPassword(data) {
    return apiClient.post('/auth/forgot-password', data);
  },

  resetPassword(data) {
    return apiClient.post('/auth/reset-password', data);
  }
};
