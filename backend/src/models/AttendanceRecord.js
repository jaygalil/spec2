const pool = require('../config/database');

class AttendanceRecord {
  constructor(data) {
    this.id = data.id;
    this.employee_id = data.employee_id;
    this.checkpoint_id = data.checkpoint_id;
    this.time_in = data.time_in;
    this.time_out = data.time_out;
    this.duration = data.duration;
    this.gps_lat_in = data.gps_lat_in;
    this.gps_lng_in = data.gps_lng_in;
    this.gps_lat_out = data.gps_lat_out;
    this.gps_lng_out = data.gps_lng_out;
    this.status = data.status;
    this.notes = data.notes;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for database operations
  static async findAll(limit = 100, offset = 0) {
    const [rows] = await pool.execute(`
      SELECT ar.*, e.name as employee_name, e.employee_id as employee_code, c.name as checkpoint_name 
      FROM attendance_records ar
      LEFT JOIN employees e ON ar.employee_id = e.id
      LEFT JOIN checkpoints c ON ar.checkpoint_id = c.id
      ORDER BY ar.created_at DESC 
      LIMIT ? OFFSET ?
    `, [limit, offset]);
    
    return rows.map(row => ({
      ...new AttendanceRecord(row),
      employee_name: row.employee_name,
      employee_code: row.employee_code,
      checkpoint_name: row.checkpoint_name
    }));
  }

  static async findById(id) {
    const [rows] = await pool.execute(`
      SELECT ar.*, e.name as employee_name, e.employee_id as employee_code, c.name as checkpoint_name 
      FROM attendance_records ar
      LEFT JOIN employees e ON ar.employee_id = e.id
      LEFT JOIN checkpoints c ON ar.checkpoint_id = c.id
      WHERE ar.id = ?
    `, [id]);
    
    if (rows.length === 0) return null;
    
    const row = rows[0];
    return {
      ...new AttendanceRecord(row),
      employee_name: row.employee_name,
      employee_code: row.employee_code,
      checkpoint_name: row.checkpoint_name
    };
  }

  static async findByEmployeeId(employeeId, limit = 30, offset = 0) {
    const [rows] = await pool.execute(`
      SELECT ar.*, c.name as checkpoint_name 
      FROM attendance_records ar
      LEFT JOIN checkpoints c ON ar.checkpoint_id = c.id
      WHERE ar.employee_id = ?
      ORDER BY ar.created_at DESC 
      LIMIT ? OFFSET ?
    `, [employeeId, limit, offset]);
    
    return rows.map(row => ({
      ...new AttendanceRecord(row),
      checkpoint_name: row.checkpoint_name
    }));
  }

  // Time-in operation
  static async timeIn(employeeId, checkpointId, gpsLat, gpsLng) {
    // Check if employee is already timed-in
    const [existingRows] = await pool.execute(`
      SELECT * FROM attendance_records 
      WHERE employee_id = ? AND status IN ('in', 'incomplete') 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [employeeId]);

    if (existingRows.length > 0) {
      throw new Error('Employee is already timed-in. Please time-out first.');
    }

    const [result] = await pool.execute(`
      INSERT INTO attendance_records (employee_id, checkpoint_id, time_in, gps_lat_in, gps_lng_in, status) 
      VALUES (?, ?, NOW(), ?, ?, 'in')
    `, [employeeId, checkpointId, gpsLat, gpsLng]);

    return await this.findById(result.insertId);
  }

  // Time-out operation
  static async timeOut(employeeId, checkpointId, gpsLat, gpsLng) {
    // Find the current 'in' record for the employee
    const [existingRows] = await pool.execute(`
      SELECT * FROM attendance_records 
      WHERE employee_id = ? AND status = 'in' 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [employeeId]);

    if (existingRows.length === 0) {
      throw new Error('Employee is not currently timed-in. Please time-in first.');
    }

    const recordId = existingRows[0].id;
    const timeIn = new Date(existingRows[0].time_in);
    const timeOut = new Date();
    const duration = Math.round((timeOut - timeIn) / (1000 * 60)); // Duration in minutes

    await pool.execute(`
      UPDATE attendance_records 
      SET time_out = NOW(), gps_lat_out = ?, gps_lng_out = ?, duration = ?, status = 'out' 
      WHERE id = ?
    `, [gpsLat, gpsLng, duration, recordId]);

    return await this.findById(recordId);
  }

  // Get current status for employee
  static async getCurrentStatus(employeeId) {
    const [rows] = await pool.execute(`
      SELECT ar.*, c.name as checkpoint_name 
      FROM attendance_records ar
      LEFT JOIN checkpoints c ON ar.checkpoint_id = c.id
      WHERE ar.employee_id = ? AND ar.status IN ('in', 'incomplete') 
      ORDER BY ar.created_at DESC 
      LIMIT 1
    `, [employeeId]);

    if (rows.length === 0) return null;
    
    const row = rows[0];
    return {
      ...new AttendanceRecord(row),
      checkpoint_name: row.checkpoint_name
    };
  }

  // Calculate distance between two GPS points (Haversine formula)
  static calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lng2 - lng1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  }

  // Validate GPS proximity to checkpoint
  static async validateProximity(checkpointId, gpsLat, gpsLng) {
    const [rows] = await pool.execute(`
      SELECT latitude, longitude, proximity_range FROM checkpoints WHERE id = ? AND active = 1
    `, [checkpointId]);

    if (rows.length === 0) {
      throw new Error('Checkpoint not found or inactive');
    }

    const checkpoint = rows[0];
    const distance = this.calculateDistance(
      parseFloat(checkpoint.latitude),
      parseFloat(checkpoint.longitude),
      parseFloat(gpsLat),
      parseFloat(gpsLng)
    );

    const maxDistance = checkpoint.proximity_range || 100; // Default 100 meters
    
    if (distance > maxDistance) {
      throw new Error(`You are ${Math.round(distance)}m away from the checkpoint. You must be within ${maxDistance}m to clock in/out.`);
    }

    return { distance, maxDistance, checkpoint };
  }

  // Get attendance summary for an employee
  static async getEmployeeSummary(employeeId, startDate, endDate) {
    const [rows] = await pool.execute(`
      SELECT 
        DATE(time_in) as date,
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'out' THEN duration ELSE 0 END) as total_minutes,
        MIN(time_in) as first_in,
        MAX(time_out) as last_out
      FROM attendance_records 
      WHERE employee_id = ? 
        AND DATE(time_in) BETWEEN ? AND ?
        AND status IN ('in', 'out')
      GROUP BY DATE(time_in)
      ORDER BY date DESC
    `, [employeeId, startDate, endDate]);

    return rows.map(row => ({
      ...row,
      total_hours: Math.round(row.total_minutes / 60 * 100) / 100
    }));
  }

  // Admin reports - get all attendance with filters
  static async getAttendanceReport(filters = {}) {
    let query = `
      SELECT ar.*, e.name as employee_name, e.employee_id as employee_code, c.name as checkpoint_name 
      FROM attendance_records ar
      LEFT JOIN employees e ON ar.employee_id = e.id
      LEFT JOIN checkpoints c ON ar.checkpoint_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.employee_id) {
      query += ' AND ar.employee_id = ?';
      params.push(filters.employee_id);
    }

    if (filters.checkpoint_id) {
      query += ' AND ar.checkpoint_id = ?';
      params.push(filters.checkpoint_id);
    }

    if (filters.start_date) {
      query += ' AND DATE(ar.time_in) >= ?';
      params.push(filters.start_date);
    }

    if (filters.end_date) {
      query += ' AND DATE(ar.time_in) <= ?';
      params.push(filters.end_date);
    }

    if (filters.status) {
      query += ' AND ar.status = ?';
      params.push(filters.status);
    }

    query += ' ORDER BY ar.created_at DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(parseInt(filters.limit));
    }

    const [rows] = await pool.execute(query, params);
    
    return rows.map(row => ({
      ...new AttendanceRecord(row),
      employee_name: row.employee_name,
      employee_code: row.employee_code,
      checkpoint_name: row.checkpoint_name
    }));
  }
}

module.exports = AttendanceRecord;