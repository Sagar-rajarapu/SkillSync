import { useRouter } from 'next/router';
import { 
  Box, 
  Container, 
  Heading, 
  Text, 
  Button, 
  VStack, 
  SimpleGrid, 
  useColorModeValue,
  Flex,
  Image,
  Stack,
  HStack,
  Icon,
  Badge,
  Grid,
  Divider
} from '@chakra-ui/react';
import { useAuth } from '../context/AuthContext';
import { 
  FiUpload, 
  FiSearch, 
  FiBarChart, 
  FiCheckCircle, 
  FiBriefcase, 
  FiUsers,
  FiTrendingUp,
  FiShield,
  FiHelpCircle,
  FiArrowRight,
  FiStar
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import HeroSection from '../components/HeroSection';
import { useInView } from 'react-intersection-observer';
import { useEffect, useState } from 'react';

// Animated components
const MotionBox = motion(Box);
const MotionHeading = motion(Heading);
const MotionText = motion(Text);
const MotionFlex = motion(Flex);

// Feature card component for the homepage
const FeatureCard = ({ 
  icon, 
  title, 
  description, 
  onClick,
  delay = 0
}: { 
  icon: React.ElementType;
  title: string;
  description: string;
  onClick: () => void;
  delay?: number;
}) => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });
  
  return (
    <MotionBox
      ref={ref}
      p={6}
      borderRadius="xl"
      boxShadow="md"
      bg={useColorModeValue('white', 'gray.800')}
      borderWidth="1px"
      borderColor={useColorModeValue('#90CDF4', 'blue.500')}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ 
        duration: 0.5, 
        delay: delay,
        ease: "easeOut"
      }}
      whileHover={{ 
        y: -5,
        boxShadow: "xl",
        borderColor: useColorModeValue('#63B3ED', 'blue.500')
      }}
      onClick={onClick}
      cursor="pointer"
    >
      <Icon as={icon} w={10} h={10} mb={4} color={useColorModeValue('blue.500', '#90CDF4')} />
      <Heading size="md" mb={2}>{title}</Heading>
      <Text color={useColorModeValue('gray.600', 'gray.300')}>{description}</Text>
    </MotionBox>
  );
};

// Testimonial component
const Testimonial = ({ 
  quote, 
  author, 
  role, 
  company, 
  delay = 0 
}: { 
  quote: string; 
  author: string; 
  role: string; 
  company: string;
  delay?: number;
}) => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });
  
  return (
    <MotionBox
      ref={ref}
      p={6}
      borderRadius="lg"
      boxShadow="md"
      bg={useColorModeValue('white', 'gray.800')}
      position="relative"
      zIndex={1}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={inView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.5, delay }}
      borderWidth="1px"
      borderColor={useColorModeValue('#90CDF4', 'blue.500')}
    >
      <Icon as={FiStar} color="yellow.400" mr={1} />
      <Icon as={FiStar} color="yellow.400" mr={1} />
      <Icon as={FiStar} color="yellow.400" mr={1} />
      <Icon as={FiStar} color="yellow.400" mr={1} />
      <Icon as={FiStar} color="yellow.400" mb={4} />
      
      <Text fontSize="md" fontStyle="italic" mb={4} color={useColorModeValue('gray.700', 'gray.300')}>
        "{quote}"
      </Text>
      
      <Flex align="center">
        <Box 
          w={10} 
          h={10} 
          borderRadius="full" 
          bg={useColorModeValue('blue.100', 'blue.800')} 
          color={useColorModeValue('blue.700', '#63B3ED')}
          display="flex"
          alignItems="center"
          justifyContent="center"
          fontWeight="bold"
          mr={3}
        >
          {author.split(' ').map(name => name[0]).join('')}
        </Box>
        <Box>
          <Text fontWeight="bold" fontSize="sm">{author}</Text>
          <Text fontSize="xs" color={useColorModeValue('gray.600', 'gray.400')}>
            {role}, {company}
          </Text>
        </Box>
      </Flex>
    </MotionBox>
  );
};

// Stats section component
const StatsSection = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });
  
  const stats = [
    { label: 'Companies', value: '500+' },
    { label: 'Job Matches', value: '25K+' },
    { label: 'Candidates', value: '100K+' },
    { label: 'Time Saved', value: '75%' }
  ];
  
  return (
    <MotionBox
      ref={ref}
      py={12}
      bg={useColorModeValue('blue.50', 'blue.900')}
      borderRadius="xl"
      my={16}
      initial={{ opacity: 0 }}
      animate={inView ? { opacity: 1 } : { opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Container maxW="container.xl">
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 8, md: 16 }}>
          {stats.map((stat, index) => (
            <MotionBox 
              key={stat.label} 
              textAlign="center"
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.5, delay: 0.1 * index }}
            >
              <Text 
                fontSize={{ base: '3xl', md: '5xl' }} 
                fontWeight="bold" 
                bgGradient="linear(to-r, blue.400, purple.500)" 
                bgClip="text"
              >
                {stat.value}
              </Text>
              <Text color={useColorModeValue('gray.600', 'gray.300')}>
                {stat.label}
              </Text>
            </MotionBox>
          ))}
        </SimpleGrid>
      </Container>
    </MotionBox>
  );
};

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const bgColor = useColorModeValue('gray.50', 'gray.900');
  const [mounted, setMounted] = useState(false);
  
  const [featuresRef, featuresInView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });
  
  const [testimonialsRef, testimonialsInView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });
  
  const [ctaRef, ctaInView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  // Set mounted state to handle hydration issues
  useEffect(() => {
    setMounted(true);
  }, []);

  // Safe navigation to authenticated routes
  const safeNavigate = (path: string) => {
    if (!mounted) return;
    
    if (path.startsWith('/dashboard') || path.includes('/admin/') || 
        path.includes('/recruiter/') || path.includes('/candidate/')) {
      // Only navigate to protected routes if authenticated
      if (isAuthenticated) {
        router.push(path);
      } else {
        // Otherwise go to login with return URL
        router.push(`/login?returnUrl=${encodeURIComponent(path)}`);
      }
    } else {
      // Public routes are accessible to anyone
      router.push(path);
    }
  };

  return (
    <Box>
      {/* Hero Section - with 3D animations */}
      <HeroSection />
      
      {/* Features Section */}
      <Box bg={bgColor} py={20} id="features">
        <Container maxW="container.xl">
          <VStack spacing={16} align="center" ref={featuresRef}>
            <VStack spacing={3} textAlign="center">
              <MotionHeading 
                size="2xl"
                initial={{ opacity: 0, y: 20 }}
                animate={featuresInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.5 }}
              >
                Powerful Features for Modern Recruitment
              </MotionHeading>
              
              <MotionText 
                fontSize="lg"
                maxW="3xl" 
                color={useColorModeValue('gray.600', 'gray.400')}
                initial={{ opacity: 0, y: 20 }}
                animate={featuresInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                Our comprehensive solution streamlines every step of your hiring workflow with 
                AI-powered tools and insights.
              </MotionText>
            </VStack>

            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={8} w="full">
              <FeatureCard
                icon={FiBriefcase}
                title="Smart Job Posting"
                description="Create detailed job posts with AI-suggested skills and requirements"
                onClick={() => safeNavigate('/jobs/create')}
                delay={0.1}
              />
              <FeatureCard
                icon={FiUsers}
                title="Candidate Matching"
                description="Find perfect candidates with our advanced AI matching algorithm"
                onClick={() => safeNavigate('/candidates')}
                delay={0.2}
              />
              <FeatureCard
                icon={FiSearch}
                title="Resume Parsing"
                description="Automatically extract skills and experience from resumes"
                onClick={() => safeNavigate('/upload')}
                delay={0.3}
              />
              <FeatureCard
                icon={FiBarChart}
                title="Analytics Dashboard"
                description="Track your recruitment metrics with detailed analytics"
                onClick={() => safeNavigate('/dashboard?tab=analytics')}
                delay={0.4}
              />
              <FeatureCard
                icon={FiTrendingUp}
                title="Performance Insights"
                description="Gain insights into your hiring process performance"
                onClick={() => safeNavigate('/insights')}
                delay={0.5}
              />
              <FeatureCard
                icon={FiShield}
                title="AI-powered Screening"
                description="Screen candidates automatically with our AI technology"
                onClick={() => safeNavigate('/screening')}
                delay={0.6}
              />
            </SimpleGrid>
          </VStack>
        </Container>
      </Box>
      
      {/* Stats Section */}
      <StatsSection />
      
      {/* How it Works Section */}
      <Box py={20}>
        <Container maxW="container.xl">
          <VStack spacing={16} align="center">
            <VStack spacing={3} textAlign="center">
              <Heading size="2xl">How It Works</Heading>
              <Text 
                fontSize="lg" 
                maxW="3xl" 
                color={useColorModeValue('gray.600', 'gray.400')}
              >
                Our platform simplifies the recruitment process from start to finish
              </Text>
            </VStack>
            
            <Grid 
              templateColumns={{ base: "1fr", md: "1fr auto 1fr auto 1fr" }} 
              gap={{ base: 8, md: 4 }}
              width="100%"
              alignItems="center"
            >
              {/* Step 1 */}
              <MotionBox
                textAlign={{ base: "center", md: "right" }}
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Flex 
                  direction="column" 
                  alignItems={{ base: "center", md: "flex-end" }}
                >
                  <Box 
                    w={16} 
                    h={16} 
                    bg="blue.500" 
                    color="white" 
                    borderRadius="full" 
                    display="flex" 
                    alignItems="center" 
                    justifyContent="center" 
                    fontSize="2xl" 
                    fontWeight="bold"
                    mb={4}
                  >
                    1
                  </Box>
                  <Heading size="md" mb={2}>Create Job Listings</Heading>
                  <Text color={useColorModeValue('gray.600', 'gray.400')}>
                    Post job opportunities with AI-assisted descriptions
                  </Text>
                </Flex>
              </MotionBox>
              
              {/* Connector */}
              <Box display={{ base: "none", md: "block" }}>
                <Divider orientation="horizontal" borderColor="blue.500" borderWidth={2} />
              </Box>
              
              {/* Step 2 */}
              <MotionBox
                textAlign="center"
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <Flex direction="column" alignItems="center">
                  <Box 
                    w={16} 
                    h={16} 
                    bg="purple.500" 
                    color="white" 
                    borderRadius="full" 
                    display="flex" 
                    alignItems="center" 
                    justifyContent="center" 
                    fontSize="2xl" 
                    fontWeight="bold"
                    mb={4}
                  >
                    2
                  </Box>
                  <Heading size="md" mb={2}>Match Candidates</Heading>
                  <Text color={useColorModeValue('gray.600', 'gray.400')}>
                    Our AI finds the perfect matches for your positions
                  </Text>
                </Flex>
              </MotionBox>
              
              {/* Connector */}
              <Box display={{ base: "none", md: "block" }}>
                <Divider orientation="horizontal" borderColor="purple.500" borderWidth={2} />
              </Box>
              
              {/* Step 3 */}
              <MotionBox
                textAlign={{ base: "center", md: "left" }}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <Flex 
                  direction="column" 
                  alignItems={{ base: "center", md: "flex-start" }}
                >
                  <Box 
                    w={16} 
                    h={16} 
                    bg="teal.500" 
                    color="white" 
                    borderRadius="full" 
                    display="flex" 
                    alignItems="center" 
                    justifyContent="center" 
                    fontSize="2xl" 
                    fontWeight="bold"
                    mb={4}
                  >
                    3
                  </Box>
                  <Heading size="md" mb={2}>Hire with Confidence</Heading>
                  <Text color={useColorModeValue('gray.600', 'gray.400')}>
                    Make data-driven decisions and streamline onboarding
                  </Text>
                </Flex>
              </MotionBox>
            </Grid>
          </VStack>
        </Container>
      </Box>
      
      {/* Testimonials Section */}
      <Box bg={bgColor} py={20}>
        <Container maxW="container.xl">
          <VStack spacing={16} align="center" ref={testimonialsRef}>
            <VStack spacing={3} textAlign="center">
              <MotionHeading 
                size="2xl"
                initial={{ opacity: 0, y: 20 }}
                animate={testimonialsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.5 }}
              >
                What Our Customers Say
              </MotionHeading>
              
              <MotionText 
                fontSize="lg" 
                maxW="3xl" 
                color={useColorModeValue('gray.600', 'gray.400')}
                initial={{ opacity: 0, y: 20 }}
                animate={testimonialsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                Trusted by hundreds of companies to optimize their recruitment process
              </MotionText>
            </VStack>
            
            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={8} width="100%">
              <Testimonial 
                quote="SkillSync ATS reduced our time-to-hire by 40% and helped us find candidates who truly fit our company culture."
                author="Sarah Johnson"
                role="HR Director"
                company="TechCorp Inc."
                delay={0.1}
              />
              <Testimonial 
                quote="The AI matching algorithm is incredibly accurate. We've increased our successful hires by 35% since implementing this platform."
                author="Michael Chen"
                role="Talent Acquisition Lead"
                company="Global Solutions"
                delay={0.2}
              />
              <Testimonial 
                quote="As a startup, we needed an affordable solution that could scale. SkillSync delivered beyond our expectations and helped us build our dream team."
                author="Jessica Miller"
                role="COO"
                company="InnovateLab"
                delay={0.3}
              />
            </SimpleGrid>
          </VStack>
        </Container>
      </Box>
      
      {/* CTA Section */}
      <Box py={20}>
        <Container maxW="container.lg">
          <MotionFlex
            ref={ctaRef}
            direction={{ base: "column", md: "row" }}
            bg={useColorModeValue('blue.600', 'blue.800')}
            color="white"
            rounded="xl"
            p={{ base: 8, md: 12 }}
            shadow="xl"
            alignItems="center"
            justifyContent="space-between"
            bgGradient="linear(to-r, blue.600, purple.600)"
            overflow="hidden"
            position="relative"
            initial={{ opacity: 0, y: 40 }}
            animate={ctaInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
            transition={{ duration: 0.6 }}
          >
            {/* Background shapes */}
            <Box 
              position="absolute" 
              width="300px" 
              height="300px" 
              borderRadius="full" 
              bg="whiteAlpha.100" 
              bottom="-120px" 
              right="-120px" 
              zIndex={0} 
            />
            <Box 
              position="absolute" 
              width="200px" 
              height="200px" 
              borderRadius="full" 
              bg="whiteAlpha.100" 
              top="-80px" 
              left="-80px" 
              zIndex={0} 
            />
            
            <VStack 
              align={{ base: "center", md: "flex-start" }} 
              spacing={4} 
              mb={{ base: 8, md: 0 }}
              zIndex={1}
              flex={1}
            >
              <Heading size="xl">Ready to Transform Your Hiring Process?</Heading>
              <Text fontSize="lg" opacity={0.9}>
                Join hundreds of companies that have revolutionized their recruitment workflow.
              </Text>
            </VStack>
            
            <MotionBox
              zIndex={1}
              initial={{ scale: 1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button 
                size="lg" 
                bg="white" 
                color="blue.600" 
                px={8} 
                py={7}
                rightIcon={<FiArrowRight />}
                _hover={{
                  transform: "translateY(-2px)",
                  boxShadow: "xl"
                }}
                onClick={() => safeNavigate('/register')}
              >
                Get Started Free
              </Button>
            </MotionBox>
          </MotionFlex>
        </Container>
      </Box>
    </Box>
  );
}
