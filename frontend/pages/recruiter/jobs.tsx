import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  Box,
  Button,
  Flex,
  Heading,
  Text,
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
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  HStack,
  Tag,
  Tooltip,
  Select,
  Input,
  InputGroup,
  InputLeftElement,
} from '@chakra-ui/react';
import { 
  FiMoreVertical, 
  FiEdit2, 
  FiTrash2, 
  FiEye, 
  FiUsers, 
  FiPlus, 
  FiSearch,
  FiFilter,
  FiRefreshCw
} from 'react-icons/fi/index.js';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import dynamic from 'next/dynamic';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';

// Job type definition
interface Job {
  id: string;
  title: string;
  company_name: string;
  location: string;
  job_type: string;
  remote: boolean;
  created_at: string;
  is_active: boolean;
  view_count: number;
  applications_count?: number;
  skills: string[];
}

const RecruiterJobsPage = () => {
  const router = useRouter();
  const toast = useToast();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { isOpen, onOpen, onClose } = useDisclosure();
  
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [jobToDelete, setJobToDelete] = useState<Job | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Fetch jobs when the component mounts
  useEffect(() => {
    if (!authLoading && isAuthenticated && user) {
      fetchJobs();
    }
  }, [isAuthenticated, user, authLoading]);
  
  // Fetch jobs from the API
  const fetchJobs = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Get the session token
      const session = await supabase.auth.getSession();
      const token = session?.data?.session?.access_token;
      
      if (!token) {
        throw new Error('Authentication token not found');
      }
      
      // Fetch jobs created by this recruiter
      const response = await fetch('/api/jobs?recruiter_id=' + user?.id, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch jobs');
      }
      
      const data = await response.json();
      setJobs(data.jobs || []);
      
    } catch (err: any) {
      console.error('Error fetching jobs:', err);
      setError(err.message || 'An error occurred while fetching jobs');
      
      toast({
        title: 'Error',
        description: err.message || 'Failed to load jobs',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Handle job deletion
  const confirmDelete = (job: Job) => {
    setJobToDelete(job);
    onOpen();
  };
  
  const deleteJob = async () => {
    if (!jobToDelete) return;
    
    try {
      // Get the session token
      const session = await supabase.auth.getSession();
      const token = session?.data?.session?.access_token;
      
      if (!token) {
        throw new Error('Authentication token not found');
      }
      
      // Call the API to delete the job
      const response = await fetch(`/api/jobs/${jobToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete job');
      }
      
      // Remove the job from the state
      setJobs(jobs.filter(job => job.id !== jobToDelete.id));
      
      toast({
        title: 'Job deleted',
        description: 'The job posting has been successfully deleted',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      
    } catch (err: any) {
      console.error('Error deleting job:', err);
      
      toast({
        title: 'Error',
        description: err.message || 'Failed to delete job',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      onClose();
      setJobToDelete(null);
    }
  };
  
  // Filter jobs based on search term and status
  const filteredJobs = jobs.filter(job => {
    const matchesSearch = 
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      statusFilter === 'all' || 
      (statusFilter === 'active' && job.is_active) || 
      (statusFilter === 'inactive' && !job.is_active);
    
    return matchesSearch && matchesStatus;
  });
  
  // If still loading auth, show a loading spinner
  if (authLoading) {
    return (
      <Flex justify="center" align="center" height="50vh">
        <Spinner size="xl" color="blue.500" />
      </Flex>
    );
  }
  
  return (
    <Box p={8}>
      <Flex justify="space-between" align="center" mb={6}>
        <Heading size="xl">Manage Job Postings</Heading>
        
        <Button
          colorScheme="blue"
          leftIcon={<FiPlus />}
          onClick={() => router.push('/jobs/create')}
        >
          Post New Job
        </Button>
      </Flex>
      
      {/* Filters and search */}
      <Flex mb={6} gap={4} flexWrap={{base: 'wrap', md: 'nowrap'}}>
        <InputGroup maxW={{base: '100%', md: '400px'}}>
          <InputLeftElement pointerEvents="none">
            <FiSearch color="gray.300" />
          </InputLeftElement>
          <Input
            placeholder="Search jobs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </InputGroup>
        
        <Select
          maxW={{base: '100%', md: '200px'}}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          icon={<FiFilter />}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
        
        <Button
          leftIcon={<FiRefreshCw />}
          onClick={fetchJobs}
          isLoading={loading}
        >
          Refresh
        </Button>
      </Flex>
      
      {/* Error message */}
      {error && (
        <Alert status="error" mb={6}>
          <AlertIcon />
          <AlertTitle mr={2}>Error!</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {/* Jobs table */}
      {loading ? (
        <Flex justify="center" py={10}>
          <Spinner size="xl" />
        </Flex>
      ) : filteredJobs.length === 0 ? (
        <Box textAlign="center" py={10}>
          <Text fontSize="lg" mb={4}>No job postings found</Text>
          <Button
            colorScheme="blue"
            leftIcon={<FiPlus />}
            onClick={() => router.push('/jobs/create')}
          >
            Create Your First Job Posting
          </Button>
        </Box>
      ) : (
        <Box overflowX="auto">
          <Table variant="simple">
            <Thead>
              <Tr>
                <Th>Job Title</Th>
                <Th>Location</Th>
                <Th>Type</Th>
                <Th>Posted</Th>
                <Th>Status</Th>
                <Th>Views</Th>
                <Th>Applications</Th>
                <Th>Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filteredJobs.map((job) => (
                <Tr key={job.id}>
                  <Td>
                    <Text fontWeight="bold">{job.title}</Text>
                    <Text fontSize="sm" color="gray.600">{job.company_name}</Text>
                  </Td>
                  <Td>
                    {job.location}
                    {job.remote && (
                      <Badge ml={2} colorScheme="green">Remote</Badge>
                    )}
                  </Td>
                  <Td>
                    <Badge colorScheme={
                      job.job_type === 'full-time' ? 'blue' :
                      job.job_type === 'part-time' ? 'purple' :
                      job.job_type === 'contract' ? 'orange' : 'teal'
                    }>
                      {job.job_type.replace('-', ' ')}
                    </Badge>
                  </Td>
                  <Td>
                    <Tooltip label={new Date(job.created_at).toLocaleString()}>
                      {formatDistanceToNow(new Date(job.created_at), { addSuffix: true })}
                    </Tooltip>
                  </Td>
                  <Td>
                    <Badge colorScheme={job.is_active ? 'green' : 'red'}>
                      {job.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </Td>
                  <Td>
                    {job.view_count || 0}
                  </Td>
                  <Td>
                    <Link href={`/jobs/${job.id}/applications`} passHref>
                      <Button as="a" size="sm" leftIcon={<FiUsers />} variant="outline">
                        {job.applications_count || 0}
                      </Button>
                    </Link>
                  </Td>
                  <Td>
                    <Menu>
                      <MenuButton
                        as={IconButton}
                        icon={<FiMoreVertical />}
                        variant="ghost"
                        aria-label="Options"
                      />
                      <MenuList>
                        <MenuItem 
                          icon={<FiEye />}
                          onClick={() => router.push(`/jobs/${job.id}`)}
                        >
                          View Job
                        </MenuItem>
                        <MenuItem 
                          icon={<FiUsers />}
                          onClick={() => router.push(`/jobs/${job.id}/applications`)}
                        >
                          View Applications
                        </MenuItem>
                        <MenuItem 
                          icon={<FiEdit2 />}
                          onClick={() => router.push(`/jobs/${job.id}/edit`)}
                        >
                          Edit Job
                        </MenuItem>
                        <MenuItem 
                          icon={<FiTrash2 />}
                          color="red.500"
                          onClick={() => confirmDelete(job)}
                        >
                          Delete Job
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
      
      {/* Delete confirmation modal */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Confirm Deletion</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            Are you sure you want to delete the job posting:
            <Text fontWeight="bold" mt={2}>
              {jobToDelete?.title}
            </Text>
            <Text fontSize="sm" mt={1}>
              This action cannot be undone.
            </Text>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>
              Cancel
            </Button>
            <Button colorScheme="red" onClick={deleteJob}>
              Delete
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

// Export with RoleGuard and make it client-side only to prevent hydration issues
export default dynamic(() => 
  Promise.resolve(
    () => (
      <RoleGuard allowedRoles={[UserRole.RECRUITER, UserRole.ADMIN]}>
        <RecruiterJobsPage />
      </RoleGuard>
    )
  ), 
  { ssr: false }
); 