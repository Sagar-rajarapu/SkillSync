import React, { ReactNode } from 'react';
import DashboardLayout from '../../src/layout/DashboardLayout';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <RoleGuard allowedRoles={[UserRole.ADMIN]}>
      <DashboardLayout role={UserRole.ADMIN}>
        {children}
      </DashboardLayout>
    </RoleGuard>
  );
} 