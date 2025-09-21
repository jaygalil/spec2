const pool = require('../config/database');

class Checkpoint {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.latitude = data.latitude;
    this.longitude = data.longitude;
    this.active = data.active;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for database operations
  static async findAll() {
    const [rows] = await pool.execute('SELECT * FROM checkpoints ORDER BY id');
    return rows.map(row => new Checkpoint(row));
  }

  static async findById(id) {
    const [rows] = await pool.execute('SELECT * FROM checkpoints WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    return new Checkpoint(rows[0]);
  }

  static async create(data) {
    const [result] = await pool.execute(
      'INSERT INTO checkpoints (name, latitude, longitude, active) VALUES (?, ?, ?, ?)',
      [data.name, data.latitude, data.longitude, data.active]
    );
    const inserted = await this.findById(result.insertId);
    return inserted;
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    if (data.name !== undefined) {
      fields.push('name = ?');
      values.push(data.name);
    }
    if (data.latitude !== undefined) {
      fields.push('latitude = ?');
      values.push(data.latitude);
    }
    if (data.longitude !== undefined) {
      fields.push('longitude = ?');
      values.push(data.longitude);
    }
    if (data.active !== undefined) {
      fields.push('active = ?');
      values.push(data.active);
    }
    if (fields.length === 0) return await this.findById(id);
    values.push(id);
    await pool.execute(`UPDATE checkpoints SET ${fields.join(', ')} WHERE id = ?`, values);
    return await this.findById(id);
  }

  static async delete(id) {
    await pool.execute('DELETE FROM checkpoints WHERE id = ?', [id]);
  }

  // Validation for create (all fields required)
  static validate(data) {
    const errors = [];
    if (!data.name || typeof data.name !== 'string' || data.name.length > 255) {
      errors.push('Invalid name');
    }
    if (typeof data.latitude !== 'number' || data.latitude < -90 || data.latitude > 90) {
      errors.push('Invalid latitude');
    }
    if (typeof data.longitude !== 'number' || data.longitude < -180 || data.longitude > 180) {
      errors.push('Invalid longitude');
    }
    if (typeof data.active !== 'boolean') {
      errors.push('Invalid active status');
    }
    return errors;
  }

  // Partial validation for update (only validate provided fields)
  static validatePartial(data) {
    const errors = [];
    if (data.name !== undefined && (!data.name || typeof data.name !== 'string' || data.name.length > 255)) {
      errors.push('Invalid name');
    }
    if (data.latitude !== undefined && (typeof data.latitude !== 'number' || data.latitude < -90 || data.latitude > 90)) {
      errors.push('Invalid latitude');
    }
    if (data.longitude !== undefined && (typeof data.longitude !== 'number' || data.longitude < -180 || data.longitude > 180)) {
      errors.push('Invalid longitude');
    }
    if (data.active !== undefined && typeof data.active !== 'boolean') {
      errors.push('Invalid active status');
    }
    return errors;
  }
}

module.exports = Checkpoint;