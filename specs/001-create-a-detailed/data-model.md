# Data Model: Admin Checkpoint Management

## Entities

### Checkpoint
Represents an attendance monitoring location defined by administrators.

**Fields**:
- `id`: Integer, Primary Key, Auto-increment
- `name`: Varchar(255), Required, Unique - Human-readable name for the checkpoint
- `latitude`: Decimal(10,8), Required - Latitude coordinate (-90 to 90)
- `longitude`: Decimal(11,8), Required - Longitude coordinate (-180 to 180)
- `active`: Boolean, Required, Default true - Whether the checkpoint is active for attendance
- `created_at`: Timestamp, Auto-set on insert
- `updated_at`: Timestamp, Auto-set on update

**Validation Rules**:
- `name`: Not empty, max 255 chars, unique across all checkpoints
- `latitude`: Between -90 and 90
- `longitude`: Between -180 and 180
- `active`: Boolean value

**Relationships**:
- None currently (may relate to attendance records in future)

**State Transitions**:
- Create: New checkpoint with active=true
- Update: Modify fields, set updated_at
- Delete: Soft delete by setting active=false (or hard delete if no dependencies)

## Database Schema (MySQL)

```sql
CREATE TABLE checkpoints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Indexes for checkpoints
CREATE INDEX idx_checkpoints_active ON checkpoints(active);
CREATE INDEX idx_checkpoints_coordinates ON checkpoints(latitude, longitude);

-- Additional tables and indexes for enhanced system

## Enhanced Data Model

### Employees Table
```sql
CREATE TABLE employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id VARCHAR(50) NOT NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'employee') NOT NULL DEFAULT 'employee',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Indexes for employees
CREATE INDEX idx_employees_active ON employees(active);
CREATE INDEX idx_employees_role ON employees(role);
CREATE INDEX idx_employees_email ON employees(email);
```

### Time Logs Table (Performance Optimized)
```sql
CREATE TABLE time_logs (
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
  FOREIGN KEY (employee_id) REFERENCES employees(id),
  FOREIGN KEY (checkpoint_id) REFERENCES checkpoints(id)
);

-- Performance-optimized composite indexes
CREATE INDEX idx_time_logs_employee_date ON time_logs(employee_id, DATE(timestamp));
CREATE INDEX idx_time_logs_checkpoint_timestamp ON time_logs(checkpoint_id, timestamp);
CREATE INDEX idx_time_logs_status ON time_logs(status);
CREATE INDEX idx_time_logs_type_timestamp ON time_logs(log_type, timestamp);
```

### Session Management Table
```sql
CREATE TABLE user_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  session_token VARCHAR(255) NOT NULL UNIQUE,
  refresh_token VARCHAR(255),
  expires_at DATETIME NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

CREATE INDEX idx_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_sessions_employee ON user_sessions(employee_id);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);
```
```