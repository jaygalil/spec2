-- Migration: Create employees and attendance_records tables
-- Depends on: 001_create_checkpoints_table.sql

-- Create employees table
CREATE TABLE IF NOT EXISTS employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20),
  hire_date DATE,
  department VARCHAR(100),
  status ENUM('active', 'inactive', 'terminated') DEFAULT 'active',
  photo_url VARCHAR(500),
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create attendance_records table
CREATE TABLE IF NOT EXISTS attendance_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  checkpoint_id INT NOT NULL,
  time_in TIMESTAMP NULL,
  time_out TIMESTAMP NULL,
  duration INT DEFAULT NULL COMMENT 'Duration in minutes',
  gps_lat_in DECIMAL(10,8) NULL,
  gps_lng_in DECIMAL(11,8) NULL,
  gps_lat_out DECIMAL(10,8) NULL,
  gps_lng_out DECIMAL(11,8) NULL,
  status ENUM('in', 'out', 'incomplete') DEFAULT 'incomplete',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (checkpoint_id) REFERENCES checkpoints(id) ON DELETE CASCADE
);

-- Add proximity_range to checkpoints table
ALTER TABLE checkpoints ADD COLUMN IF NOT EXISTS proximity_range INT DEFAULT 100 COMMENT 'Proximity range in meters';

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_employees_employee_id ON employees(employee_id);
CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email);
CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);

CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_checkpoint_id ON attendance_records(checkpoint_id);
CREATE INDEX IF NOT EXISTS idx_attendance_time_in ON attendance_records(time_in);
CREATE INDEX IF NOT EXISTS idx_attendance_time_out ON attendance_records(time_out);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance_records(status);
CREATE INDEX IF NOT EXISTS idx_attendance_created_at ON attendance_records(created_at);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_attendance_employee_status ON attendance_records(employee_id, status);
