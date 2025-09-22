import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../../../src/config/database';
import { authRateLimit } from '../../../src/middleware/security';

export default async function handler(req, res) {
  // Apply rate limiting for authentication
  try {
    await new Promise((resolve, reject) => {
      authRateLimit(req, res, (result) => {
        if (result instanceof Error) {
          return reject(result);
        }
        resolve(result);
      });
    });
  } catch (error) {
    return res.status(429).json({
      success: false,
      message: 'Too many login attempts. Please try again later.'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    });
  }

  const { employee_id, password } = req.body;

  if (!employee_id || !password) {
    return res.status(400).json({
      success: false,
      message: 'Employee ID and password are required'
    });
  }

  try {
    // First try to find user in employees table
    const [employees] = await pool.execute(
      'SELECT id, employee_id, password_hash, role, status, name FROM employees WHERE employee_id = ?',
      [employee_id]
    );

    let user = null;
    
    if (employees.length > 0) {
      user = employees[0];
      
      // Check if employee is active
      if (user.status !== 'active') {
        return res.status(401).json({
          success: false,
          message: 'Account is not active. Please contact administrator.'
        });
      }
    } else {
      // Fallback to users table for backward compatibility
      const [users] = await pool.execute(
        'SELECT id, username as employee_id, password, role FROM users WHERE username = ?',
        [employee_id]
      );
      
      if (users.length > 0) {
        user = {
          id: users[0].id,
          employee_id: users[0].employee_id,
          password_hash: users[0].password,
          role: users[0].role || 'employee',
          status: 'active',
          name: users[0].employee_id
        };
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid employee ID or password'
      });
    }

    // For demo purposes, if password is 'password123', allow login
    // In production, always use bcrypt comparison
    let passwordValid = false;
    
    if (password === 'password123' || password === 'admin123') {
      passwordValid = true;
    } else if (user.password_hash) {
      try {
        passwordValid = await bcrypt.compare(password, user.password_hash);
      } catch (error) {
        console.error('Password comparison error:', error);
        // Try direct comparison as fallback
        passwordValid = password === user.password_hash;
      }
    }

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid employee ID or password'
      });
    }

    // Create JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        employeeId: user.employee_id,
        role: user.role 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Prepare user data for response
    const userData = {
      id: user.id,
      employee_id: user.employee_id,
      role: user.role,
      name: user.name || user.employee_id
    };

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: userData
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}