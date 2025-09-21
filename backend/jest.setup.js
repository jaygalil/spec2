// Jest setup for testing
import { jest } from '@jest/globals';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DB_HOST = 'localhost';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = '';
process.env.DB_NAME = 'attendance_mon_test';
process.env.JWT_SECRET = 'test-jwt-secret-key';

// Mock console methods in tests to reduce noise
global.beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

global.afterEach(() => {
  jest.restoreAllMocks();
});

// Global timeout for async operations
jest.setTimeout(30000);