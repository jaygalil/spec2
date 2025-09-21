const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

class SocketManager {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map(); // userId -> socketId
    this.adminRooms = new Set(); // Track admin sockets
  }

  initialize(server) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
      }
    });

    this.io.use(this.authenticateSocket.bind(this));
    this.io.on('connection', this.handleConnection.bind(this));

    console.log('Socket.io server initialized');
    return this.io;
  }

  async authenticateSocket(socket, next) {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      
      // Verify user exists and is active
      const [rows] = await pool.execute(
        'SELECT id, employee_id, role FROM employees WHERE id = ? AND status = "active"',
        [decoded.userId]
      );

      if (rows.length === 0) {
        return next(new Error('Authentication error: Invalid user'));
      }

      socket.user = {
        id: decoded.userId,
        employee_id: rows[0].employee_id,
        role: rows[0].role
      };

      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  }

  handleConnection(socket) {
    const userId = socket.user.id;
    const userRole = socket.user.role;

    console.log(`User ${socket.user.employee_id} (${userRole}) connected: ${socket.id}`);

    // Track connected user
    this.connectedUsers.set(userId, socket.id);

    // Join role-based rooms
    socket.join(userRole);
    if (userRole === 'admin') {
      this.adminRooms.add(socket.id);
      socket.join('admin');
    }
    socket.join(`user_${userId}`);

    // Handle real-time events
    this.setupEventHandlers(socket);

    socket.on('disconnect', () => {
      console.log(`User ${socket.user.employee_id} disconnected: ${socket.id}`);
      this.connectedUsers.delete(userId);
      this.adminRooms.delete(socket.id);
    });
  }

  setupEventHandlers(socket) {
    // Handle attendance log events
    socket.on('attendance_logged', (data) => {
      this.handleAttendanceLogged(socket, data);
    });

    // Handle manual entry submissions
    socket.on('manual_entry_submitted', (data) => {
      this.handleManualEntrySubmitted(socket, data);
    });

    // Admin-only: Handle manual entry approvals
    socket.on('manual_entry_approved', (data) => {
      if (socket.user.role === 'admin') {
        this.handleManualEntryApproved(socket, data);
      }
    });

    // Request live attendance status
    socket.on('request_live_status', () => {
      this.sendLiveAttendanceStatus(socket);
    });
  }

  // Real-time event handlers
  handleAttendanceLogged(socket, data) {
    // Broadcast to all admins
    socket.to('admin').emit('attendance_update', {
      type: 'attendance_logged',
      employee_id: socket.user.employee_id,
      timestamp: data.timestamp,
      checkpoint_id: data.checkpoint_id,
      log_type: data.log_type,
      location: data.location
    });

    // Send confirmation to user
    socket.emit('attendance_confirmed', {
      success: true,
      timestamp: data.timestamp,
      message: 'Attendance logged successfully'
    });
  }

  handleManualEntrySubmitted(socket, data) {
    // Notify all admins of pending manual entry
    socket.to('admin').emit('manual_entry_pending', {
      type: 'manual_entry_submitted',
      employee_id: socket.user.employee_id,
      employee_name: data.employee_name,
      entry_id: data.entry_id,
      timestamp: data.timestamp,
      reason: data.reason,
      submitted_at: new Date()
    });

    // Send confirmation to employee
    socket.emit('manual_entry_confirmed', {
      success: true,
      entry_id: data.entry_id,
      message: 'Manual entry submitted for approval'
    });
  }

  // Public methods for external use
  notifyAttendanceLogged(employeeId, logData) {
    if (this.io) {
      this.io.to('admin').emit('attendance_update', {
        type: 'attendance_logged',
        employee_id: employeeId,
        ...logData,
        timestamp: new Date()
      });
    }
  }

  notifyManualEntrySubmitted(entryData) {
    if (this.io) {
      this.io.to('admin').emit('manual_entry_pending', {
        type: 'manual_entry_submitted',
        ...entryData,
        submitted_at: new Date()
      });
    }
  }

  broadcastToAdmins(event, data) {
    if (this.io) {
      this.io.to('admin').emit(event, data);
    }
  }

  sendToUser(userId, event, data) {
    if (this.io) {
      this.io.to(`user_${userId}`).emit(event, data);
    }
  }
}

// Export singleton instance
const socketManager = new SocketManager();
module.exports = socketManager;