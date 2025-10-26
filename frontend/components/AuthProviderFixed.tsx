import React, { ReactNode } from 'react';
import { AuthContext } from '../hooks/useAuth';
import { useAuthProvider } from '../hooks/useAuth';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProviderFixed({ children }: AuthProviderProps) {
  const auth = useAuthProvider();
  
  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
}

export { AuthProviderFixed as AuthProvider };
export default AuthProviderFixed; 