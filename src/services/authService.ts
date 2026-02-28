import apiClient from './apiClient';
import { AuthToken } from '@/types';

export class AuthService {
  /**
   * Login user with email and password
   */
  static async login(email: string, password: string): Promise<AuthToken> {
    try {
      const response = await apiClient.login(email, password);
      const { access_token, refresh_token, expires_in } = response.data;

      // Store tokens
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', refresh_token);
      localStorage.setItem('token_expires', (Date.now() + expires_in * 1000).toString());

      return { access_token, refresh_token, expires_in };
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  }

  /**
   * Logout user
   */
  static async logout(): Promise<void> {
    try {
      await apiClient.logout();
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('token_expires');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  /**
   * Request password reset
   */
  static async forgotPassword(email: string): Promise<void> {
    try {
      await apiClient.forgotPassword(email);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to request password reset');
    }
  }

  /**
   * Reset password with token
   */
  static async resetPassword(token: string, password: string): Promise<void> {
    try {
      await apiClient.resetPassword(token, password);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to reset password');
    }
  }

  /**
   * Get access token
   */
  static getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  /**
   * Check if token is not expired
   */
  static isTokenValid(): boolean {
    const expiresAt = localStorage.getItem('token_expires');
    if (!expiresAt) return false;
    return Date.now() < parseInt(expiresAt);
  }

  /**
   * Check if user is authenticated
   */
  static isAuthenticated(): boolean {
    const token = this.getAccessToken();
    return !!token && this.isTokenValid();
  }

  /**
   * Verify password (for sensitive operations)
   */
  static async verifyPassword(password: string): Promise<boolean> {
    try {
      const response = await apiClient.verifyPassword(password);
      return response.valid || false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Change password
   */
  static async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      await apiClient.changePassword(currentPassword, newPassword);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to change password');
    }
  }
}
