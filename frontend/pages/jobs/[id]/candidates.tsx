import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import {
  Box,
  Button,
  Divider,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  Select,
  Spinner,
  Text,
  useToast,
  VStack,
  Badge,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Stack,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Alert,
  AlertIcon,
} from '@chakra-ui/react';
import { FiSearch, FiSliders, FiDownload, FiMail, FiRefreshCw } from 'react-icons/fi';
import CandidateMatchingCard from '../../../components/CandidateMatchingCard';

// Mock data for candidate matches
const mockCandidates = [
  {
    id: '1',
    name: 'Alex Johnson',
    email: 'alex.johnson@example.com',
    matchScore: 0.92,
    skillsAnalysis: {
      matched: ['React', 'Node.js', 'TypeScript', 'GraphQL', 'AWS'],
      missing: ['Docker'],
      additional: ['MongoDB', 'Redis'],
    },
    experienceMatch: {
      candidate_years: 6,
      required_years: 5,
      meets_requirement: true,
    },
    recommendations: [
      'Excellent match for technical skills required',
      'Consider exploring their system architecture experience further in interview',
      'Has additional MongoDB experience which may be valuable for this role',
    ],
    applicationDate: '2025-04-10T00:00:00Z',
  },
  {
    id: '2',
    name: 'Jamie Smith',
    email: 'jamie.smith@example.com',
    matchScore: 0.78,
    skillsAnalysis: {
      matched: ['React', 'TypeScript', 'GraphQL', 'AWS'],
      missing: ['Node.js', 'Docker'],
      additional: ['Python', 'Django'],
    },
    experienceMatch: {
      candidate_years: 4,
      required_years: 5,
      meets_requirement: false,
    },
    recommendations: [
      'Strong frontend skills, but missing some backend experience',
      'Consider exploring their Node.js knowledge in interview',
      'Their additional Python skills may be valuable for data processing',
    ],
    applicationDate: '2025-04-12T00:00:00Z',
  },
  {
    id: '3',
    name: 'Riley Parker',
    email: 'riley.parker@example.com',
    matchScore: 0.65,
    skillsAnalysis: {
      matched: ['React', 'AWS', 'TypeScript'],
      missing: ['Node.js', 'GraphQL', 'Docker'],
      additional: ['Angular', 'Java'],
    },
    experienceMatch: {
      candidate_years: 7,
      required_years: 5,
      meets_requirement: true,
    },
    recommendations: [
      'Extensive experience but missing some key technical skills',
      'Their Angular experience may transfer well to React work',
      'Consider assessing GraphQL learning aptitude during interview',
    ],
    applicationDate: '2025-04-08T00:00:00Z',
  },
  {
    id: '4',
    name: 'Morgan Wilson',
    email: 'morgan.wilson@example.com',
    matchScore: 0.59,
    skillsAnalysis: {
      matched: ['React', 'Node.js'],
      missing: ['TypeScript', 'GraphQL', 'AWS', 'Docker'],
      additional: ['Vue.js', 'Express'],
    },
    experienceMatch: {
      candidate_years: 3,
      required_years: 5,
      meets_requirement: false,
    },
    recommendations: [
      'Has core JavaScript skills but lacks experience with TypeScript',
      'Consider offering training on AWS if candidate shows strong potential',
      'Express experience is relevant to Node.js backend work',
    ],
    applicationDate: '2025-04-14T00:00:00Z',
  },
];

const JobCandidatesPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const toast = useToast();
  
  const [loading, setLoading] = useState(true);
  const [jobDetails, setJobDetails] = useState({
    id: '',
    title: '',
    company: '',
    description: '',
    requirements: '',
    applicationCount: 0,
  });
  const [candidates, setCandidates] = useState([]);
  const [sortBy, setSortBy] = useState('match_score');
  const [filterBy, setFilterBy] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!id) return;
    
    const fetchJobAndCandidates = async () => {
      try {
        setLoading(true);
        
        // In a real app, fetch from API
        // const response = await axios.get(`/api/jobs/${id}/candidates`);
        
        // Mock data for demo
        setJobDetails({
          id: id as string,
          title: 'Senior Full Stack Engineer',
          company: 'TechCorp',
          description: 'We are looking for a Senior Full Stack Engineer to join our team.',
          requirements: 'React, Node.js, TypeScript, GraphQL, AWS, Docker',
          applicationCount: mockCandidates.length,
        });
        
        setCandidates(mockCandidates);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching candidates:', error);
        toast({
          title: 'Error fetching candidates',
          status: 'error',
          duration: 3000,
        });
        setLoading(false);
      }
    };
    
    fetchJobAndCandidates();
  }, [id, toast]);
  
  // Handle sorting
  const getSortedCandidates = () => {
    return [...candidates].sort((a, b) => {
      if (sortBy === 'match_score') {
        return b.matchScore - a.matchScore;
      } else if (sortBy === 'experience') {
        return b.experienceMatch.candidate_years - a.experienceMatch.candidate_years;
      } else if (sortBy === 'application_date') {
        return new Date(b.applicationDate).getTime() - new Date(a.applicationDate).getTime();
      }
      return 0;
    });
  };
  
  // Handle filtering
  const getFilteredCandidates = () => {
    const sorted = getSortedCandidates();
    
    if (filterBy === 'all') {
      return sorted;
    } else if (filterBy === 'qualified') {
      return sorted.filter(candidate => candidate.matchScore >= 0.7);
    } else if (filterBy === 'experience_met') {
      return sorted.filter(candidate => candidate.experienceMatch.meets_requirement);
    }
    
    return sorted;
  };
  
  // Handle search
  const getSearchedCandidates = () => {
    const filtered = getFilteredCandidates();
    
    if (!searchQuery) {
      return filtered;
    }
    
    const query = searchQuery.toLowerCase();
    return filtered.filter(candidate => 
      candidate.name.toLowerCase().includes(query) ||
      candidate.email.toLowerCase().includes(query) ||
      candidate.skillsAnalysis.matched.some(skill => skill.toLowerCase().includes(query))
    );
  };
  
  const displayedCandidates = getSearchedCandidates();
  
  return (
    <Box p={8}>
      <Flex justifyContent="space-between" alignItems="center" mb={6}>
        <Box>
          <Heading as="h1" size="xl">
            Candidates
          </Heading>
          <Text color="gray.600">
            {jobDetails.title} at {jobDetails.company}
          </Text>
        </Box>
        
        <HStack>
          <Button 
            leftIcon={<FiRefreshCw />}
            colorScheme="blue"
            variant="outline"
            onClick={() => toast({
              title: 'Refreshing candidates',
              description: 'This would reload the latest data from the server',
              status: 'info',
              duration: 3000,
            })}
          >
            Refresh
          </Button>
          <Button 
            leftIcon={<FiDownload />}
            colorScheme="teal"
            onClick={() => toast({
              title: 'Exporting candidates',
              description: 'This would export candidate data to CSV',
              status: 'info',
              duration: 3000,
            })}
          >
            Export
          </Button>
        </HStack>
      </Flex>
      
      <Tabs variant="enclosed" mb={6}>
        <TabList>
          <Tab>Ranked Candidates</Tab>
          <Tab>Statistics</Tab>
          <Tab>Requirements</Tab>
        </TabList>
        
        <TabPanels>
          <TabPanel p={0} pt={4}>
            <Flex gap={6} direction={{ base: 'column', md: 'row' }}>
              {/* Main content - candidate list */}
              <Box flex={3}>
                <Flex mb={4} gap={4} direction={{ base: 'column', md: 'row' }}>
                  <Flex flex={1} position="relative">
                    <Input
                      placeholder="Search candidates..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <Icon
                      as={FiSearch}
                      position="absolute"
                      right={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color="gray.400"
                    />
                  </Flex>
                  
                  <HStack>
                    <Select 
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      width="160px"
                    >
                      <option value="match_score">Sort by Match</option>
                      <option value="experience">Sort by Experience</option>
                      <option value="application_date">Sort by Date</option>
                    </Select>
                    
                    <Select 
                      value={filterBy}
                      onChange={(e) => setFilterBy(e.target.value)}
                      width="160px"
                    >
                      <option value="all">All Candidates</option>
                      <option value="qualified">Match ≥ 70%</option>
                      <option value="experience_met">Experience Met</option>
                    </Select>
                  </HStack>
                </Flex>
                
                {loading ? (
                  <Flex justify="center" align="center" height="300px">
                    <Spinner size="xl" />
                  </Flex>
                ) : displayedCandidates.length === 0 ? (
                  <Alert status="info" borderRadius="md">
                    <AlertIcon />
                    No candidates found matching your criteria
                  </Alert>
                ) : (
                  <VStack spacing={4} align="stretch">
                    {displayedCandidates.map(candidate => (
                      <CandidateMatchingCard
                        key={candidate.id}
                        candidateName={candidate.name}
                        jobTitle={jobDetails.title}
                        matchScore={candidate.matchScore}
                        skillsAnalysis={candidate.skillsAnalysis}
                        experienceMatch={candidate.experienceMatch}
                        recommendations={candidate.recommendations}
                        onViewProfile={() => router.push(`/candidates/${candidate.id}`)}
                        onContactCandidate={() => toast({
                          title: 'Contact candidate',
                          description: `Sending message to ${candidate.email}`,
                          status: 'info',
                          duration: 3000,
                        })}
                      />
                    ))}
                  </VStack>
                )}
              </Box>
              
              {/* Sidebar - stats */}
              <Box 
                flex={1} 
                borderWidth="1px" 
                borderRadius="lg" 
                p={4}
                height="fit-content"
                position="sticky"
                top="20px"
              >
                <Heading size="md" mb={4}>Application Overview</Heading>
                
                <Stack spacing={4}>
                  <Stat>
                    <StatLabel>Total Applications</StatLabel>
                    <StatNumber>{jobDetails.applicationCount}</StatNumber>
                    <StatHelpText>
                      {jobDetails.applicationCount > 0 ? `Last on ${new Date().toLocaleDateString()}` : 'No applications yet'}
                    </StatHelpText>
                  </Stat>
                  
                  <Divider />
                  
                  <Stat>
                    <StatLabel>Qualified Candidates (70%+)</StatLabel>
                    <StatNumber>
                      {candidates.filter(c => c.matchScore >= 0.7).length}
                    </StatNumber>
                    <StatHelpText>
                      {Math.round((candidates.filter(c => c.matchScore >= 0.7).length / candidates.length) * 100)}% of candidates
                    </StatHelpText>
                  </Stat>
                  
                  <Divider />
                  
                  <Stat>
                    <StatLabel>Experience Requirements Met</StatLabel>
                    <StatNumber>
                      {candidates.filter(c => c.experienceMatch.meets_requirement).length}
                    </StatNumber>
                    <StatHelpText>
                      {Math.round((candidates.filter(c => c.experienceMatch.meets_requirement).length / candidates.length) * 100)}% of candidates
                    </StatHelpText>
                  </Stat>
                  
                  <Divider />
                  
                  <Heading size="sm" mt={2}>Top Missing Skills</Heading>
                  <HStack flexWrap="wrap">
                    {Array.from(new Set(candidates.flatMap(c => c.skillsAnalysis.missing)))
                      .slice(0, 5)
                      .map(skill => (
                        <Badge key={skill} colorScheme="red" mx={1}>
                          {skill}
                        </Badge>
                      ))
                    }
                  </HStack>
                  
                  <Button 
                    leftIcon={<FiMail />}
                    colorScheme="blue"
                    variant="outline"
                    size="sm"
                    mt={2}
                    onClick={() => toast({
                      title: 'Bulk email',
                      description: 'This would open the bulk email composer',
                      status: 'info',
                      duration: 3000,
                    })}
                  >
                    Contact All Candidates
                  </Button>
                </Stack>
              </Box>
            </Flex>
          </TabPanel>
          
          <TabPanel>
            <Text>Detailed analytics about candidate qualifications would appear here.</Text>
          </TabPanel>
          
          <TabPanel>
            <Box>
              <Heading size="md" mb={3}>Job Requirements</Heading>
              <Text mb={4}>{jobDetails.requirements}</Text>
              
              <Heading size="md" mb={3}>Job Description</Heading>
              <Text>{jobDetails.description}</Text>
            </Box>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
};

export default JobCandidatesPage; 