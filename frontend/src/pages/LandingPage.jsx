import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Activity, Users, ArrowRight, ShieldAlert, Clock, Award } from 'lucide-react';

export default function LandingPage() {
  return (
    <div>
      {/* Hero Section - Light Mode Solid */}
      <section style={{
        background: '#FFFFFF',
        padding: '80px 0 60px 0',
        borderBottom: '1px solid var(--border-color)',
        textAlign: 'center'
      }}>
        <div className="container" style={{ maxWidth: '850px' }}>
          <div className="badge badge-critical" style={{ marginBottom: '16px', padding: '6px 12px' }}>
            <Activity size={12} style={{ marginRight: '4px' }} /> Blood Bridges Automation Platform
          </div>
          
          <h1 className="hero-title">
            AI-Powered Care Coordination & Matching<br/>
            <span style={{ color: 'var(--primary)' }}>Blood Support, Faster.</span>
          </h1>
          
          <p style={{
            fontSize: '16px',
            color: 'var(--text-muted)',
            marginBottom: '32px',
            lineHeight: '1.6',
            maxWidth: '680px',
            margin: '0 auto 32px auto'
          }}>
            HemoLink automates care coordination for Thalassemia patients, families, and regular donors. Our intelligent layer handles smart matches, responses, and escalations in real-time.
          </p>

          <div className="hero-btns">
            <Link to="/emergency" className="btn btn-primary" style={{ padding: '12px 24px', fontSize: '15px', borderRadius: '8px' }}>
              Create Emergency Request <ArrowRight size={16} />
            </Link>
            <Link to="/auth" className="btn btn-secondary" style={{ padding: '12px 24px', fontSize: '15px', borderRadius: '8px' }}>
              Register / Sign Up
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Counter Section - Light Mode */}
      <section style={{ padding: '40px 0', background: '#F8FAFC', borderBottom: '1px solid var(--border-color)' }}>
        <div className="container">
          <div className="grid-4 text-center">
            <div className="glass-card">
              <div style={{ color: 'var(--primary)', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><Heart size={28} fill="var(--primary)" /></div>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0F172A' }}>12,840+</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '12.5px', marginTop: '2px', fontWeight: '500' }}>Lives Protected (Donations)</p>
            </div>
            
            <div className="glass-card">
              <div style={{ color: 'var(--info)', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><Activity size={28} /></div>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0F172A' }}>98.6%</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '12.5px', marginTop: '2px', fontWeight: '500' }}>Bridge Transfusion Success</p>
            </div>

            <div className="glass-card">
              <div style={{ color: 'var(--success)', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><Clock size={28} /></div>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0F172A' }}>&lt; 10m</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '12.5px', marginTop: '2px', fontWeight: '500' }}>Average AI Match Time</p>
            </div>

            <div className="glass-card">
              <div style={{ color: 'var(--accent)', marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><Users size={28} /></div>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0F172A' }}>2,060+</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '12.5px', marginTop: '2px', fontWeight: '500' }}>Active "Blood Bridge" Donors</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section - Light Mode */}
      <section id="how-it-works" style={{ padding: '60px 0', borderBottom: '1px solid var(--border-color)', background: '#FFFFFF' }}>
        <div className="container">
          <h2 style={{ textAlign: 'center', fontSize: '28px', marginBottom: '12px', color: '#0F172A' }}>What is a Blood Bridge?</h2>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', maxWidth: '560px', margin: '0 auto 40px auto', fontSize: '14px', lineHeight: '1.5' }}>
            Thalassemia patients require transfusions every 15-20 days. Instead of finding donors from scratch every cycle, a "Blood Bridge" pairs them with 2-3 dedicated regular donors who rotate cycles.
          </p>

          <div className="grid-3">
            <div className="glass-card" style={{ position: 'relative' }}>
              <span style={{ fontSize: '64px', fontWeight: '800', color: 'rgba(0, 0, 0, 0.03)', position: 'absolute', top: '5px', right: '15px' }}>01</span>
              <h3 style={{ fontSize: '18px', color: 'var(--primary)', marginBottom: '8px' }}>Patient Scheduling</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.5' }}>
                Patients submit their scheduled transfusion dates. The system schedules a rotation sequence for paired donors to distribute donation intervals safely.
              </p>
            </div>

            <div className="glass-card" style={{ position: 'relative' }}>
              <span style={{ fontSize: '64px', fontWeight: '800', color: 'rgba(0, 0, 0, 0.03)', position: 'absolute', top: '5px', right: '15px' }}>02</span>
              <h3 style={{ fontSize: '18px', color: 'var(--info)', marginBottom: '8px' }}>Automated Pre-Matching</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.5' }}>
                HemoAI runs the Smart Matching Engine. Primary and backup donors are automatically identified and sent SMS reminders 7 days before transfusion.
              </p>
            </div>

            <div className="glass-card" style={{ position: 'relative' }}>
              <span style={{ fontSize: '64px', fontWeight: '800', color: 'rgba(0, 0, 0, 0.03)', position: 'absolute', top: '5px', right: '15px' }}>03</span>
              <h3 style={{ fontSize: '18px', color: 'var(--success)', marginBottom: '8px' }}>Closed-Loop Learning</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.5' }}>
                If a donor flags busy, HemoAI logs the decline feedback, dynamically resets donor availability parameters, and immediately alerts the next backup donor.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Human-in-the-Loop Info */}
      <section style={{ padding: '60px 0', background: '#F8FAFC' }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '28px', marginBottom: '16px', color: '#0F172A' }}>Human-in-the-Loop AI</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: '1.6', marginBottom: '16px' }}>
                HemoLink operates on a **Human-in-the-Loop** model. The AI scans the database, verifies compatibility, calculates scores, and drafts messaging campaigns. 
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: '1.6', marginBottom: '24px' }}>
                However, final decisions to call or re-allocate donors always lie with the experienced coordinators of Blood Warriors. This safeguards donor relationships and ensures responsible care.
              </p>
              <div style={{ display: 'flex', gap: '20px' }}>
                <div style={{ borderLeft: '3px solid var(--primary)', paddingLeft: '12px' }}>
                  <div style={{ fontWeight: '700', fontSize: '14px', color: '#0F172A' }}>Consent-Aware</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Verified donor consent and data privacy.</div>
                </div>
                <div style={{ borderLeft: '3px solid var(--success)', paddingLeft: '12px' }}>
                  <div style={{ fontWeight: '700', fontSize: '14px', color: '#0F172A' }}>AWS Secured</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>HIPAA compliant serverless architecture.</div>
                </div>
              </div>
            </div>
            
            <div className="glass-card" style={{ padding: '24px', borderLeft: '4px solid var(--primary)', background: '#FFFFFF' }}>
              <h3 style={{ fontSize: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: '#0F172A' }}>
                <ShieldAlert className="text-primary" /> Active Bridges Status
              </h3>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E2E8F0', paddingBottom: '8px' }}>
                  <span>Active Bridges:</span>
                  <strong className="text-success">80 Verified</strong>
                </li>
                <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E2E8F0', paddingBottom: '8px' }}>
                  <span>Queue Processing:</span>
                  <span className="badge badge-active">Active</span>
                </li>
                <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E2E8F0', paddingBottom: '8px' }}>
                  <span>Donor Fatigue index:</span>
                  <strong style={{ color: 'var(--accent)' }}>Low (14.2%)</strong>
                </li>
                <li style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Connected Coordinators:</span>
                  <span style={{ fontWeight: '600' }}>8 Active Admins</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
