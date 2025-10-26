import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import { Box, Center, Spinner } from '@chakra-ui/react';
import { UserRole } from '../types/user';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { user, loading: isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        // Redirect to login page with return URL
        const returnUrl = encodeURIComponent(router.asPath);
        router.push(`/login?returnUrl=${returnUrl}`);
        return null;
      }

      if (allowedRoles && user && !allowedRoles.includes(user.role as UserRole)) {
        // Redirect to appropriate dashboard if user doesn't have required role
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
            router.push('/dashboard');
        }
      }
    }
  }, [isLoading, isAuthenticated, user, router, allowedRoles]);

  if (isLoading) {
    return (
      <Center h="100vh">
        <Spinner size="xl" color="blue.500" />
      </Center>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role as UserRole)) {
    return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
