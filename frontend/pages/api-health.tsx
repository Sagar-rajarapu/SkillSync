import { NextPage } from 'next';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

const ApiHealth: NextPage = () => {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const checkHealth = async () => {
      try {
        // Use our API route instead of directly calling the backend
        const response = await fetch('/api/health');
        if (!response.ok) {
          throw new Error(`API responded with status: ${response.status}`);
        }
        const data = await response.json();
        setHealth(data);
      } catch (err: any) {
        console.error('Health check error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    checkHealth();
  }, []);

  return (
    <div style={{ padding: '2rem', fontFamily: 'Arial, sans-serif', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ color: '#333', borderBottom: '2px solid #f0f0f0', paddingBottom: '0.5rem' }}>API Health Check</h1>
      
      {loading ? (
        <p style={{ fontSize: '1.1rem', color: '#666' }}>Checking API health...</p>
      ) : error ? (
        <div>
          <p style={{ color: 'red', fontWeight: 'bold', fontSize: '1.1rem' }}>Error: {error}</p>
          <p>Frontend is working, but unable to connect to the backend.</p>
          <div style={{ background: '#f8f8f8', padding: '1rem', borderRadius: '4px', marginTop: '1rem' }}>
            <h3>Troubleshooting:</h3>
            <ul style={{ lineHeight: '1.6' }}>
              <li>Make sure the backend server is running on port 8000</li>
              <li>Check CORS settings in the backend</li>
              <li>Verify environment variables are set correctly</li>
            </ul>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ 
            padding: '1rem', 
            borderRadius: '4px',
            background: health.status === 'ok' ? '#e6f7e6' : '#ffebee',
            marginBottom: '1.5rem'
          }}>
            <p style={{ 
              fontSize: '1.2rem', 
              fontWeight: 'bold',
              color: health.status === 'ok' ? 'green' : 'red',
              margin: '0'
            }}>
              Status: {health.status}
            </p>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ background: '#f8f8f8', padding: '1rem', borderRadius: '4px' }}>
              <h3 style={{ margin: '0 0 0.5rem 0' }}>Application Info</h3>
              <p><strong>Environment:</strong> {health.environment}</p>
              <p><strong>Version:</strong> {health.version}</p>
              <p><strong>Timestamp:</strong> {new Date(health.timestamp).toLocaleString()}</p>
            </div>
            
            <div style={{ background: '#f8f8f8', padding: '1rem', borderRadius: '4px' }}>
              <h3 style={{ margin: '0 0 0.5rem 0' }}>Services Status</h3>
              <ul style={{ listStyleType: 'none', padding: '0', margin: '0' }}>
                {Object.entries(health.services).map(([service, status]) => (
                  <li key={service} style={{ marginBottom: '0.5rem' }}>
                    <strong style={{ textTransform: 'capitalize' }}>{service}:</strong> 
                    <span style={{ 
                      color: status === 'ok' ? 'green' : 'red',
                      marginLeft: '0.5rem',
                      fontWeight: 'bold'
                    }}>
                      {status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
      
      <div style={{ marginTop: '2rem' }}>
        <button 
          onClick={() => router.push('/')}
          style={{
            background: '#2563eb',
            color: 'white',
            border: 'none',
            padding: '0.5rem 1rem',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default ApiHealth; 