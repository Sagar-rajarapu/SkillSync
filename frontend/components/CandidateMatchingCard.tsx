import React, { useState } from 'react';
import {
  Box,
  Flex,
  Text,
  Badge,
  Button,
  Avatar,
  Progress,
  useColorModeValue,
  Heading,
  HStack,
  VStack,
  Icon,
  Tooltip,
  Divider,
  Tag,
  TagLabel,
  Grid,
  GridItem,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverBody,
  PopoverArrow,
  PopoverCloseButton,
  Portal,
  IconButton,
} from '@chakra-ui/react';
import { motion } from 'framer-motion';
import {
  FiThumbsUp,
  FiThumbsDown,
  FiStar,
  FiCheckCircle,
  FiInfo,
  FiAlertCircle,
  FiBarChart2,
  FiBookmark,
  FiAward,
  FiSmile,
  FiPhone,
  FiMail,
  FiCalendar,
  FiBriefcase,
  FiChevronRight,
  FiChevronDown,
  FiChevronUp,
  FiGitPullRequest,
  FiCornerUpRight,
  FiEye,
  FiMapPin,
} from 'react-icons/fi';

// Animation wrapper components
const MotionBox = motion(Box);
const MotionFlex = motion(Flex);
const MotionBadge = motion(Badge);

// Skill Match Visualization Component
interface SkillMatchProps {
  skill: string;
  matchPercentage: number;
  importance: 'high' | 'medium' | 'low';
}

const SkillMatch = ({ skill, matchPercentage, importance }: SkillMatchProps) => {
  const colorScheme = matchPercentage >= 80 ? "green" : matchPercentage >= 60 ? "blue" : matchPercentage >= 40 ? "yellow" : "red";
  const skillBg = useColorModeValue(`${colorScheme}.50`, `${colorScheme}.900`);
  const skillColor = useColorModeValue(`${colorScheme}.700`, `${colorScheme}.200`);
  
  return (
    <Box mb={2} w="100%">
      <Flex justify="space-between" mb={1}>
        <HStack>
          <Text fontSize="sm" fontWeight="medium">{skill}</Text>
          {importance === 'high' && (
            <Tooltip label="Critical Skill" placement="top">
              <span>
                <Icon as={FiStar} color="orange.400" boxSize="12px" />
              </span>
            </Tooltip>
          )}
        </HStack>
        <Badge colorScheme={colorScheme} fontSize="xs">{matchPercentage}%</Badge>
      </Flex>
      <Progress 
        value={matchPercentage} 
        colorScheme={colorScheme} 
        size="sm" 
        borderRadius="full" 
        bg={useColorModeValue('gray.100', 'gray.700')}
      />
    </Box>
  );
};

// Experience Match Component
interface ExperienceMatchProps {
  title: string;
  company: string;
  duration: string;
  relevance: 'high' | 'medium' | 'low';
}

const ExperienceMatch = ({ title, company, duration, relevance }: ExperienceMatchProps) => {
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const relevanceColors = {
    high: useColorModeValue('green.500', 'green.300'),
    medium: useColorModeValue('blue.500', '#90CDF4'),
    low: useColorModeValue('yellow.500', 'yellow.300')
  };
  
  return (
    <Box 
      p={3} 
      borderWidth="1px" 
      borderColor={borderColor} 
      borderRadius="md" 
      mb={2}
      position="relative"
      overflow="hidden"
      _hover={{ borderColor: relevanceColors[relevance], boxShadow: 'sm' }}
      transition="all 0.2s"
    >
      <Box 
        position="absolute" 
        top="0" 
        left="0" 
        w="4px" 
        h="100%" 
        bg={relevanceColors[relevance]} 
      />
      <Text fontWeight="medium" fontSize="sm">{title}</Text>
      <Flex justify="space-between" mt={1}>
        <Text fontSize="xs" color="gray.500">{company}</Text>
        <Text fontSize="xs" color="gray.500">{duration}</Text>
      </Flex>
    </Box>
  );
};

// Main component
interface Skill {
  name: string;
  match: number;
  importance: 'high' | 'medium' | 'low';
}

interface Experience {
  title: string;
  company: string;
  duration: string;
  relevance: 'high' | 'medium' | 'low';
}

interface Education {
  degree: string;
  institution: string;
  year: string;
}

interface Candidate {
  id: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  matchScore: number;
  availableFrom: string;
  avatar?: string;
  skills: Skill[];
  experience: Experience[];
  education: Education[];
  notes: string;
}

interface CandidateMatchingCardProps {
  candidate: Candidate;
  onApprove?: () => void;
  onReject?: () => void;
  onViewProfile?: () => void;
}

const CandidateMatchingCard = ({ 
  candidate = {
    id: '1',
    name: 'Alex Johnson',
    title: 'Senior Software Engineer',
    email: 'alex.johnson@example.com',
    phone: '+1 (555) 123-4567',
    location: 'San Francisco, CA',
    matchScore: 92,
    availableFrom: '2 weeks',
    skills: [
      { name: 'React', match: 95, importance: 'high' },
      { name: 'TypeScript', match: 90, importance: 'high' },
      { name: 'Node.js', match: 85, importance: 'medium' },
      { name: 'GraphQL', match: 80, importance: 'medium' },
      { name: 'AWS', match: 70, importance: 'low' },
    ],
    experience: [
      { title: 'Lead Frontend Developer', company: 'TechCorp Inc.', duration: '3 years', relevance: 'high' },
      { title: 'Software Engineer', company: 'Innovative Solutions', duration: '2 years', relevance: 'medium' },
      { title: 'Junior Developer', company: 'Startup Labs', duration: '1 year', relevance: 'low' },
    ],
    education: [
      { degree: 'M.S. Computer Science', institution: 'Stanford University', year: '2018' },
      { degree: 'B.S. Computer Science', institution: 'University of California', year: '2016' },
    ],
    notes: 'Great communication skills. Passionate about front-end architecture.'
  },
  onApprove,
  onReject,
  onViewProfile
}: CandidateMatchingCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // Theme colors
  const cardBg = useColorModeValue('white', 'gray.800');
  const headerBg = useColorModeValue('blue.50', 'blue.900');
  const matchScoreColor = getMatchScoreColor(candidate.matchScore);
  const dividerColor = useColorModeValue('gray.200', 'gray.700');
  const highlightColor = useColorModeValue('blue.50', 'blue.900');
  
  function getMatchScoreColor(score: number): string {
    if (score >= 90) return 'green';
    if (score >= 75) return 'blue';
    if (score >= 60) return 'yellow';
    return 'red';
  }

  return (
    <MotionBox
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      borderWidth="1px"
      borderRadius="xl"
      overflow="hidden"
      bg={cardBg}
      boxShadow="md"
      borderColor={useColorModeValue('gray.200', 'gray.700')}
      _hover={{ boxShadow: 'lg', transform: 'translateY(-2px)' }}
      width="100%"
    >
      {/* Header with match score and basic info */}
      <Flex
        bg={headerBg} 
        p={4} 
        alignItems="center" 
        justifyContent="space-between"
        position="relative"
        overflow="hidden"
      >
        {/* Background pattern */}
        <Box 
          position="absolute"
          top={0}
          left={0}
          right={0}
          bottom={0}
          opacity={0.1}
          bgGradient={`linear(to-r, transparent 40%, ${matchScoreColor}.300)`}
          zIndex={0}
        />
        
        <HStack spacing={4} zIndex={1}>
          <Avatar 
            name={candidate.name} 
            src={candidate.avatar} 
            size="md" 
            bg={`${matchScoreColor}.500`}
            color="white"
          />
          <Box>
            <Heading size="md">{candidate.name}</Heading>
            <Text color={useColorModeValue('gray.600', 'gray.300')} fontSize="sm">
              {candidate.title}
            </Text>
          </Box>
        </HStack>
        
        <MotionBox
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Flex 
            alignItems="center" 
            justifyContent="center" 
            borderRadius="full" 
            w="60px" 
            h="60px"
            bgGradient={`linear(to-b, ${matchScoreColor}.400, ${matchScoreColor}.600)`}
            color="white"
            fontWeight="bold"
            fontSize="xl"
            boxShadow="md"
            position="relative"
            zIndex={1}
          >
            {candidate.matchScore}%
          </Flex>
        </MotionBox>
      </Flex>
      
      {/* Quick info row */}
      <Flex 
        p={3} 
        bg={useColorModeValue('gray.50', 'gray.700')} 
        justifyContent="space-around"
        textAlign="center"
        fontSize="sm"
      >
        <Box>
          <HStack spacing={1} justify="center">
            <Icon as={FiMapPin} color="gray.500" />
            <Text>{candidate.location}</Text>
          </HStack>
        </Box>
        <Box>
          <HStack spacing={1} justify="center">
            <Icon as={FiCalendar} color="gray.500" />
            <Text>Available: {candidate.availableFrom}</Text>
          </HStack>
        </Box>
        <Box>
          <HStack spacing={1} justify="center">
            <Icon as={FiAward} color="gray.500" />
            <Text>{candidate.experience?.[0]?.company || 'Not specified'}</Text>
          </HStack>
        </Box>
      </Flex>
      
      {/* Main Content */}
      <Box p={4}>
        {/* Top skills */}
        <Box mb={4}>
          <Flex justify="space-between" align="center" mb={2}>
            <Heading size="sm">Key Skills Match</Heading>
            <Tag size="sm" colorScheme={matchScoreColor}>
              <TagLabel>Skills Match</TagLabel>
            </Tag>
          </Flex>
          
          <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap={3}>
            {candidate.skills.slice(0, isExpanded ? candidate.skills.length : 4).map((skill, index) => (
              <GridItem key={index}>
                <SkillMatch 
                  skill={skill.name} 
                  matchPercentage={skill.match} 
                  importance={skill.importance} 
                />
              </GridItem>
            ))}
          </Grid>
        </Box>
        
        <Divider my={4} borderColor={dividerColor} />
        
        {/* Most relevant experiences */}
        <Box mb={4}>
          <Flex justify="space-between" align="center" mb={2}>
            <Heading size="sm">Relevant Experience</Heading>
            <HStack>
              <Icon as={FiBriefcase} color="gray.500" />
              <Text fontSize="sm" color="gray.500">
                {candidate.experience.length} positions
              </Text>
            </HStack>
          </Flex>
          
          {candidate.experience.slice(0, isExpanded ? candidate.experience.length : 2).map((exp, index) => (
            <ExperienceMatch 
              key={index}
              title={exp.title}
              company={exp.company}
              duration={exp.duration}
              relevance={exp.relevance}
            />
          ))}
        </Box>
        
        {/* Show more/less button */}
        <Flex justify="center" my={2}>
          <Button 
            variant="ghost" 
            size="sm" 
            rightIcon={isExpanded ? <FiChevronUp /> : <FiChevronDown />}
            onClick={() => setIsExpanded(!isExpanded)}
            _hover={{ bg: highlightColor }}
          >
            {isExpanded ? 'Show Less' : 'Show More'}
          </Button>
        </Flex>
        
        {/* Expanded content */}
        {isExpanded && (
          <>
            <Divider my={4} borderColor={dividerColor} />
            
            {/* Education */}
            <Box mb={4}>
              <Heading size="sm" mb={2}>Education</Heading>
              {candidate.education.map((edu, index) => (
                <Box 
                  key={index}
                  p={3} 
                  borderWidth="1px" 
                  borderColor={dividerColor} 
                  borderRadius="md" 
                  mb={2}
                >
                  <Text fontWeight="medium" fontSize="sm">{edu.degree}</Text>
                  <Flex justify="space-between" mt={1}>
                    <Text fontSize="xs" color="gray.500">{edu.institution}</Text>
                    <Text fontSize="xs" color="gray.500">{edu.year}</Text>
                  </Flex>
                </Box>
              ))}
            </Box>
            
            {/* Notes */}
            {candidate.notes && (
              <Box mb={4}>
                <Heading size="sm" mb={2}>Recruiter Notes</Heading>
                <Box 
                  p={3} 
                  borderWidth="1px" 
                  borderRadius="md" 
                  borderColor={dividerColor}
                  bg={useColorModeValue('yellow.50', 'yellow.900')}
                  borderLeftWidth="4px"
                  borderLeftColor="yellow.400"
                >
                  <Text fontSize="sm" fontStyle="italic">
                    "{candidate.notes}"
                  </Text>
                </Box>
              </Box>
            )}
            
            {/* Contact information */}
            <Box>
              <Heading size="sm" mb={2}>Contact Information</Heading>
              <Grid templateColumns="1fr 1fr" gap={2}>
                <GridItem>
                  <Flex align="center" p={2} bg={useColorModeValue('blue.50', 'blue.900')} borderRadius="md">
                    <Icon as={FiMail} mr={2} />
                    <Text fontSize="sm" isTruncated>{candidate.email}</Text>
                  </Flex>
                </GridItem>
                <GridItem>
                  <Flex align="center" p={2} bg={useColorModeValue('green.50', 'green.900')} borderRadius="md">
                    <Icon as={FiPhone} mr={2} />
                    <Text fontSize="sm">{candidate.phone}</Text>
                  </Flex>
                </GridItem>
              </Grid>
            </Box>
          </>
        )}
      </Box>
      
      {/* Action buttons */}
      <Flex 
        p={4} 
        borderTopWidth="1px" 
        borderColor={dividerColor}
        justify="space-between"
        bg={useColorModeValue('gray.50', 'gray.700')}
      >
        <HStack>
          <Tooltip label={isSaved ? "Remove from Saved" : "Save Candidate"}>
            <IconButton
              aria-label={isSaved ? "Remove from Saved" : "Save Candidate"}
              icon={<FiBookmark />}
              variant={isSaved ? "solid" : "outline"}
              colorScheme="blue"
              onClick={() => setIsSaved(!isSaved)}
              size="sm"
            />
          </Tooltip>
          <Tooltip label="View Full Profile">
            <IconButton
              aria-label="View Full Profile"
              icon={<FiEye />}
              variant="outline"
              colorScheme="blue"
              onClick={onViewProfile}
              size="sm"
            />
          </Tooltip>
        </HStack>
        
        <HStack spacing={3}>
          <MotionBox whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button 
              leftIcon={<FiThumbsDown />} 
              colorScheme="red" 
              variant="outline" 
              onClick={onReject}
              size="sm"
            >
              Decline
            </Button>
          </MotionBox>
          
          <MotionBox whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button 
              rightIcon={<FiCornerUpRight />} 
              colorScheme="green" 
              onClick={onApprove}
              size="sm"
            >
              Schedule Interview
            </Button>
          </MotionBox>
        </HStack>
      </Flex>
    </MotionBox>
  );
};

export default CandidateMatchingCard; 