import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  IconButton,
  useToast,
  Text,
  Select,
  HStack,
  Input,
  Spinner,
  Alert,
  AlertIcon,
  Center,
  Stack,
  useColorModeValue,
  Tag,
  Avatar,
  Icon,
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import { FiMoreVertical, FiSearch, FiFilter, FiDownload, FiMail, FiChevronDown, FiEye } from 'react-icons/fi';
import { useAuth } from '../../../hooks/useAuth';

interface Application {
  id: string;
  candidate: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  status: string;
  matchScore: number;
  appliedDate: string;
  experience: number;
  skills: string[];
}

const ApplicationsPage = () => {
  const router = useRouter();
  const { id: jobId } = router.query;
  const { user } = useAuth();
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('match');

  useEffect(() => {
    if (!jobId) return;
    fetchApplications();
  }, [jobId]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/jobs/${jobId}/applications`);
      const data = await response.json();
      setApplications(data);
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast({
        title: 'Error',
        description: 'Failed to load applications',
        status: 'error',
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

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

  const handleUpdateStatus = async (applicationId: string, newStatus: string) => {
    try {
      await fetch(`/api/applications/${applicationId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      
      toast({
        title: 'Status updated',
        status: 'success',
        duration: 3000,
      });
      
      fetchApplications();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update application status',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const filteredApplications = applications
    .filter(app => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          app.candidate.name.toLowerCase().includes(query) ||
          app.candidate.email.toLowerCase().includes(query) ||
          app.skills.some(skill => skill.toLowerCase().includes(query))
        );
      }
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'match':
          return b.matchScore - a.matchScore;
        case 'date':
          return new Date(b.appliedDate).getTime() - new Date(a.appliedDate).getTime();
        case 'name':
          return a.candidate.name.localeCompare(b.candidate.name);
        default:
          return 0;
      }
    });

  if (loading) {
    return (
      <Center h="50vh">
        <Spinner size="xl" />
      </Center>
    );
  }

  return (
    <Box p={8}>
      <Flex justify="space-between" align="center" mb={6}>
        <Heading size="lg">Job Applications</Heading>
        <HStack spacing={4}>
          <Button leftIcon={<FiDownload />} variant="outline">
            Export
          </Button>
          <Button leftIcon={<FiMail />} colorScheme="blue">
            Contact All
          </Button>
        </HStack>
      </Flex>

      <Flex mb={6} gap={4} direction={{ base: 'column', md: 'row' }}>
        <Input
          placeholder="Search candidates..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          width={{ base: 'full', md: '300px' }}
        />
        <HStack spacing={4}>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="reviewing">Reviewing</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="rejected">Rejected</option>
            <option value="hired">Hired</option>
          </Select>
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="match">Sort by Match</option>
            <option value="date">Sort by Date</option>
            <option value="name">Sort by Name</option>
          </Select>
        </HStack>
      </Flex>

      {filteredApplications.length === 0 ? (
        <Alert status="info">
          <AlertIcon />
          No applications found matching your criteria
        </Alert>
      ) : (
        <Box 
          bg={bgColor} 
          borderWidth="1px" 
          borderColor={borderColor} 
          borderRadius="lg" 
          overflow="hidden"
        >
          <Table variant="simple">
            <Thead>
              <Tr>
                <Th>Candidate</Th>
                <Th>Match Score</Th>
                <Th>Status</Th>
                <Th>Applied Date</Th>
                <Th>Skills</Th>
                <Th isNumeric>Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filteredApplications.map((application) => (
                <Tr key={application.id}>
                  <Td>
                    <Flex align="center">
                      <Avatar
                        size="sm"
                        name={application.candidate.name}
                        src={application.candidate.avatar}
                        mr={2}
                      />
                      <Box>
                        <Text fontWeight="medium">{application.candidate.name}</Text>
                        <Text fontSize="sm" color="gray.500">
                          {application.candidate.email}
                        </Text>
                      </Box>
                    </Flex>
                  </Td>
                  <Td>
                    <Tag
                      colorScheme={
                        application.matchScore >= 80 ? 'green' :
                        application.matchScore >= 60 ? 'yellow' :
                        'red'
                      }
                    >
                      {application.matchScore}% Match
                    </Tag>
                  </Td>
                  <Td>
                    <Badge colorScheme={getStatusColor(application.status)}>
                      {application.status}
                    </Badge>
                  </Td>
                  <Td>{new Date(application.appliedDate).toLocaleDateString()}</Td>
                  <Td>
                    <HStack spacing={2}>
                      {application.skills.slice(0, 3).map((skill, index) => (
                        <Tag key={index} size="sm">{skill}</Tag>
                      ))}
                      {application.skills.length > 3 && (
                        <Tag size="sm">+{application.skills.length - 3}</Tag>
                      )}
                    </HStack>
                  </Td>
                  <Td isNumeric>
                    <Menu>
                      <MenuButton as={Button} size="sm" variant="outline">
                        <HStack spacing={1}>
                          <Text>Actions</Text>
                          <Icon as={FiChevronDown} />
                        </HStack>
                      </MenuButton>
                      <MenuList>
                        <MenuItem 
                          icon={<FiEye />}
                          onClick={() => router.push(`/jobs/${jobId}/applications/${application.id}`)}
                        >
                          View Details
                        </MenuItem>
                        <MenuItem onClick={() => handleUpdateStatus(application.id, 'reviewing')}>
                          Mark as Reviewing
                        </MenuItem>
                        <MenuItem onClick={() => handleUpdateStatus(application.id, 'shortlisted')}>
                          Shortlist
                        </MenuItem>
                        <MenuItem onClick={() => handleUpdateStatus(application.id, 'rejected')}>
                          Reject
                        </MenuItem>
                      </MenuList>
                    </Menu>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Box>
      )}
    </Box>
  );
};

export default ApplicationsPage;
