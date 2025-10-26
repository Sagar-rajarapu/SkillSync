import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  Button,
  Flex,
  Heading,
  Text,
  Input,
  Select,
  Badge,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  IconButton,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Stack,
  Checkbox,
  FormControl,
  FormLabel,
  useColorModeValue,
  Tag,
  HStack,
  VStack,
  useToast,
  Spinner,
  Center,
} from '@chakra-ui/react';
import { FiPlus, FiFilter, FiMoreVertical, FiEye, FiEdit, FiTrash, FiCheck, FiX } from 'react-icons/fi/index.js';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types/user';

// Job type
interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  job_type: string;
  remote: boolean;
  experience_level: string;
  skills: string[];
  created_at: string;
  status: 'active' | 'closed' | 'draft';
  applications_count?: number;
}

const JobsPage = () => {
  const router = useRouter();
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { user } = useAuth();
  
  // States
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    jobType: 'all',
    remoteOnly: false,
    experienceLevel: 'all',
  });
  
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  
  // Fetch jobs from Supabase
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        
        let query = supabase
          .from('jobs')
          .select('*');
          
        // If user is a recruiter, only show their jobs  
        if (user?.role === UserRole.RECRUITER) {
          query = query.eq('recruiter_id', user.id);
        }
        
        const { data, error } = await query;
        
        if (error) {
          throw error;
        }
        
        // Transform data to include application count (would come from a join in a real app)
        const jobsWithCounts = data.map(job => ({
          ...job,
          applications_count: Math.floor(Math.random() * 20) // Mock data
        }));
        
        setJobs(jobsWithCounts);
        setFilteredJobs(jobsWithCounts);
      } catch (error) {
        console.error('Error fetching jobs:', error);
        toast({
          title: 'Error fetching jobs',
          description: 'Unable to load job listings',
          status: 'error',
          duration: 5000,
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchJobs();
  }, [user]);
  
  // Filter jobs based on search query and filters
  useEffect(() => {
    let result = [...jobs];
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(job => 
        job.title.toLowerCase().includes(query) || 
        job.company.toLowerCase().includes(query) ||
        job.location.toLowerCase().includes(query) ||
        job.skills.some(skill => skill.toLowerCase().includes(query))
      );
    }
    
    // Apply status filter
    if (filters.status !== 'all') {
      result = result.filter(job => job.status === filters.status);
    }
    
    // Apply job type filter
    if (filters.jobType !== 'all') {
      result = result.filter(job => job.job_type === filters.jobType);
    }
    
    // Apply remote filter
    if (filters.remoteOnly) {
      result = result.filter(job => job.remote);
    }
    
    // Apply experience level filter
    if (filters.experienceLevel !== 'all') {
      result = result.filter(job => job.experience_level === filters.experienceLevel);
    }
    
    setFilteredJobs(result);
  }, [searchQuery, filters, jobs]);
  
  // Handle changing job status
  const handleStatusChange = async (jobId: string, newStatus: 'active' | 'closed') => {
    try {
      const { error } = await supabase
        .from('jobs')
        .update({ status: newStatus })
        .eq('id', jobId);
      
      if (error) {
        throw error;
      }
      
      // Update local state
      setJobs(jobs.map(job => 
        job.id === jobId ? { ...job, status: newStatus } : job
      ));
      
      toast({
        title: `Job ${newStatus === 'active' ? 'activated' : 'closed'}`,
        status: 'success',
        duration: 3000,
      });
    } catch (error) {
      console.error('Error updating job status:', error);
      toast({
        title: 'Error updating job',
        description: 'Unable to update job status',
        status: 'error',
        duration: 5000,
      });
    }
  };
  
  // Handle job deletion
  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job?')) {
      return;
    }
    
    try {
      const { error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', jobId);
      
      if (error) {
        throw error;
      }
      
      // Update local state
      setJobs(jobs.filter(job => job.id !== jobId));
      
      toast({
        title: 'Job deleted',
        status: 'success',
        duration: 3000,
      });
    } catch (error) {
      console.error('Error deleting job:', error);
      toast({
        title: 'Error deleting job',
        description: 'Unable to delete job',
        status: 'error',
        duration: 5000,
      });
    }
  };
  
  // Render job status badge
  const renderStatusBadge = (status: string) => {
    let color = 'green';
    if (status === 'closed') color = 'red';
    if (status === 'draft') color = 'gray';
    
    return (
      <Badge colorScheme={color} px={2} py={1} borderRadius="full">
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };
  
  return (
    <Box p={8}>
      <Flex justify="space-between" align="center" mb={6}>
        <Heading as="h1" size="xl">
          Job Postings
        </Heading>
        {user?.role !== UserRole.CANDIDATE && (
          <Button 
            leftIcon={<FiPlus />} 
            colorScheme="blue"
            onClick={() => router.push('/jobs/create')}
          >
            Post New Job
          </Button>
        )}
      </Flex>
      
      {/* Filters */}
      <Flex mb={6} direction={{ base: 'column', md: 'row' }} gap={4}>
        <Input
          placeholder="Search jobs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          width={{ base: 'full', md: '300px' }}
        />
        
        <Flex gap={4} flex={1} justify="flex-end" wrap="wrap">
          <Select 
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            width={{ base: 'full', md: '150px' }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="closed">Closed</option>
            <option value="draft">Draft</option>
          </Select>
          
          <Select 
            value={filters.jobType}
            onChange={(e) => setFilters({ ...filters, jobType: e.target.value })}
            width={{ base: 'full', md: '150px' }}
          >
            <option value="all">All Types</option>
            <option value="full-time">Full-time</option>
            <option value="part-time">Part-time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </Select>
          
          <Button leftIcon={<FiFilter />} onClick={onOpen}>
            More Filters
          </Button>
        </Flex>
      </Flex>
      
      {/* Jobs Table */}
      {loading ? (
        <Center py={10}>
          <Spinner size="xl" color="blue.500" />
        </Center>
      ) : filteredJobs.length === 0 ? (
        <Box 
          textAlign="center" 
          p={10} 
          borderRadius="lg" 
          bg={bgColor} 
          borderWidth="1px" 
          borderColor={borderColor}
        >
          <Heading size="md" mb={3}>No Job Postings Found</Heading>
          <Text mb={6}>
            {searchQuery || Object.values(filters).some(v => v !== 'all' && v !== false) 
              ? 'Try adjusting your search filters' 
              : user?.role === UserRole.RECRUITER 
                ? 'Create your first job posting to get started' 
                : 'Check back later for new opportunities'}
          </Text>
          
          {user?.role === UserRole.RECRUITER && (
            <Button 
              colorScheme="blue" 
              leftIcon={<FiPlus />}
              onClick={() => router.push('/jobs/create')}
            >
              Create Job Posting
            </Button>
          )}
        </Box>
      ) : (
        <TableContainer 
          bg={bgColor} 
          borderRadius="lg" 
          borderWidth="1px" 
          borderColor={borderColor}
          overflowX="auto"
        >
          <Table variant="simple">
            <Thead>
              <Tr>
                <Th>Job Title</Th>
                <Th>Company</Th>
                <Th>Location</Th>
                <Th>Type</Th>
                <Th>Status</Th>
                <Th>Applications</Th>
                <Th>Posted</Th>
                <Th isNumeric>Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filteredJobs.map((job) => (
                <Tr key={job.id}>
                  <Td fontWeight="medium">
                    <Box as="button" onClick={() => router.push(`/jobs/${job.id}`)}>
                      {job.title}
                    </Box>
                    {job.skills && job.skills.length > 0 && (
                      <HStack mt={2} spacing={2}>
                        {job.skills.slice(0, 3).map((skill, index) => (
                          <Tag size="sm" key={index} colorScheme="blue" borderRadius="full">
                            {skill}
                          </Tag>
                        ))}
                        {job.skills.length > 3 && (
                          <Tag size="sm" colorScheme="gray" borderRadius="full">
                            +{job.skills.length - 3}
                          </Tag>
                        )}
                      </HStack>
                    )}
                  </Td>
                  <Td>{job.company}</Td>
                  <Td>
                    <Flex align="center">
                      {job.location}
                      {job.remote && (
                        <Badge ml={2} colorScheme="green">Remote</Badge>
                      )}
                    </Flex>
                  </Td>
                  <Td>
                    <Badge colorScheme="purple" variant="outline">
                      {job.job_type.replace('-', ' ')}
                    </Badge>
                  </Td>
                  <Td>{renderStatusBadge(job.status)}</Td>
                  <Td>{job.applications_count || 0}</Td>
                  <Td>
                    {new Date(job.created_at).toLocaleDateString()}
                  </Td>
                  <Td isNumeric>
                    <Menu>
                      <MenuButton
                        as={IconButton}
                        icon={<FiMoreVertical />}
                        variant="ghost"
                        size="sm"
                        aria-label="Actions"
                      />
                      <MenuList>
                        <MenuItem icon={<FiEye />} onClick={() => router.push(`/jobs/${job.id}`)}>
                          View Details
                        </MenuItem>
                        
                        {user?.role !== UserRole.CANDIDATE && (
                          <>
                            <MenuItem icon={<FiEdit />} onClick={() => router.push(`/jobs/${job.id}/edit`)}>
                              Edit
                            </MenuItem>
                            
                            {job.status === 'active' ? (
                              <MenuItem 
                                icon={<FiX />} 
                                onClick={() => handleStatusChange(job.id, 'closed')}
                              >
                                Close Job
                              </MenuItem>
                            ) : (
                              <MenuItem 
                                icon={<FiCheck />} 
                                onClick={() => handleStatusChange(job.id, 'active')}
                              >
                                Activate Job
                              </MenuItem>
                            )}
                            
                            <MenuItem 
                              icon={<FiTrash />} 
                              color="red.500"
                              onClick={() => handleDeleteJob(job.id)}
                            >
                              Delete
                            </MenuItem>
                          </>
                        )}
                      </MenuList>
                    </Menu>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      )}
      
      {/* Filters Modal */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Filter Jobs</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="start">
              <FormControl>
                <FormLabel>Job Type</FormLabel>
                <Select 
                  value={filters.jobType}
                  onChange={(e) => setFilters({ ...filters, jobType: e.target.value })}
                >
                  <option value="all">All Types</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                </Select>
              </FormControl>
              
              <FormControl>
                <FormLabel>Experience Level</FormLabel>
                <Select 
                  value={filters.experienceLevel}
                  onChange={(e) => setFilters({ ...filters, experienceLevel: e.target.value })}
                >
                  <option value="all">All Levels</option>
                  <option value="0-1">Entry Level (0-1 years)</option>
                  <option value="1-3">Junior (1-3 years)</option>
                  <option value="3-5">Mid-Level (3-5 years)</option>
                  <option value="5-7">Senior (5-7 years)</option>
                  <option value="7+">Lead/Principal (7+ years)</option>
                </Select>
              </FormControl>
              
              <FormControl>
                <Checkbox 
                  isChecked={filters.remoteOnly}
                  onChange={(e) => setFilters({ ...filters, remoteOnly: e.target.checked })}
                >
                  Remote Only
                </Checkbox>
              </FormControl>
            </VStack>
          </ModalBody>
          
          <ModalFooter>
            <Button 
              variant="ghost" 
              mr={3}
              onClick={() => {
                setFilters({
                  status: 'all',
                  jobType: 'all',
                  remoteOnly: false,
                  experienceLevel: 'all',
                });
              }}
            >
              Reset
            </Button>
            <Button colorScheme="blue" onClick={onClose}>
              Apply Filters
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default JobsPage; 