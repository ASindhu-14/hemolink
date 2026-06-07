import { useState, useEffect } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { Clock, Users, RefreshCw, PhoneCall, Brain, Sparkles, AlertTriangle, Share2, ClipboardCopy, CheckCircle, Info, Database, FileSpreadsheet } from 'lucide-react';
import HemoChat from '../components/HemoChat';
import { createMatchesForRequest, getActiveRequests, getDashboardSummary } from '../api/hemolinkApi';

// Register ChartJS
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement);

const toDisplayBloodGroup = (bloodGroup = '') => bloodGroup
  .replace('+', ' Positive')
  .replace('-', ' Negative');

const capitalize = (value = '') => value.charAt(0).toUpperCase() + value.slice(1);

const mapApiRequest = (request) => ({
  id: request.request_id,
  patientName: request.contact_name || 'Patient',
  bloodGroup: toDisplayBloodGroup(request.blood_group),
  units: request.quantity_required,
  hospital: request.hospital_name || 'Hospital not provided',
  urgency: capitalize(request.urgency),
  date: request.expected_next_transfusion || request.created_at?.slice(0, 10),
  status: request.status === 'matched' ? 'Primary Donor Assigned' : 'Searching',
  age: 'N/A',
  relationship: request.request_type || 'Request',
  source: 'aws'
});

export default function CoordinatorDashboard() {
  const [activeTab, setActiveTab] = useState('monitoring');
  const [isLoading, setIsLoading] = useState(false);
  const [requests, setRequests] = useState([]);
  const [selectedReq, setSelectedReq] = useState(null);
  const [matches, setMatches] = useState([]);
  const [awsSummary, setAwsSummary] = useState(null);
  const [summaryStatus, setSummaryStatus] = useState('loading');
  
  // Real-time parsed CSV stats
  const [csvStats, setCsvStats] = useState({
    totalRows: 7033,
    emergencyDonors: 2385,
    bridgeDonors: 2061,
    volunteers: 83,
    patients: 84,
    guests: 2420,
    activeDonors: 6351,
    inactiveDonors: 682,
    eligible: 6464,
    notEligible: 569,
    avgCallsRatio: 1.85
  });

  const stats = {
    activeRequests: awsSummary?.active_requests ?? requests.filter(r => r.status !== 'Completed').length,
    criticalRequests: awsSummary?.critical_requests ?? requests.filter(r => r.urgency === 'Critical' && r.status !== 'Completed').length,
    avgMatchTime: '8.4 mins',
    availableDonors: awsSummary?.available_donors ?? csvStats.eligible,
    networkHealth: 94
  };

  // Load requests and Fetch/Parse Dataset.csv
  useEffect(() => {
    // 1. Load requests history
    const history = localStorage.getItem('hemo_requests_history');
    if (history) {
      setRequests(JSON.parse(history));
    } else {
      const initial = [
        { id: 'REQ-55102-H', patientName: 'Aarav Mehta', bloodGroup: 'O Positive', units: 2, hospital: 'Apollo Hospital', urgency: 'Critical', date: '2026-06-06', status: 'Searching', age: 24, relationship: 'Self' },
        { id: 'REQ-77810-K', patientName: 'Sujata Reddy', bloodGroup: 'A Negative', units: 1, hospital: 'NIMS, Hyderabad', urgency: 'Critical', date: '2026-06-06', status: 'Primary Donor Assigned', age: 8, relationship: 'Mother' },
        { id: 'REQ-91023-B', patientName: 'Ramu K.', bloodGroup: 'B Positive', units: 3, hospital: 'Care Hospital', urgency: 'Urgent', date: '2026-06-05', status: 'Completed', age: 45, relationship: 'Sibling' }
      ];
      localStorage.setItem('hemo_requests_history', JSON.stringify(initial));
      setRequests(initial);
    }

    // 2. Fetch live operational summary and parse Dataset.csv.
    fetchDashboardSummary();
    fetchActiveRequests();
    fetchDataset();
  }, []);

  // Smooth scroll to request inspector panel on mobile when request is selected
  useEffect(() => {
    if (selectedReq && window.innerWidth <= 768) {
      const inspectorEl = document.getElementById('request-inspector-panel');
      if (inspectorEl) {
        inspectorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [selectedReq]);

  async function fetchDashboardSummary() {
    setSummaryStatus('loading');

    try {
      const data = await getDashboardSummary();
      if (!data.summary || typeof data.summary !== 'object') {
        throw new Error('Dashboard summary response is missing the summary object');
      }

      setAwsSummary(data.summary);
      setSummaryStatus('live');
    } catch (err) {
      console.error('Error fetching dashboard summary:', err);
      setSummaryStatus('fallback');
    }
  }

  async function fetchActiveRequests() {
    try {
      const data = await getActiveRequests();
      const liveRequests = (data.requests || []).map(mapApiRequest);
      setRequests(liveRequests);
      setSelectedReq((current) => {
        if (!current) return null;
        return liveRequests.find((request) => request.id === current.id) || null;
      });
    } catch (err) {
      console.error('Error fetching active requests; keeping local fallback:', err);
    }
  }

  async function fetchDataset() {
    try {
      const response = await fetch('/Dataset.csv');
      if (!response.ok) {
        console.warn('Dataset.csv could not be fetched. Falling back to cached stats.');
        return;
      }
      const text = await response.text();
      const lines = text.split('\n');
      if (lines.length < 2) return;
      
      const cleanValue = (val) => val ? val.trim().replace(/^"|"$/g, '') : '';
      
      const headers = lines[0].split(',').map(cleanValue);
      const roleIdx = headers.indexOf('role');
      const activeStatusIdx = headers.indexOf('user_donation_active_status');
      const eligibilityIdx = headers.indexOf('eligibility_status');
      const ratioIdx = headers.indexOf('calls_to_donations_ratio');

      let computed = {
        totalRows: 0,
        emergencyDonors: 0,
        bridgeDonors: 0,
        volunteers: 0,
        patients: 0,
        guests: 0,
        activeDonors: 0,
        inactiveDonors: 0,
        eligible: 0,
        notEligible: 0,
        sumRatio: 0,
        ratioCount: 0
      };

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cells = line.split(',').map(cleanValue);
        if (cells.length < headers.length) continue;

        computed.totalRows++;
        const role = cells[roleIdx];
        const activeStatus = cells[activeStatusIdx];
        const eligibility = cells[eligibilityIdx];
        const ratioStr = cells[ratioIdx];

        if (role === 'Emergency Donor') computed.emergencyDonors++;
        else if (role === 'Bridge Donor') computed.bridgeDonors++;
        else if (role === 'Volunteer') computed.volunteers++;
        else if (role === 'Patient') computed.patients++;
        else if (role === 'Guest') computed.guests++;

        if (activeStatus === 'Active') computed.activeDonors++;
        else if (activeStatus === 'Inactive') computed.inactiveDonors++;

        if (eligibility === 'eligible') computed.eligible++;
        else if (eligibility === 'not eligible') computed.notEligible++;

        if (ratioStr) {
          const val = parseFloat(ratioStr);
          if (!isNaN(val)) {
            computed.sumRatio += val;
            computed.ratioCount++;
          }
        }
      }

      setCsvStats({
        totalRows: computed.totalRows,
        emergencyDonors: computed.emergencyDonors,
        bridgeDonors: computed.bridgeDonors,
        volunteers: computed.volunteers,
        patients: computed.patients,
        guests: computed.guests,
        activeDonors: computed.activeDonors,
        inactiveDonors: computed.inactiveDonors,
        eligible: computed.eligible,
        notEligible: computed.notEligible,
        avgCallsRatio: computed.ratioCount > 0 ? parseFloat((computed.sumRatio / computed.ratioCount).toFixed(2)) : 1.85
      });
      console.log('Dataset parsed successfully:', computed);
    } catch (err) {
      console.error('Error fetching/parsing CSV:', err);
    }
  }

  const handleFetchMatches = async (req) => {
    setSelectedReq(req);
    setIsLoading(true);

    try {
      const data = await createMatchesForRequest(req.id);
      setMatches((data.matches || []).map((match) => ({
        matchId: match.match_id,
        donorId: match.donor_user_id,
        name: `Donor ${match.donor_user_id?.slice(-6) || ''}`,
        bloodGroup: toDisplayBloodGroup(match.blood_group),
        distance: `${match.distance_km} km`,
        eligibility: capitalize(match.eligibility_status),
        callsToDonation: 'Not available',
        willingness: match.match_score,
        matchScore: match.match_score,
        explanation: match.explanation
      })));
      await fetchDashboardSummary();
    } catch (err) {
      console.error('Error creating donor matches:', err);
      setMatches([]);
      alert(err.message || 'Unable to create matches for this request.');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusSteps = (status) => {
    const steps = [
      'Created',
      'Searching',
      'Contacted',
      'Primary Assigned',
      'Backup Assigned',
      'Scheduled',
      'Completed'
    ];
    
    let activeIndex = 0;
    if (status === 'Created') activeIndex = 0;
    else if (status === 'Searching') activeIndex = 1;
    else if (status === 'Donors Contacted' || status === 'Contacted') activeIndex = 2;
    else if (status === 'Primary Donor Assigned' || status === 'Primary Assigned') activeIndex = 3;
    else if (status === 'Backup Donor Assigned' || status === 'Backup Assigned') activeIndex = 4;
    else if (status === 'Treatment Scheduled' || status === 'Scheduled') activeIndex = 5;
    else if (status === 'Completed') activeIndex = 6;

    return { steps, activeIndex };
  };

  // Chart Data 1: Blood Mismatch Doughnut
  const doughnutData = {
    labels: ['O Positive', 'A Positive', 'B Positive', 'AB Positive', 'Negatives (All)'],
    datasets: [{
      data: [45, 25, 20, 5, 5],
      backgroundColor: ['#D32F2F', '#F59E0B', '#10B981', '#0EA5E9', '#8B5CF6'],
      borderWidth: 1,
      borderColor: '#E2E8F0'
    }]
  };

  // Chart Data 2: Decline Reason analysis (Failure Learning logs)
  const barData = {
    labels: ['Distance too far', 'Busy / Work', 'Health Check Fail', 'Unreachable', 'Fatigue / Recent Call'],
    datasets: [{
      label: 'Declined Count (This Month)',
      data: [321, 240, 185, 98, 45],
      backgroundColor: 'rgba(211, 47, 47, 0.7)',
      borderColor: 'var(--primary)',
      borderWidth: 1
    }]
  };

  // Chart Data 3: Time Latency Trend Line
  const lineData = {
    labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'This Week (AI Active)'],
    datasets: [
      {
        label: 'Manual Match Time (hrs)',
        data: [4.2, 3.8, 4.5, 4.0, 3.9],
        borderColor: '#94A3B8',
        borderDash: [4, 4],
        fill: false,
        tension: 0.1
      },
      {
        label: 'HemoAI Match Time (mins)',
        data: [18.4, 15.2, 12.1, 9.8, 8.4],
        borderColor: '#D32F2F',
        fill: false,
        tension: 0.1
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#475569', font: { family: 'Inter', size: 11, weight: 'bold' } }
      }
    },
    scales: {
      x: { grid: { color: '#E2E8F0' }, ticks: { color: '#475569', font: { size: 10 } } },
      y: { grid: { color: '#E2E8F0' }, ticks: { color: '#475569', font: { size: 10 } } }
    }
  };

  return (
    <div className="container dashboard-container">
      
      {/* Page Header */}
      <div className="flex-between" style={{ marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '850', display: 'flex', alignItems: 'center', gap: '6px', color: '#0F172A' }}>
            <Brain className="text-primary" size={24} /> Coordinator Command Center
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Flagship interface for Blood Bridge allocations, volunteer status, and automated matching.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={fetchDashboardSummary}
          disabled={summaryStatus === 'loading'}
          style={{ padding: '7px 10px', fontSize: '11px' }}
          title={awsSummary?.generated_at ? `Generated ${new Date(awsSummary.generated_at).toLocaleString()}` : 'Refresh AWS dashboard summary'}
        >
          <RefreshCw size={12} className={summaryStatus === 'loading' ? 'spin' : ''} />
          {summaryStatus === 'live' ? 'AWS Live' : summaryStatus === 'loading' ? 'Loading AWS' : 'Local Fallback'}
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid-4" style={{ marginBottom: '24px' }}>
        <div className="glass-card" style={{ background: '#FFFFFF' }}>
          <div className="flex-between">
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Active Requests</span>
            <span className="badge badge-critical" style={{ fontSize: '8.5px' }}>{stats.criticalRequests} Critical</span>
          </div>
          <h2 style={{ fontSize: '28px', marginTop: '6px', color: '#0F172A' }}>{stats.activeRequests}</h2>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Across regional centers</div>
        </div>

        <div className="glass-card" style={{ background: '#FFFFFF' }}>
          <div className="flex-between">
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Avg Match Time</span>
            <Clock size={15} className="text-primary" />
          </div>
          <h2 style={{ fontSize: '28px', marginTop: '6px', color: '#0F172A' }}>{stats.avgMatchTime}</h2>
          <div style={{ fontSize: '11px', color: 'var(--success)', marginTop: '2px', fontWeight: '600' }}>
            72% faster match rate
          </div>
        </div>

        <div className="glass-card" style={{ background: '#FFFFFF' }}>
          <div className="flex-between">
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Available Donors</span>
            <Users size={15} style={{ color: 'var(--info)' }} />
          </div>
          <h2 style={{ fontSize: '28px', marginTop: '6px', color: '#0F172A' }}>{stats.availableDonors}</h2>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Active and eligible</div>
        </div>

        <div className="glass-card" style={{ borderLeft: '4px solid var(--accent)', background: '#FFFFFF' }}>
          <div className="flex-between">
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>Network Health</span>
            <Sparkles size={15} style={{ color: 'var(--accent)' }} />
          </div>
          <h2 style={{ fontSize: '28px', marginTop: '6px', color: '#0F172A' }}>{stats.networkHealth}%</h2>
          <div style={{ fontSize: '11px', color: 'var(--success)', marginTop: '2px', fontWeight: '600' }}>Optimal levels</div>
        </div>
      </div>

      {/* NEW: Dynamic Demographics Panel parsed from Dataset.csv */}
      <div className="glass-card" style={{ background: '#FFFFFF', marginBottom: '24px', borderTop: '4px solid var(--info)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
          <Database size={18} className="text-info" />
          <h3 style={{ fontSize: '15px', color: '#0F172A', fontWeight: '750' }}>Live Dataset Statistics (Parsed from Dataset.csv)</h3>
          <span className="badge badge-active" style={{ fontSize: '9px', marginLeft: 'auto', background: '#E0F2FE', color: '#0369A1' }}>
            <FileSpreadsheet size={10} style={{ marginRight: '3px' }} /> Dynamic Parsing
          </span>
        </div>

        <div className="grid-stats-2x2" style={{ gap: '16px' }}>
          <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>EMERGENCY DONORS</div>
            <h3 style={{ fontSize: '22px', color: '#0F172A', marginTop: '4px' }}>{csvStats.emergencyDonors}</h3>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>HemaLink One-Time</div>
          </div>
          
          <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>BRIDGE DONORS</div>
            <h3 style={{ fontSize: '22px', color: '#0F172A', marginTop: '4px' }}>{csvStats.bridgeDonors}</h3>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>Paired cycles</div>
          </div>

          <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>REGISTERED GUESTS</div>
            <h3 style={{ fontSize: '22px', color: '#0F172A', marginTop: '4px' }}>{csvStats.guests}</h3>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>Potential pool</div>
          </div>

          <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>THALASSEMIA PATIENTS</div>
            <h3 style={{ fontSize: '22px', color: '#0F172A', marginTop: '4px' }}>{csvStats.patients}</h3>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>Active care</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '16px' }}>
          <div style={{ flex: '1 1 200px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC', padding: '10px 14px', borderRadius: '6px', fontSize: '12.5px', border: '1px solid var(--border-color)' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Active Donors:</span>
            <strong className="text-success">{csvStats.activeDonors}</strong>
          </div>
          <div style={{ flex: '1 1 200px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC', padding: '10px 14px', borderRadius: '6px', fontSize: '12.5px', border: '1px solid var(--border-color)' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Inactive Donors:</span>
            <strong className="text-primary">{csvStats.inactiveDonors}</strong>
          </div>
          <div style={{ flex: '1 1 200px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC', padding: '10px 14px', borderRadius: '6px', fontSize: '12.5px', border: '1px solid var(--border-color)' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Avg Calls-to-Donations:</span>
            <strong>{csvStats.avgCallsRatio}</strong>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="coordinator-tabs">
        {[
          { id: 'monitoring', label: 'Request Monitoring & Matching' },
          { id: 'insights', label: 'Predictive Insights & Charts' },
          { id: 'learning', label: 'Failure Learning logs' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent',
              padding: '10px 2px',
              fontSize: '13.5px',
              fontWeight: activeTab === tab.id ? '700' : '600',
              color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-muted)',
              cursor: 'pointer',
              marginBottom: '-2px',
              transition: 'var(--transition)',
              flexShrink: 0,
              whiteSpace: 'nowrap'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panel 1: Request Monitoring */}
      {activeTab === 'monitoring' && (
        <div className="dashboard-grid-coordinator" style={{ alignItems: 'start' }}>
          
          {/* Active list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '15px', color: '#0F172A', fontWeight: '700' }}>Incoming Requests Queue</h3>
            
            {/* Desktop Table View */}
            <div className="table-container history-table-desktop">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Patient</th>
                    <th>Group</th>
                    <th>Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr
                      key={req.id}
                      style={{ cursor: 'pointer', background: selectedReq?.id === req.id ? '#F1F5F9' : '#FFFFFF' }}
                      onClick={() => handleFetchMatches(req)}
                    >
                      <td style={{ fontFamily: 'monospace' }}>{req.id}</td>
                      <td>{req.patientName}</td>
                      <td><strong className="text-primary">{req.bloodGroup}</strong></td>
                      <td>
                        <span className={`badge ${req.urgency === 'Critical' ? 'badge-critical' : 'badge-warning'}`} style={{ fontSize: '9px' }}>
                          {req.urgency}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="history-list-mobile">
              {requests.map((req) => (
                <div
                  key={req.id}
                  onClick={() => handleFetchMatches(req)}
                  className="glass-card"
                  style={{
                    cursor: 'pointer',
                    padding: '12px 14px',
                    background: selectedReq?.id === req.id ? '#F1F5F9' : '#FFFFFF',
                    borderLeft: selectedReq?.id === req.id ? '4px solid var(--primary)' : '1px solid var(--border-color)'
                  }}
                >
                  <div className="flex-between" style={{ marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>{req.id}</span>
                    <span className={`badge ${req.urgency === 'Critical' ? 'badge-critical' : 'badge-warning'}`} style={{ fontSize: '9px' }}>
                      {req.urgency}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
                    Patient: {req.patientName}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Group: <strong className="text-primary">{req.bloodGroup}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Matches Panel */}
          <div>
            <h3 style={{ fontSize: '15px', color: '#0F172A', marginBottom: '16px', fontWeight: '700' }}>
              Request Inspector & Match Recommendations
            </h3>

             {selectedReq ? (
              <div id="request-inspector-panel" className="glass-card glow" style={{ borderLeft: '4px solid var(--primary)', background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                {/* 1. Request Info and Tracking Status Bar */}
                <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                  <div className="flex-between" style={{ marginBottom: '8px' }}>
                    <h4 style={{ fontSize: '16px', color: '#0F172A', fontWeight: '800' }}>{selectedReq.patientName} ({selectedReq.age}y, {selectedReq.relationship})</h4>
                    <span className="badge badge-active">Active Request</span>
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <span>Blood: <strong className="text-primary">{selectedReq.bloodGroup}</strong></span>
                    <span>Units: <strong>{selectedReq.units}</strong></span>
                    <span>Hospital: <strong>{selectedReq.hospital}</strong></span>
                  </div>

                  {/* Dynamic Status Progress Tracker Bar */}
                  <div style={{ marginTop: '20px' }}>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px' }}>REAL-TIME STATUS TRACKER</div>
                    <div className="status-tracker mini" style={{ margin: '10px 0' }}>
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
                  </div>
                </div>

                {/* 2. Public Shareable Link Panel */}
                <div style={{
                  background: '#F8FAFC',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  padding: '12px 14px'
                }}>
                  <div className="flex-between" style={{ marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '750', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Share2 size={13} className="text-primary" /> Public Share Link
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Disables once donors secure</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}/share/${selectedReq.id}`}
                      className="form-control"
                      style={{ flex: 1, background: '#FFFFFF', border: '1px solid #CBD5E1', fontFamily: 'monospace', fontSize: '11px', padding: '6px 10px' }}
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/share/${selectedReq.id}`);
                        alert('Copied Share link!');
                      }}
                      className="btn btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '3px' }}
                    >
                      <ClipboardCopy size={12} /> Copy
                    </button>
                  </div>
                </div>

                {/* 3. AI Matches Recommendations */}
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '10px' }}>RECOMMENDED ELIGIBLE DONORS</div>
                  {isLoading ? (
                    <div style={{ textAlign: 'center', padding: '24px' }}>
                      <div className="pulse-critical" style={{ width: '20px', height: '20px', background: 'var(--primary)', borderRadius: '50%', margin: '0 auto 8px auto' }}></div>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Calculating matches...</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {matches.map((m, idx) => (
                        <div key={m.donorId} style={{
                          background: '#F8FAFC',
                          border: '1px solid var(--border-color)',
                          borderRadius: '6px',
                          padding: '10px 12px'
                        }}>
                          <div className="flex-between" style={{ marginBottom: '4px' }}>
                            <span style={{ fontWeight: '700', fontSize: '13px', color: '#0F172A' }}>#{idx+1} {m.name}</span>
                            <span className="badge badge-warning" style={{ fontSize: '8.5px' }}>Score: {m.matchScore}%</span>
                          </div>
                          <div style={{ display: 'flex', gap: '10px', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            <span>Dist: <strong>{m.distance}</strong></span>
                            <span>Call-to-Donation Ratio: <strong>{m.callsToDonation}</strong></span>
                          </div>
                          <p style={{ fontSize: '11.5px', color: '#475569', background: '#FEF2F2', padding: '6px 8px', borderRadius: '4px', borderLeft: '2px solid var(--primary)', fontStyle: 'italic', lineHeight: '1.4' }}>
                            {m.explanation}
                          </p>
                          
                          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                            <span className="badge badge-active" style={{ padding: '4px 8px', fontSize: '10px' }}>
                              <PhoneCall size={10} /> Outreach queued
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="glass-card info-card text-center" style={{ color: 'var(--text-muted)', background: '#FFFFFF' }}>
                Select an active patient request from the queue to run matches and view share links.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Panel 2: AI Predictive Analytics & Insights */}
      {activeTab === 'insights' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div className="grid-3">
            <div className="glass-card" style={{ borderLeft: '4px solid var(--primary)', background: '#FFFFFF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <AlertTriangle className="text-primary" size={16} />
                <h4 style={{ fontSize: '13.5px', color: '#0F172A', fontWeight: '750' }}>High Fatigue Donors (Alert)</h4>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                **3 donors** have exceeded the fatigue threshold (calls-to-donation ratio &gt; 3.0). Recommended to bypass O+ matches to avoid churn.
              </p>
            </div>

            <div className="glass-card" style={{ borderLeft: '4px solid var(--success)', background: '#FFFFFF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <CheckCircle className="text-success" size={16} />
                <h4 style={{ fontSize: '13.5px', color: '#0F172A', fontWeight: '750' }}>Likely Available Donors</h4>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                **{csvStats.eligible} donors** are in O+ / A+ groups with high HemoScores (&gt; 90%) and reside within 5km of Apollo Hospital. Ready for rotation.
              </p>
            </div>

            <div className="glass-card" style={{ borderLeft: '4px solid var(--info)', background: '#FFFFFF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <Info className="text-info" size={16} />
                <h4 style={{ fontSize: '13.5px', color: '#0F172A', fontWeight: '750' }}>Bridges Coverage index</h4>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                **92%** of regular patients have assigned primary and backup donors. 8 cases need backup allocation this week.
              </p>
            </div>
          </div>

          <div className="grid-2">
            <div className="glass-card" style={{ height: '300px', display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
              <h3 style={{ fontSize: '14px', marginBottom: '12px', color: '#0F172A', fontWeight: '700' }}>Blood Group Supply/Demand Mismatch</h3>
              <div style={{ flex: 1, position: 'relative' }}>
                <Doughnut data={doughnutData} options={chartOptions} />
              </div>
            </div>

            <div className="glass-card" style={{ height: '300px', display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
              <h3 style={{ fontSize: '14px', marginBottom: '12px', color: '#0F172A', fontWeight: '700' }}>AI Match Latency Speeds (vs Manual)</h3>
              <div style={{ flex: 1, position: 'relative' }}>
                <Line data={lineData} options={chartOptions} />
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ height: '260px', display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
            <h3 style={{ fontSize: '14px', marginBottom: '12px', color: '#0F172A', fontWeight: '700' }}>Decline Reasons Capture (Failure Analysis Logs)</h3>
            <div style={{ flex: 1, position: 'relative' }}>
              <Bar data={barData} options={chartOptions} />
            </div>
          </div>
        </div>
      )}

      {/* Tab Panel 3: Failure Learning Engine logs */}
      {activeTab === 'learning' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '15px', color: '#0F172A', fontWeight: '700' }}>Failure Logs & Dynamic Weights Adjustments</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
              Logs of declined calls and the corresponding weight adjustments calculated by HemoAI.
            </p>
          </div>

          {/* Desktop Table View */}
          <div className="table-container history-table-desktop">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Donor ID</th>
                  <th>Request ID</th>
                  <th>Failure Reason</th>
                  <th>AI Action Taken / Heuristic Adjustment</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>2026-06-06 21:30:10</td>
                  <td style={{ fontFamily: 'monospace' }}>usr_891a2e</td>
                  <td style={{ fontFamily: 'monospace' }}>REQ-55102-H</td>
                  <td className="text-primary" style={{ fontWeight: '600' }}>"Distance too far"</td>
                  <td>Temporarily decreased distance radius weight (reduced by 15%) for matching calculations.</td>
                </tr>
                <tr>
                  <td>2026-06-06 18:24:12</td>
                  <td style={{ fontFamily: 'monospace' }}>usr_67112c</td>
                  <td style={{ fontFamily: 'monospace' }}>REQ-77810-K</td>
                  <td className="text-warning" style={{ fontWeight: '600' }}>"Health issue - cold"</td>
                  <td>Set donor status to **Not Eligible** for 14 days. Reset `next_eligible_date` = 2026-06-20.</td>
                </tr>
                <tr>
                  <td>2026-06-05 10:14:00</td>
                  <td style={{ fontFamily: 'monospace' }}>usr_0091aa</td>
                  <td style={{ fontFamily: 'monospace' }}>REQ-91023-B</td>
                  <td className="text-muted" style={{ fontWeight: '600' }}>No Response (3 times)</td>
                  <td>Set donor status to **Inactive** (calls-to-donations-ratio exceeded critical fatigue limits).</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="history-list-mobile">
            {[
              {
                time: '2026-06-06 21:30:10',
                donorId: 'usr_891a2e',
                reqId: 'REQ-55102-H',
                reason: '"Distance too far"',
                reasonClass: 'text-primary',
                action: 'Temporarily decreased distance radius weight (reduced by 15%) for matching calculations.'
              },
              {
                time: '2026-06-06 18:24:12',
                donorId: 'usr_67112c',
                reqId: 'REQ-77810-K',
                reason: '"Health issue - cold"',
                reasonClass: 'text-warning',
                action: 'Set donor status to Not Eligible for 14 days. Reset next_eligible_date = 2026-06-20.'
              },
              {
                time: '2026-06-05 10:14:00',
                donorId: 'usr_0091aa',
                reqId: 'REQ-91023-B',
                reason: 'No Response (3 times)',
                reasonClass: 'text-muted',
                action: 'Set donor status to Inactive (calls-to-donations-ratio exceeded critical fatigue limits).'
              }
            ].map((log, index) => (
              <div key={index} className="glass-card" style={{ padding: '14px', background: '#FFFFFF', borderLeft: '3px solid var(--info)' }}>
                <div className="flex-between" style={{ marginBottom: '6px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{log.time}</span>
                  <span className={log.reasonClass} style={{ fontSize: '12px', fontWeight: '700' }}>{log.reason}</span>
                </div>
                <div style={{ display: 'flex', gap: '10px', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                  <span>Donor: <strong style={{ fontFamily: 'monospace' }}>{log.donorId}</strong></span>
                  <span>Req: <strong style={{ fontFamily: 'monospace' }}>{log.reqId}</strong></span>
                </div>
                <p style={{ fontSize: '12px', color: '#475569', background: '#F8FAFC', padding: '8px', borderRadius: '4px', borderLeft: '2px solid var(--info)', margin: 0, lineHeight: '1.4' }}>
                  {log.action}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Helper */}
      <div style={{ marginTop: '30px' }}>
        <HemoChat persona="coordinator" />
      </div>
    </div>
  );
}
