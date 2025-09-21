import { useState, useEffect } from 'react';
import Head from 'next/head';

export default function EmployeeDashboard() {
  const [employee, setEmployee] = useState(null);
  const [currentStatus, setCurrentStatus] = useState(null);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [checkpoints, setCheckpoints] = useState([]);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState('');
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Mock employee data (in real app, this would come from authentication)
  const EMPLOYEE_DATA = {
    id: 1,
    employee_id: 'EMP001',
    name: 'John Doe',
    email: 'john.doe@company.com',
    department: 'IT Department'
  };

  useEffect(() => {
    setEmployee(EMPLOYEE_DATA);
    fetchCurrentStatus();
    fetchAttendanceHistory();
    fetchCheckpoints();
    getCurrentLocation();
  }, []);

  const fetchCurrentStatus = async () => {
    try {
      // This would be a real API call to check current attendance status
      setCurrentStatus(null); // Simulate no current attendance
    } catch (error) {
      console.error('Failed to fetch current status:', error);
    }
  };

  const fetchAttendanceHistory = async () => {
    try {
      // This would fetch recent attendance records
      setAttendanceHistory([
        {
          id: 1,
          time_in: '2025-09-21T09:00:00Z',
          time_out: '2025-09-21T17:30:00Z',
          duration: 450, // minutes
          checkpoint_name: 'Main Entrance',
          status: 'out'
        }
      ]);
    } catch (error) {
      console.error('Failed to fetch attendance history:', error);
    }
  };

  const fetchCheckpoints = async () => {
    try {
      const response = await fetch('/api/checkpoints', {
        headers: {
          'Authorization': 'Bearer fake-jwt-token'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setCheckpoints(data);
        if (data.length > 0) {
          setSelectedCheckpoint(data[0].id);
        }
      }
    } catch (error) {
      console.error('Failed to fetch checkpoints:', error);
    }
    setLoading(false);
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          setMessage('⚠️ Location access denied. You may need to enable location services.');
        }
      );
    } else {
      setMessage('⚠️ Geolocation is not supported by this browser.');
    }
  };

  const handleTimeIn = async () => {
    if (!location) {
      setMessage('❌ Location not available. Please enable location services.');
      return;
    }

    if (!selectedCheckpoint) {
      setMessage('❌ Please select a checkpoint.');
      return;
    }

    setActionLoading(true);
    setMessage('⏳ Processing time-in...');

    // Simulate API call for time-in
    try {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API delay
      
      setMessage('✅ Successfully timed-in!');
      setCurrentStatus({
        id: Date.now(),
        time_in: new Date().toISOString(),
        checkpoint_name: checkpoints.find(c => c.id == selectedCheckpoint)?.name || 'Unknown',
        status: 'in'
      });
      
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('❌ Failed to time-in. Please try again.');
    }
    
    setActionLoading(false);
  };

  const handleTimeOut = async () => {
    if (!location) {
      setMessage('❌ Location not available. Please enable location services.');
      return;
    }

    setActionLoading(true);
    setMessage('⏳ Processing time-out...');

    // Simulate API call for time-out
    try {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API delay
      
      setMessage('✅ Successfully timed-out!');
      setCurrentStatus(null);
      
      // Refresh attendance history
      setTimeout(() => {
        fetchAttendanceHistory();
        setMessage('');
      }, 1000);
    } catch (error) {
      setMessage('❌ Failed to time-out. Please try again.');
    }
    
    setActionLoading(false);
  };

  const formatTime = (timeString) => {
    return new Date(timeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (timeString) => {
    return new Date(timeString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h1>Loading...</h1>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Employee Dashboard - Attendance Tracking</title>
      </Head>
      
      <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', fontFamily: 'Arial, sans-serif' }}>
        {/* Header */}
        <header style={{ marginBottom: '30px', borderBottom: '2px solid #eee', paddingBottom: '20px' }}>
          <h1 style={{ color: '#333', margin: '0' }}>👤 Employee Dashboard</h1>
          <p style={{ color: '#666', margin: '5px 0 0 0' }}>Welcome back, {employee?.name}!</p>
        </header>

        {/* Message Display */}
        {message && (
          <div style={{ 
            padding: '15px', 
            marginBottom: '20px', 
            backgroundColor: message.includes('❌') || message.includes('⚠️') ? '#ffe6e6' : 
                             message.includes('✅') ? '#e6ffe6' : '#e6f3ff',
            border: `1px solid ${message.includes('❌') || message.includes('⚠️') ? '#ff9999' : 
                                   message.includes('✅') ? '#99ff99' : '#99ccff'}`,
            borderRadius: '8px',
            fontSize: '16px'
          }}>
            {message}
          </div>
        )}

        {/* Current Status Card */}
        <div style={{ 
          backgroundColor: currentStatus ? '#e6ffe6' : '#fff8e6', 
          padding: '25px', 
          borderRadius: '12px', 
          marginBottom: '30px',
          border: `2px solid ${currentStatus ? '#4caf50' : '#ff9800'}`,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ margin: '0 0 15px 0', color: currentStatus ? '#2e7d32' : '#f57c00' }}>
            {currentStatus ? '🟢 Currently Timed-In' : '🟡 Not Timed-In'}
          </h2>
          
          {currentStatus ? (
            <div>
              <p><strong>Time-In:</strong> {formatTime(currentStatus.time_in)} on {formatDate(currentStatus.time_in)}</p>
              <p><strong>Checkpoint:</strong> {currentStatus.checkpoint_name}</p>
              <p><strong>Duration:</strong> {Math.round((new Date() - new Date(currentStatus.time_in)) / (1000 * 60))} minutes</p>
            </div>
          ) : (
            <p>You are currently not timed-in. Select a checkpoint and click "Time-In" to start tracking your attendance.</p>
          )}
        </div>

        {/* Time-In/Time-Out Actions */}
        <div style={{ 
          backgroundColor: 'white', 
          padding: '25px', 
          borderRadius: '12px', 
          marginBottom: '30px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <h3 style={{ marginTop: '0', color: '#333' }}>Quick Actions</h3>
          
          {!currentStatus && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Select Checkpoint:
              </label>
              <select 
                value={selectedCheckpoint}
                onChange={(e) => setSelectedCheckpoint(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              >
                {checkpoints.map(checkpoint => (
                  <option key={checkpoint.id} value={checkpoint.id}>
                    {checkpoint.name} {checkpoint.active ? '✅' : '❌'}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
            {!currentStatus ? (
              <button
                onClick={handleTimeIn}
                disabled={actionLoading || !location}
                style={{
                  padding: '15px 30px',
                  backgroundColor: actionLoading || !location ? '#ccc' : '#4caf50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: actionLoading || !location ? 'not-allowed' : 'pointer',
                  fontSize: '18px',
                  fontWeight: 'bold'
                }}
              >
                {actionLoading ? '⏳ Processing...' : '🕐 Time-In'}
              </button>
            ) : (
              <button
                onClick={handleTimeOut}
                disabled={actionLoading}
                style={{
                  padding: '15px 30px',
                  backgroundColor: actionLoading ? '#ccc' : '#f44336',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  fontSize: '18px',
                  fontWeight: 'bold'
                }}
              >
                {actionLoading ? '⏳ Processing...' : '🕐 Time-Out'}
              </button>
            )}
            
            <button
              onClick={getCurrentLocation}
              style={{
                padding: '15px 30px',
                backgroundColor: location ? '#2196f3' : '#ff9800',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              {location ? '📍 Location Ready' : '📍 Get Location'}
            </button>
          </div>

          {location && (
            <p style={{ marginTop: '15px', color: '#666', fontSize: '14px' }}>
              📍 Current Location: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
            </p>
          )}
        </div>

        {/* Attendance History */}
        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '12px', 
          overflow: 'hidden', 
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)' 
        }}>
          <h2 style={{ 
            padding: '20px', 
            margin: '0', 
            backgroundColor: '#f8f9fa', 
            borderBottom: '1px solid #eee',
            color: '#333'
          }}>
            📊 Recent Attendance History
          </h2>
          
          {attendanceHistory.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
              <p>No attendance records found.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Date</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Time-In</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Time-Out</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Duration</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Location</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceHistory.map((record, index) => (
                    <tr key={record.id} style={{ backgroundColor: index % 2 === 0 ? 'white' : '#f9f9f9' }}>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        {formatDate(record.time_in)}
                      </td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        {formatTime(record.time_in)}
                      </td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        {record.time_out ? formatTime(record.time_out) : '-'}
                      </td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        {record.duration ? formatDuration(record.duration) : '-'}
                      </td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        {record.checkpoint_name}
                      </td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          backgroundColor: record.status === 'out' ? '#d4edda' : record.status === 'in' ? '#fff3cd' : '#f8d7da',
                          color: record.status === 'out' ? '#155724' : record.status === 'in' ? '#856404' : '#721c24'
                        }}>
                          {record.status === 'out' ? 'Completed' : record.status === 'in' ? 'In Progress' : 'Incomplete'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer style={{ marginTop: '40px', padding: '20px 0', borderTop: '1px solid #eee', textAlign: 'center', color: '#666' }}>
          <p>Employee Attendance Tracking - DICT Monitoring System</p>
          <p style={{ fontSize: '14px' }}>Employee ID: {employee?.employee_id} | Department: {employee?.department}</p>
        </footer>
      </div>
    </>
  );
}