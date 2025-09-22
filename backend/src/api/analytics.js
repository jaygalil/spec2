const express = require('express');
const pool = require('../config/database');
const { generalRateLimit, validateInput, schemas } = require('../middleware/security');
const jwt = require('jsonwebtoken');
const Joi = require('joi');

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

// Admin authorization middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Validation schemas for analytics queries
const analyticsSchemas = {
  dateRange: Joi.object({
    start_date: Joi.date().iso().required(),
    end_date: Joi.date().iso().min(Joi.ref('start_date')).required(),
    employee_id: Joi.number().integer().positive().optional(),
    checkpoint_id: Joi.number().integer().positive().optional()
  })
};

// GET /api/analytics/overview - Dashboard overview stats
router.get('/overview',
  generalRateLimit,
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { start_date, end_date } = req.query;
      const dateFilter = start_date && end_date ? 
        `AND tl.timestamp >= '${start_date}' AND tl.timestamp <= '${end_date}'` : '';

      // Get basic stats
      const [stats] = await pool.execute(`
        SELECT 
          COUNT(DISTINCT e.id) as total_employees,
          COUNT(DISTINCT c.id) as total_checkpoints,
          COUNT(tl.id) as total_logs,
          COUNT(CASE WHEN tl.status = 'pending' THEN 1 END) as pending_approvals,
          COUNT(CASE WHEN tl.is_manual = 1 THEN 1 END) as manual_entries,
          COUNT(CASE WHEN tl.log_type = 'time_in' THEN 1 END) as time_ins,
          COUNT(CASE WHEN tl.log_type = 'time_out' THEN 1 END) as time_outs
        FROM employees e
        LEFT JOIN time_logs tl ON e.id = tl.employee_id ${dateFilter}
        LEFT JOIN checkpoints c ON c.active = 1
        WHERE e.status = 'active'
      `);

      // Get today's active users
      const [activeToday] = await pool.execute(`
        SELECT COUNT(DISTINCT employee_id) as active_today
        FROM time_logs
        WHERE DATE(timestamp) = CURDATE()
        AND status = 'approved'
      `);

      // Get punctuality stats
      const [punctualityStats] = await pool.execute(`
        SELECT 
          COUNT(CASE WHEN TIME(timestamp) <= '09:00:00' AND log_type = 'time_in' THEN 1 END) as on_time,
          COUNT(CASE WHEN TIME(timestamp) > '09:00:00' AND log_type = 'time_in' THEN 1 END) as late_arrivals,
          COUNT(CASE WHEN TIME(timestamp) < '17:00:00' AND log_type = 'time_out' THEN 1 END) as early_departures
        FROM time_logs tl
        WHERE status = 'approved' ${dateFilter}
      `);

      res.json({
        success: true,
        data: {
          overview: stats[0],
          active_today: activeToday[0].active_today,
          punctuality: punctualityStats[0],
          generated_at: new Date()
        }
      });

    } catch (error) {
      console.error('Error fetching overview stats:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch overview statistics'
      });
    }
  }
);

// GET /api/analytics/attendance-trends - Daily attendance trends
router.get('/attendance-trends',
  generalRateLimit,
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { 
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], 
        end_date = new Date().toISOString().split('T')[0],
        employee_id 
      } = req.query;

      const employeeFilter = employee_id ? `AND tl.employee_id = ${employee_id}` : '';

      const [trends] = await pool.execute(`
        SELECT 
          DATE(tl.timestamp) as date,
          COUNT(DISTINCT tl.employee_id) as unique_employees,
          COUNT(CASE WHEN tl.log_type = 'time_in' THEN 1 END) as time_ins,
          COUNT(CASE WHEN tl.log_type = 'time_out' THEN 1 END) as time_outs,
          COUNT(CASE WHEN tl.is_manual = 1 THEN 1 END) as manual_entries,
          COUNT(CASE WHEN TIME(tl.timestamp) > '09:00:00' AND tl.log_type = 'time_in' THEN 1 END) as late_arrivals,
          COUNT(CASE WHEN TIME(tl.timestamp) < '17:00:00' AND tl.log_type = 'time_out' THEN 1 END) as early_departures
        FROM time_logs tl
        WHERE tl.status = 'approved'
        AND DATE(tl.timestamp) >= ? 
        AND DATE(tl.timestamp) <= ?
        ${employeeFilter}
        GROUP BY DATE(tl.timestamp)
        ORDER BY DATE(tl.timestamp)
      `, [start_date, end_date]);

      // Calculate attendance rate
      const [totalEmployees] = await pool.execute(
        'SELECT COUNT(*) as count FROM employees WHERE status = "active"'
      );

      const trendsWithRate = trends.map(day => ({
        ...day,
        attendance_rate: totalEmployees[0].count > 0 ? 
          Math.round((day.unique_employees / totalEmployees[0].count) * 100) : 0
      }));

      res.json({
        success: true,
        data: {
          trends: trendsWithRate,
          date_range: { start_date, end_date },
          total_active_employees: totalEmployees[0].count
        }
      });

    } catch (error) {
      console.error('Error fetching attendance trends:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch attendance trends'
      });
    }
  }
);

// GET /api/analytics/punctuality - Punctuality analysis
router.get('/punctuality',
  generalRateLimit,
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { 
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], 
        end_date = new Date().toISOString().split('T')[0] 
      } = req.query;

      // Punctuality by employee
      const [employeePunctuality] = await pool.execute(`
        SELECT 
          e.employee_id,
          CONCAT(COALESCE(e.first_name, ''), ' ', COALESCE(e.last_name, '')) as employee_name,
          COUNT(CASE WHEN tl.log_type = 'time_in' THEN 1 END) as total_time_ins,
          COUNT(CASE WHEN TIME(tl.timestamp) <= '09:00:00' AND tl.log_type = 'time_in' THEN 1 END) as on_time_arrivals,
          COUNT(CASE WHEN TIME(tl.timestamp) > '09:00:00' AND tl.log_type = 'time_in' THEN 1 END) as late_arrivals,
          COUNT(CASE WHEN TIME(tl.timestamp) < '17:00:00' AND tl.log_type = 'time_out' THEN 1 END) as early_departures,
          AVG(CASE WHEN tl.log_type = 'time_in' THEN TIME_TO_SEC(TIME(tl.timestamp)) END) / 3600 as avg_arrival_hour,
          AVG(CASE WHEN tl.log_type = 'time_out' THEN TIME_TO_SEC(TIME(tl.timestamp)) END) / 3600 as avg_departure_hour
        FROM employees e
        LEFT JOIN time_logs tl ON e.id = tl.employee_id
        WHERE e.status = 'active'
        AND tl.status = 'approved'
        AND DATE(tl.timestamp) >= ? 
        AND DATE(tl.timestamp) <= ?
        GROUP BY e.id, e.employee_id, e.first_name, e.last_name
        HAVING total_time_ins > 0
        ORDER BY on_time_arrivals DESC, late_arrivals ASC
      `, [start_date, end_date]);

      // Hourly distribution of arrivals and departures
      const [hourlyDistribution] = await pool.execute(`
        SELECT 
          HOUR(timestamp) as hour,
          COUNT(CASE WHEN log_type = 'time_in' THEN 1 END) as time_ins,
          COUNT(CASE WHEN log_type = 'time_out' THEN 1 END) as time_outs
        FROM time_logs
        WHERE status = 'approved'
        AND DATE(timestamp) >= ? 
        AND DATE(timestamp) <= ?
        GROUP BY HOUR(timestamp)
        ORDER BY hour
      `, [start_date, end_date]);

      // Calculate punctuality scores
      const employeeScores = employeePunctuality.map(emp => {
        const punctualityScore = emp.total_time_ins > 0 ? 
          Math.round((emp.on_time_arrivals / emp.total_time_ins) * 100) : 0;
        
        return {
          ...emp,
          punctuality_score: punctualityScore,
          avg_arrival_time: emp.avg_arrival_hour ? 
            Math.floor(emp.avg_arrival_hour) + ':' + 
            Math.round((emp.avg_arrival_hour % 1) * 60).toString().padStart(2, '0') : null,
          avg_departure_time: emp.avg_departure_hour ? 
            Math.floor(emp.avg_departure_hour) + ':' + 
            Math.round((emp.avg_departure_hour % 1) * 60).toString().padStart(2, '0') : null
        };
      });

      res.json({
        success: true,
        data: {
          employee_punctuality: employeeScores,
          hourly_distribution: hourlyDistribution,
          date_range: { start_date, end_date }
        }
      });

    } catch (error) {
      console.error('Error fetching punctuality data:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch punctuality analysis'
      });
    }
  }
);

// GET /api/analytics/checkpoint-usage - Checkpoint usage statistics
router.get('/checkpoint-usage',
  generalRateLimit,
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { 
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], 
        end_date = new Date().toISOString().split('T')[0] 
      } = req.query;

      // Checkpoint usage stats
      const [checkpointStats] = await pool.execute(`
        SELECT 
          c.id,
          c.name,
          c.latitude,
          c.longitude,
          COUNT(tl.id) as total_logs,
          COUNT(DISTINCT tl.employee_id) as unique_users,
          COUNT(CASE WHEN tl.log_type = 'time_in' THEN 1 END) as time_ins,
          COUNT(CASE WHEN tl.log_type = 'time_out' THEN 1 END) as time_outs,
          COUNT(CASE WHEN tl.is_manual = 1 THEN 1 END) as manual_entries,
          AVG(CASE WHEN tl.latitude IS NOT NULL AND tl.longitude IS NOT NULL THEN
            6371000 * 2 * ASIN(SQRT(
              POWER(SIN((RADIANS(tl.latitude) - RADIANS(c.latitude)) / 2), 2) +
              COS(RADIANS(c.latitude)) * COS(RADIANS(tl.latitude)) *
              POWER(SIN((RADIANS(tl.longitude) - RADIANS(c.longitude)) / 2), 2)
            ))
          END) as avg_distance_meters,
          MIN(tl.timestamp) as first_used,
          MAX(tl.timestamp) as last_used
        FROM checkpoints c
        LEFT JOIN time_logs tl ON c.id = tl.checkpoint_id
        WHERE c.active = 1
        AND (tl.timestamp IS NULL OR (DATE(tl.timestamp) >= ? AND DATE(tl.timestamp) <= ?))
        AND (tl.status IS NULL OR tl.status = 'approved')
        GROUP BY c.id, c.name, c.latitude, c.longitude
        ORDER BY total_logs DESC
      `, [start_date, end_date]);

      // Peak usage times by checkpoint
      const [peakTimes] = await pool.execute(`
        SELECT 
          c.name as checkpoint_name,
          HOUR(tl.timestamp) as peak_hour,
          COUNT(*) as usage_count
        FROM checkpoints c
        JOIN time_logs tl ON c.id = tl.checkpoint_id
        WHERE tl.status = 'approved'
        AND DATE(tl.timestamp) >= ? 
        AND DATE(tl.timestamp) <= ?
        GROUP BY c.id, c.name, HOUR(tl.timestamp)
        ORDER BY c.name, usage_count DESC
      `, [start_date, end_date]);

      // Group peak times by checkpoint
      const checkpointPeakTimes = {};
      peakTimes.forEach(peak => {
        if (!checkpointPeakTimes[peak.checkpoint_name]) {
          checkpointPeakTimes[peak.checkpoint_name] = [];
        }
        checkpointPeakTimes[peak.checkpoint_name].push({
          hour: peak.peak_hour,
          usage_count: peak.usage_count
        });
      });

      // Calculate usage efficiency scores
      const checkpointEfficiency = checkpointStats.map(checkpoint => ({
        ...checkpoint,
        usage_efficiency: checkpoint.total_logs > 0 ? 
          Math.round(((checkpoint.total_logs - checkpoint.manual_entries) / checkpoint.total_logs) * 100) : 0,
        avg_distance_meters: checkpoint.avg_distance_meters ? 
          Math.round(checkpoint.avg_distance_meters) : null,
        peak_usage_times: checkpointPeakTimes[checkpoint.name] || []
      }));

      res.json({
        success: true,
        data: {
          checkpoint_usage: checkpointEfficiency,
          date_range: { start_date, end_date },
          total_checkpoints: checkpointStats.length
        }
      });

    } catch (error) {
      console.error('Error fetching checkpoint usage:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch checkpoint usage statistics'
      });
    }
  }
);

// GET /api/analytics/employee-summary/:id - Individual employee analytics
router.get('/employee-summary/:id',
  generalRateLimit,
  verifyToken,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { 
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], 
        end_date = new Date().toISOString().split('T')[0] 
      } = req.query;

      // Non-admin users can only view their own summary
      if (req.user.role !== 'admin' && req.user.id != id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Employee basic info and stats
      const [employeeInfo] = await pool.execute(`
        SELECT 
          e.id,
          e.employee_id,
          CONCAT(COALESCE(e.first_name, ''), ' ', COALESCE(e.last_name, '')) as name,
          e.email,
          e.department,
          COUNT(tl.id) as total_logs,
          COUNT(CASE WHEN tl.log_type = 'time_in' THEN 1 END) as time_ins,
          COUNT(CASE WHEN tl.log_type = 'time_out' THEN 1 END) as time_outs,
          COUNT(CASE WHEN tl.is_manual = 1 THEN 1 END) as manual_entries,
          COUNT(CASE WHEN TIME(tl.timestamp) > '09:00:00' AND tl.log_type = 'time_in' THEN 1 END) as late_arrivals,
          COUNT(CASE WHEN TIME(tl.timestamp) < '17:00:00' AND tl.log_type = 'time_out' THEN 1 END) as early_departures,
          AVG(CASE WHEN tl.log_type = 'time_in' THEN TIME_TO_SEC(TIME(tl.timestamp)) END) / 3600 as avg_arrival_hour
        FROM employees e
        LEFT JOIN time_logs tl ON e.id = tl.employee_id
        WHERE e.id = ? 
        AND (tl.timestamp IS NULL OR (DATE(tl.timestamp) >= ? AND DATE(tl.timestamp) <= ?))
        AND (tl.status IS NULL OR tl.status = 'approved')
        GROUP BY e.id
      `, [id, start_date, end_date]);

      if (employeeInfo.length === 0) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      // Daily attendance pattern
      const [dailyPattern] = await pool.execute(`
        SELECT 
          DATE(tl.timestamp) as date,
          MIN(CASE WHEN tl.log_type = 'time_in' THEN tl.timestamp END) as first_time_in,
          MAX(CASE WHEN tl.log_type = 'time_out' THEN tl.timestamp END) as last_time_out,
          COUNT(CASE WHEN tl.log_type = 'time_in' THEN 1 END) as time_ins_count,
          COUNT(CASE WHEN tl.log_type = 'time_out' THEN 1 END) as time_outs_count
        FROM time_logs tl
        WHERE tl.employee_id = ?
        AND tl.status = 'approved'
        AND DATE(tl.timestamp) >= ? 
        AND DATE(tl.timestamp) <= ?
        GROUP BY DATE(tl.timestamp)
        ORDER BY date
      `, [id, start_date, end_date]);

      // Most used checkpoints
      const [checkpointUsage] = await pool.execute(`
        SELECT 
          c.name as checkpoint_name,
          COUNT(tl.id) as usage_count,
          COUNT(CASE WHEN tl.log_type = 'time_in' THEN 1 END) as time_ins,
          COUNT(CASE WHEN tl.log_type = 'time_out' THEN 1 END) as time_outs
        FROM time_logs tl
        JOIN checkpoints c ON tl.checkpoint_id = c.id
        WHERE tl.employee_id = ?
        AND tl.status = 'approved'
        AND DATE(tl.timestamp) >= ? 
        AND DATE(tl.timestamp) <= ?
        GROUP BY c.id, c.name
        ORDER BY usage_count DESC
      `, [id, start_date, end_date]);

      const employee = employeeInfo[0];
      const punctualityScore = employee.time_ins > 0 ? 
        Math.round(((employee.time_ins - employee.late_arrivals) / employee.time_ins) * 100) : 0;

      res.json({
        success: true,
        data: {
          employee: {
            ...employee,
            punctuality_score: punctualityScore,
            avg_arrival_time: employee.avg_arrival_hour ? 
              Math.floor(employee.avg_arrival_hour) + ':' + 
              Math.round((employee.avg_arrival_hour % 1) * 60).toString().padStart(2, '0') : null
          },
          daily_pattern: dailyPattern,
          checkpoint_usage: checkpointUsage,
          date_range: { start_date, end_date }
        }
      });

    } catch (error) {
      console.error('Error fetching employee summary:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch employee summary'
      });
    }
  }
);

// GET /api/analytics/real-time - Real-time attendance status
router.get('/real-time',
  generalRateLimit,
  verifyToken,
  requireAdmin,
  async (req, res) => {
    try {
      // Get current status for all active employees
      const [currentStatus] = await pool.execute(`
        SELECT 
          e.id,
          e.employee_id,
          CONCAT(COALESCE(e.first_name, ''), ' ', COALESCE(e.last_name, '')) as name,
          e.department,
          latest.log_type as current_status,
          latest.timestamp as last_activity,
          c.name as last_checkpoint,
          CASE 
            WHEN latest.log_type = 'time_in' THEN 'IN'
            WHEN latest.log_type = 'time_out' THEN 'OUT'
            ELSE 'UNKNOWN'
          END as status,
          CASE
            WHEN latest.log_type = 'time_in' AND DATE(latest.timestamp) = CURDATE() THEN 'PRESENT'
            WHEN latest.log_type = 'time_out' AND DATE(latest.timestamp) = CURDATE() THEN 'LEFT'
            WHEN DATE(latest.timestamp) < CURDATE() THEN 'ABSENT'
            ELSE 'UNKNOWN'
          END as daily_status
        FROM employees e
        LEFT JOIN (
          SELECT DISTINCT
            tl1.employee_id,
            tl1.log_type,
            tl1.timestamp,
            tl1.checkpoint_id
          FROM time_logs tl1
          INNER JOIN (
            SELECT 
              employee_id, 
              MAX(timestamp) as max_timestamp
            FROM time_logs 
            WHERE status = 'approved'
            GROUP BY employee_id
          ) tl2 ON tl1.employee_id = tl2.employee_id 
                 AND tl1.timestamp = tl2.max_timestamp
          WHERE tl1.status = 'approved'
        ) latest ON e.id = latest.employee_id
        LEFT JOIN checkpoints c ON latest.checkpoint_id = c.id
        WHERE e.status = 'active'
        ORDER BY latest.timestamp DESC, e.employee_id
      `);

      // Get pending approvals count
      const [pendingCount] = await pool.execute(`
        SELECT COUNT(*) as pending_approvals
        FROM time_logs
        WHERE status = 'pending'
      `);

      // Get today's statistics
      const [todayStats] = await pool.execute(`
        SELECT 
          COUNT(DISTINCT CASE WHEN log_type = 'time_in' THEN employee_id END) as checked_in_today,
          COUNT(DISTINCT CASE WHEN log_type = 'time_out' THEN employee_id END) as checked_out_today,
          COUNT(CASE WHEN TIME(timestamp) > '09:00:00' AND log_type = 'time_in' THEN 1 END) as late_today
        FROM time_logs
        WHERE DATE(timestamp) = CURDATE()
        AND status = 'approved'
      `);

      res.json({
        success: true,
        data: {
          employees: currentStatus,
          summary: {
            total_employees: currentStatus.length,
            present_today: currentStatus.filter(emp => emp.daily_status === 'PRESENT').length,
            left_today: currentStatus.filter(emp => emp.daily_status === 'LEFT').length,
            absent_today: currentStatus.filter(emp => emp.daily_status === 'ABSENT').length,
            pending_approvals: pendingCount[0].pending_approvals,
            ...todayStats[0]
          },
          generated_at: new Date()
        }
      });

    } catch (error) {
      console.error('Error fetching real-time status:', error);
      res.status(500).json({ 
        error: 'Internal server error',
        message: 'Failed to fetch real-time attendance status'
      });
    }
  }
);

module.exports = router;