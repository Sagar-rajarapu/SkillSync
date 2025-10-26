import React, { ReactNode } from 'react';
import { Box, Container, Flex, useColorMode, IconButton, useColorModeValue, HStack } from '@chakra-ui/react';
import { FiMoon, FiSun } from 'react-icons/fi';
import { motion } from 'framer-motion';
import NavbarFixed from '../../components/NavbarFixed';
import { useRouter } from 'next/router';

interface MainLayoutProps {
  children: ReactNode;
}

const MotionBox = motion(Box);

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { colorMode, toggleColorMode } = useColorMode();
  const router = useRouter();
  const bgColor = useColorModeValue('gray.50', 'gray.900');
  
  // Skip navbar on auth pages
  const isAuthPage = 
    router.pathname === '/login' || 
    router.pathname === '/register' || 
    router.pathname === '/forgot-password' || 
    router.pathname === '/reset-password';
  
  return (
    <Flex direction="column" minH="100vh">
      {!isAuthPage && <NavbarFixed />}
      
      {/* Page content */}
      <MotionBox 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        flex="1"
        as="main"
        bg={bgColor}
        pt={!isAuthPage ? 20 : 0} // Add padding when navbar is present
      >
        {children}
      </MotionBox>
      
      {/* Color mode toggle button */}
      <Box 
        position="fixed" 
        bottom={4} 
        right={4} 
        zIndex={999}
      >
        <motion.div
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <IconButton
            aria-label="Toggle color mode"
            icon={colorMode === 'light' ? <FiMoon /> : <FiSun />}
            onClick={toggleColorMode}
            colorScheme="brand"
            size="md"
            borderRadius="full"
            boxShadow="lg"
          />
        </motion.div>
      </Box>
    </Flex>
  );
};

export default MainLayout;
