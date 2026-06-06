import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { Heart, Layout, LogIn, LogOut, Award, Smile, Home, ShieldAlert, PlusCircle } from 'lucide-react';

// Import Pages
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import EmergencyHub from './pages/EmergencyHub';
import SharePage from './pages/SharePage';
import RequesterDashboard from './pages/RequesterDashboard';
import DonorDashboard from './pages/DonorDashboard';
import CoordinatorDashboard from './pages/CoordinatorDashboard';

function AppContent() {
  const [user, setUser] = useState(null); // { id, name, role: 'donor' | 'requester' | 'coordinator' }
  const navigate = useNavigate();
  const location = useLocation();

  // Load user from Cognito or localStorage on mount
  useEffect(() => {
    async function checkUserSession() {
      if (window.isCognitoConfigured) {
        try {
          const { getCurrentUser, fetchUserAttributes } = await import('aws-amplify/auth');
          const cognitoUser = await getCurrentUser();
          if (cognitoUser) {
            const attributes = await fetchUserAttributes();
            const userInfo = {
              id: cognitoUser.userId,
              name: attributes.name || 'HemoLink User',
              role: attributes['custom:role'] || 'donor',
              bloodGroup: attributes['custom:blood_group'] || 'O Positive',
              email: attributes.email || cognitoUser.signInDetails?.loginId,
              phone: attributes.phone_number || '',
              age: parseInt(attributes['custom:age'] || '0', 10)
            };
            setUser(userInfo);
            localStorage.setItem('hemo_user', JSON.stringify(userInfo));
            return;
          }
        } catch (error) {
          console.log("No active Cognito session found on mount. Checking local storage fallback...", error);
        }
      }
      
      const savedUser = localStorage.getItem('hemo_user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    }
    
    checkUserSession();
  }, []);

  const handleLogin = (userInfo) => {
    setUser(userInfo);
    localStorage.setItem('hemo_user', JSON.stringify(userInfo));
    
    // Redirect based on role
    if (userInfo.role === 'coordinator') navigate('/coordinator');
    else if (userInfo.role === 'donor') navigate('/donor');
    else if (userInfo.role === 'requester') navigate('/requester');
  };

  const handleLogout = async () => {
    if (window.isCognitoConfigured) {
      try {
        const { signOut } = await import('aws-amplify/auth');
        await signOut();
        console.log("Cognito signout successful.");
      } catch (err) {
        console.error("Cognito logout error:", err);
      }
    }
    setUser(null);
    localStorage.removeItem('hemo_user');
    navigate('/');
  };

  // Switch roles instantly for the Hackathon Demo
  const quickSwitchRole = (role) => {
    if (role === 'guest') {
      handleLogout();
    } else {
      const mockUsers = {
        donor: { id: 'usr_donor_123', name: 'Rohan Sharma', role: 'donor', bloodGroup: 'O Positive', email: 'rohan@gmail.com', age: 28, phone: '+91 99887 76655' },
        requester: { id: 'usr_req_456', name: 'Sneha Patel', role: 'requester', relation: 'Mother', email: 'sneha@gmail.com', age: 34, phone: '+91 98765 43210' },
        coordinator: { id: 'usr_coord_789', name: 'Vikram Singh (Lead)', role: 'coordinator', email: 'vikram@bloodwarriors.in', age: 40, phone: '+91 94400 12345' }
      };
      handleLogin(mockUsers[role]);
    }
  };

  const getDashboardPath = () => {
    if (!user) return '/auth';
    if (user.role === 'coordinator') return '/coordinator';
    if (user.role === 'donor') return '/donor';
    return '/requester';
  };

  return (
    <div className="app-container">
      {/* Dynamic Demo HUD - Light Mode */}
      <div className="demo-hud-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="badge badge-warning" style={{ fontSize: '10px' }}>HACKATHON QUICK SWITCH</span>
          <span style={{ color: '#475569', fontWeight: '500' }}>Demo Role Mode:</span>
        </div>
        <div className="btn-group" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={() => quickSwitchRole('guest')} className={`btn ${!user ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px' }}>
            Guest / Public
          </button>
          <button onClick={() => quickSwitchRole('requester')} className={`btn ${user?.role === 'requester' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px' }}>
            Patient / Requester
          </button>
          <button onClick={() => quickSwitchRole('donor')} className={`btn ${user?.role === 'donor' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px' }}>
            Donor
          </button>
          <button onClick={() => quickSwitchRole('coordinator')} className={`btn ${user?.role === 'coordinator' ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px' }}>
            Coordinator Command
          </button>
        </div>
      </div>

      {/* Navigation Header - Light Mode */}
      <header style={{
        background: '#FFFFFF',
        borderBottom: '1px solid var(--border-color)',
        position: 'sticky',
        top: 0,
        zIndex: 999,
        padding: '12px 0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        <div className="container flex-between">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit' }}>
            <div style={{
              background: 'var(--primary)',
              width: '38px',
              height: '38px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 5px rgba(211, 47, 47, 0.2)'
            }}>
              <Heart size={20} fill="#FFF" color="#FFF" />
            </div>
            <div>
              <span style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '-0.03em', color: '#0F172A' }}>
                Hemo<span style={{ color: 'var(--primary)' }}>Link</span>
              </span>
              <span style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', tracking: '0.1em', marginTop: '-2px' }}>
                Blood Support, Faster.
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Link panel */}
          <nav className="desktop-nav">
            <Link to="/" style={{ color: location.pathname === '/' ? 'var(--primary)' : 'var(--text-muted)', textDecoration: 'none', fontSize: '13.5px', fontWeight: '600' }}>Home</Link>
            <a href="#how-it-works" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '13.5px', fontWeight: '500' }}>How It Works</a>
            
            {user && (
              <>
                {user.role === 'requester' && <Link to="/requester" style={{ color: 'var(--text-main)', textDecoration: 'none', fontSize: '13.5px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}><Layout size={15} /> Dashboard</Link>}
                {user.role === 'donor' && <Link to="/donor" style={{ color: 'var(--text-main)', textDecoration: 'none', fontSize: '13.5px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}><Layout size={15} /> Dashboard</Link>}
                {user.role === 'coordinator' && <Link to="/coordinator" style={{ color: 'var(--text-main)', textDecoration: 'none', fontSize: '13.5px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}><Layout size={15} /> Command Center</Link>}
              </>
            )}
            
            <Link to="/emergency" className="btn btn-primary" style={{ padding: '8px 14px', borderRadius: '6px', fontSize: '12.5px' }}>
              Emergency Request
            </Link>

            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: '6px', borderLeft: '1px solid var(--border-color)', paddingLeft: '16px' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>{user.name}</div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'capitalize', fontWeight: '600' }}>{user.role}</div>
                </div>
                <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 8px', borderRadius: '4px' }} title="Logout">
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <Link to="/auth" className="btn btn-secondary" style={{ padding: '8px 12px', borderRadius: '6px', fontSize: '12.5px' }}>
                <LogIn size={14} /> Login / Sign Up
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage onLogin={handleLogin} />} />
          <Route path="/emergency" element={<EmergencyHub user={user} />} />
          <Route path="/share/:requestId" element={<SharePage />} />
          <Route path="/requester" element={<RequesterDashboard user={user} />} />
          <Route path="/donor" element={<DonorDashboard user={user} />} />
          <Route path="/coordinator" element={<CoordinatorDashboard user={user} />} />
        </Routes>
      </main>

      {/* Mobile Bottom Navigation Bar (Renders ONLY on Mobile Screens) */}
      <div className="mobile-bottom-nav">
        <Link to="/" className={`mobile-nav-item ${location.pathname === '/' ? 'active' : ''}`}>
          <Home size={20} />
          <span>Home</span>
        </Link>
        <Link to="/emergency" className={`mobile-nav-item ${location.pathname === '/emergency' ? 'active' : ''}`}>
          <PlusCircle size={20} />
          <span>Intake Hub</span>
        </Link>
        <Link to={getDashboardPath()} className={`mobile-nav-item ${['/donor', '/requester', '/coordinator'].includes(location.pathname) ? 'active' : ''}`}>
          <Layout size={20} />
          <span>Dashboard</span>
        </Link>
        {user ? (
          <button onClick={handleLogout} className="mobile-nav-item" style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        ) : (
          <Link to="/auth" className={`mobile-nav-item ${location.pathname === '/auth' ? 'active' : ''}`}>
            <LogIn size={20} />
            <span>Login</span>
          </Link>
        )}
      </div>

      {/* Footer - Light Mode Solid */}
      <footer style={{
        background: '#F1F5F9',
        borderTop: '1px solid var(--border-color)',
        padding: '30px 0 20px 0',
        color: 'var(--text-muted)',
        fontSize: '13.5px'
      }}>
        <div className="container">
          <div className="grid-2" style={{ marginBottom: '30px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A', marginBottom: '12px' }}>
                <Heart size={18} fill="var(--primary)" color="var(--primary)" />
                <span style={{ fontSize: '17px', fontWeight: '700' }}>HemoLink</span>
              </div>
              <p style={{ fontSize: '12.5px', lineHeight: '1.5' }}>
                AI-assisted Care Coordination & Blood Donation Platform. Empowering coordinators and connecting Thalassemia patients with life-saving donors.
              </p>
            </div>
            <div>
              <h4 style={{ color: '#0F172A', marginBottom: '12px', fontSize: '14px' }}>Quick Links</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px' }}>
                <li><Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link></li>
                <li><Link to="/emergency" style={{ color: 'inherit', textDecoration: 'none' }}>Submit Emergency Request</Link></li>
                <li><a href="https://www.bloodwarriors.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>Official Blood Warriors Site</a></li>
              </ul>
            </div>
          </div>
          <div style={{
            borderTop: '1px solid #E2E8F0',
            paddingTop: '16px',
            textAlign: 'center',
            fontSize: '11px'
          }}>
            © {new Date().getFullYear()} HemoLink (Blood Warriors AI for Good Initiative). All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
