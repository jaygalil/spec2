import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    employee_id: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userType, setUserType] = useState('employee');
  const [showPassword, setShowPassword] = useState(false);
  // Generate floating orbs on client only to avoid hydration mismatch
  const [orbs, setOrbs] = useState([]);

  useEffect(() => {
    const generated = Array.from({ length: 6 }).map((_, i) => ({
      size: Math.floor(Math.random() * 80) + 60, // 60-140px
      left: Math.random() * 90 + 5, // 5%-95%
      top: Math.random() * 80 + 5, // 5%-85%
      delay: i * 1.1,
    }));
    setOrbs(generated);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        // Store token securely in memory and localStorage for this demo
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        const redirectPath = data.user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard';
        setTimeout(() => {
          router.push(redirectPath);
        }, 300);
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>DICT Attendance Monitor - Login</title>
        <meta name="description" content="Login to the DICT Attendance Monitoring System" />
        <style jsx global>{`
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; overflow-x: hidden; }

          @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-20px); } }
          @keyframes glow { 0%, 100% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.3); } 50% { box-shadow: 0 0 40px rgba(59, 130, 246, 0.6); } }
          @keyframes gradient { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
          @keyframes stars { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

          .animate-float { animation: float 6s ease-in-out infinite; }
          .animate-glow { animation: glow 2s ease-in-out infinite; }
          .animate-gradient { background-size: 400% 400%; animation: gradient 15s ease infinite; }
          .animate-stars { animation: stars 200s linear infinite; }

          /* Form sizing to keep inputs proportional */
          .input { height: 52px; padding: 0 52px 0 18px; font-size: 1rem; border-radius: 12px; }
          .input:focus { outline: none; }
          .input-icon { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); font-size: 18px; }
          .field { position: relative; }

          @media (max-width: 1024px) {
            .main-title { font-size: 3rem !important; }
          }
          @media (max-width: 768px) {
            .main-title { font-size: 2.5rem !important; }
            .left-content { display: none !important; }
            .form-container { max-width: 100% !important; }
          }
        `}</style>
      </Head>

      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(-45deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #f5576c 75%, #4facfe 100%)',
        position: 'relative',
        overflow: 'hidden'
      }} className="animate-gradient">
        
        {/* Animated Background Elements */}
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          background: `
            radial-gradient(white, rgba(255,255,255,.2) 2px, transparent 40px),
            radial-gradient(white, rgba(255,255,255,.15) 1px, transparent 30px),
            radial-gradient(white, rgba(255,255,255,.1) 2px, transparent 40px),
            radial-gradient(rgba(255,255,255,.4), rgba(255,255,255,.1) 2px, transparent 30px)
          `,
          backgroundSize: '550px 550px, 350px 350px, 250px 250px, 150px 150px',
          backgroundPosition: '0 0, 40px 60px, 130px 270px, 70px 100px'
        }} className="animate-stars"></div>

        {/* Floating Orbs - client generated to keep hydration consistent */}
        {orbs.map((o, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              background: 'linear-gradient(45deg, rgba(255,255,255,0.1), rgba(255,255,255,0.3))',
              borderRadius: '50%',
              width: `${o.size}px`,
              height: `${o.size}px`,
              left: `${o.left}%`,
              top: `${o.top}%`,
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.2)',
              animationDelay: `${o.delay}s`
            }}
            className="animate-float"
          />
        ))}

        {/* Main Content */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '20px',
          position: 'relative',
          zIndex: 10
        }}>
          <div style={{
            display: 'flex',
            width: '100%',
            maxWidth: '1200px',
            alignItems: 'center',
            gap: '60px'
          }}>
            
            {/* Left Side - Welcome Text */}
            <div className="left-content" style={{
              flex: 1,
              color: 'white'
            }}>
              <h1 className="main-title animate-float" style={{
                fontSize: '4rem',
                fontWeight: 'bold',
                marginBottom: '20px',
                background: 'linear-gradient(45deg, #fff, #e0e7ff)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 0 30px rgba(255,255,255,0.5)'
              }}>
                DICT
              </h1>
              <h2 style={{
                fontSize: '2rem',
                marginBottom: '20px',
                opacity: 0.9
              }}>
                Attendance Monitoring System
              </h2>
              <p style={{
                fontSize: '1.2rem',
                lineHeight: '1.6',
                opacity: 0.8,
                maxWidth: '520px'
              }}>
                Experience the future of attendance management with our innovative, secure, and user-friendly system designed for modern workplaces.
              </p>
              
              {/* Demo Credentials */}
              <div style={{
                marginTop: '40px',
                padding: '20px',
                background: 'rgba(255,255,255,0.1)',
                borderRadius: '15px',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.2)'
              }}>
                <h4 style={{ marginBottom: '15px', color: '#e0e7ff' }}>🔑 Demo Credentials</h4>
                <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
                  <p><strong>Admin:</strong> admin001 / admin123</p>
                  <p><strong>Employee:</strong> emp001 / password123</p>
                </div>
              </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="form-container" style={{
              flex: 1,
              maxWidth: '420px',
              margin: '0 auto'
            }}>
              <div style={{
                background: 'rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(20px)',
                borderRadius: '20px',
                padding: '36px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                boxShadow: '0 25px 45px rgba(0, 0, 0, 0.1)'
              }} className="animate-glow">
                
                {/* Form Header */}
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <h3 style={{
                    fontSize: '1.8rem',
                    fontWeight: 'bold',
                    color: 'white',
                    marginBottom: '8px'
                  }}>
                    Welcome Back! 👋
                  </h3>
                  <p style={{ color: 'rgba(255,255,255,0.85)' }}>
                    Sign in to access your dashboard
                  </p>
                </div>

                {/* User Type Selector */}
                <div style={{
                  display: 'flex',
                  background: 'rgba(255,255,255,0.12)',
                  borderRadius: '12px',
                  padding: '4px',
                  marginBottom: '20px'
                }}>
                  <button
                    type="button"
                    onClick={() => setUserType('employee')}
                    style={{
                      flex: 1,
                      height: '44px',
                      borderRadius: '10px',
                      border: 'none',
                      background: userType === 'employee' ? 'linear-gradient(45deg, #667eea, #764ba2)' : 'transparent',
                      color: 'white',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      transform: userType === 'employee' ? 'scale(1.02)' : 'scale(1)'
                    }}
                  >
                    👨‍💼 Employee
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserType('admin')}
                    style={{
                      flex: 1,
                      height: '44px',
                      borderRadius: '10px',
                      border: 'none',
                      background: userType === 'admin' ? 'linear-gradient(45deg, #f093fb, #f5576c)' : 'transparent',
                      color: 'white',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      transform: userType === 'admin' ? 'scale(1.02)' : 'scale(1)'
                    }}
                  >
                    👨‍💻 Admin
                  </button>
                </div>

                {/* Login Form */}
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  
                  {/* Employee ID Field */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', color: 'white', fontSize: '14px', fontWeight: 500 }}>
                      Employee ID
                    </label>
                    <div className="field">
                      <input
                        type="text"
                        name="employee_id"
                        value={formData.employee_id}
                        onChange={handleInputChange}
                        placeholder="Enter your employee ID"
                        required
                        className="input"
                        style={{
                          width: '100%',
                          border: '1px solid rgba(255,255,255,0.3)',
                          background: 'rgba(255,255,255,0.12)',
                          color: 'white',
                          borderRadius: '12px',
                          transition: 'all 0.2s ease'
                        }}
                        onFocus={(e) => {
                          e.target.style.background = 'rgba(255,255,255,0.2)';
                          e.target.style.borderColor = 'rgba(255,255,255,0.5)';
                        }}
                        onBlur={(e) => {
                          e.target.style.background = 'rgba(255,255,255,0.12)';
                          e.target.style.borderColor = 'rgba(255,255,255,0.3)';
                        }}
                      />
                      <span className="input-icon">👤</span>
                    </div>
                  </div>

                  {/* Password Field */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', color: 'white', fontSize: '14px', fontWeight: 500 }}>
                      Password
                    </label>
                    <div className="field">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="Enter your password"
                        required
                        className="input"
                        style={{
                          width: '100%',
                          border: '1px solid rgba(255,255,255,0.3)',
                          background: 'rgba(255,255,255,0.12)',
                          color: 'white',
                          borderRadius: '12px',
                          transition: 'all 0.2s ease'
                        }}
                        onFocus={(e) => {
                          e.target.style.background = 'rgba(255,255,255,0.2)';
                          e.target.style.borderColor = 'rgba(255,255,255,0.5)';
                        }}
                        onBlur={(e) => {
                          e.target.style.background = 'rgba(255,255,255,0.12)';
                          e.target.style.borderColor = 'rgba(255,255,255,0.3)';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          fontSize: '18px',
                          cursor: 'pointer',
                          color: 'rgba(255,255,255,0.8)'
                        }}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? '👁️' : '👁️‍🗨️'}
                      </button>
                    </div>
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div style={{
                      padding: '12px',
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '10px',
                      color: '#fed7d7',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <span>⚠️</span>
                      {error}
                    </div>
                  )}

                  {/* Login Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      width: '100%',
                      height: '52px',
                      borderRadius: '12px',
                      border: 'none',
                      background: userType === 'admin' 
                        ? 'linear-gradient(45deg, #f093fb, #f5576c)' 
                        : 'linear-gradient(45deg, #667eea, #764ba2)',
                      color: 'white',
                      fontSize: '16px',
                      fontWeight: 600,
                      cursor: loading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s ease',
                      opacity: loading ? 0.8 : 1,
                      transform: loading ? 'scale(0.99)' : 'scale(1)',
                      boxShadow: '0 10px 20px rgba(0,0,0,0.2)'
                    }}
                    onMouseOver={(e) => {
                      if (!loading) {
                        e.target.style.transform = 'scale(1.02)';
                        e.target.style.boxShadow = '0 15px 30px rgba(0,0,0,0.3)';
                      }
                    }}
                    onMouseOut={(e) => {
                      if (!loading) {
                        e.target.style.transform = 'scale(1)';
                        e.target.style.boxShadow = '0 10px 20px rgba(0,0,0,0.2)';
                      }
                    }}
                  >
                    {loading ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                        <div style={{
                          width: '20px',
                          height: '20px',
                          border: '2px solid transparent',
                          borderTop: '2px solid white',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite'
                        }}></div>
                        Authenticating...
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <span>🚀</span>
                        Launch into {userType === 'admin' ? 'Admin' : 'Employee'} Portal
                      </div>
                    )}
                  </button>
                </form>

                {/* Footer */}
                <div style={{
                  textAlign: 'center',
                  marginTop: '24px',
                  paddingTop: '16px',
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  color: 'rgba(255,255,255,0.7)',
                  fontSize: '12px'
                }}>
                  <p>✨ Secure • Modern • Reliable</p>
                  <p style={{ marginTop: '4px' }}>
                    DICT Attendance Monitoring System v2.0
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
