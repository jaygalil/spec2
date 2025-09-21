import { useState, useEffect } from 'react';
import Head from 'next/head';

export default function AdminDashboard() {
  const [checkpoints, setCheckpoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCheckpoint, setEditingCheckpoint] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    latitude: '',
    longitude: '',
    active: true
  });
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load checkpoints on component mount
  useEffect(() => {
    fetchCheckpoints();
  }, []);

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
      } else {
        setMessage('Failed to load checkpoints');
      }
    } catch (error) {
      setMessage('Error loading checkpoints: ' + error.message);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Clear any previous messages and set loading state
    setMessage('');
    setSubmitting(true);
    
    const isEditing = !!editingCheckpoint;
    setMessage(isEditing ? 'Updating checkpoint...' : 'Creating checkpoint...');
    
    try {
      const url = editingCheckpoint 
        ? `/api/checkpoints/${editingCheckpoint.id}`
        : '/api/checkpoints';
      
      const method = editingCheckpoint ? 'PUT' : 'POST';
      
      const requestData = {
        name: formData.name.trim(),
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        active: formData.active
      };
      
      console.log('Submitting:', method, url, requestData);
      
      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer fake-jwt-token'
        },
        body: JSON.stringify(requestData)
      });
      
      console.log('Response status:', response.status);

      if (response.ok) {
        const responseData = await response.json();
        console.log('Success response:', responseData);
        setMessage(editingCheckpoint ? 'Checkpoint updated successfully! ✅' : 'Checkpoint created successfully! ✅');
        setShowForm(false);
        setEditingCheckpoint(null);
        setFormData({ name: '', latitude: '', longitude: '', active: true });
        await fetchCheckpoints();
        
        // Clear success message after 3 seconds
        setTimeout(() => setMessage(''), 3000);
      } else {
        const error = await response.json();
        console.error('API Error:', error);
        setMessage('❌ Error: ' + (error.error || 'Failed to save checkpoint'));
      }
    } catch (error) {
      console.error('Network Error:', error);
      setMessage('❌ Network Error: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (checkpoint) => {
    setEditingCheckpoint(checkpoint);
    setFormData({
      name: checkpoint.name,
      latitude: checkpoint.latitude.toString(),
      longitude: checkpoint.longitude.toString(),
      active: Boolean(checkpoint.active)
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this checkpoint?')) {
      return;
    }

    try {
      const response = await fetch(`/api/checkpoints/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': 'Bearer fake-jwt-token'
        }
      });

      if (response.ok) {
        setMessage('Checkpoint deleted successfully!');
        fetchCheckpoints();
      } else {
        setMessage('Failed to delete checkpoint');
      }
    } catch (error) {
      setMessage('Error: ' + error.message);
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingCheckpoint(null);
    setFormData({ name: '', latitude: '', longitude: '', active: true });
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
        <title>Admin Dashboard - Checkpoint Management</title>
      </Head>
      
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'Arial, sans-serif' }}>
        <header style={{ marginBottom: '30px', borderBottom: '2px solid #eee', paddingBottom: '20px' }}>
          <h1 style={{ color: '#333', margin: '0' }}>📍 Admin Checkpoint Management</h1>
          <p style={{ color: '#666', margin: '5px 0 0 0' }}>Manage attendance monitoring checkpoints</p>
        </header>

        {message && (
          <div style={{ 
            padding: '10px', 
            marginBottom: '20px', 
            backgroundColor: message.includes('Error') ? '#ffe6e6' : '#e6ffe6',
            border: `1px solid ${message.includes('Error') ? '#ff9999' : '#99ff99'}`,
            borderRadius: '4px'
          }}>
            {message}
          </div>
        )}

        <div style={{ marginBottom: '20px' }}>
          <button 
            onClick={() => setShowForm(!showForm)}
            style={{
              padding: '10px 20px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            {showForm ? 'Cancel' : '+ Add New Checkpoint'}
          </button>
        </div>

        {showForm && (
          <div style={{ 
            backgroundColor: '#f9f9f9', 
            padding: '20px', 
            borderRadius: '8px', 
            marginBottom: '30px',
            border: '1px solid #ddd'
          }}>
            <h3>{editingCheckpoint ? 'Edit Checkpoint' : 'Create New Checkpoint'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Name:
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                  style={{ 
                    width: '100%', 
                    padding: '8px', 
                    border: '1px solid #ddd', 
                    borderRadius: '4px',
                    fontSize: '16px'
                  }}
                  placeholder="e.g., Main Entrance"
                />
              </div>
              
              <div style={{ display: 'flex', gap: '15px', marginBottom: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                    Latitude:
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={(e) => setFormData({...formData, latitude: e.target.value})}
                    required
                    min="-90"
                    max="90"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      border: '1px solid #ddd', 
                      borderRadius: '4px',
                      fontSize: '16px'
                    }}
                    placeholder="14.5995"
                  />
                </div>
                
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                    Longitude:
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={(e) => setFormData({...formData, longitude: e.target.value})}
                    required
                    min="-180"
                    max="180"
                    style={{ 
                      width: '100%', 
                      padding: '8px', 
                      border: '1px solid #ddd', 
                      borderRadius: '4px',
                      fontSize: '16px'
                    }}
                    placeholder="120.9842"
                  />
                </div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData({...formData, active: e.target.checked})}
                  />
                  <span style={{ fontWeight: 'bold' }}>Active</span>
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: submitting ? '#6c757d' : '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    fontSize: '16px',
                    opacity: submitting ? 0.7 : 1
                  }}
                >
                  {submitting 
                    ? (editingCheckpoint ? '⏳ Updating...' : '⏳ Creating...')
                    : (editingCheckpoint ? 'Update Checkpoint' : 'Create Checkpoint')
                  }
                </button>
                
                <button 
                  type="button"
                  onClick={resetForm}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '16px'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          <h2 style={{ padding: '20px', margin: '0', backgroundColor: '#f8f9fa', borderBottom: '1px solid #eee' }}>
            Checkpoints ({checkpoints.length})
          </h2>
          
          {checkpoints.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
              <p>No checkpoints found. Create your first checkpoint above!</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>ID</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Name</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Latitude</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Longitude</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Status</th>
                    <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #eee' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {checkpoints.map((checkpoint, index) => (
                    <tr key={checkpoint.id} style={{ backgroundColor: index % 2 === 0 ? 'white' : '#f9f9f9' }}>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>{checkpoint.id}</td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee', fontWeight: 'bold' }}>{checkpoint.name}</td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>{parseFloat(checkpoint.latitude).toFixed(6)}</td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>{parseFloat(checkpoint.longitude).toFixed(6)}</td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          backgroundColor: checkpoint.active ? '#d4edda' : '#f8d7da',
                          color: checkpoint.active ? '#155724' : '#721c24'
                        }}>
                          {checkpoint.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '15px', borderBottom: '1px solid #eee' }}>
                        <button
                          onClick={() => handleEdit(checkpoint)}
                          style={{
                            padding: '5px 10px',
                            backgroundColor: '#ffc107',
                            color: '#212529',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: 'pointer',
                            marginRight: '5px',
                            fontSize: '12px'
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(checkpoint.id)}
                          style={{
                            padding: '5px 10px',
                            backgroundColor: '#dc3545',
                            color: 'white',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer style={{ marginTop: '40px', padding: '20px 0', borderTop: '1px solid #eee', textAlign: 'center', color: '#666' }}>
          <p>Admin Checkpoint Management System - DICT Attendance Monitoring</p>
        </footer>
      </div>
    </>
  );
}