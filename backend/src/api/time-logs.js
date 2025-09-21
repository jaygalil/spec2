const express = require('express');
const pool = require('../config/database');
const { validateInput, schemas, generalRateLimit, strictRateLimit } = require('../middleware/security');
const socketManager = require('../lib/socketServer');
const jwt = require('jsonwebtoken');

const router = express.Router();

// JWT verification middleware
const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Verify user exists and is active
    const [rows] = await pool.execute(
      'SELECT id, employee_id, role FROM employees WHERE id = ? AND status = "active"',
      [decoded.userId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid token or inactive user' });
    }

    req.user = {
      id: decoded.userId,
      employee_id: rows[0].employee_id,
      role: rows[0].role
    };

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Calculate distance between two coordinates (Haversine formula)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
};

// POST /api/time-logs - Create a new time log entry
router.post('/', 
  generalRateLimit,
  verifyToken,
  validateInput(schemas.createTimeLog),
  async (req, res) => {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      const { 
        checkpoint_id, 
        log_type, 
        timestamp, 
        latitude, 
        longitude, 
        is_manual = false, 
        notes 
      } = req.body;

      // Validate checkpoint exists and is active
      const [checkpoints] = await connection.execute(
        'SELECT id, name, latitude, longitude, proximity_range FROM checkpoints WHERE id = ? AND active = true',
        [checkpoint_id]
      );

      if (checkpoints.length === 0) {
        await connection.rollback();
        return res.status(400).json({ error: 'Invalid or inactive checkpoint' });
      }

      const checkpoint = checkpoints[0];
      let status = 'approved';
      let validationMessages = [];

      // Location validation for non-manual entries
      if (!is_manual && latitude && longitude) {
        const distance = calculateDistance(
          latitude, longitude,
          checkpoint.latitude, checkpoint.longitude
        );

        if (distance > checkpoint.proximity_range) {
          validationMessages.push(
            `Location is ${Math.round(distance)}m from checkpoint (max: ${checkpoint.proximity_range}m)`
          );
          status = 'pending';
        }
      } else if (!is_manual) {
        validationMessages.push('Location data required for automatic entries');
        status = 'pending';
      }

      // For manual entries, always require admin approval
      if (is_manual) {
        status = 'pending';
        validationMessages.push('Manual entry requires admin approval');
      }

      // Check for duplicate entries within a reasonable time window (5 minutes)
      const [duplicates] = await connection.execute(`
        SELECT id FROM time_logs 
        WHERE employee_id = ? 
        AND checkpoint_id = ? 
        AND log_type = ?
        AND ABS(TIMESTAMPDIFF(MINUTE, timestamp, ?)) <= 5
        AND status != 'rejected'
      `, [req.user.id, checkpoint_id, log_type, timestamp]);

      if (duplicates.length > 0) {
        await connection.rollback();
        return res.status(400).json({ 
          error: 'Duplicate entry detected',
          message: 'Similar entry exists within 5 minutes'
        });
      }

      // Insert time log entry
      const [result] = await connection.execute(`
        INSERT INTO time_logs (
          employee_id, checkpoint_id, log_type, timestamp, 
          latitude, longitude, is_manual, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        req.user.id, checkpoint_id, log_type, timestamp,
        latitude, longitude, is_manual, status, notes
      ]);

      const timeLogId = result.insertId;

      // Get employee name for notifications
      const [employee] = await connection.execute(
        'SELECT CONCAT(COALESCE(first_name, ""), " ", COALESCE(last_name, "")) as name FROM employees WHERE id = ?',
        [req.user.id]
      );

      await connection.commit();

      const responseData = {
        id: timeLogId,
        checkpoint_id,
        checkpoint_name: checkpoint.name,
        log_type,
        timestamp,
        status,
        is_manual,
        validation_messages: validationMessages,
        message: status === 'approved' ? 'Attendance logged successfully' : 'Entry submitted for approval'
      };

      // Send real-time notifications
      if (status === 'approved') {
        // Notify admins of approved attendance
        socketManager.notifyAttendanceLogged(req.user.employee_id, {
          checkpoint_id,
          checkpoint_name: checkpoint.name,
          log_type,
          timestamp,
          employee_name: employee[0]?.name || req.user.employee_id
        });
      } else {
        // Notify admins of pending manual entry
        socketManager.notifyManualEntrySubmitted({
          entry_id: timeLogId,
          employee_id: req.user.employee_id,
          employee_name: employee[0]?.name || req.user.employee_id,
          checkpoint_name: checkpoint.name,
          log_type,
          timestamp,
          reason: notes || 'Location validation failed',
          validation_issues: validationMessages
        });
      }

      res.status(201).json({
        success: true,
        data: responseData
      });

    } catch (error) {
      await connection.rollback();
      console.error('Error creating time log:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to create time log entry'
      });
    } finally {
      connection.release();
    }
  }
);

// GET /api/time-logs - Get time logs with filtering
router.get('/',
  generalRateLimit,
  verifyToken,
  async (req, res) => {
    try {
      const { 
        start_date, 
        end_date, 
        employee_id, 
        status, 
        log_type,
        limit = 50,
        offset = 0 
      } = req.query;

      let query = `
        SELECT 
          tl.id,
          tl.employee_id,
          e.employee_id as emp_id,
          CONCAT(COALESCE(e.first_name, ''), ' ', COALESCE(e.last_name, '')) as employee_name,
          tl.checkpoint_id,
          c.name as checkpoint_name,
          tl.log_type,
          tl.timestamp,
          tl.latitude,
          tl.longitude,
          tl.is_manual,
          tl.status,
          tl.notes,
          tl.created_at,
          tl.updated_at
        FROM time_logs tl
        JOIN employees e ON tl.employee_id = e.id
        JOIN checkpoints c ON tl.checkpoint_id = c.id
        WHERE 1=1
      `;

      const params = [];

      // Non-admin users can only see their own logs
      if (req.user.role !== 'admin') {
        query += ' AND tl.employee_id = ?';
        params.push(req.user.id);
      } else if (employee_id) {
        query += ' AND tl.employee_id = ?';
        params.push(employee_id);
      }

      // Date filtering
      if (start_date) {
        query += ' AND tl.timestamp >= ?';
        params.push(start_date);
      }
      if (end_date) {
        query += ' AND tl.timestamp <= ?';
        params.push(end_date);
      }

      // Status filtering
      if (status) {
        query += ' AND tl.status = ?';
        params.push(status);
      }

      // Log type filtering
      if (log_type) {
        query += ' AND tl.log_type = ?';
        params.push(log_type);
      }

      query += ' ORDER BY tl.timestamp DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [rows] = await pool.execute(query, params);

      // Get total count for pagination
      let countQuery = query.replace(/SELECT[\s\S]*FROM/, 'SELECT COUNT(*) as total FROM');
      countQuery = countQuery.replace(/ORDER BY[\s\S]*/, '');
      const [countResult] = await pool.execute(countQuery, params.slice(0, -2));
      
      res.json({
        success: true,
        data: rows,
        pagination: {
          total: countResult[0].total,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: countResult[0].total > parseInt(offset) + parseInt(limit)
        }
      });

    } catch (error) {
      console.error('Error fetching time logs:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch time logs'
      });
    }
  }
);

// PUT /api/time-logs/:id/approve - Approve/reject manual entries (admin only)
router.put('/:id/approve',
  strictRateLimit,
  verifyToken,
  validateInput(schemas.approveManualEntry),
  async (req, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const { id } = req.params;
      const { status, admin_notes } = req.body;

      // Verify entry exists and is pending
      const [entries] = await pool.execute(`
        SELECT tl.*, e.employee_id as emp_id, 
               CONCAT(COALESCE(e.first_name, ''), ' ', COALESCE(e.last_name, '')) as employee_name,
               c.name as checkpoint_name
        FROM time_logs tl 
        JOIN employees e ON tl.employee_id = e.id
        JOIN checkpoints c ON tl.checkpoint_id = c.id
        WHERE tl.id = ? AND tl.status = 'pending'
      `, [id]);

      if (entries.length === 0) {
        return res.status(404).json({ error: 'Entry not found or not pending approval' });
      }

      const entry = entries[0];

      // Update entry status
      await pool.execute(
        'UPDATE time_logs SET status = ?, notes = CONCAT(COALESCE(notes, ""), ?, ?) WHERE id = ?',
        [status, admin_notes ? '\n[Admin]: ' : '', admin_notes || '', id]
      );

      // Send real-time notification to employee
      socketManager.sendToUser(entry.employee_id, 'manual_entry_status', {
        entry_id: id,
        status,
        admin_notes,
        approved_by: req.user.employee_id,
        approved_at: new Date(),
        checkpoint_name: entry.checkpoint_name,
        log_type: entry.log_type,
        timestamp: entry.timestamp
      });

      // Notify other admins
      socketManager.broadcastToAdmins('manual_entry_processed', {
        entry_id: id,
        employee_id: entry.emp_id,
        employee_name: entry.employee_name,
        status,
        processed_by: req.user.employee_id,
        processed_at: new Date()
      });

      res.json({
        success: true,
        message: `Entry ${status} successfully`,
        data: {
          id,
          status,
          admin_notes,
          processed_by: req.user.employee_id,
          processed_at: new Date()
        }
      });

    } catch (error) {
      console.error('Error approving time log:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to process approval'
      });
    }
  }
);

// GET /api/time-logs/pending - Get pending manual entries (admin only)
router.get('/pending',
  generalRateLimit,
  verifyToken,
  async (req, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const [rows] = await pool.execute(`
        SELECT 
          tl.id,
          tl.employee_id,
          e.employee_id as emp_id,
          CONCAT(COALESCE(e.first_name, ''), ' ', COALESCE(e.last_name, '')) as employee_name,
          c.name as checkpoint_name,
          tl.log_type,
          tl.timestamp,
          tl.is_manual,
          tl.notes,
          tl.created_at
        FROM time_logs tl
        JOIN employees e ON tl.employee_id = e.id
        JOIN checkpoints c ON tl.checkpoint_id = c.id
        WHERE tl.status = 'pending'
        ORDER BY tl.created_at ASC
      `);

      res.json({
        success: true,
        data: rows
      });

    } catch (error) {
      console.error('Error fetching pending entries:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch pending entries'
      });
    }
  }
);

module.exports = router;