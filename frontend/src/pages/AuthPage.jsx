import React, { useState } from 'react';
import { Shield, Mail, Phone, User, Heart, Lock, Key, CheckCircle, Info } from 'lucide-react';
import { signUp, confirmSignUp, signIn, fetchUserAttributes } from 'aws-amplify/auth';

export default function AuthPage({ onLogin }) {
  const [activeTab, setActiveTab] = useState('login'); // 'login' or 'register'
  const [role, setRole] = useState('donor'); // 'donor', 'requester', 'coordinator'
  
  // Login Form States
  const [loginContact, setLoginContact] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginStep, setLoginStep] = useState(1); // 1: Info, 2: OTP (Mock Only)
  const [loginOtp, setLoginOtp] = useState('');
  
  // Registration Form States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBloodGroup, setRegBloodGroup] = useState('O Positive');
  const [regHospital, setRegHospital] = useState(''); // Patient only
  const [regGender, setRegGender] = useState('Male');
  const [regAge, setRegAge] = useState('');
  
  // Cognito Sign-Up Verification step
  const [regStep, setRegStep] = useState(1); // 1: Details, 2: Verification Code (OTP)
  const [regVerificationCode, setRegVerificationCode] = useState('');

  // UI feedback states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Check if Cognito is configured globally
  const isCognito = window.isCognitoConfigured === true;

  // Handle Login submission
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginContact) {
      setError('Please enter your email or phone number.');
      return;
    }
    setError('');

    if (isCognito) {
      if (!loginPassword) {
        setError('Please enter your password.');
        return;
      }
      setIsLoading(true);
      try {
        console.log("Attempting Cognito signIn...");
        const { isSignedIn, nextStep } = await signIn({
          username: loginContact,
          password: loginPassword,
        });

        if (isSignedIn) {
          console.log("Sign in successful, fetching user attributes...");
          const attributes = await fetchUserAttributes();
          const roleFromAttr = attributes['custom:role'] || 'donor';
          const bloodGroupFromAttr = attributes['custom:blood_group'] || 'O Positive';
          const ageFromAttr = attributes['custom:age'] || '0';
          
          const userInfo = {
            id: attributes.sub,
            name: attributes.name || 'HemoLink User',
            role: roleFromAttr,
            bloodGroup: bloodGroupFromAttr,
            email: attributes.email || loginContact,
            phone: attributes.phone_number || '',
            age: parseInt(ageFromAttr, 10)
          };
          
          setIsLoading(false);
          setSuccess('Login successful!');
          setTimeout(() => {
            onLogin(userInfo);
          }, 1000);
        } else {
          // Handle other sign in steps if any (MFA, New Password required, etc)
          setIsLoading(false);
          setError(`Login required next steps: ${nextStep.signInStep}`);
        }
      } catch (err) {
        console.error("Cognito login error:", err);
        setIsLoading(false);
        if (err.name === 'UserNotConfirmedException') {
          // Redirect them to verification code step
          setError('Your email is not verified. Please register or verify your email using the verification code.');
          setRegEmail(loginContact);
          setActiveTab('register');
          setRegStep(2);
        } else {
          setError(err.message || 'Login failed. Please verify your credentials.');
        }
      }
    } else {
      // Mock Login Mode (Standard original flow)
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        setLoginStep(2);
      }, 1000);
    }
  };

  // Verify OTP and complete login (Mock Flow Only)
  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (loginOtp !== '1234' && loginOtp.length > 0) {
      setError('Invalid code. Please enter 1234 for testing.');
      return;
    }
    setError('');
    
    // Simulate user fetch from database
    const mockUsers = {
      donor: { id: 'usr_donor_123', name: 'Rohan Sharma', role: 'donor', bloodGroup: 'O Positive', email: loginContact, phone: '+91 99887 76655', age: 28 },
      requester: { id: 'usr_req_456', name: 'Sneha Patel', role: 'requester', relation: 'Mother', email: loginContact, phone: '+91 98765 43210', age: 34 },
      coordinator: { id: 'usr_coord_789', name: 'Vikram Singh', role: 'coordinator', email: loginContact, phone: '+91 94400 12345', age: 40 }
    };

    onLogin(mockUsers[role]);
  };

  // Handle Cognito Sign-Up
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPhone || !regAge) {
      setError('Please fill out all required fields.');
      return;
    }
    setError('');

    if (isCognito) {
      if (!regPassword) {
        setError('Please enter a password.');
        return;
      }
      if (regPassword.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      setIsLoading(true);
      try {
        console.log("Attempting Cognito signUp for:", regEmail);
        const { nextStep } = await signUp({
          username: regEmail,
          password: regPassword,
          options: {
            userAttributes: {
              email: regEmail,
              name: regName,
              phone_number: regPhone.startsWith('+') ? regPhone : `+91${regPhone.replace(/\s+/g, '')}`, // Format for Cognito
              'custom:role': role,
              'custom:blood_group': regBloodGroup,
              'custom:age': String(regAge),
              'custom:hospital': role === 'requester' ? regHospital : 'N/A'
            }
          }
        });

        setIsLoading(false);
        if (nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
          setSuccess('Signup started! A verification code was sent to your email.');
          setTimeout(() => {
            setSuccess('');
            setRegStep(2); // Show confirmation code step
          }, 1500);
        } else {
          setSuccess('Registration successful! Please login.');
          setTimeout(() => {
            setActiveTab('login');
          }, 1500);
        }
      } catch (err) {
        console.error("Cognito signup error:", err);
        setIsLoading(false);
        setError(err.message || 'Signup failed. Please try again.');
      }
    } else {
      // Mock Register Mode
      setIsLoading(true);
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
          onLogin(mockNewUser);
        }, 1200);
      }, 1500);
    }
  };

  // Handle Cognito Sign-Up Code Verification
  const handleConfirmSignUp = async (e) => {
    e.preventDefault();
    if (!regVerificationCode) {
      setError('Please enter the verification code.');
      return;
    }
    setError('');
    setIsLoading(true);

    try {
      console.log(`Confirming signup for user ${regEmail} with code...`);
      await confirmSignUp({
        username: regEmail,
        confirmationCode: regVerificationCode
      });

      setSuccess('Email verified successfully!');
      
      // Auto Sign In if password was provided in registration
      if (regPassword) {
        try {
          const { isSignedIn } = await signIn({
            username: regEmail,
            password: regPassword
          });
          if (isSignedIn) {
            const attributes = await fetchUserAttributes();
            const userInfo = {
              id: attributes.sub,
              name: attributes.name || regName,
              role: attributes['custom:role'] || role,
              bloodGroup: attributes['custom:blood_group'] || regBloodGroup,
              email: attributes.email || regEmail,
              phone: attributes.phone_number || regPhone,
              age: parseInt(attributes['custom:age'] || regAge, 10)
            };
            setIsLoading(false);
            setSuccess('Welcome to HemoLink! Logging you in...');
            setTimeout(() => {
              onLogin(userInfo);
            }, 1200);
            return;
          }
        } catch (signInErr) {
          console.warn("Auto-signin failed, prompting manual signin:", signInErr);
        }
      }

      setIsLoading(false);
      setTimeout(() => {
        setSuccess('');
        setActiveTab('login');
        setRegStep(1);
      }, 1500);
    } catch (err) {
      console.error("Verification code error:", err);
      setIsLoading(false);
      setError(err.message || 'Verification failed. Please check the code.');
    }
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
            onClick={() => { setActiveTab('login'); setError(''); setSuccess(''); setRegStep(1); }}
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
            onClick={() => { setActiveTab('register'); setError(''); setSuccess(''); setRegStep(1); }}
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
            {/* Show Mode Header */}
            <div style={{
              background: isCognito ? '#EFF6FF' : '#FFFBEB',
              border: `1px solid ${isCognito ? '#BFDBFE' : '#FDE68A'}`,
              borderRadius: '6px',
              padding: '8px 12px',
              fontSize: '11.5px',
              color: isCognito ? '#1E40AF' : '#92400E',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <Shield size={14} />
              <span>
                {isCognito 
                  ? 'AWS Cognito Authentication Mode Active' 
                  : 'Hackathon Mock Mode Active (Passwordless OTP fallback)'
                }
              </span>
            </div>

            {/* Role Switcher - Sign In vs Sign Up details (Don't show on registration OTP verify screen) */}
            {regStep === 1 && (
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
            )}

            {/* TAB: LOGIN FORM */}
            {activeTab === 'login' && (
              <form onSubmit={isCognito ? handleLoginSubmit : (loginStep === 1 ? handleLoginSubmit : handleVerifyOtp)}>
                {(!isCognito && loginStep === 2) ? (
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
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          className="form-control"
                          placeholder={role === 'coordinator' ? 'staff@bloodwarriors.in' : 'name@email.com'}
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

                    {isCognito && (
                      <div className="form-group">
                        <label className="form-label">Password</label>
                        <div style={{ position: 'relative' }}>
                          <input
                            type="password"
                            className="form-control"
                            placeholder="Enter your password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            style={{ paddingLeft: '36px' }}
                            required
                          />
                          <div style={{ position: 'absolute', left: '10px', top: '13px', color: 'var(--text-muted)' }}>
                            <Lock size={16} />
                          </div>
                        </div>
                      </div>
                    )}

                    {error && <div style={{ color: 'var(--primary)', fontSize: '12.5px', marginBottom: '14px', fontWeight: '500' }}>{error}</div>}

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '11px', borderRadius: '6px' }} disabled={isLoading}>
                      {isLoading 
                        ? 'Processing...' 
                        : (isCognito ? 'Verify & Log In' : 'Send Verification OTP')
                      }
                    </button>
                  </>
                )}
              </form>
            )}

            {/* TAB: REGISTER / SIGN UP FORM */}
            {activeTab === 'register' && (
              regStep === 2 ? (
                // Sign up verification OTP code screen (Cognito only)
                <form onSubmit={handleConfirmSignUp}>
                  <div style={{
                    background: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    borderRadius: '6px',
                    padding: '10px 14px',
                    fontSize: '12.5px',
                    color: '#1E40AF',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <Info size={16} /> Check your email **{regEmail}** for a Cognito verification code.
                  </div>

                  <div className="form-group">
                    <label className="form-label">Enter Verification Code</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        maxLength={6}
                        className="form-control text-center"
                        placeholder="0 0 0 0 0 0"
                        value={regVerificationCode}
                        onChange={(e) => setRegVerificationCode(e.target.value)}
                        style={{ letterSpacing: '6px', fontSize: '18px', fontWeight: 'bold', paddingLeft: '20px' }}
                        required
                      />
                      <div style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }}>
                        <Key size={16} />
                      </div>
                    </div>
                  </div>

                  {error && <div style={{ color: 'var(--primary)', fontSize: '12.5px', marginBottom: '14px', fontWeight: '500' }}>{error}</div>}

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" onClick={() => setRegStep(1)} className="btn btn-secondary" style={{ flex: 1, padding: '10px' }}>
                      Back
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 2, padding: '10px' }} disabled={isLoading}>
                      {isLoading ? 'Verifying...' : 'Verify & Sign In'}
                    </button>
                  </div>
                </form>
              ) : (
                // Registration form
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

                  {isCognito && (
                    <div className="form-group">
                      <label className="form-label">Password</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="password"
                          className="form-control"
                          placeholder="Password (min 8 chars)"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          style={{ paddingLeft: '36px' }}
                          required
                        />
                        <div style={{ position: 'absolute', left: '10px', top: '13px', color: 'var(--text-muted)' }}>
                          <Lock size={15} />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">Phone Number (MFA Secured)</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="e.g. +91 98765 43210"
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
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
