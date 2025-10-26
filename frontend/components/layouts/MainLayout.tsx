import React, { ReactNode } from 'react';
import {
  Box,
  Container,
  Flex,
  useColorModeValue,
} from '@chakra-ui/react';
import Navbar from '../../src/layout/Navbar';

interface MainLayoutProps {
  children: ReactNode;
  showNavbar?: boolean;
  fullWidth?: boolean;
}

export default function MainLayout({ 
  children, 
  showNavbar = true,
  fullWidth = false
}: MainLayoutProps) {
  return (
    <Box minH="100vh" bg={useColorModeValue('gray.50', 'gray.900')}>
      {showNavbar && <PublicNavbar />}
      
      <Box as="main" pt={showNavbar ? 4 : 0} pb={8}>
        <Container maxW={fullWidth ? "container.xl" : "container.lg"}>
          {children}
        </Container>
      </Box>
    </Box>
  );
}

// Simple navbar for public pages
function PublicNavbar() {
  const bgColor = useColorModeValue('white', 'gray.900');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  
  return (
    <Box 
      as="nav"
      bg={bgColor}
      borderBottom="1px"
      borderColor={borderColor}
      position="sticky"
      top={0}
      zIndex={10}
      py={4}
    >
      <Container maxW="container.xl">
        <Flex justify="space-between" align="center">
          <Box fontWeight="bold" fontSize="xl">
            SkillSync ATS
          </Box>
          
          <Flex gap={4}>
            <Box as="a" href="/login" fontWeight="medium">
              Login
            </Box>
            <Box as="a" href="/register" fontWeight="medium" color="blue.500">
              Register
            </Box>
          </Flex>
        </Flex>
      </Container>
    </Box>
  );
} 