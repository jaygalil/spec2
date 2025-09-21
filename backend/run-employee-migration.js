const fs = require('fs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: './.env.local' });

async function runEmployeeMigration() {
  console.log('🔄 Running employee and attendance tables migration...');

  try {
    // Read the migration file
    const migrationSQL = fs.readFileSync('./migrations/002_create_employee_tables.sql', 'utf8');
    console.log('📖 Migration file loaded');

    // Connect to database
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'attendance_mon',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    console.log('✅ Connected to database');

    // Split and execute statements separately
    const statements = migrationSQL
      .split(';')
      .map(stmt => {
        // Remove comments and clean up
        return stmt
          .split('\n')
          .filter(line => !line.trim().startsWith('--'))
          .join('\n')
          .trim();
      })
      .filter(stmt => stmt.length > 0);
    
    for (const statement of statements) {
      if (statement.trim()) {
        const preview = statement.replace(/\s+/g, ' ').substring(0, 60);
        console.log('🔄 Executing:', preview + '...');
        await connection.execute(statement);
      }
    }
    console.log('✅ Migration executed successfully');

    // Verify tables were created
    const [tables] = await connection.execute('SHOW TABLES');
    const tableNames = tables.map(t => Object.values(t)[0]);
    
    console.log('📋 Available tables:');
    tableNames.forEach(name => {
      console.log(`  - ${name}`);
    });

    // Show employees table structure
    if (tableNames.includes('employees')) {
      console.log('\n👤 Employees table structure:');
      const [employeeColumns] = await connection.execute('DESCRIBE employees');
      employeeColumns.forEach(col => {
        console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key ? `(${col.Key})` : ''}`);
      });
    }

    // Show attendance_records table structure
    if (tableNames.includes('attendance_records')) {
      console.log('\n📊 Attendance Records table structure:');
      const [attendanceColumns] = await connection.execute('DESCRIBE attendance_records');
      attendanceColumns.forEach(col => {
        console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key ? `(${col.Key})` : ''}`);
      });
    }

    // Insert sample employee for testing
    console.log('\n👤 Creating sample employee for testing...');
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('password123', 12);
    
    try {
      await connection.execute(`
        INSERT INTO employees (employee_id, name, email, phone, department, password_hash) 
        VALUES (?, ?, ?, ?, ?, ?)
      `, ['EMP001', 'John Doe', 'john.doe@company.com', '09123456789', 'IT Department', hashedPassword]);
      console.log('✅ Sample employee created: EMP001 (john.doe@company.com / password123)');
    } catch (insertError) {
      if (insertError.code === 'ER_DUP_ENTRY') {
        console.log('⚠️ Sample employee already exists');
      } else {
        console.error('❌ Failed to create sample employee:', insertError.message);
      }
    }

    await connection.end();
    console.log('🎉 Employee migration completed successfully!');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

runEmployeeMigration();