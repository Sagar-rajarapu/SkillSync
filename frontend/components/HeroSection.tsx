import React, { useEffect, useRef } from 'react';
import { 
  Box, 
  Container, 
  Heading, 
  Text, 
  Button, 
  Stack, 
  HStack, 
  Icon,
  useColorModeValue
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import { motion, useAnimation } from 'framer-motion';
import { FiCheckCircle, FiArrowRight } from 'react-icons/fi';
import { useInView } from 'react-intersection-observer';

// Animated components using framer-motion
const MotionBox = motion(Box);
const MotionHeading = motion(Heading);
const MotionText = motion(Text);
const MotionButton = motion(Button);

// 3D Floating Elements Component
const FloatingElement = ({ delay = 0, size = 100, x = 0, y = 0, color = 'blue.500', opacity = 0.2 }) => (
  <MotionBox
    position="absolute"
    width={`${size}px`}
    height={`${size}px`}
    borderRadius="full"
    bg={color}
    filter="blur(40px)"
    opacity={opacity}
    top={`calc(50% + ${y}px)`}
    left={`calc(50% + ${x}px)`}
    transform="translate(-50%, -50%)"
    zIndex={0}
    initial={{ scale: 0.8, opacity: 0 }}
    animate={{ 
      scale: [0.8, 1.2, 0.9],
      opacity: [0, opacity, opacity/1.5],
      y: [y, y - 20, y + 10]
    }}
    transition={{
      duration: 8,
      repeat: Infinity,
      repeatType: 'reverse',
      ease: 'easeInOut',
      delay
    }}
  />
);

// Animated gradient mesh
const GradientMesh = () => {
  const bgGradient = useColorModeValue(
    'radial-gradient(circle at 20% 30%, rgba(76, 81, 191, 0.4) 0%, rgba(193, 76, 138, 0.1) 40%, rgba(76, 81, 191, 0) 70%)',
    'radial-gradient(circle at 20% 30%, rgba(76, 81, 191, 0.4) 0%, rgba(193, 76, 138, 0.1) 40%, rgba(76, 81, 191, 0) 70%)'
  );

  return (
    <Box 
      position="absolute"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bgGradient={bgGradient}
      zIndex={-1}
      overflow="hidden"
    >
      <FloatingElement delay={0} size={300} x={-200} y={-100} color="blue.400" opacity={0.15} />
      <FloatingElement delay={1} size={250} x={200} y={150} color="purple.400" opacity={0.1} />
      <FloatingElement delay={2} size={180} x={-180} y={250} color="cyan.300" opacity={0.1} />
    </Box>
  );
};

// Main Hero Section Component
const HeroSection = () => {
  const router = useRouter();
  const controls = useAnimation();
  const [ref, inView] = useInView({
    threshold: 0.1,
    triggerOnce: false
  });
  
  // Background colors for different themes
  const bgColor = useColorModeValue(
    'rgba(255, 255, 255, 0.8)',
    'rgba(26, 32, 44, 0.8)'
  );
  
  const borderColor = useColorModeValue(
    'rgba(255, 255, 255, 0.9)',
    'rgba(45, 55, 72, 0.9)'
  );
  
  const textGradient = useColorModeValue(
    'linear(to-r, blue.600, purple.600)',
    'linear(to-r, blue.400, purple.400)'
  );

  useEffect(() => {
    if (inView) {
      controls.start('visible');
    }
  }, [controls, inView]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: 'spring',
        stiffness: 100,
        damping: 15
      }
    }
  };

  return (
    <Box 
      position="relative" 
      py={20} 
      minH="90vh"
      display="flex"
      alignItems="center"
      overflow="hidden"
    >
      {/* Animated Background */}
      <GradientMesh />
      
      <Container 
        maxW="container.xl" 
        position="relative" 
        zIndex={1}
      >
        <MotionBox
          ref={ref}
          variants={containerVariants}
          initial="hidden"
          animate={controls}
          display="flex"
          flexDirection={{ base: 'column', lg: 'row' }}
          alignItems="center"
          justifyContent="space-between"
          gap={10}
        >
          {/* Left Content */}
          <MotionBox 
            maxW={{ base: 'full', lg: '55%' }} 
            variants={itemVariants}
          >
            <MotionHeading
              as="h1"
              size="3xl"
              lineHeight="1.1"
              mb={6}
              variants={itemVariants}
              bgGradient={textGradient}
              bgClip="text"
              fontWeight="extrabold"
            >
              AI-Powered Recruitment for the Modern Workspace
            </MotionHeading>
            
            <MotionText 
              fontSize="xl" 
              mb={8}
              color={useColorModeValue('gray.600', 'gray.300')}
              variants={itemVariants}
            >
              Our intelligent platform matches the right talent to the right positions, 
              transforming your hiring process with data-driven insights and automation.
            </MotionText>
            
            <MotionBox variants={itemVariants}>
              <Stack 
                direction={{ base: 'column', sm: 'row' }} 
                spacing={4} 
                mb={8}
              >
                <MotionButton
                  as={motion.button}
                  size="lg"
                  colorScheme="blue"
                  px={8}
                  rightIcon={<FiArrowRight />}
                  bgGradient="linear(to-r, blue.500, purple.500)"
                  _hover={{
                    bgGradient: "linear(to-r, blue.600, purple.600)",
                    transform: "translateY(-2px)",
                    boxShadow: "lg"
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => router.push('/register')}
                >
                  Get Started
                </MotionButton>
                
                <MotionButton
                  as={motion.button}
                  size="lg"
                  variant="outline"
                  borderColor="blue.500"
                  borderWidth={2}
                  color={useColorModeValue('blue.600', '#90CDF4')}
                  _hover={{
                    bg: useColorModeValue('blue.50', 'rgba(66, 153, 225, 0.1)'),
                    transform: "translateY(-2px)",
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => router.push('/demo')}
                >
                  See Demo
                </MotionButton>
              </Stack>
              
              <HStack spacing={{ base: 4, md: 8 }} flexWrap="wrap">
                <HStack>
                  <Icon as={FiCheckCircle} color="green.500" />
                  <Text fontSize="md">Smart Matching</Text>
                </HStack>
                <HStack>
                  <Icon as={FiCheckCircle} color="green.500" />
                  <Text fontSize="md">Resume Analysis</Text>
                </HStack>
                <HStack>
                  <Icon as={FiCheckCircle} color="green.500" />
                  <Text fontSize="md">AI Insights</Text>
                </HStack>
              </HStack>
            </MotionBox>
          </MotionBox>
          
          {/* Right Side - 3D Element or Illustration */}
          <MotionBox 
            variants={itemVariants}
            maxW={{ base: '100%', lg: '45%' }}
            position="relative"
          >
            <MotionBox
              position="relative"
              height={{ base: '320px', md: '400px', lg: '460px' }}
              width={{ base: '100%', md: '500px' }}
              borderRadius="2xl"
              overflow="hidden"
              boxShadow="xl"
              background={bgColor}
              borderWidth="1px"
              borderColor={borderColor}
              backdropFilter="blur(12px)"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
            >
              {/* Dashboard Mockup */}
              <Box 
                position="absolute" 
                top="0" 
                left="0" 
                right="0" 
                height="40px" 
                bg={useColorModeValue('gray.100', 'gray.700')}
                borderBottomWidth="1px"
                borderColor={useColorModeValue('gray.200', 'gray.600')}
                display="flex"
                alignItems="center"
                px={4}
              >
                <Box display="flex" alignItems="center" gap={2}>
                  <Box w="12px" h="12px" borderRadius="full" bg="red.400" />
                  <Box w="12px" h="12px" borderRadius="full" bg="yellow.400" />
                  <Box w="12px" h="12px" borderRadius="full" bg="green.400" />
                </Box>
                <Box 
                  position="absolute" 
                  left="50%" 
                  transform="translateX(-50%)"
                  fontWeight="medium"
                  fontSize="sm"
                >
                  SkillSync Dashboard
                </Box>
              </Box>
              
              {/* Dashboard Content */}
              <Box p={6} pt={14} h="100%" overflowY="auto">
                <Stack spacing={4}>
                  <Box mb={4}>
                    <Heading size="md" mb={2}>Candidate Matches</Heading>
                    {[...Array(3)].map((_, i) => (
                      <MotionBox 
                        key={i}
                        p={3}
                        borderWidth="1px"
                        borderRadius="md"
                        mb={2}
                        display="flex"
                        justifyContent="space-between"
                        alignItems="center"
                        bg={useColorModeValue('white', 'gray.800')}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: 0.5 + (i * 0.1) }}
                        whileHover={{ 
                          scale: 1.02,
                          boxShadow: "0 4px 8px rgba(0,0,0,0.1)"
                        }}
                      >
                        <HStack>
                          <Box 
                            w="36px" 
                            h="36px" 
                            bg={useColorModeValue('blue.100', 'blue.800')} 
                            color={useColorModeValue('blue.700', '#63B3ED')}
                            borderRadius="full"
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            fontWeight="bold"
                          >
                            {['JD', 'MK', 'AR'][i]}
                          </Box>
                          <Box>
                            <Text fontWeight="medium" fontSize="sm">{['John Doe', 'Maria Kim', 'Alex Rodriguez'][i]}</Text>
                            <Text fontSize="xs" color="gray.500">{['Software Engineer', 'UX Designer', 'Product Manager'][i]}</Text>
                          </Box>
                        </HStack>
                        <Box 
                          px={2} 
                          py={1} 
                          borderRadius="full" 
                          bg={useColorModeValue('green.100', 'green.900')}
                          color={useColorModeValue('green.800', 'green.200')}
                          fontSize="xs"
                          fontWeight="medium"
                        >
                          {['98%', '92%', '87%'][i]} Match
                        </Box>
                      </MotionBox>
                    ))}
                  </Box>
                  
                  <Box>
                    <Heading size="md" mb={2}>Recent Applications</Heading>
                    <MotionBox 
                      h="120px" 
                      bg={useColorModeValue('gray.50', 'gray.700')} 
                      borderRadius="md"
                      position="relative"
                      overflow="hidden"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3, delay: 0.8 }}
                    >
                      <Box 
                        position="absolute"
                        left={0}
                        bottom={0}
                        height="70%"
                        width="100%"
                        bgGradient={`linear(to-t, ${useColorModeValue('blue.500', 'blue.600')}, ${useColorModeValue('purple.500', 'purple.600')})`}
                        opacity={0.7}
                        borderRadius="md"
                      />
                      <Box position="relative" p={3} height="100%" display="flex" flexDir="column" justifyContent="flex-end">
                        <Text color="white" fontWeight="medium" mb={1}>Application Trends</Text>
                        <Text color="whiteAlpha.800" fontSize="xs">+24% increase this week</Text>
                      </Box>
                    </MotionBox>
                  </Box>
                </Stack>
              </Box>
            </MotionBox>
          </MotionBox>
        </MotionBox>
      </Container>
    </Box>
  );
};

export default HeroSection; 