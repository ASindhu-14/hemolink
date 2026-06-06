import React, { useState } from 'react';
import { Shield, Mail, Phone, User, Heart, Lock, Key, CheckCircle, Info } from 'lucide-react';

export default function AuthPage({ onLogin }) {
  const [activeTab, setActiveTab] = useState('login'); // 'login' or 'register'
  const [role, setRole] = useState('donor'); // 'donor', 'requester', 'coordinator'
  
  // Login Form States
  const [loginContact, setLoginContact] = useState('');
  const [loginStep, setLoginStep] = useState(1); // 1: Info, 2: OTP
  const [loginOtp, setLoginOtp] = useState('');
  
  // Registration Form States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBloodGroup, setRegBloodGroup] = useState('O Positive');
  const [regHospital, setRegHospital] = useState(''); // Patient only
  const [regGender, setRegGender] = useState('Male');
  const [regAge, setRegAge] = useState('');
  
  // UI feedback states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Handle Login submission
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (!loginContact) {
      setError('Please enter your email or phone number.');
      return;
    }
    setError('');
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      setLoginStep(2);
    }, 1000);
  };

  // Verify OTP and complete login
  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (loginOtp !== '1234' && loginOtp.length > 0) {
      setError('Invalid code. Please enter 1234 for testing.');
      return;
    }
    setError('');
    
    // Simulate user fetch from database
    const mockUsers = {
      donor: { id: 'usr_donor_123', name: 'Rohan Sharma', role: 'donor', bloodGroup: 'O Positive', email: loginContact },
      requester: { id: 'usr_req_456', name: 'Sneha Patel', role: 'requester', relation: 'Mother', email: loginContact },
      coordinator: { id: 'usr_coord_789', name: 'Vikram Singh', role: 'coordinator', email: loginContact }
    };

    onLogin(mockUsers[role]);
  };

  // Handle Registration
  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPhone || !regAge) {
      setError('Please fill out all required fields.');
      return;
    }
    setError('');
    setIsLoading(true);

    // Simulate saving user details to DynamoDB
    setTimeout(() => {
      setIsLoading(false);
      setSuccess('Account created successfully! Logging you in...');
      
      setTimeout(() => {
        const mockNewUser = {
          id: `usr_${Math.floor(100000 + Math.random() * 900000)}`,
          name: regName,
          role: role,
          bloodGroup: regBloodGroup,
          email: regEmail,
          phone: regPhone,
          age: regAge
        };
        
        // Save to requests history list or donor profile simulation
        onLogin(mockNewUser);
      }, 1200);
    }, 1500);
  };

  return (
    <div style={{
      minHeight: '75vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      background: '#F8FAFC'
    }}>
      <div className="glass-card auth-card" style={{ width: '100%', maxWidth: '460px' }}>
        
        {/* Toggle between Sign In / Sign Up */}
        <div style={{
          display: 'flex',
          borderBottom: '2px solid var(--border-color)',
          marginBottom: '24px'
        }}>
          <button
            onClick={() => { setActiveTab('login'); setError(''); setSuccess(''); }}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'login' ? '3px solid var(--primary)' : '3px solid transparent',
              padding: '12px 0',
              fontSize: '14.5px',
              fontWeight: '700',
              color: activeTab === 'login' ? 'var(--primary)' : 'var(--text-muted)',
              cursor: 'pointer',
              marginBottom: '-2px',
              transition: 'var(--transition)'
            }}
          >
            Sign In
          </button>
          <button
            onClick={() => { setActiveTab('register'); setError(''); setSuccess(''); }}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'register' ? '3px solid var(--primary)' : '3px solid transparent',
              padding: '12px 0',
              fontSize: '14.5px',
              fontWeight: '700',
              color: activeTab === 'register' ? 'var(--primary)' : 'var(--text-muted)',
              cursor: 'pointer',
              marginBottom: '-2px',
              transition: 'var(--transition)'
            }}
          >
            Create Account
          </button>
        </div>

        {/* Tab content selection: Roles */}
        {success ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{
              background: 'var(--success-glow)',
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--success)',
              marginBottom: '16px'
            }}>
              <CheckCircle size={28} />
            </div>
            <h3 style={{ fontSize: '18px', color: 'var(--success)', marginBottom: '8px' }}>Success!</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13.5px' }}>{success}</p>
          </div>
        ) : (
          <>
            {/* Role Switcher - Sign In vs Sign Up details */}
            <div style={{ marginBottom: '20px' }}>
              <label className="form-label" style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>
                Select your Profile:
              </label>
              <div className="auth-role-tabs">
                <button
                  type="button"
                  onClick={() => { setRole('donor'); setError(''); }}
                  style={{
                    flex: 1,
                    background: role === 'donor' ? '#FEE2E2' : '#F1F5F9',
                    color: role === 'donor' ? 'var(--primary)' : 'var(--text-muted)',
                    border: '1px solid',
                    borderColor: role === 'donor' ? '#FCA5A5' : 'var(--border-color)',
                    padding: '8px 4px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    transition: 'var(--transition)'
                  }}
                >
                  Blood Donor
                </button>
                <button
                  type="button"
                  onClick={() => { setRole('requester'); setError(''); }}
                  style={{
                    flex: 1,
                    background: role === 'requester' ? '#FEE2E2' : '#F1F5F9',
                    color: role === 'requester' ? 'var(--primary)' : 'var(--text-muted)',
                    border: '1px solid',
                    borderColor: role === 'requester' ? '#FCA5A5' : 'var(--border-color)',
                    padding: '8px 4px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    transition: 'var(--transition)'
                  }}
                >
                  Patient / Family
                </button>
                {/* Coordinator login only visible in login tab */}
                {activeTab === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setRole('coordinator'); setError(''); }}
                    style={{
                      flex: 1,
                      background: role === 'coordinator' ? '#FEE2E2' : '#F1F5F9',
                      color: role === 'coordinator' ? 'var(--primary)' : 'var(--text-muted)',
                      border: '1px solid',
                      borderColor: role === 'coordinator' ? '#FCA5A5' : 'var(--border-color)',
                      padding: '8px 4px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      transition: 'var(--transition)'
                    }}
                  >
                    Coordinator
                  </button>
                )}
              </div>
            </div>

            {/* TAB: LOGIN FORM */}
            {activeTab === 'login' && (
              <form onSubmit={loginStep === 1 ? handleLoginSubmit : handleVerifyOtp}>
                {loginStep === 1 ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Email or Phone Number</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          className="form-control"
                          placeholder={role === 'coordinator' ? 'staff@bloodwarriors.in' : 'e.g. +91 98765 43210'}
                          value={loginContact}
                          onChange={(e) => setLoginContact(e.target.value)}
                          style={{ paddingLeft: '36px' }}
                          required
                        />
                        <div style={{ position: 'absolute', left: '10px', top: '13px', color: 'var(--text-muted)' }}>
                          <Mail size={16} />
                        </div>
                      </div>
                    </div>

                    {error && <div style={{ color: 'var(--primary)', fontSize: '12.5px', marginBottom: '14px', fontWeight: '500' }}>{error}</div>}

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '11px', borderRadius: '6px' }} disabled={isLoading}>
                      {isLoading ? 'Processing...' : 'Send Verification OTP'}
                    </button>
                  </>
                ) : (
                  <>
                    <div style={{
                      background: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      borderRadius: '6px',
                      padding: '10px 14px',
                      fontSize: '12px',
                      color: '#065F46',
                      marginBottom: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <Info size={16} /> Enter verification code **1234** to login.
                    </div>

                    <div className="form-group">
                      <label className="form-label">Enter 4-Digit Code</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          maxLength={4}
                          className="form-control text-center"
                          placeholder="0 0 0 0"
                          value={loginOtp}
                          onChange={(e) => setLoginOtp(e.target.value)}
                          style={{ letterSpacing: '8px', fontSize: '18px', fontWeight: 'bold', paddingLeft: '32px' }}
                          required
                        />
                        <div style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }}>
                          <Key size={16} />
                        </div>
                      </div>
                    </div>

                    {error && <div style={{ color: 'var(--primary)', fontSize: '12.5px', marginBottom: '14px', fontWeight: '500' }}>{error}</div>}

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="button" onClick={() => setLoginStep(1)} className="btn btn-secondary" style={{ flex: 1, padding: '10px' }}>
                        Back
                      </button>
                      <button type="submit" className="btn btn-primary" style={{ flex: 2, padding: '10px' }}>
                        Verify & Log In
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}

            {/* TAB: REGISTER / SIGN UP FORM */}
            {activeTab === 'register' && (
              <form onSubmit={handleRegisterSubmit}>
                
                {/* Common Registration fields */}
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Enter full name"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      style={{ paddingLeft: '36px' }}
                      required
                    />
                    <div style={{ position: 'absolute', left: '10px', top: '13px', color: 'var(--text-muted)' }}>
                      <User size={15} />
                    </div>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Age</label>
                    <input
                      type="number"
                      className="form-control"
                      placeholder="e.g. 25"
                      value={regAge}
                      onChange={(e) => setRegAge(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select
                      className="form-control"
                      value={regGender}
                      onChange={(e) => setRegGender(e.target.value)}
                      style={{ background: '#FFF' }}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="name@email.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      style={{ paddingLeft: '36px' }}
                      required
                    />
                    <div style={{ position: 'absolute', left: '10px', top: '13px', color: 'var(--text-muted)' }}>
                      <Mail size={15} />
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number (MFA Secured)</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="+91 98765 43210"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      style={{ paddingLeft: '36px' }}
                      required
                    />
                    <div style={{ position: 'absolute', left: '10px', top: '13px', color: 'var(--text-muted)' }}>
                      <Phone size={15} />
                    </div>
                  </div>
                </div>

                {/* Conditional Fields: Donor vs Patient */}
                {role === 'donor' ? (
                  <div className="form-group">
                    <label className="form-label">Donor Blood Group</label>
                    <select
                      className="form-control"
                      value={regBloodGroup}
                      onChange={(e) => setRegBloodGroup(e.target.value)}
                      style={{ background: '#FFF' }}
                    >
                      {['A Positive', 'A Negative', 'B Positive', 'B Negative', 'AB Positive', 'AB Negative', 'O Positive', 'O Negative'].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Patient Blood Group Required</label>
                      <select
                        className="form-control"
                        value={regBloodGroup}
                        onChange={(e) => setRegBloodGroup(e.target.value)}
                        style={{ background: '#FFF' }}
                      >
                        {['A Positive', 'A Negative', 'B Positive', 'B Negative', 'AB Positive', 'AB Negative', 'O Positive', 'O Negative'].map((bg) => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Primary Treatment Hospital</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Hospital Name & Branch"
                        value={regHospital}
                        onChange={(e) => setRegHospital(e.target.value)}
                        required
                      />
                    </div>
                  </>
                )}

                {error && <div style={{ color: 'var(--primary)', fontSize: '12.5px', marginBottom: '14px', fontWeight: '500' }}>{error}</div>}

                <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '11px', borderRadius: '6px' }} disabled={isLoading}>
                  {isLoading ? 'Creating Account...' : 'Register Profile'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
