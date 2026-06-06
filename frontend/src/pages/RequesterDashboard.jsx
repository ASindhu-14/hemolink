import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Share2, Plus, MapPin } from 'lucide-react';
import HemoChat from '../components/HemoChat';

export default function RequesterDashboard({ user }) {
  const [requests, setRequests] = useState([]);
  const [selectedReq, setSelectedReq] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem('hemo_requests_history');
    if (saved) {
      const parsed = JSON.parse(saved);
      setRequests(parsed);
      if (parsed.length > 0) setSelectedReq(parsed[0]);
    } else {
      const initial = [
        {
          id: 'REQ-55102-H',
          patientName: 'Aarav Mehta',
          bloodGroup: 'O Positive',
          units: 2,
          hospital: 'Apollo Hospitals, Jubilee Hills',
          urgency: 'Critical',
          date: '2026-06-06',
          status: 'Searching',
          shareLink: `${window.location.origin}/share/REQ-55102-H`
        },
        {
          id: 'REQ-23849-O',
          patientName: 'Aarav Mehta',
          bloodGroup: 'O Positive',
          units: 2,
          hospital: 'Apollo Hospitals, Jubilee Hills',
          urgency: 'Urgent',
          date: '2026-05-15',
          status: 'Completed',
          shareLink: `${window.location.origin}/share/REQ-23849-O`
        }
      ];
      localStorage.setItem('hemo_requests_history', JSON.stringify(initial));
      setRequests(initial);
      setSelectedReq(initial[0]);
    }
  }, []);

  const getStatusSteps = (status) => {
    const steps = [
      'Created',
      'Searching',
      'Donors Contacted',
      'Primary Assigned',
      'Backup Assigned',
      'Scheduled',
      'Completed'
    ];
    
    let activeIndex = 0;
    if (status === 'Created') activeIndex = 0;
    else if (status === 'Searching') activeIndex = 1;
    else if (status === 'Donors Contacted') activeIndex = 2;
    else if (status === 'Primary Donor Assigned' || status === 'Primary Assigned') activeIndex = 3;
    else if (status === 'Backup Donor Assigned' || status === 'Backup Assigned') activeIndex = 4;
    else if (status === 'Treatment Scheduled' || status === 'Scheduled') activeIndex = 5;
    else if (status === 'Completed') activeIndex = 6;

    return { steps, activeIndex };
  };

  return (
    <div className="container dashboard-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '850', color: '#0F172A' }}>Patient Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Manage active blood transfusion requests for <strong>{user?.name || 'Aarav Mehta'}</strong>.
          </p>
        </div>
        <Link to="/emergency" className="btn btn-primary" style={{ padding: '8px 16px', borderRadius: '6px' }}>
          <Plus size={14} /> Create Request
        </Link>
      </div>

      <div className="dashboard-grid-requester" style={{ alignItems: 'start' }}>
        
        {/* Left Column: Request List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '15px', color: '#0F172A', fontWeight: '700' }}>Transfusion Request History</h3>
          
          {requests.map((req) => (
            <div
              key={req.id}
              onClick={() => setSelectedReq(req)}
              className="glass-card"
              style={{
                cursor: 'pointer',
                borderLeft: selectedReq?.id === req.id ? '4px solid var(--primary)' : '1px solid var(--border-color)',
                background: selectedReq?.id === req.id ? '#F1F5F9' : '#FFFFFF',
                padding: '14px'
              }}
            >
              <div className="flex-between" style={{ marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>{req.id}</span>
                <span className={`badge ${req.status === 'Completed' ? 'badge-active' : 'badge-warning'}`} style={{ fontSize: '9px' }}>
                  {req.status}
                </span>
              </div>
              
              <h4 style={{ fontSize: '14px', color: '#0F172A', fontWeight: '700' }}>
                {req.patientName} &bull; <span className="text-primary">{req.bloodGroup}</span>
              </h4>
              <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <MapPin size={12} /> {req.hospital.substring(0, 30)}...
              </p>
              
              <div className="flex-between" style={{ marginTop: '10px', fontSize: '11px', color: 'var(--text-muted)' }}>
                <span>Requested: {req.date}</span>
                <span>Units: {req.units}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Track and Share details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {selectedReq ? (
            <>
              {/* Tracker Panel */}
              <div className="glass-card glow" style={{ background: '#FFFFFF' }}>
                <h3 style={{ fontSize: '15px', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', color: '#0F172A' }}>
                  Real-time Status Tracker: <span className="text-primary">{selectedReq.id}</span>
                </h3>

                {/* Status Steps */}
                <div className="status-tracker">
                  {getStatusSteps(selectedReq.status).steps.map((stepName, idx) => {
                    const { activeIndex } = getStatusSteps(selectedReq.status);
                    let stepClass = '';
                    if (idx < activeIndex) stepClass = 'completed';
                    else if (idx === activeIndex) stepClass = 'active';

                    return (
                      <div key={stepName} className={`status-step ${stepClass}`}>
                        <div className="status-bullet">
                          {idx < activeIndex ? '✓' : idx + 1}
                        </div>
                        <div className="status-label">{stepName}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Share Link box */}
                <div style={{
                  background: '#F8FAFC',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  padding: '14px',
                  marginTop: '20px'
                }}>
                  <h4 style={{ fontSize: '13px', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px', fontWeight: '750' }}>
                    <Share2 size={13} className="text-primary" /> Community Share Link
                  </h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px', lineHeight: '1.4' }}>
                    Copy and share this public link. The matching form disables automatically after securing Primary & Backup donors.
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      readOnly
                      value={selectedReq.shareLink}
                      className="form-control"
                      style={{ flex: 1, background: '#FFFFFF', border: '1px solid #CBD5E1', fontFamily: 'monospace', fontSize: '11px' }}
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(selectedReq.shareLink);
                        alert('Link copied!');
                      }}
                      className="btn btn-secondary"
                      style={{ padding: '0 12px', fontSize: '12px' }}
                    >
                      Copy Link
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic HemoAI Assistant */}
              <HemoChat persona="requester" />
            </>
          ) : (
            <div className="glass-card info-card text-center" style={{ color: 'var(--text-muted)' }}>
              Select a request from the history queue to track matches.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
