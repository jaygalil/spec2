const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function createTestUsers() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'attendance_mon'
  };

  const connection = await mysql.createConnection(config);

  try {
    console.log('Creating test users...');

    // Hash passwords
    const employeePassword = await bcrypt.hash('password123', 10);
    const adminPassword = await bcrypt.hash('admin123', 10);

    // Create test admin user
    await connection.execute(`
      INSERT IGNORE INTO employees 
      (employee_id, name, email, password_hash, role, status) 
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      'admin001',
      'System Administrator',
      'admin@dict.gov.ph',
      adminPassword,
      'admin',
      'active'
    ]);

    // Create test employee user
    await connection.execute(`
      INSERT IGNORE INTO employees 
      (employee_id, name, email, password_hash, role, status) 
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      'emp001',
      'John Doe',
      'john.doe@dict.gov.ph', 
      employeePassword,
      'employee',
      'active'
    ]);

    // Create another employee
    await connection.execute(`
      INSERT IGNORE INTO employees 
      (employee_id, name, email, password_hash, role, status) 
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      'emp002',
      'Jane Smith',
      'jane.smith@dict.gov.ph',
      employeePassword,
      'employee', 
      'active'
    ]);

    // Create test checkpoints
    await connection.execute(`
      INSERT IGNORE INTO checkpoints 
      (name, latitude, longitude, active, proximity_range) 
      VALUES (?, ?, ?, ?, ?)
    `, [
      'Main Office Entrance',
      14.5995,
      120.9842,
      true,
      100
    ]);

    await connection.execute(`
      INSERT IGNORE INTO checkpoints 
      (name, latitude, longitude, active, proximity_range) 
      VALUES (?, ?, ?, ?, ?)
    `, [
      'Secondary Building',
      14.6002,
      120.9850,
      true,
      100
    ]);

    console.log('✅ Test users and checkpoints created successfully!');
    console.log('');
    console.log('🔑 Login Credentials:');
    console.log('');
    console.log('👨‍💻 Admin Login:');
    console.log('   Employee ID: admin001');
    console.log('   Password: admin123');
    console.log('');
    console.log('👨‍💼 Employee Login:');
    console.log('   Employee ID: emp001 (or emp002)');
    console.log('   Password: password123');
    console.log('');
    console.log('🚀 You can now test the beautiful login page!');

  } catch (error) {
    console.error('Error creating test users:', error);
  } finally {
    await connection.end();
  }
}

createTestUsers();