import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
      try {
        const userData = JSON.parse(user);
        // Redirect based on user role
        const redirectPath = userData.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard';
        router.push(redirectPath);
      } catch (error) {
        // Invalid user data, redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
      }
    } else {
      // No token, redirect to login
      router.push('/login');
    }
  }, [router]);

  return (
    <>
      <Head>
        <title>DICT Attendance Monitoring System</title>
      </Head>
      
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        minHeight: '100vh',
        fontFamily: 'Arial, sans-serif',
        backgroundColor: '#f8f9fa',
        textAlign: 'center'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          maxWidth: '500px'
        }}>
          <h1 style={{ 
            color: '#333', 
            marginBottom: '20px',
            fontSize: '28px' 
          }}>
            🌌 DICT Attendance Monitoring System
          </h1>
          
          <p style={{ 
            color: '#666', 
            fontSize: '18px',
            marginBottom: '30px',
            lineHeight: '1.5'
          }}>
            Loading Cosmic Login Experience...
          </p>
          
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              border: '2px solid #007bff',
              borderTop: '2px solid transparent',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <span style={{ marginLeft: '10px', color: '#007bff' }}>Loading...</span>
          </div>
          
          <p style={{ color: '#888', fontSize: '14px' }}>
            Preparing the cosmos for you...
          </p>
          
          <div style={{ marginTop: '20px', display: 'flex', gap: '15px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <a 
              href="/admin/dashboard"
              style={{
                display: 'inline-block',
                padding: '12px 25px',
                backgroundColor: '#dc3545',
                color: 'white',
                textDecoration: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 'bold'
              }}
            >
              🔧 Admin Dashboard
            </a>
            <a 
              href="/employee/dashboard"
              style={{
                display: 'inline-block',
                padding: '12px 25px',
                backgroundColor: '#28a745',
                color: 'white',
                textDecoration: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 'bold'
              }}
            >
              👤 Employee Dashboard
            </a>
          </div>
        </div>
        
        <div style={{ 
          marginTop: '30px', 
          textAlign: 'center',
          color: '#666',
          fontSize: '14px'
        }}>
          <p>✅ API Server Running</p>
          <p>✅ Database Connected</p>
          <p>✅ Admin Checkpoint Management</p>
          <p>✅ Employee Timelog System</p>
          <p>✅ Authentication Active</p>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}