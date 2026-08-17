import { useState } from 'react';
import './index.css';

const AUDIENCES = [
  'Manager', 'Coworker', 'Client', 'Friend', 'Professor', 'Other'
];

const MAX_MESSAGE_LENGTH = 5000;

// --- COMPONENTS ---
const Header = () => (
  <header style={{ marginBottom: '3rem' }}>
    <h1 style={{ 
      fontSize: '2rem', 
      fontWeight: '600', 
      color: 'var(--text-primary)',
      letterSpacing: '-0.02em',
      marginBottom: '0.25rem'
    }}>
      Landing
    </h1>
    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
      A perception-aware message checker. See how it lands.
    </p>
  </header>
);

const ProgressBar = ({ label, value }) => (
  <div style={{ marginBottom: '1.25rem' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: '500', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
      <span>{label}</span>
      <span>{value}%</span>
    </div>
    <div style={{ height: '4px', background: 'var(--border-color)', borderRadius: '2px', overflow: 'hidden' }}>
      <div style={{ width: `${value}%`, height: '100%', background: 'var(--accent-color)', transition: 'width 1s cubic-bezier(0.16, 1, 0.3, 1)' }} />
    </div>
  </div>
);

function App() {
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [status, setStatus] = useState('idle'); // idle, loading, results, error
  const [results, setResults] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleAnalyze = async () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_MESSAGE_LENGTH) return;
    if (!AUDIENCES.includes(audience)) return;

    setStatus('loading');
    setErrorMessage('');
    
    try {
      const response = await fetch('http://127.0.0.1:8000/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: trimmed, audience })
      });

      if (response.status === 429) {
        throw new Error('Too many requests. Please wait a minute and try again.');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || 'Failed to analyze message. Ensure backend is running.');
      }

      const data = await response.json();
      setResults(data);
      setStatus('results');
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message);
      setStatus('error');
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setMessage('');
    setResults(null);
    setErrorMessage('');
  };

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '3rem', paddingTop: '2rem' }}>
      <Header />

      <main>
        
        {/* --- INPUT STATE --- */}
        {status === 'idle' && (
          <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>
                Audience
              </label>
              <select 
                value={audience} 
                onChange={(e) => setAudience(e.target.value)}
                style={{ width: '100%', maxWidth: '250px' }}
              >
                {AUDIENCES.map(aud => (
                  <option key={aud} value={aud}>{aud}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>
                Message Draft
              </label>
              <textarea 
                placeholder="Type your draft here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_MESSAGE_LENGTH}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.35rem', fontSize: '0.75rem', color: message.length > MAX_MESSAGE_LENGTH * 0.9 ? '#ef4444' : 'var(--text-secondary)' }}>
                {message.length} / {MAX_MESSAGE_LENGTH}
              </div>
            </div>

            <div>
              <button 
                className="btn-primary" 
                onClick={handleAnalyze}
                disabled={!message.trim()}
              >
                Analyze Tone
              </button>
            </div>
          </div>
        )}

        {/* --- LOADING STATE --- */}
        {status === 'loading' && (
          <div className="animate-fade-in" style={{ padding: '3rem 0' }}>
            <div style={{ 
              width: '24px', 
              height: '24px', 
              border: '2px solid var(--border-color)', 
              borderTopColor: 'var(--accent-color)', 
              borderRadius: '50%', 
              marginBottom: '1.5rem',
              animation: 'spin 0.8s linear infinite' 
            }} />
            <h3 style={{ fontSize: '1rem', fontWeight: '500', marginBottom: '0.25rem' }}>Analyzing...</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Evaluating tone for {audience.toLowerCase()}.</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {/* --- ERROR STATE --- */}
        {status === 'error' && (
          <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '500', marginBottom: '0.5rem' }}>Analysis Failed</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>{errorMessage}</p>
            <button className="btn-secondary" onClick={() => setStatus('idle')}>
              Go Back
            </button>
          </div>
        )}

        {/* --- RESULTS STATE --- */}
        {status === 'results' && results && (
          <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            
            {/* Top Section: Reaction & Breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
              
              {/* Prediction */}
              <div>
                <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
                  Predicted Reaction ({audience})
                </h4>
                <p style={{ fontSize: '1.25rem', fontWeight: '400', color: 'var(--text-primary)', lineHeight: '1.5', borderLeft: '3px solid var(--text-primary)', paddingLeft: '1rem', marginBottom: '1.5rem' }}>
                  "{results.prediction}"
                </p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                  <span style={{ fontSize: '2rem', fontWeight: '600', letterSpacing: '-0.02em' }}>{results.score}</span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>/ 100 Tone Score</span>
                </div>
              </div>

              {/* Trait Breakdown */}
              <div className="card" style={{ padding: '1.5rem' }}>
                <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1.5rem' }}>
                  Trait Breakdown
                </h4>
                {results.traits.map(trait => (
                  <ProgressBar key={trait.label} label={trait.label} value={trait.value} />
                ))}
              </div>
            </div>

            {/* Alternatives */}
            <div>
              <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
                Alternative Approaches
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {results.alternatives.map((alt, idx) => (
                  <div key={idx} className="card" style={{ padding: '1.25rem' }}>
                    <div style={{ marginBottom: '0.75rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {alt.tone}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.95rem', lineHeight: '1.5', color: 'var(--text-primary)', marginBottom: '1.25rem' }}>
                      {alt.text}
                    </p>
                    <div>
                      <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => {
                        navigator.clipboard.writeText(alt.text);
                      }}>
                        Copy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <button className="btn-secondary" onClick={handleReset}>
                New Analysis
              </button>
            </div>
            
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
