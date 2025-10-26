import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Grid,
  GridItem,
  Heading,
  Text,
  Stack,
  Button,
  Badge,
  Flex,
  Divider,
  useToast,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Avatar,
  Link,
  List,
  ListItem,
  ListIcon,
  VStack,
  Tag,
  HStack,
  useColorModeValue,
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import {
  FiMail,
  FiPhone,
  FiMapPin,
  FiCalendar,
  FiCheckCircle,
  FiXCircle,
  FiFile,
  FiDownload,
  FiStar,
} from 'react-icons/fi';
import { useAuth } from '../../../../hooks/useAuth';
import AuthGuard from '../../../../components/Auth/AuthGuard';
import { UserRole } from '../../../../types/user';

interface Application {
  id: string;
  status: string;
  matchScore: number;
  appliedDate: string;
  candidate: {
    id: string;
    name: string;
    email: string;
    phone: string;
    location: string;
    experience: number;
    education: string[];
    skills: string[];
    avatar?: string;
  };
  coverLetter: string;
  resume: {
    url: string;
    filename: string;
  };
  skillsAnalysis: {
    matched: string[];
    missing: string[];
    additional: string[];
  };
  aiInsights: string[];
}

const ApplicationDetailsPage = () => {
  const router = useRouter();
  const { id: jobId, applicationId } = router.query;
  const { user } = useAuth();
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!applicationId) return;
    fetchApplicationDetails();
  }, [applicationId]);

  const fetchApplicationDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/applications/${applicationId}`);
      const data = await response.json();
      setApplication(data);
    } catch (error) {
      console.error('Error fetching application details:', error);
      toast({
        title: 'Error',
        description: 'Failed to load application details',
        status: 'error',
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      await fetch(`/api/applications/${applicationId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      
      toast({
        title: 'Status updated successfully',
        status: 'success',
        duration: 3000,
      });
      
      fetchApplicationDetails();
    } catch (error) {
      toast({
        title: 'Error updating status',
        status: 'error',
        duration: 5000,
      });
    }
  };

  if (!application) {
    return null;
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 'yellow';
      case 'reviewing': return 'blue';
      case 'shortlisted': return 'green';
      case 'rejected': return 'red';
      case 'hired': return 'purple';
      default: return 'gray';
    }
  };

  return (
    <Box p={8}>
      <Flex justify="space-between" align="center" mb={6}>
        <Stack spacing={1}>
          <Heading size="lg">Application Details</Heading>
          <Text color="gray.500">
            Submitted on {new Date(application.appliedDate).toLocaleDateString()}
          </Text>
        </Stack>
        <HStack spacing={4}>
          <Button leftIcon={<FiDownload />} variant="outline">
            Download Resume
          </Button>
          <Button leftIcon={<FiMail />} colorScheme="blue">
            Contact Candidate
          </Button>
        </HStack>
      </Flex>

      <Grid templateColumns={{ base: '1fr', lg: '3fr 1fr' }} gap={6}>
        <GridItem>
          <Stack spacing={6}>
            {/* Candidate Info */}
            <Box bg={bgColor} p={6} borderRadius="lg" borderWidth="1px" borderColor={borderColor}>
              <Flex align="center" mb={4}>
                <Avatar
                  size="xl"
                  name={application.candidate.name}
                  src={application.candidate.avatar}
                  mr={6}
                />
                <Box>
                  <Heading size="md">{application.candidate.name}</Heading>
                  <HStack mt={2} color="gray.500">
                    <FiMail />
                    <Text>{application.candidate.email}</Text>
                  </HStack>
                  <HStack mt={1} color="gray.500">
                    <FiPhone />
                    <Text>{application.candidate.phone}</Text>
                  </HStack>
                  <HStack mt={1} color="gray.500">
                    <FiMapPin />
                    <Text>{application.candidate.location}</Text>
                  </HStack>
                </Box>
              </Flex>
              <Divider my={4} />
              <Stack spacing={4}>
                <Box>
                  <Text fontWeight="bold" mb={2}>Experience</Text>
                  <Text>{application.candidate.experience} years</Text>
                </Box>
                <Box>
                  <Text fontWeight="bold" mb={2}>Education</Text>
                  <List spacing={2}>
                    {application.candidate.education.map((edu, index) => (
                      <ListItem key={index}>{edu}</ListItem>
                    ))}
                  </List>
                </Box>
                <Box>
                  <Text fontWeight="bold" mb={2}>Skills</Text>
                  <Flex flexWrap="wrap" gap={2}>
                    {application.candidate.skills.map((skill, index) => (
                      <Tag key={index} size="md">{skill}</Tag>
                    ))}
                  </Flex>
                </Box>
              </Stack>
            </Box>

            {/* Application Details */}
            <Tabs variant="enclosed">
              <TabList>
                <Tab>Cover Letter</Tab>
                <Tab>Skills Analysis</Tab>
                <Tab>AI Insights</Tab>
              </TabList>

              <TabPanels>
                <TabPanel>
                  <Box bg={bgColor} p={6} borderRadius="lg" borderWidth="1px" borderColor={borderColor}>
                    <Text whiteSpace="pre-wrap">{application.coverLetter}</Text>
                  </Box>
                </TabPanel>

                <TabPanel>
                  <Box bg={bgColor} p={6} borderRadius="lg" borderWidth="1px" borderColor={borderColor}>
                    <Stack spacing={6}>
                      <Box>
                        <Heading size="sm" mb={3}>Matched Skills</Heading>
                        <Flex flexWrap="wrap" gap={2}>
                          {application.skillsAnalysis.matched.map((skill, index) => (
                            <Tag key={index} colorScheme="green">
                              <ListIcon as={FiCheckCircle} />
                              {skill}
                            </Tag>
                          ))}
                        </Flex>
                      </Box>

                      <Box>
                        <Heading size="sm" mb={3}>Missing Skills</Heading>
                        <Flex flexWrap="wrap" gap={2}>
                          {application.skillsAnalysis.missing.map((skill, index) => (
                            <Tag key={index} colorScheme="red">
                              <ListIcon as={FiXCircle} />
                              {skill}
                            </Tag>
                          ))}
                        </Flex>
                      </Box>

                      <Box>
                        <Heading size="sm" mb={3}>Additional Skills</Heading>
                        <Flex flexWrap="wrap" gap={2}>
                          {application.skillsAnalysis.additional.map((skill, index) => (
                            <Tag key={index} colorScheme="blue">
                              <ListIcon as={FiStar} />
                              {skill}
                            </Tag>
                          ))}
                        </Flex>
                      </Box>
                    </Stack>
                  </Box>
                </TabPanel>

                <TabPanel>
                  <Box bg={bgColor} p={6} borderRadius="lg" borderWidth="1px" borderColor={borderColor}>
                    <List spacing={4}>
                      {application.aiInsights.map((insight, index) => (
                        <ListItem key={index}>
                          <ListIcon as={FiStar} color="blue.500" />
                          {insight}
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </Stack>
        </GridItem>

        {/* Application Status Sidebar */}
        <GridItem>
          <Stack spacing={6}>
            <Box bg={bgColor} p={6} borderRadius="lg" borderWidth="1px" borderColor={borderColor}>
              <Heading size="md" mb={4}>Application Status</Heading>
              <Badge 
                colorScheme={getStatusColor(application.status)}
                p={2}
                borderRadius="md"
                width="full"
                textAlign="center"
                textTransform="capitalize"
                mb={4}
              >
                {application.status}
              </Badge>
              <Stack spacing={3}>
                <Button 
                  colorScheme="green" 
                  onClick={() => handleStatusUpdate('shortlisted')}
                  isDisabled={application.status === 'shortlisted'}
                >
                  Shortlist Candidate
                </Button>
                <Button 
                  colorScheme="blue" 
                  onClick={() => handleStatusUpdate('reviewing')}
                  isDisabled={application.status === 'reviewing'}
                >
                  Mark as Reviewing
                </Button>
                <Button 
                  colorScheme="red" 
                  variant="outline"
                  onClick={() => handleStatusUpdate('rejected')}
                  isDisabled={application.status === 'rejected'}
                >
                  Reject Application
                </Button>
              </Stack>
            </Box>

            <Box bg={bgColor} p={6} borderRadius="lg" borderWidth="1px" borderColor={borderColor}>
              <Heading size="md" mb={4}>Match Score</Heading>
              <Tag
                size="lg"
                colorScheme={
                  application.matchScore >= 80 ? 'green' :
                  application.matchScore >= 60 ? 'yellow' :
                  'red'
                }
                p={2}
                borderRadius="md"
                width="full"
                justifyContent="center"
              >
                {application.matchScore}% Match
              </Tag>
            </Box>

            <Box bg={bgColor} p={6} borderRadius="lg" borderWidth="1px" borderColor={borderColor}>
              <Heading size="md" mb={4}>Resume</Heading>
              <Link href={application.resume.url} isExternal>
                <Button leftIcon={<FiFile />} width="full">
                  {application.resume.filename}
                </Button>
              </Link>
            </Box>
          </Stack>
        </GridItem>
      </Grid>
    </Box>
  );
};

// Wrap the component with AuthGuard and specify allowed roles
export default function ProtectedApplicationDetailsPage() {
  return (
    <AuthGuard allowedRoles={[UserRole.ADMIN, UserRole.RECRUITER]}>
      <ApplicationDetailsPage />
    </AuthGuard>
  );
}
