// simple fetch-based client to avoid axios dependency

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

function authHeaders() {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(API_BASE_URL + path, {
    credentials: 'include',
    headers: authHeaders(),
    ...options,
  });
  if (res.status === 401) {
    localStorage.removeItem('access_token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  return res.json();
}

class ApiClient {
  login(email: string, password: string) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }
  logout() {
    return request('/auth/logout', { method: 'POST' });
  }
  forgotPassword(email: string) {
    return request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }
  resetPassword(token: string, password: string) {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }

  getFarmers(page = 1, limit = 10) {
    return request(`/farmers?page=${page}&limit=${limit}`);
  }
  getFarmerById(id: number | string) {
    return request(`/farmers/${id}`);
  }
  addFarmer(data: any) {
    return request('/farmers', { method: 'POST', body: JSON.stringify(data) });
  }
  updateFarmer(id: number | string, data: any) {
    return request(`/farmers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }
  blacklistFarmer(farmerId: number | string, reason: string) {
    return request(`/farmers/${farmerId}/blacklist`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }
  unblacklistFarmer(farmerId: number | string) {
    return request(`/farmers/${farmerId}/unblacklist`, { method: 'POST' });
  }

  getTools(page = 1, limit = 10) {
    return request(`/tools?page=${page}&limit=${limit}`);
  }
  getToolById(id: number | string) {
    return request(`/tools/${id}`);
  }
  addTool(data: any) {
    return request('/tools', { method: 'POST', body: JSON.stringify(data) });
  }
  updateTool(id: number | string, data: any) {
    return request(`/tools/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }
  deleteTool(id: number | string) {
    return request(`/tools/${id}`, { method: 'DELETE' });
  }

  getBookings(page = 1, limit = 10, filters?: any) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit), ...(filters || {}) });
    return request(`/bookings?${params.toString()}`);
  }
  getBookingById(id: number | string) {
    return request(`/bookings/${id}`);
  }
  createBooking(data: any) {
    return request('/bookings', { method: 'POST', body: JSON.stringify(data) });
  }
  updateBooking(id: number | string, data: any) {
    return request(`/bookings/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }
  getFarmerBookings(farmerId: number | string) {
    return request(`/farmers/${farmerId}/bookings`);
  }

  // additional endpoints used across the app
  getPowerConsumption(bookingId: number | string) {
    return request(`/bookings/${bookingId}/power`);
  }

  getInvoices(page = 1, limit = 10) {
    return request(`/invoices?page=${page}&limit=${limit}`);
  }

  getGPSData(bookingId: number | string) {
    return request(`/gps/${bookingId}`);
  }

  getMessages(page = 1, limit = 20) {
    return request(`/messages?page=${page}&limit=${limit}`);
  }

  sendMessage(receiverId: number, message: string) {
    return request('/messages', {
      method: 'POST',
      body: JSON.stringify({ receiverId, message }),
    });
  }

  getBlacklist() {
    return request('/farmers/blacklist');
  }

  getAuditLogs(page = 1, limit = 20, filters?: any) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit), ...(filters || {}) });
    return request(`/audit/logs?${params.toString()}`);
  }

  getGPSDataWithPower(bookingId: number | string, limit = 1000) {
    return request(`/gps/${bookingId}/power?limit=${limit}`);
  }

  sendCombinedGPSPowerData(data: any) {
    return request('/gps/power/combined', { method: 'POST', body: JSON.stringify(data) });
  }

  getLatestToolGPS(toolId: number | string) {
    return request(`/tools/${toolId}/gps/latest`);
  }

  deleteGPSRecord(id: number | string) {
    return request(`/gps/${id}`, { method: 'DELETE' });
  }

  // misc auth utilities
  verifyPassword(password: string) {
    return request('/auth/verify-password', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  }

  changePassword(currentPassword: string, newPassword: string) {
    return request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }
}

export default new ApiClient();
