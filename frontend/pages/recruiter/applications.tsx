import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Button,
  Select,
  Flex,
  Spinner,
  Alert,
  AlertIcon,
  useToast,
  Card,
  CardBody,
  Stack,
  StackDivider,
  useColorModeValue,
  Avatar,
  HStack,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  IconButton,
  Tag,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  useDisclosure,
  Textarea,
} from '@chakra-ui/react';
import { FiChevronDown, FiMail, FiCalendar, FiUser, FiCheck, FiX, FiClock, FiMessageSquare } from 'react-icons/fi';
import { useAuth } from '../../hooks/useAuth';
import { useRouter } from 'next/router';
import NextLink from 'next/link';
import dynamic from 'next/dynamic';

// Types
interface Candidate {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

interface JobApplication {
  id: string;
  job_id: string;
  status: string;
  created_at: string;
  updated_at: string;
  candidate: Candidate;
  job: {
    title: string;
    company: string;
    location: string;
  };
  match_score?: number;
  resume_url?: string;
}

// Mock data for development
const mockApplications: JobApplication[] = [
  {
    id: '1',
    job_id: '101',
    status: 'applied',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    candidate: {
      id: 'c1',
      name: 'John Smith',
      email: 'john@example.com',
    },
    job: {
      title: 'Frontend Developer',
      company: 'TechCorp',
      location: 'San Francisco, CA',
    },
    match_score: 87,
  },
  {
    id: '2',
    job_id: '101',
    status: 'in_review',
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
    candidate: {
      id: 'c2',
      name: 'Sarah Johnson',
      email: 'sarah@example.com',
    },
    job: {
      title: 'Frontend Developer',
      company: 'TechCorp',
      location: 'San Francisco, CA',
    },
    match_score: 92,
  },
  {
    id: '3',
    job_id: '102',
    status: 'interview_scheduled',
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
    candidate: {
      id: 'c3',
      name: 'Michael Brown',
      email: 'michael@example.com',
    },
    job: {
      title: 'Full Stack Engineer',
      company: 'TechCorp',
      location: 'Remote',
    },
    match_score: 78,
  },
];

// Client-side only component
const RecruiterApplicationsPage = () => {
  const { isAuthenticated, user, hasRole, loading: authLoading } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const cardBg = useColorModeValue('white', 'gray.800');
  
  useEffect(() => {
    // Check authentication and role
    if (!authLoading && !isAuthenticated) {
      router.push('/login?redirect=/recruiter/applications');
      return;
    }
    
    if (!authLoading && isAuthenticated && !hasRole('RECRUITER')) {
      toast({
        title: 'Access denied',
        description: 'You need recruiter permissions to view this page',
        status: 'error',
        duration: 5000,
      });
      router.push('/dashboard');
      return;
    }
    
    // Fetch applications
    fetchApplications();
  }, [isAuthenticated, authLoading, hasRole]);
  
  const fetchApplications = async () => {
    setLoading(true);
    try {
      // In a real app, we would fetch from API
      // const response = await fetch('/api/recruiter/applications');
      // const data = await response.json();
      
      // Using mock data for development
      setTimeout(() => {
        setApplications(mockApplications);
        setLoading(false);
      }, 500);
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast({
        title: 'Error',
        description: 'Failed to load applications',
        status: 'error',
        duration: 3000,
      });
      setLoading(false);
    }
  };
  
  const handleStatusChange = async (applicationId: string, newStatus: string) => {
    setUpdatingStatus(true);
    try {
      // In a real app, we would update via API
      // await fetch(`/api/applications/${applicationId}/status`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ status: newStatus }),
      // });
      
      // Update local state
      setApplications(applications.map(app => 
        app.id === applicationId ? { ...app, status: newStatus } : app
      ));
      
      toast({
        title: 'Status updated',
        status: 'success',
        duration: 2000,
      });
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update application status',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setUpdatingStatus(false);
    }
  };
  
  const openFeedbackModal = (application: JobApplication) => {
    setSelectedApplication(application);
    setFeedbackText('');
    onOpen();
  };
  
  const sendFeedback = async () => {
    if (!selectedApplication || !feedbackText.trim()) return;
    
    try {
      // In a real app, we would send via API
      // await fetch(`/api/applications/${selectedApplication.id}/feedback`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ message: feedbackText }),
      // });
      
      toast({
        title: 'Feedback sent',
        description: `Feedback sent to ${selectedApplication.candidate.name}`,
        status: 'success',
        duration: 3000,
      });
      
      onClose();
    } catch (error) {
      console.error('Error sending feedback:', error);
      toast({
        title: 'Error',
        description: 'Failed to send feedback',
        status: 'error',
        duration: 3000,
      });
    }
  };
  
  const filteredApplications = applications.filter(app => {
    const matchesJob = selectedJobId === 'all' || app.job_id === selectedJobId;
    const matchesStatus = selectedStatus === 'all' || app.status === selectedStatus;
    return matchesJob && matchesStatus;
  });
  
  const uniqueJobs = [...new Set(applications.map(app => app.job_id))];
  
  const getStatusColor = (status: string) => {
    switch(status.toLowerCase()) {
      case 'applied': return 'blue';
      case 'in_review': return 'purple';
      case 'interview_scheduled': return 'orange';
      case 'offer': return 'green';
      case 'rejected': return 'red';
      case 'hired': return 'teal';
      default: return 'gray';
    }
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };
  
  if (authLoading || loading) {
    return (
      <Box p={8}>
        <Container maxW="container.xl">
          <Flex justify="center" align="center" minH="50vh">
            <Spinner size="xl" />
          </Flex>
        </Container>
      </Box>
    );
  }
  
  if (!isAuthenticated) {
    return (
      <Box p={8}>
        <Container maxW="container.xl">
          <Alert status="warning">
            <AlertIcon />
            Please log in to access this page
          </Alert>
        </Container>
      </Box>
    );
  }
  
  return (
    <Box p={8}>
      <Container maxW="container.xl">
        <Heading mb={6}>Manage Applications</Heading>
        
        {/* Filters */}
        <Flex mb={6} gap={4} flexWrap="wrap">
          <Select 
            value={selectedJobId} 
            onChange={(e) => setSelectedJobId(e.target.value)}
            w={{ base: "full", md: "auto" }}
            maxW="300px"
          >
            <option value="all">All Jobs</option>
            {uniqueJobs.map(jobId => {
              const job = applications.find(app => app.job_id === jobId)?.job;
              return job ? (
                <option key={jobId} value={jobId}>{job.title}</option>
              ) : null;
            })}
          </Select>
          
          <Select 
            value={selectedStatus} 
            onChange={(e) => setSelectedStatus(e.target.value)}
            w={{ base: "full", md: "auto" }}
            maxW="300px"
          >
            <option value="all">All Statuses</option>
            <option value="applied">Applied</option>
            <option value="in_review">In Review</option>
            <option value="interview_scheduled">Interview Scheduled</option>
            <option value="offer">Offer</option>
            <option value="rejected">Rejected</option>
            <option value="hired">Hired</option>
          </Select>
        </Flex>
        
        {/* Applications List */}
        {filteredApplications.length === 0 ? (
          <Alert status="info" borderRadius="md">
            <AlertIcon />
            No applications found with the selected filters
          </Alert>
        ) : (
          <Stack spacing={4} divider={<StackDivider />}>
            {filteredApplications.map(application => (
              <Card key={application.id} bg={cardBg} boxShadow="sm">
                <CardBody>
                  <Flex 
                    direction={{ base: "column", md: "row" }} 
                    justify="space-between"
                    gap={4}
                  >
                    {/* Candidate Info */}
                    <Flex flex="1">
                      <Avatar 
                        name={application.candidate.name} 
                        src={application.candidate.avatar} 
                        size="md"
                        mr={4}
                      />
                      <Box>
                        <Heading size="sm" mb={1}>{application.candidate.name}</Heading>
                        <HStack mb={2} spacing={3}>
                          <Flex align="center" fontSize="sm" color="gray.500">
                            <FiMail size={14} />
                            <Text ml={1}>{application.candidate.email}</Text>
                          </Flex>
                          <Flex align="center" fontSize="sm" color="gray.500">
                            <FiCalendar size={14} />
                            <Text ml={1}>Applied {formatDate(application.created_at)}</Text>
                          </Flex>
                        </HStack>
                        <Text fontWeight="medium">{application.job.title}</Text>
                        <Text fontSize="sm" color="gray.500">{application.job.company} • {application.job.location}</Text>
                      </Box>
                    </Flex>
                    
                    {/* Status and Actions */}
                    <Flex 
                      direction={{ base: "row", md: "column" }} 
                      align={{ base: "center", md: "flex-end" }}
                      justify={{ base: "space-between", md: "center" }}
                      gap={2}
                    >
                      <Badge 
                        colorScheme={getStatusColor(application.status)} 
                        p={2} 
                        borderRadius="md"
                        textTransform="capitalize"
                      >
                        {application.status.replace(/_/g, ' ')}
                      </Badge>
                      
                      {application.match_score && (
                        <Tag 
                          size="md" 
                          colorScheme={application.match_score > 80 ? "green" : 
                                      application.match_score > 60 ? "orange" : "red"}
                        >
                          {application.match_score}% Match
                        </Tag>
                      )}
                      
                      <Menu>
                        <MenuButton
                          as={Button}
                          size="sm"
                          rightIcon={<FiChevronDown />}
                          isLoading={updatingStatus}
                        >
                          Update Status
                        </MenuButton>
                        <MenuList>
                          <MenuItem onClick={() => handleStatusChange(application.id, 'applied')}>
                            Applied
                          </MenuItem>
                          <MenuItem onClick={() => handleStatusChange(application.id, 'in_review')}>
                            In Review
                          </MenuItem>
                          <MenuItem onClick={() => handleStatusChange(application.id, 'interview_scheduled')}>
                            Schedule Interview
                          </MenuItem>
                          <MenuItem onClick={() => handleStatusChange(application.id, 'offer')}>
                            Send Offer
                          </MenuItem>
                          <MenuItem onClick={() => handleStatusChange(application.id, 'rejected')}>
                            Reject
                          </MenuItem>
                          <MenuItem onClick={() => handleStatusChange(application.id, 'hired')}>
                            Hired
                          </MenuItem>
                        </MenuList>
                      </Menu>
                      
                      <HStack spacing={2} mt={{ base: 0, md: 2 }}>
                        <Button 
                          size="sm" 
                          leftIcon={<FiMessageSquare />}
                          variant="outline"
                          onClick={() => openFeedbackModal(application)}
                        >
                          Send Feedback
                        </Button>
                        
                        <NextLink href={`/candidates/${application.candidate.id}`} passHref>
                          <Button 
                            as="a" 
                            size="sm" 
                            leftIcon={<FiUser />}
                            variant="outline"
                          >
                            View Profile
                          </Button>
                        </NextLink>
                      </HStack>
                    </Flex>
                  </Flex>
                </CardBody>
              </Card>
            ))}
          </Stack>
        )}
        
        {/* Feedback Modal */}
        <Modal isOpen={isOpen} onClose={onClose}>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>
              Send Feedback to {selectedApplication?.candidate.name}
            </ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <Textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Enter your feedback or message to the candidate..."
                rows={6}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="ghost" mr={3} onClick={onClose}>
                Cancel
              </Button>
              <Button 
                colorScheme="blue" 
                onClick={sendFeedback}
                isDisabled={!feedbackText.trim()}
              >
                Send Feedback
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Container>
    </Box>
  );
};

// Export as client-side only component
export default dynamic(() => Promise.resolve(RecruiterApplicationsPage), { ssr: false }); 