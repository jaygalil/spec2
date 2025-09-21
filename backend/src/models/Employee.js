const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class Employee {
  constructor(data) {
    this.id = data.id;
    this.employee_id = data.employee_id;
    this.name = data.name;
    this.email = data.email;
    this.phone = data.phone;
    this.hire_date = data.hire_date;
    this.department = data.department;
    this.status = data.status;
    this.photo_url = data.photo_url;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    // Don't include password_hash in the model for security
  }

  // Static methods for database operations
  static async findAll() {
    const [rows] = await pool.execute(`
      SELECT id, employee_id, name, email, phone, hire_date, department, status, photo_url, created_at, updated_at 
      FROM employees 
      ORDER BY name
    `);
    return rows.map(row => new Employee(row));
  }

  static async findById(id) {
    const [rows] = await pool.execute(`
      SELECT id, employee_id, name, email, phone, hire_date, department, status, photo_url, created_at, updated_at 
      FROM employees 
      WHERE id = ?
    `, [id]);
    if (rows.length === 0) return null;
    return new Employee(rows[0]);
  }

  static async findByEmployeeId(employeeId) {
    const [rows] = await pool.execute(`
      SELECT id, employee_id, name, email, phone, hire_date, department, status, photo_url, created_at, updated_at 
      FROM employees 
      WHERE employee_id = ?
    `, [employeeId]);
    if (rows.length === 0) return null;
    return new Employee(rows[0]);
  }

  static async findByEmail(email) {
    const [rows] = await pool.execute(`
      SELECT id, employee_id, name, email, phone, hire_date, department, status, photo_url, created_at, updated_at 
      FROM employees 
      WHERE email = ?
    `, [email]);
    if (rows.length === 0) return null;
    return new Employee(rows[0]);
  }

  static async create(data) {
    const hashedPassword = await bcrypt.hash(data.password, 12);
    
    const [result] = await pool.execute(`
      INSERT INTO employees (employee_id, name, email, phone, hire_date, department, status, photo_url, password_hash) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      data.employee_id,
      data.name,
      data.email,
      data.phone || null,
      data.hire_date || null,
      data.department || null,
      data.status || 'active',
      data.photo_url || null,
      hashedPassword
    ]);
    
    return await this.findById(result.insertId);
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    
    if (data.employee_id !== undefined) {
      fields.push('employee_id = ?');
      values.push(data.employee_id);
    }
    if (data.name !== undefined) {
      fields.push('name = ?');
      values.push(data.name);
    }
    if (data.email !== undefined) {
      fields.push('email = ?');
      values.push(data.email);
    }
    if (data.phone !== undefined) {
      fields.push('phone = ?');
      values.push(data.phone);
    }
    if (data.hire_date !== undefined) {
      fields.push('hire_date = ?');
      values.push(data.hire_date);
    }
    if (data.department !== undefined) {
      fields.push('department = ?');
      values.push(data.department);
    }
    if (data.status !== undefined) {
      fields.push('status = ?');
      values.push(data.status);
    }
    if (data.photo_url !== undefined) {
      fields.push('photo_url = ?');
      values.push(data.photo_url);
    }
    if (data.password !== undefined) {
      const hashedPassword = await bcrypt.hash(data.password, 12);
      fields.push('password_hash = ?');
      values.push(hashedPassword);
    }

    if (fields.length === 0) return await this.findById(id);
    
    values.push(id);
    await pool.execute(`UPDATE employees SET ${fields.join(', ')} WHERE id = ?`, values);
    return await this.findById(id);
  }

  static async delete(id) {
    await pool.execute('DELETE FROM employees WHERE id = ?', [id]);
  }

  // Authentication methods
  static async authenticate(email, password) {
    const [rows] = await pool.execute(`
      SELECT id, employee_id, name, email, phone, hire_date, department, status, photo_url, password_hash, created_at, updated_at 
      FROM employees 
      WHERE email = ? AND status = 'active'
    `, [email]);
    
    if (rows.length === 0) return null;
    
    const employee = rows[0];
    const isValid = await bcrypt.compare(password, employee.password_hash);
    
    if (!isValid) return null;
    
    // Return employee without password_hash
    const { password_hash, ...employeeData } = employee;
    return new Employee(employeeData);
  }

  // Get current attendance status
  async getCurrentAttendanceStatus() {
    const [rows] = await pool.execute(`
      SELECT * FROM attendance_records 
      WHERE employee_id = ? AND status IN ('in', 'incomplete') 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [this.id]);
    
    return rows.length > 0 ? rows[0] : null;
  }

  // Get attendance history
  async getAttendanceHistory(limit = 30, offset = 0) {
    const [rows] = await pool.execute(`
      SELECT ar.*, c.name as checkpoint_name 
      FROM attendance_records ar
      LEFT JOIN checkpoints c ON ar.checkpoint_id = c.id
      WHERE ar.employee_id = ? 
      ORDER BY ar.created_at DESC 
      LIMIT ? OFFSET ?
    `, [this.id, limit, offset]);
    
    return rows;
  }

  // Validation
  static validate(data) {
    const errors = [];
    
    if (!data.employee_id || typeof data.employee_id !== 'string' || data.employee_id.length > 50) {
      errors.push('Invalid employee ID');
    }
    if (!data.name || typeof data.name !== 'string' || data.name.length > 255) {
      errors.push('Invalid name');
    }
    if (!data.email || typeof data.email !== 'string' || !data.email.includes('@')) {
      errors.push('Invalid email');
    }
    if (data.phone && (typeof data.phone !== 'string' || data.phone.length > 20)) {
      errors.push('Invalid phone number');
    }
    if (data.department && (typeof data.department !== 'string' || data.department.length > 100)) {
      errors.push('Invalid department');
    }
    if (data.status && !['active', 'inactive', 'terminated'].includes(data.status)) {
      errors.push('Invalid status');
    }
    
    return errors;
  }

  static validatePartial(data) {
    const errors = [];
    
    if (data.employee_id !== undefined && (!data.employee_id || typeof data.employee_id !== 'string' || data.employee_id.length > 50)) {
      errors.push('Invalid employee ID');
    }
    if (data.name !== undefined && (!data.name || typeof data.name !== 'string' || data.name.length > 255)) {
      errors.push('Invalid name');
    }
    if (data.email !== undefined && (!data.email || typeof data.email !== 'string' || !data.email.includes('@'))) {
      errors.push('Invalid email');
    }
    if (data.phone !== undefined && data.phone && (typeof data.phone !== 'string' || data.phone.length > 20)) {
      errors.push('Invalid phone number');
    }
    if (data.department !== undefined && data.department && (typeof data.department !== 'string' || data.department.length > 100)) {
      errors.push('Invalid department');
    }
    if (data.status !== undefined && !['active', 'inactive', 'terminated'].includes(data.status)) {
      errors.push('Invalid status');
    }
    
    return errors;
  }
}

module.exports = Employee;