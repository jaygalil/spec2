const mysql = require('mysql2/promise');
require('dotenv').config({ path: './.env.local' });

async function testDatabaseConnection() {
  console.log('Testing database connection...');
  console.log('Database config:', {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
  });

  try {
    // Test connection
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    console.log('✅ Successfully connected to MySQL server');

    // Check if database exists
    const [databases] = await connection.execute('SHOW DATABASES');
    const dbExists = databases.some(db => db.Database === (process.env.DB_NAME || 'attendance_mon'));
    
    if (dbExists) {
      console.log('✅ Database "attendance_mon" exists');
      
      // Connect directly to the database and check tables
      await connection.end();
      const dbConnection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'attendance_mon',
        port: process.env.DB_PORT || 3306
      });
      
      const [tables] = await dbConnection.execute('SHOW TABLES');
      
      console.log('📋 Tables in database:', tables.map(t => Object.values(t)[0]));
      
      // Check if checkpoints table exists
      const checkpointsTable = tables.find(t => Object.values(t)[0] === 'checkpoints');
      if (checkpointsTable) {
        console.log('✅ Checkpoints table exists');
        
        // Test a simple query
        const [rows] = await dbConnection.execute('SELECT COUNT(*) as count FROM checkpoints');
        console.log('📊 Current checkpoints in database:', rows[0].count);
      } else {
        console.log('⚠️ Checkpoints table does not exist - need to run migration');
      }
      
      await dbConnection.end();
    } else {
      console.log('⚠️ Database "attendance_mon" does not exist - need to create it');
    }
    console.log('✅ Database connection test completed');
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.error('💡 Make sure XAMPP is running and MySQL service is started');
    process.exit(1);
  }
}

testDatabaseConnection();