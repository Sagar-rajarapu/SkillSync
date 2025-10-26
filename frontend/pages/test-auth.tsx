import React from 'react';
import { useAuth } from '../src/contexts/AuthContext';
import { AuthProvider } from '../components/AuthProvider';

// Component that uses the useAuth hook
const AuthTestComponent = () => {
  const { isAuthenticated, user, loading, error } = useAuth();

  if (loading) {
    return <div>Loading authentication state...</div>;
  }

  return (
    <div>
      <h2>Auth Test Component</h2>
      <p>Authentication Status: {isAuthenticated ? 'Authenticated' : 'Not Authenticated'}</p>
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {user && (
        <div>
          <h3>User Info:</h3>
          <pre>{JSON.stringify(user, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

// Page that wraps the test component with AuthProvider
const TestAuthPage = () => {
  return (
    <AuthProvider>
      <div>
        <h1>Auth Provider Test Page</h1>
        <AuthTestComponent />
      </div>
    </AuthProvider>
  );
};

export default TestAuthPage; 