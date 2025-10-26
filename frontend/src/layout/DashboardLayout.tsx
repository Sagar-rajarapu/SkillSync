import React, { ReactNode, useEffect } from 'react';
import {
  Box,
  Flex,
  useColorModeValue,
  Drawer,
  DrawerContent,
  useDisclosure,
} from '@chakra-ui/react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/router';
import { UserRole } from '../../types/user';

interface DashboardLayoutProps {
  children: ReactNode;
  role: UserRole;
}

export default function DashboardLayout({ children, role }: DashboardLayoutProps) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();
  
  // Redirect if not authenticated or wrong role
  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push('/login');
      } else if (user && user.role !== role) {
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
    }
  }, [loading, isAuthenticated, user, router, role]);

  // Don't render anything during loading or if wrong role
  if (loading || !isAuthenticated || (user && user.role !== role)) {
    return null;
  }

  return (
    <Box minH="100vh" bg={useColorModeValue('gray.50', 'gray.900')}>
      <Sidebar
        userRole={role}
        onClose={onClose}
        display={{ base: 'none', md: 'block' }}
      />
      <Drawer
        isOpen={isOpen}
        placement="left"
        onClose={onClose}
        returnFocusOnClose={false}
        onOverlayClick={onClose}
        size="full"
      >
        <DrawerContent>
          <Sidebar userRole={role} onClose={onClose} />
        </DrawerContent>
      </Drawer>
      
      {/* Main content area */}
      <Box ml={{ base: 0, md: 60 }} transition=".3s ease">
        <Navbar onOpen={onOpen} />
        <Box p="4">
          {children}
        </Box>
      </Box>
    </Box>
  );
}
