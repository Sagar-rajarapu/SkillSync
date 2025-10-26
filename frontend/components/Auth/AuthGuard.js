import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../hooks/useAuth';

/**
 * AuthGuard component to protect routes based on authentication and roles
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Components to render if authorized
 * @param {Array<string>} [props.allowedRoles] - List of roles allowed to access this route
 * @param {boolean} [props.requireAuth=true] - Whether authentication is required
 * @param {string} [props.redirectTo='/login'] - Where to redirect if not authorized
 */
export default function AuthGuard({
  children,
  allowedRoles = [],
  requireAuth = true,
  redirectTo = '/login'
}) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    // Wait until authentication state is determined
    if (loading) return;

    // If authentication is required but user is not logged in
    if (requireAuth && !user) {
      // Save the URL they were trying to access
      sessionStorage.setItem('redirectAfterLogin', router.asPath);
      router.push(redirectTo);
      return;
    }

    // If specific roles are required, check if user has permission
    if (user && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      // Redirect based on user role
      if (user.role === 'candidate') {
        router.push('/candidate/dashboard');
      } else if (user.role === 'recruiter') {
        router.push('/recruiter/dashboard');
      } else if (user.role === 'admin') {
        router.push('/admin/dashboard');
      } else {
        router.push('/');
      }
    }
  }, [user, loading, requireAuth, allowedRoles, redirectTo, router]);

  // Show nothing while checking authentication
  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  // If authentication is required and user is not authenticated, don't render children
  if (requireAuth && !user) {
    return null;
  }

  // If roles are specified and user doesn't have required role, don't render children
  if (user && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return null;
  }

  // User is authenticated and authorized, render children
  return <>{children}</>;
} 