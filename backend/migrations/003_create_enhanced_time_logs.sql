-- Migration: Create enhanced time_logs and session management tables
-- Depends on: 002_create_employee_tables.sql

-- Create time_logs table with performance optimizations
CREATE TABLE IF NOT EXISTS time_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  checkpoint_id INT NOT NULL,
  log_type ENUM('time_in', 'time_out') NOT NULL,
  timestamp DATETIME NOT NULL,
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  is_manual BOOLEAN DEFAULT FALSE,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'approved',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (checkpoint_id) REFERENCES checkpoints(id) ON DELETE CASCADE
);

-- Session management table for enhanced security
CREATE TABLE IF NOT EXISTS user_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  session_token VARCHAR(255) NOT NULL UNIQUE,
  refresh_token VARCHAR(255),
  expires_at DATETIME NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- Performance-optimized composite indexes for time_logs
CREATE INDEX IF NOT EXISTS idx_time_logs_employee_date ON time_logs(employee_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_time_logs_checkpoint_timestamp ON time_logs(checkpoint_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_time_logs_status ON time_logs(status);
CREATE INDEX IF NOT EXISTS idx_time_logs_type_timestamp ON time_logs(log_type, timestamp);
CREATE INDEX IF NOT EXISTS idx_time_logs_manual_status ON time_logs(is_manual, status);

-- Indexes for session management
CREATE INDEX IF NOT EXISTS idx_sessions_token ON user_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_employee ON user_sessions(employee_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON user_sessions(expires_at);

-- Add role column to employees table for enhanced security
ALTER TABLE employees ADD COLUMN IF NOT EXISTS role ENUM('admin', 'employee') NOT NULL DEFAULT 'employee';
CREATE INDEX IF NOT EXISTS idx_employees_role ON employees(role);

-- Create cache_stats table for monitoring cache performance
CREATE TABLE IF NOT EXISTS cache_stats (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cache_key VARCHAR(255) NOT NULL,
  hit_count INT DEFAULT 0,
  miss_count INT DEFAULT 0,
  last_accessed TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cache_stats_key ON cache_stats(cache_key);
CREATE INDEX IF NOT EXISTS idx_cache_stats_accessed ON cache_stats(last_accessed);