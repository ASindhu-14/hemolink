import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, CheckCircle2 } from 'lucide-react';

export default function SharePage() {
  const { requestId } = useParams();
  
  // State
  const [request, setRequest] = useState(null);
  const [state, setState] = useState('primary');
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      const savedState = localStorage.getItem(`share_state_${requestId}`);
      const initialSlot = savedState || 'primary';
      
      setRequest({
        id: requestId,
        patientName: 'Aarav S. (Thalassemia Case)',
        bloodGroup: 'O Positive',
        units: 2,
        hospital: 'Apollo Hospitals, Jubilee Hills',
        coordinatorPhone: '+91 94400 12345',
        location: 'Hyderabad, India'
      });
      
      setState(initialSlot);
      setIsLoading(false);
    }, 600);
  }, [requestId]);

  const handleRegister = (e) => {
    e.preventDefault();
    if (!donorName || !donorPhone) {
      alert('Please fill out all fields.');
      return;
    }

    setIsSubmitted(true);

    setTimeout(() => {
      let nextState = 'closed';
      if (state === 'primary') {
        nextState = 'backup';
      } else if (state === 'backup') {
        nextState = 'closed';
      }

      setState(nextState);
      localStorage.setItem(`share_state_${requestId}`, nextState);
      setIsSubmitted(false);
      
      const requestsHistory = localStorage.getItem('hemo_requests_history');
      if (requestsHistory) {
        const history = JSON.parse(requestsHistory);
        const updated = history.map(req => {
          if (req.id === requestId) {
            return {
              ...req,
              status: nextState === 'backup' ? 'Primary Donor Assigned' : 'Backup Donor Assigned'
            };
          }
          return req;
        });
        localStorage.setItem('hemo_requests_history', JSON.stringify(updated));
      }
    }, 1000);
  };

  if (isLoading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="pulse-critical" style={{ width: '30px', height: '30px', background: 'var(--primary)', borderRadius: '50%', margin: '0 auto 12px auto' }}></div>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Querying HemoLink request status...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '75vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      background: '#F8FAFC'
    }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '480px', borderTop: '4px solid var(--primary)', background: '#FFFFFF' }}>
        
        {/* Request Details Panel */}
        <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '20px' }}>
          <div className="flex-between" style={{ marginBottom: '10px' }}>
            <span className="badge badge-critical">Urgent Request</span>
            <span style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>ID: {request.id}</span>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '6px', color: '#0F172A' }}>
            Blood Group Required: <span className="text-primary">{request.bloodGroup}</span>
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '12.5px', lineHeight: '1.4' }}>
            A regular transfusion child requires compatible O Positive blood. Register below to commit.
          </p>

          <div style={{
            background: '#F8FAFC',
            borderRadius: '6px',
            padding: '12px 14px',
            marginTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            fontSize: '13px',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={14} className="text-muted" />
              <span>Hospital: <strong>{request.hospital}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Phone size={14} className="text-muted" />
              <span>Coordinator: <strong>{request.coordinatorPhone}</strong></span>
            </div>
          </div>
        </div>

        {/* Dynamic Forms based on slots */}
        {state === 'primary' && (
          <form onSubmit={handleRegister}>
            <div style={{
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              borderRadius: '6px',
              padding: '10px 12px',
              fontSize: '12.5px',
              color: 'var(--accent)',
              marginBottom: '16px',
              fontWeight: '600'
            }}>
              🚨 Primary Donor Slot is OPEN: We need one primary donor to commit to this cycle.
            </div>

            <div className="form-group">
              <label className="form-label">Your Full Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Rohan Sharma"
                required
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                placeholder="+91 98765 43210"
                required
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '11px', borderRadius: '6px' }} disabled={isSubmitted}>
              {isSubmitted ? 'Registering...' : 'Register as Primary Donor'}
            </button>
          </form>
        )}

        {state === 'backup' && (
          <form onSubmit={handleRegister}>
            <div style={{
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              borderRadius: '6px',
              padding: '10px 12px',
              fontSize: '12.5px',
              color: 'var(--success)',
              marginBottom: '16px',
              fontWeight: '600'
            }}>
              ✅ Primary Donor Secured! We are now securing a Backup Donor in case of emergency.
            </div>

            <div className="form-group">
              <label className="form-label">Your Full Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Aditya Verma"
                required
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                placeholder="+91 98765 43210"
                required
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '11px', borderRadius: '6px', background: 'var(--accent)', boxShadow: '0 2px 4px rgba(217, 119, 6, 0.15)' }} disabled={isSubmitted}>
              {isSubmitted ? 'Registering...' : 'Register as Backup Donor'}
            </button>
          </form>
        )}

        {state === 'closed' && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{
              background: 'var(--success-glow)',
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--success)',
              marginBottom: '12px',
              border: '1px solid rgba(5, 150, 105, 0.12)'
            }}>
              <CheckCircle2 size={26} />
            </div>
            <h3 style={{ fontSize: '17px', marginBottom: '6px', color: '#0F172A' }}>Request Fulfilled</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.4', marginBottom: '20px' }}>
              Both the Primary and Backup donors have been successfully secured for this cycle. The donation intake form is now closed. Thank you!
            </p>
            <Link to="/" className="btn btn-secondary" style={{ width: '100%', padding: '10px', borderRadius: '6px' }}>
              Back to Home
            </Link>
          </div>
        )}

        <div style={{
          marginTop: '20px',
          borderTop: '1px solid var(--border-color)',
          paddingTop: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11px',
          color: 'var(--text-muted)'
        }}>
          <span>HemoLink Care Coordination</span>
          <a href="https://www.bloodwarriors.in" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: '600' }}>
            Blood Warriors
          </a>
        </div>
      </div>
    </div>
  );
}
