import { ApiSuccessResponse, AuthPayload, User } from '../types/api';
import { apiClient } from './api';

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export const authService = {
  async register(payload: RegisterRequest): Promise<AuthPayload> {
    const response = await apiClient.post<ApiSuccessResponse<AuthPayload>>(
      '/auth/register',
      payload,
    );
    return response.data.data;
  },

  async login(payload: LoginRequest): Promise<AuthPayload> {
    const response = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/login', payload);
    return response.data.data;
  },

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<ApiSuccessResponse<{ user: User }>>('/auth/me');
    return response.data.data.user;
  },
};
