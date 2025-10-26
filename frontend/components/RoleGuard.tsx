import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/user';
import { Spinner, Flex, Text, Box } from '@chakra-ui/react';
import dynamic from 'next/dynamic';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  redirectUrl?: string;
}

const RoleGuard: React.FC<RoleGuardProps> = ({ 
  children, 
  allowedRoles,
  redirectUrl = '/login'
}) => {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  // Handle client-side mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Only run after component is mounted and auth is not loading
    if (!mounted || loading || redirecting) return;
    
    if (!isAuthenticated) {
      // Prevent multiple redirects
      setRedirecting(true);
      
      // Add return URL if redirecting to login
      const returnPath = redirectUrl === '/login' 
        ? `${redirectUrl}?returnUrl=${encodeURIComponent(router.asPath)}`
        : redirectUrl;
      
      router.push(returnPath);
    } else if (user && !allowedRoles.includes(user.role)) {
      // Prevent multiple redirects
      setRedirecting(true);
      
      // Redirect to appropriate dashboard based on role
      switch (user.role) {
        case UserRole.ADMIN:
          router.push('/admin/dashboard');
          break;
        case UserRole.RECRUITER:
          router.push('/recruiter/dashboard');
          break;
        case UserRole.CANDIDATE:
          router.push('/candidate/dashboard');
          break;
        default:
          router.push('/');
      }
    }
  }, [loading, isAuthenticated, user, router, allowedRoles, mounted, redirectUrl, redirecting]);

  // Don't render anything during SSR to prevent hydration mismatch
  if (!mounted) {
    return null;
  }

  if (loading) {
    return (
      <Flex direction="column" align="center" justify="center" minH="60vh">
        <Spinner size="xl" color="blue.500" thickness="4px" />
        <Text mt={4} fontSize="lg" color="gray.500">Loading...</Text>
      </Flex>
    );
  }

  if (!isAuthenticated || !user || !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
};

// Export as client-side only component to prevent hydration mismatch
export default dynamic(() => Promise.resolve(RoleGuard), { ssr: false }); 