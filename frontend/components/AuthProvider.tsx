import React, { ReactNode } from 'react';
import dynamic from 'next/dynamic';

// This component is deprecated - using context/AuthContext.js instead
// Just a stub to avoid breaking changes
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  // Pass through to the children
  return <>{children}</>;
}

// No SSR for this component
export default dynamic(() => Promise.resolve(AuthProvider), { ssr: false });
