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

-- Indexes
CREATE INDEX idx_checkpoints_active ON checkpoints(active);
CREATE INDEX idx_checkpoints_coordinates ON checkpoints(latitude, longitude);
```