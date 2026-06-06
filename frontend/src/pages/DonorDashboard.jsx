import React, { useState, useEffect } from 'react';
import { Award, Heart, Check, X, AlertTriangle, Smile } from 'lucide-react';
import HemoChat from '../components/HemoChat';
import { getDonorDashboard, recordDonorResponse, updateDonorAvailability } from '../api/hemolinkApi';

export default function DonorDashboard({ user }) {
  const [availability, setAvailability] = useState('Available');
  const [hScore, setHScore] = useState(95);
  const [feed, setFeed] = useState([]);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.id) {
      fetchDonorData();
    }
  }, [user]);

  // Auto-refresh every 30 seconds to keep data in sync
  useEffect(() => {
    const interval = setInterval(() => {
      if (user?.id && !isLoading) {
        fetchDonorData();
      }
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [user, isLoading]);

  const fetchDonorData = async () => {
    try {
      setIsLoading(true);
      const data = await getDonorDashboard(user.id);
      
      console.log('Donor dashboard data:', data); // Debug log
      
      // Map API response to component state
      if (data.matching_requests && data.matching_requests.length > 0) {
        // Transform API response to match component expectations
        const transformedMatches = data.matching_requests.map(match => ({
          id: match.match_id || match.request_id,
          patientName: match.patient_name || 'Patient',
          bloodGroup: match.blood_group || 'Unknown',
          units: match.quantity_required || 1,
          hospital: match.hospital_name || 'Hospital',
          distance: match.distance_km ? `${match.distance_km} km` : 'Unknown',
          urgency: match.urgency || 'normal',
          status: match.response_status || 'pending'
        }));
        setFeed(transformedMatches);
      } else {
        setFeed([]);
      }
      
      if (data.donation_history) {
        const transformedHistory = data.donation_history.map(donation => ({
          id: donation.donation_id,
          date: donation.date,
          patientName: donation.patient_name || 'Patient',
          hospital: donation.hospital_name || 'Hospital',
          status: donation.status || 'Verified'
        }));
        setHistory(transformedHistory);
      }
      
      if (data.summary) {
        if (data.summary.hemo_score) {
          setHScore(data.summary.hemo_score);
        }
        if (data.summary.availability_status) {
          setAvailability(data.summary.availability_status);
        }
      }
      
      setError(null);
    } catch (err) {
      console.error('Error fetching donor data:', err);
      setError('Failed to load donor dashboard. Using fallback data.');
      // Keep default mock data as fallback
      setFeed([
        {
          id: 'REQ-55102-H',
          patientName: 'Aarav M. (Thalassemia Case)',
          bloodGroup: 'O Positive',
          units: 2,
          hospital: 'Apollo Hospitals, Jubilee Hills',
          distance: '3.2 km',
          urgency: 'Critical',
          status: 'pending'
        },
        {
          id: 'REQ-12093-X',
          patientName: 'Kavitha R.',
          bloodGroup: 'O Positive',
          units: 1,
          hospital: 'Care Hospitals, Banjara Hills',
          distance: '5.8 km',
          urgency: 'Urgent',
          status: 'pending'
        }
      ]);
      setHistory([
        { id: 'DON-90823', date: '2026-03-05', patientName: 'Aarav Mehta', hospital: 'Apollo Hospitals', status: 'Verified' },
        { id: 'DON-67291', date: '2025-12-02', patientName: 'Meera Patel', hospital: 'NIMS, Hyderabad', status: 'Verified' }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = async (matchId, action, reason = '') => {
    try {
      await recordDonorResponse(matchId, action, reason);
      
      if (action === 'declined') {
        alert(`Declined request. Feedback logged: "${reason}". AI coordinator updated.`);
      } else {
        alert('Thank you for accepting! Coordinator notified. Please proceed to the hospital.');
      }

      setFeed(prev => prev.filter(f => f.id !== matchId));
      
      // Refetch donor dashboard data to sync with API
      await fetchDonorData();
    } catch (err) {
      console.error('Error recording response:', err);
      alert('Failed to record your response. Please try again.');
    }
  };

  const handleAvailabilityChange = async (status) => {
    try {
      await updateDonorAvailability(user.id, status);
      setAvailability(status);
      
      // Refetch to sync with API
      await fetchDonorData();
    } catch (err) {
      console.error('Error updating availability:', err);
      alert('Failed to update availability. Please try again.');
    }
  };

  const handleDeclineWithPrompt = (matchId) => {
    const reason = prompt('Please let our AI Coordinator know the reason (e.g. Too far, Busy today, Health check):');
    if (reason !== null) {
      handleAction(matchId, 'declined', reason || 'No details provided');
    }
  };

  return (
    <div className="container dashboard-container">
      
      {/* Page Title & Welcome message - Outside Card for Uniformity */}
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '850', color: '#0F172A', margin: 0 }}>Donor Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
            Welcome back, <strong>{user?.name || 'Rohan Sharma'}</strong> &bull; Group: <strong className="text-primary">{user?.bloodGroup || 'O Positive'}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDonorData}
          disabled={isLoading}
          style={{
            padding: '8px 12px',
            fontSize: '12px',
            fontWeight: '600',
            borderRadius: '6px',
            border: '1px solid var(--border-color)',
            background: '#FFFFFF',
            color: 'var(--text-muted)',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading ? 0.6 : 1,
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
          title="Refresh donor requests"
        >
          🔄 {isLoading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Top Profile Summary Card */}
      <div className="glass-card" style={{ marginBottom: '24px', borderLeft: '4px solid var(--success)', background: '#FFFFFF', padding: '16px' }}>
        {/* Compact Profile Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          {/* Blood Group Circle Icon */}
          <div style={{
            background: 'var(--primary)',
            color: '#FFFFFF',
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '800',
            fontSize: '16px',
            boxShadow: '0 2px 4px rgba(239, 68, 68, 0.2)',
            flexShrink: 0
          }}>
            {user?.bloodGroup ? user.bloodGroup.replace(' Positive', '+').replace(' Negative', '-') : 'O+'}
          </div>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
              {user?.name || 'Rohan Sharma'}
            </h2>
            <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
              <span className="badge badge-active" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 8px', fontSize: '10px' }}>
                <Smile size={10} /> Active Donor
              </span>
              <span className="badge badge-warning" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 8px', fontSize: '10px', textTransform: 'none' }}>
                <Award size={10} /> HemoScore: {hScore}%
              </span>
            </div>
          </div>
        </div>

        {/* Availability Switcher & Gamified Badge (Grid-2 Stacks on Mobile) */}
        <div className="grid-2" style={{ gap: '16px' }}>
          {/* Availability Toggle */}
          <div>
            <label className="form-label" style={{ marginBottom: '6px', fontSize: '11px', display: 'block', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.03em' }}>
              AVAILABILITY STATUS
            </label>
            <div style={{ display: 'flex', gap: '6px', width: '100%' }}>
              {['Available', 'Busy', 'Unavailable'].map((opt) => {
                const isActive = availability === opt;
                let activeBg = 'var(--success)';
                if (opt === 'Busy') activeBg = 'var(--warning)';
                if (opt === 'Unavailable') activeBg = 'var(--primary)';
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleAvailabilityChange(opt)}
                    style={{
                      flex: 1,
                      padding: '8px 4px',
                      fontSize: '11px',
                      fontWeight: '700',
                      borderRadius: '6px',
                      border: '1px solid',
                      borderColor: isActive ? activeBg : 'var(--border-color)',
                      background: isActive ? activeBg : '#FFFFFF',
                      color: isActive ? '#FFFFFF' : 'var(--text-muted)',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                      textAlign: 'center'
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gamified Warrior Level */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{
              background: '#FEF3C7',
              border: '1px solid #FCD34D',
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent)',
              flexShrink: 0
            }}>
              <Award size={20} />
            </div>
            <div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: '600' }}>WARRIOR LEVEL</div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>Silver Class</div>
              <div style={{ fontSize: '11px', color: 'var(--success)', marginTop: '2px', fontWeight: '500' }}>Eligible: Next cycle opens</div>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid-donor" style={{ alignItems: 'start' }}>
        
        {/* Left Column: Active Matching Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontSize: '16px', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '750' }}>
              <Heart size={16} fill="var(--primary)" color="var(--primary)" /> Matching Requests Feed
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
              Pending requests matching your blood compatibility.
            </p>
          </div>

          {feed.length > 0 ? (
            feed.map((req) => (
              <div key={req.id} className="glass-card" style={{ borderLeft: '4px solid var(--primary)', background: '#FFFFFF' }}>
                <div className="flex-between" style={{ marginBottom: '10px' }}>
                  <span className="badge badge-critical">{req.urgency}</span>
                  <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '500' }}>{req.distance} away</span>
                </div>
                
                <h4 style={{ fontSize: '15px', color: '#0F172A', marginBottom: '2px', fontWeight: '700' }}>
                  Patient: {req.patientName} &bull; Group: <strong className="text-primary">{req.bloodGroup}</strong>
                </h4>
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Hospital: {req.hospital}</p>
                
                <div className="match-feed-actions">
                  <button onClick={() => handleAction(req.id, 'accepted')} className="btn btn-primary" style={{ padding: '8px', background: 'var(--success)' }}>
                    <Check size={14} /> Accept
                  </button>
                  <button onClick={() => handleDeclineWithPrompt(req.id)} className="btn btn-secondary" style={{ padding: '8px' }}>
                    <X size={14} /> Decline
                  </button>
                </div>
              </div>
            ))
          ) : isLoading ? (
            <div className="glass-card info-card text-center" style={{ color: 'var(--text-muted)', background: '#FFFFFF' }}>
              <div style={{ fontSize: '24px', marginBottom: '10px' }}>⏳</div>
              <h4 style={{ color: '#0F172A', marginBottom: '2px' }}>Loading Requests...</h4>
              <p style={{ fontSize: '12px' }}>Fetching matching blood requests.</p>
            </div>
          ) : error ? (
            <div className="glass-card info-card text-center" style={{ color: 'var(--primary)', background: '#FEE2E2', border: '1px solid var(--primary)' }}>
              <AlertTriangle size={28} style={{ marginBottom: '10px', display: 'inline-block' }} />
              <h4 style={{ color: '#0F172A', marginBottom: '2px' }}>Connection Issue</h4>
              <p style={{ fontSize: '12px' }}>{error}</p>
              <button
                onClick={fetchDonorData}
                style={{
                  marginTop: '10px',
                  padding: '6px 12px',
                  fontSize: '12px',
                  background: 'var(--primary)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="glass-card info-card text-center" style={{ color: 'var(--text-muted)', background: '#FFFFFF' }}>
              <Check size={28} className="text-success" style={{ marginBottom: '10px', display: 'inline-block' }} />
              <h4 style={{ color: '#0F172A', marginBottom: '2px' }}>No Pending Requests</h4>
              <p style={{ fontSize: '12px' }}>All blood bridges and emergency requests are currently covered.</p>
            </div>
          )}

          {/* Donation History Section */}
          <div>
            <h3 style={{ fontSize: '15px', color: '#0F172A', marginBottom: '10px', fontWeight: '700' }}>Personal Donation History</h3>
            
            {/* Desktop Table View */}
            <div className="table-container history-table-desktop">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Donation ID</th>
                    <th>Date</th>
                    <th>Patient Name</th>
                    <th>Hospital</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td style={{ fontFamily: 'monospace' }}>{h.id}</td>
                      <td>{h.date}</td>
                      <td>{h.patientName}</td>
                      <td>{h.hospital}</td>
                      <td><span className="badge badge-active">{h.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="history-list-mobile">
              {history.map((h) => (
                <div key={h.id} className="glass-card" style={{ padding: '12px 14px', background: '#FFFFFF', borderLeft: '3px solid var(--success)' }}>
                  <div className="flex-between" style={{ marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>{h.id}</span>
                    <span className="badge badge-active" style={{ fontSize: '9px', padding: '2px 6px' }}>{h.status}</span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
                    Patient: {h.patientName}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Hospital: {h.hospital}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'right', fontStyle: 'italic' }}>
                    Donated on: {h.date}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: AI helper chat */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Fatigue Index Warning - Solid styling */}
          <div className="glass-card" style={{ padding: '14px 16px', borderLeft: '4px solid var(--accent)', background: '#FFFBEB', borderColor: '#FDE68A' }}>
            <h4 style={{ fontSize: '13px', color: '#B45309', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '3px', fontWeight: '750' }}>
              <AlertTriangle size={13} /> Donor Fatigue Protection Active
            </h4>
            <p style={{ fontSize: '11.5px', color: '#78350F', lineHeight: '1.4' }}>
              HemoLink limits matching triggers to 1 request per donor every 90 days. Plates allocation may bypass this index if requested.
            </p>
          </div>

          <HemoChat persona="donor" />
        </div>
      </div>
    </div>
  );
}
