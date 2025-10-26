import React, { ReactNode } from 'react';
import DashboardLayout from '../../src/layout/DashboardLayout';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';

interface RecruiterLayoutProps {
  children: ReactNode;
}

export default function RecruiterLayout({ children }: RecruiterLayoutProps) {
  return (
    <RoleGuard allowedRoles={[UserRole.RECRUITER]}>
      <DashboardLayout role={UserRole.RECRUITER}>
        {children}
      </DashboardLayout>
    </RoleGuard>
  );
} 