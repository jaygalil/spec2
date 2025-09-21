const fs = require('fs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: './.env.local' });

async function runMigration() {
  console.log('🔄 Running database migration...');

  try {
    // Read the migration file
    const migrationSQL = fs.readFileSync('./migrations/001_create_checkpoints_table.sql', 'utf8');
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

    // Verify the table was created
    const [tables] = await connection.execute('SHOW TABLES');
    const checkpointsTable = tables.find(t => Object.values(t)[0] === 'checkpoints');
    
    if (checkpointsTable) {
      console.log('✅ Checkpoints table created successfully');
      
      // Show table structure
      const [columns] = await connection.execute('DESCRIBE checkpoints');
      console.log('📋 Table structure:');
      columns.forEach(col => {
        console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key ? `(${col.Key})` : ''}`);
      });
    }

    await connection.end();
    console.log('🎉 Database migration completed successfully!');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

runMigration();