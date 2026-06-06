import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldCheck, MapPin, ClipboardList, UserCheck } from 'lucide-react';
import { createBloodRequest, createMatchesForRequest } from '../api/hemolinkApi';

const toApiBloodGroup = (bloodGroup) => bloodGroup
  .replace(' Positive', '+')
  .replace(' Negative', '-');

export default function EmergencyHub({ user }) {
  const isSimplified = user?.role === 'requester';

  // State
  const [formData, setFormData] = useState({
    patientName: '',
    age: '',
    bloodGroup: 'O Positive',
    units: 1,
    hospital: '',
    latitude: 17.3850,
    longitude: 78.4867,
    urgency: 'Planned',
    contactNumber: '',
    relationship: 'Family Member',
    consent: false,
    dateNeeded: new Date().toISOString().split('T')[0] // Transfusion Date
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  // Auto-fill form details if user is logged in as a patient (Requester)
  useEffect(() => {
    if (isSimplified && user) {
      setFormData(prev => ({
        ...prev,
        patientName: user.name || '',
        age: user.age || '25',
        bloodGroup: user.bloodGroup || 'O Positive',
        contactNumber: user.phone || '+91 98765 43210',
        relationship: 'Self'
      }));
    } else {
      // Clear out fields if they are a coordinator/donor/guest so they can input patient details
      setFormData(prev => ({
        ...prev,
        patientName: '',
        age: '',
        bloodGroup: 'O Positive',
        contactNumber: '',
        relationship: 'Family Member'
      }));
    }
  }, [user, isSimplified]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('You must be logged in to create a request.');
      return;
    }
    if (!formData.consent) {
      setError('You must consent to data policies.');
      return;
    }
    
    setError('');
    setIsLoading(true);

    try {
      const requestPayload = {
        request_type: formData.urgency === 'Emergency' ? 'emergency' : 'scheduled',
        bridge_id: user.id || 'manual',
        blood_group: toApiBloodGroup(formData.bloodGroup),
        quantity_required: parseInt(formData.units),
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        hospital_name: formData.hospital,
        contact_name: formData.patientName,
        contact_phone: formData.contactNumber,
        source: 'frontend',
        notes: `${formData.relationship}; patient age ${formData.age || 'not provided'}`,
        ...(formData.urgency === 'Emergency'
          ? {}
          : { expected_next_transfusion: formData.dateNeeded })
      };

      const requestResult = await createBloodRequest(requestPayload);
      const requestId = requestResult.request.request_id;

      let matchResult = null;
      try {
        matchResult = await createMatchesForRequest(requestId);
      } catch (matchErr) {
        console.error('Request created, but matching could not be started:', matchErr);
      }

      // Save request to localStorage so it appears in the dashboards dynamically!
      const existingHistory = localStorage.getItem('hemo_requests_history');
      const historyList = existingHistory ? JSON.parse(existingHistory) : [];
      const newRequest = {
        id: requestId,
        patientName: formData.patientName,
        bloodGroup: formData.bloodGroup,
        units: parseInt(formData.units),
        hospital: formData.hospital,
        urgency: formData.urgency === 'Emergency' ? 'Critical' : 'Scheduled',
        date: formData.dateNeeded,
        status: matchResult?.matches_created > 0 ? 'Donors Contacted' : 'Searching',
        shareLink: `${window.location.origin}/share/${requestId}`
      };
      localStorage.setItem('hemo_requests_history', JSON.stringify([newRequest, ...historyList]));

      setSuccessData({
        requestId: requestId,
        shareLink: newRequest.shareLink,
        matchesCreated: matchResult?.matches_created || 0
      });

    } catch (err) {
      setError(err.message || 'An error occurred during submission.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="container" style={{ padding: '60px 20px', textAlign: 'center', maxWidth: '560px' }}>
        <div className="glass-card auth-card" style={{ borderLeft: '4px solid var(--accent)', background: '#FFFFFF' }}>
          <AlertCircle size={44} className="text-warning" style={{ marginBottom: '12px', display: 'inline-block' }} />
          <h2 style={{ marginBottom: '8px', fontSize: '20px' }}>Account Authentication Required</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px', lineHeight: '1.5' }}>
            To prevent spam blood requests and protect donor fatigue safety thresholds, requests can only be raised from verified profiles.
          </p>
          <Link to="/auth" className="btn btn-primary" style={{ padding: '10px 20px', borderRadius: '6px' }}>
            Log In / Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (successData) {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: '560px' }}>
        <div className="glass-card auth-card" style={{ borderLeft: '4px solid var(--success)', textAlign: 'center', background: '#FFFFFF' }}>
          <div style={{
            background: 'var(--success-glow)',
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--success)',
            marginBottom: '16px',
            border: '1px solid rgba(5, 150, 105, 0.12)'
          }}>
            <CheckCircle2 size={30} />
          </div>
          <h2 style={{ marginBottom: '4px', fontSize: '22px' }}>Request Created!</h2>
          <p className="text-success" style={{ fontWeight: '600', fontSize: '13.5px' }}>
            Smart matching engine triggers queued.
          </p>
          
          <div style={{
            background: '#F8FAFC',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            padding: '16px',
            margin: '20px 0',
            textAlign: 'left',
            fontSize: '13.5px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span className="text-muted">Request ID:</span>
              <strong style={{ fontFamily: 'monospace' }}>{successData.requestId}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span className="text-muted">Patient Full Name:</span>
              <strong>{formData.patientName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-muted">Transfusion Date:</span>
              <strong>{formData.dateNeeded}</strong>
            </div>
          </div>

          <div style={{ marginBottom: '24px', textAlign: 'left' }}>
            <h4 style={{ marginBottom: '8px', fontSize: '13.5px', color: 'var(--text-main)' }}>Community Share Link:</h4>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                readOnly
                value={successData.shareLink}
                className="form-control"
                style={{ flex: 1, background: '#F1F5F9', border: '1px solid #CBD5E1', fontFamily: 'monospace', fontSize: '12px' }}
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(successData.shareLink);
                  alert('Copied share link!');
                }}
                className="btn btn-secondary"
                style={{ padding: '0 12px' }}
              >
                Copy
              </button>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', lineHeight: '1.3' }}>
              * Open to public. Form closes automatically once primary and backup donor slots are secured.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <Link to={user?.role === 'coordinator' ? '/coordinator' : '/requester'} className="btn btn-primary" style={{ flex: 1 }}>
              Track Request
            </Link>
            <button onClick={() => setSuccessData(null)} className="btn btn-secondary" style={{ flex: 1 }}>
              Create Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 20px', maxWidth: '600px' }}>
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <div style={{
            background: 'var(--primary-glow)',
            color: 'var(--primary)',
            width: '36px',
            height: '36px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ClipboardList size={18} />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', color: '#0F172A' }}>Transfusion Request Intake</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
              {isSimplified 
                ? 'Raise a request for your upcoming transfusion cycle.'
                : 'Enter patient details below to submit an emergency request to the matching queue.'
              }
            </p>
          </div>
        </div>

        {/* Profile Details Panel (Shown ONLY for logged-in Patients using Simplified Flow) */}
        {isSimplified ? (
          <div style={{
            background: '#F8FAFC',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            padding: '12px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <UserCheck size={20} className="text-success" />
            <div style={{ fontSize: '13px' }}>
              Logged In As Patient: <strong>{formData.patientName}</strong> &bull; Group: <strong className="text-primary">{formData.bloodGroup}</strong> &bull; Age: {formData.age}
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Profile details are automatically linked. Placeholders reduced.
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: '6px',
            padding: '10px 14px',
            marginBottom: '20px',
            fontSize: '12.5px',
            color: '#B45309',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={16} />
            <span>Logged in as <strong>{user?.name} ({user?.role})</strong>. Please fill out the patient's full details below.</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          
          {/* Full Form Fields - Rendered only for Coordinators/Donors/Guests */}
          {!isSimplified && (
            <>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Patient Full Name</label>
                  <input
                    type="text"
                    name="patientName"
                    className="form-control"
                    placeholder="Aarav Sharma"
                    required
                    value={formData.patientName}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Age</label>
                  <input
                    type="number"
                    name="age"
                    className="form-control"
                    placeholder="24"
                    required
                    value={formData.age}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Blood Group Required</label>
                  <select
                    name="bloodGroup"
                    className="form-control"
                    value={formData.bloodGroup}
                    onChange={handleChange}
                    style={{ background: '#FFF' }}
                  >
                    {['A Positive', 'A Negative', 'B Positive', 'B Negative', 'AB Positive', 'AB Negative', 'O Positive', 'O Negative'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Number</label>
                  <input
                    type="tel"
                    name="contactNumber"
                    className="form-control"
                    placeholder="+91 98765 43210"
                    required
                    value={formData.contactNumber}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Relationship to Patient</label>
                <input
                  type="text"
                  name="relationship"
                  className="form-control"
                  placeholder="e.g. Sibling, Coordinator, Mother..."
                  required
                  value={formData.relationship}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Units Needed</label>
              <input
                type="number"
                name="units"
                min={1}
                max={10}
                className="form-control"
                required
                value={formData.units}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date Transfusion Needed</label>
              <input
                type="date"
                name="dateNeeded"
                className="form-control"
                required
                value={formData.dateNeeded}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Transfusion Hospital Name</label>
            <input
              type="text"
              name="hospital"
              className="form-control"
              placeholder="Apollo Hospital, Jubilee Hills, Hyderabad"
              required
              value={formData.hospital}
              onChange={handleChange}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Hospital Latitude</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="number"
                  step="0.000001"
                  name="latitude"
                  className="form-control"
                  required
                  value={formData.latitude}
                  onChange={handleChange}
                  style={{ paddingLeft: '28px' }}
                />
                <MapPin size={12} style={{ position: 'absolute', left: '8px', top: '14px', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Hospital Longitude</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="number"
                  step="0.000001"
                  name="longitude"
                  className="form-control"
                  required
                  value={formData.longitude}
                  onChange={handleChange}
                  style={{ paddingLeft: '28px' }}
                />
                <MapPin size={12} style={{ position: 'absolute', left: '8px', top: '14px', color: 'var(--text-muted)' }} />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Request Type</label>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px' }}>
                <input
                  type="radio"
                  name="urgency"
                  value="Planned"
                  checked={formData.urgency === 'Planned'}
                  onChange={handleChange}
                  style={{ accentColor: 'var(--success)' }}
                />
                <span className="badge badge-active" style={{ fontSize: '9.5px' }}>Planned Transfusion</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px' }}>
                <input
                  type="radio"
                  name="urgency"
                  value="Emergency"
                  checked={formData.urgency === 'Emergency'}
                  onChange={handleChange}
                  style={{ accentColor: 'var(--primary)' }}
                />
                <span className="badge badge-critical" style={{ fontSize: '9.5px' }}>Emergency (Immediate)</span>
              </label>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
              Planned requests are automatically classified as normal, urgent, or critical from the transfusion date.
            </p>
          </div>

          <div className="form-group" style={{ margin: '20px 0' }}>
            <label className="form-checkbox">
              <input
                type="checkbox"
                name="consent"
                checked={formData.consent}
                onChange={handleChange}
              />
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                I verify that this transfusion schedule is correct. I consent to let HemoAI matching notify eligible donors.
              </span>
            </label>
          </div>

          {error && (
            <div style={{
              background: 'rgba(211, 47, 47, 0.05)',
              border: '1px solid rgba(211, 47, 47, 0.15)',
              borderRadius: '4px',
              padding: '10px',
              color: 'var(--primary)',
              fontSize: '12.5px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', borderRadius: '6px', fontSize: '14px' }}
            disabled={isLoading}
          >
            {isLoading ? 'Triggering Matching Engine...' : 'Submit Request'}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center', marginTop: '16px', fontSize: '11px', color: 'var(--text-muted)' }}>
          <ShieldCheck size={13} className="text-success" /> HIPAA Consent-Aware Secure Form
        </div>
      </div>
    </div>
  );
}
