import { useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';

const useSocket = (token, userId, userRole) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [liveAttendance, setLiveAttendance] = useState([]);
  const [pendingEntries, setPendingEntries] = useState([]);
  const [connectionError, setConnectionError] = useState(null);
  const socketRef = useRef(null);

  // Add notification to list
  const addNotification = useCallback((notification) => {
    const id = Date.now() + Math.random();
    const newNotification = {
      id,
      timestamp: new Date(),
      ...notification
    };
    
    setNotifications(prev => [newNotification, ...prev.slice(0, 49)]); // Keep last 50
    
    // Auto-remove after 10 seconds unless it's an important one
    if (!notification.persistent) {
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }, 10000);
    }
    
    return id;
  }, []);

  // Remove notification
  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  // Clear all notifications
  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Request live attendance status
  const requestLiveStatus = useCallback(() => {
    if (socketRef.current && connected) {
      socketRef.current.emit('request_live_status');
    }
  }, [connected]);

  // Submit manual entry (for employees)
  const submitManualEntry = useCallback((entryData) => {
    if (socketRef.current && connected) {
      socketRef.current.emit('manual_entry_submitted', entryData);
    }
  }, [connected]);

  // Approve/reject manual entry (for admins)
  const processManualEntry = useCallback((entryId, status, adminNotes = '') => {
    if (socketRef.current && connected && userRole === 'admin') {
      socketRef.current.emit('manual_entry_approved', {
        entry_id: entryId,
        employee_id: userId,
        status,
        admin_notes: adminNotes
      });
    }
  }, [connected, userRole, userId]);

  // Log attendance
  const logAttendance = useCallback((attendanceData) => {
    if (socketRef.current && connected) {
      socketRef.current.emit('attendance_logged', attendanceData);
    }
  }, [connected]);

  useEffect(() => {
    if (!token) return;

    // Create socket connection
    const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || window.location.origin, {
      auth: {
        token: token
      },
      transports: ['websocket', 'polling'],
      timeout: 10000,
      retries: 3
    });

    socketRef.current = socketInstance;

    // Connection events
    socketInstance.on('connect', () => {
      console.log('Socket connected:', socketInstance.id);
      setConnected(true);
      setConnectionError(null);
      setSocket(socketInstance);
      
      // Request initial live status for admins
      if (userRole === 'admin') {
        setTimeout(() => {
          socketInstance.emit('request_live_status');
        }, 1000);
      }
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setConnected(false);
      setSocket(null);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnectionError(error.message);
      setConnected(false);
    });

    // Attendance events
    socketInstance.on('attendance_update', (data) => {
      console.log('Attendance update received:', data);
      
      addNotification({
        type: 'attendance',
        title: 'New Attendance Log',
        message: `${data.employee_name || data.employee_id} logged ${data.log_type} at ${data.checkpoint_name}`,
        data: data,
        color: 'blue'
      });

      // Update live attendance data
      setLiveAttendance(prev => {
        const updated = prev.filter(emp => emp.employee_id !== data.employee_id);
        return [{
          employee_id: data.employee_id,
          employee_name: data.employee_name,
          last_activity: data.timestamp,
          status: data.log_type === 'time_in' ? 'IN' : 'OUT',
          checkpoint_name: data.checkpoint_name,
          daily_status: data.log_type === 'time_in' ? 'PRESENT' : 'LEFT'
        }, ...updated];
      });
    });

    socketInstance.on('attendance_confirmed', (data) => {
      console.log('Attendance confirmed:', data);
      
      addNotification({
        type: 'success',
        title: 'Attendance Confirmed',
        message: data.message,
        color: 'green'
      });
    });

    // Manual entry events
    socketInstance.on('manual_entry_pending', (data) => {
      console.log('Manual entry pending:', data);
      
      if (userRole === 'admin') {
        addNotification({
          type: 'manual_entry',
          title: 'Manual Entry Pending',
          message: `${data.employee_name} submitted a manual ${data.log_type} entry`,
          data: data,
          color: 'yellow',
          persistent: true
        });

        // Add to pending entries
        setPendingEntries(prev => {
          const exists = prev.some(entry => entry.entry_id === data.entry_id);
          if (!exists) {
            return [data, ...prev];
          }
          return prev;
        });
      }
    });

    socketInstance.on('manual_entry_confirmed', (data) => {
      console.log('Manual entry confirmed:', data);
      
      addNotification({
        type: 'info',
        title: 'Manual Entry Submitted',
        message: data.message,
        color: 'blue'
      });
    });

    socketInstance.on('manual_entry_status', (data) => {
      console.log('Manual entry status update:', data);
      
      const statusColor = data.status === 'approved' ? 'green' : 'red';
      const statusText = data.status === 'approved' ? 'Approved' : 'Rejected';
      
      addNotification({
        type: 'manual_entry_status',
        title: `Manual Entry ${statusText}`,
        message: `Your manual entry for ${data.checkpoint_name} has been ${data.status}`,
        data: data,
        color: statusColor
      });
    });

    socketInstance.on('manual_entry_processed', (data) => {
      console.log('Manual entry processed:', data);
      
      if (userRole === 'admin') {
        // Remove from pending entries
        setPendingEntries(prev => prev.filter(entry => entry.entry_id !== data.entry_id));
        
        const statusColor = data.status === 'approved' ? 'green' : 'red';
        addNotification({
          type: 'info',
          title: 'Entry Processed',
          message: `Manual entry for ${data.employee_name} has been ${data.status}`,
          color: statusColor
        });
      }
    });

    // Alert events
    socketInstance.on('late_arrival_alert', (data) => {
      console.log('Late arrival alert:', data);
      
      if (userRole === 'admin') {
        addNotification({
          type: 'alert',
          title: 'Late Arrival Alert',
          message: `${data.employee_name} arrived late at ${data.checkpoint_name}`,
          data: data,
          color: 'orange',
          persistent: true
        });
      }
    });

    socketInstance.on('early_departure_alert', (data) => {
      console.log('Early departure alert:', data);
      
      if (userRole === 'admin') {
        addNotification({
          type: 'alert',
          title: 'Early Departure Alert',
          message: `${data.employee_name} left early from ${data.checkpoint_name}`,
          data: data,
          color: 'orange',
          persistent: true
        });
      }
    });

    // Live status response
    socketInstance.on('live_attendance_status', (data) => {
      console.log('Live attendance status received:', data);
      setLiveAttendance(data.employees || []);
    });

    // Error handling
    socketInstance.on('error', (error) => {
      console.error('Socket error:', error);
      addNotification({
        type: 'error',
        title: 'Connection Error',
        message: error.message || 'Something went wrong',
        color: 'red'
      });
    });

    return () => {
      console.log('Cleaning up socket connection');
      socketInstance.disconnect();
      socketRef.current = null;
    };
  }, [token, userId, userRole, addNotification]);

  // Connection status indicator
  const connectionStatus = {
    connected,
    error: connectionError,
    color: connected ? 'green' : connectionError ? 'red' : 'yellow',
    text: connected ? 'Connected' : connectionError ? 'Error' : 'Connecting...'
  };

  return {
    socket,
    connected,
    connectionStatus,
    notifications,
    liveAttendance,
    pendingEntries,
    addNotification,
    removeNotification,
    clearNotifications,
    requestLiveStatus,
    submitManualEntry,
    processManualEntry,
    logAttendance
  };
};

export default useSocket;