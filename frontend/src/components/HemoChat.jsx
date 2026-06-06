import React, { useState, useRef, useEffect } from 'react';
import { Send, Brain } from 'lucide-react';

export default function HemoChat({ persona = 'donor' }) {
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: persona === 'coordinator' 
        ? "Hello Coordinator. I am HemoAI. I can analyze donor fatigue, draft outreach copy, or review verification queues. How can I assist you?" 
        : persona === 'requester'
          ? "Hello. I am here to help you track your blood request, get the coordinator's number, or explain the status steps. What can I check for you?"
          : "Hi! I am HemoAI. You can ask me about your next eligibility date, how HemoScore works, or for directions to hospital transfusions."
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      let responseText = "I'm processing your request. Please hold on...";
      const text = input.toLowerCase();

      if (persona === 'donor') {
        if (text.includes('eligible') || text.includes('when')) {
          responseText = "According to our records, your last donation was on 2026-03-05. You will become eligible for your next donation in **64 days** (based on the 90-day safety cycle).";
        } else if (text.includes('hemoscore') || text.includes('score')) {
          responseText = "Your **HemoScore is 95%**. This is calculated based on your responsiveness. You have accepted 2 out of 2 matches with an average response time of 4 minutes. Thank you!";
        } else if (text.includes('direction') || text.includes('hospital')) {
          responseText = "Apollo Hospital is located at Jubilee Hills, Road No. 72. You can view the live Google Map route in your matches card, which is approximately **3.2 km** from your registered location.";
        } else {
          responseText = "I can guide you through donor eligibility rules, your current HemoScore, or details regarding your matching hospitals. Could you please specify?";
        }
      } else if (persona === 'requester') {
        if (text.includes('donor') || text.includes('primary') || text.includes('where')) {
          responseText = "Your request **REQ-55102-H** has 3 eligible matched donors. The first donor is currently being contacted. If they do not respond within 4 hours, our AI coordinator will automatically alert the backup donor and volunteer networks.";
        } else if (text.includes('backup') || text.includes('how')) {
          responseText = "A **Backup Donor** is secured in parallel with the primary donor. If the primary donor faces an emergency and cannot show up, the backup donor is pre-notified to immediately take their place, ensuring zero delays.";
        } else {
          responseText = "I can check your current request status, coordinate with your coordinator, or explain how HemoLink keeps your details secure. What would you like to know?";
        }
      } else if (persona === 'coordinator') {
        if (text.includes('draft') || text.includes('whatsapp') || text.includes('outreach')) {
          responseText = "Here is an AI-drafted WhatsApp outreach message:\n\n*\"Dear Rohan, an urgent transfusion is scheduled for Thalassemia patient Aarav M. at Apollo Hospitals (3.2km from you) on 2026-06-06. Since you are O+ eligible and Rohan's primary donor, could you please confirm if you can donate? Tap here to confirm: http://hemolink.org/share/REQ-55102-H\"*";
        } else if (text.includes('fatigue') || text.includes('churn')) {
          responseText = "Analyzing database... **3 donors** are flagged with high fatigue indexes (more than 5 calls in 30 days). I recommend routing the next O+ requests to the Emergency Volunteer Backup queue instead to avoid donor churn.";
        } else {
          responseText = "I can draft outreach messages, analyze donor fatigue indices from the CSV log, or scan the verification queues. What action should I take?";
        }
      }

      setMessages(prev => [...prev, { sender: 'ai', text: responseText }]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '380px', borderLeft: '4px solid var(--info)', background: '#FFFFFF' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            background: 'var(--success-glow)',
            color: 'var(--success)',
            width: '28px',
            height: '28px',
            borderRadius: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(5, 150, 105, 0.1)'
          }}>
            <Brain size={16} />
          </div>
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: '750', color: '#0F172A' }}>HemoAI Copilot</h4>
            <span style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Context: {persona}</span>
          </div>
        </div>
        <span className="badge badge-active" style={{ fontSize: '8.5px', marginLeft: 'auto' }}>Bedrock AI</span>
      </div>

      {/* Messages Box */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        paddingRight: '4px',
        marginBottom: '12px',
        fontSize: '12.5px'
      }}>
        {messages.map((m, idx) => (
          <div key={idx} style={{
            alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '85%',
            background: m.sender === 'user' ? 'var(--primary)' : '#F1F5F9',
            color: m.sender === 'user' ? '#FFF' : 'var(--text-main)',
            borderRadius: '6px',
            padding: '8px 12px',
            border: m.sender === 'user' ? 'none' : '1px solid var(--border-color)',
            whiteSpace: 'pre-line',
            fontWeight: m.sender === 'user' ? '600' : 'normal'
          }}>
            {m.text}
          </div>
        ))}
        {isTyping && (
          <div style={{ alignSelf: 'flex-start', background: '#F8FAFC', padding: '6px 10px', borderRadius: '6px', color: 'var(--text-muted)', fontSize: '11px', border: '1px solid var(--border-color)' }}>
            HemoAI is generating response...
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} style={{ display: 'flex', gap: '6px' }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={persona === 'coordinator' ? "Ask: Draft a WhatsApp outreach message..." : "Ask: When am I eligible to donate?"}
          className="form-control"
          style={{ flex: 1, padding: '8px 10px', fontSize: '13px' }}
        />
        <button type="submit" className="btn btn-primary" style={{ padding: '0 12px' }}>
          <Send size={12} />
        </button>
      </form>
    </div>
  );
}
