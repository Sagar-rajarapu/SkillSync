import React, { ReactNode } from 'react';
import DashboardLayout from '../../src/layout/DashboardLayout';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';

interface CandidateLayoutProps {
  children: ReactNode;
}

export default function CandidateLayout({ children }: CandidateLayoutProps) {
  // Temporarily disable RoleGuard to allow dashboard access without auth
  return (
    <DashboardLayout role={UserRole.CANDIDATE}>
      {children}
    </DashboardLayout>
  );
} 