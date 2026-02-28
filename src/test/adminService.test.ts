import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loginAdmin, createAdmin } from '../services/adminService';

describe('adminService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loginAdmin should return session on valid credentials', () => {
    const result = loginAdmin('master_admin', 'admin');
    expect(result).toBeDefined();
    expect(result?.username).toBe('master_admin');
  });

  it('createAdmin should create new admin', () => {
    const result = createAdmin('newadmin', false, 'master_admin');
    expect(result).toBeDefined();
    expect(result?.admin.username).toBe('newadmin');
  });


  // Additional tests for other methods could be added similarly
});
