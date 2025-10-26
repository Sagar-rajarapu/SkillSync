import { useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/router';
import {
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  FormHelperText,
  Heading,
  Input,
  Select,
  Textarea,
  VStack,
  HStack,
  Tag,
  TagLabel,
  TagCloseButton,
  useToast,
  Text,
  Alert,
  AlertIcon,
  Divider,
  Card,
  CardHeader,
  CardBody,
  Badge,
  useColorModeValue,
  InputGroup,
  InputRightElement,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  useDisclosure,
  Spinner,
  Container,
} from '@chakra-ui/react';
import { FiCheck, FiPlus, FiAlertCircle, FiRefreshCw, FiLock } from 'react-icons/fi/index.js';
import aiService from '../../services/aiService';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';
import dynamic from 'next/dynamic';

interface JobOption {
  value: string;
  label: string;
}

interface JobFormData {
  title: string;
  company: string;
  location: string;
  description: string;
  requirements: string;
  responsibilities: string;
  salary_range: string;
  experience_level: string;
  job_type: string;
  remote: boolean;
  skills: string[];
}

const jobTypeOptions: JobOption[] = [
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
];

const experienceLevelOptions: JobOption[] = [
  { value: '0-1', label: 'Entry Level (0-1 years)' },
  { value: '1-3', label: 'Junior (1-3 years)' },
  { value: '3-5', label: 'Mid-Level (3-5 years)' },
  { value: '5-7', label: 'Senior (5-7 years)' },
  { value: '7+', label: 'Lead/Principal (7+ years)' },
];

const CreateJobPage = () => {
  const router = useRouter();
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { user, isAuthenticated, hasRole, loading: authLoading } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [suggestingSkills, setSuggestingSkills] = useState(false);
  const [formData, setFormData] = useState<JobFormData>({
    title: '',
    company: user?.company_name || 'Your Company',
    location: '',
    description: '',
    requirements: '',
    responsibilities: '',
    salary_range: '',
    experience_level: '3-5',
    job_type: 'full-time',
    remote: false,
    skills: [],
  });
  
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  
  // Update company name when user data is loaded
  useEffect(() => {
    if (user?.company_name) {
      setFormData(prev => ({
        ...prev,
        company: user.company_name || prev.company
      }));
    }
  }, [user]);

  // Check authentication and redirect if needed
  useEffect(() => {
    // Wait for auth to be checked
    if (authLoading) return;
    
    // Only redirect if not authenticated
    if (!isAuthenticated) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to post a job',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      
      // Redirect to login page with return URL
      router.push(`/login?returnUrl=${encodeURIComponent('/jobs/create')}`);
      return;
    }
    
    // Only show toast if user doesn't have required role, but don't redirect
    // This prevents the redirect loop when RoleGuard is already handling the redirection
    if (isAuthenticated && user && !hasRole(UserRole.RECRUITER) && !hasRole(UserRole.ADMIN)) {
      toast({
        title: 'Access denied',
        description: 'Only recruiters can post jobs',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  }, [isAuthenticated, user, hasRole, authLoading, router, toast]);
  
  // Handle input changes
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };
  
  // Handle checkbox changes
  const handleCheckboxChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData({ ...formData, [name]: checked });
  };
  
  // Add a skill to the job posting
  const addSkill = (skill: string) => {
    if (!skill.trim()) return;
    
    if (!formData.skills.includes(skill)) {
      setFormData({
        ...formData,
        skills: [...formData.skills, skill],
      });
    }
    setNewSkill('');
  };
  
  // Remove a skill
  const removeSkill = (skill: string) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter(s => s !== skill),
    });
  };
  
  // Handle form submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Validate form data
    if (!formData.title || !formData.description || formData.skills.length === 0) {
      toast({
        title: 'Missing required fields',
        description: 'Please fill in all required fields and add at least one skill',
        status: 'error',
        duration: 3000,
      });
      return;
    }
    
    // Check authentication
    if (!isAuthenticated || !user) {
      toast({
        title: 'Authentication required',
        description: 'You must be logged in to post a job',
        status: 'error',
        duration: 3000,
      });
      router.push('/login');
      return;
    }
    
    setLoading(true);
    
    try {
      // Get auth token
      const session = await supabase.auth.getSession();
      const token = session?.data?.session?.access_token;
      
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      // First try using the Supabase client
      const { data: job, error } = await supabase
        .from('jobs')
        .insert({
          title: formData.title,
          company_name: formData.company,
          location: formData.location,
          description: formData.description,
          requirements: formData.requirements,
          responsibilities: formData.responsibilities,
          salary_range: formData.salary_range,
          experience_level: formData.experience_level,
          job_type: formData.job_type,
          remote: formData.remote,
          skills: formData.skills,
          recruiter_id: user.id,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select();
      
      // If Supabase direct insert fails, try the API endpoint
      if (error) {
        console.log("Supabase insert failed, trying API endpoint:", error);
        
        // Call the API endpoint
        const apiResponse = await fetch('/api/jobs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            ...formData,
            recruiter_id: user.id
          })
        });
        
        if (!apiResponse.ok) {
          const errorData = await apiResponse.json();
          throw new Error(errorData.message || 'Failed to create job');
        }
      }
      
      toast({
        title: 'Job created',
        description: 'Your job posting has been created successfully',
        status: 'success',
        duration: 5000,
        isClosable: true,
      });
      
      // Redirect to jobs management page
      router.push('/recruiter/jobs');
      
    } catch (err) {
      console.error('Error creating job:', err);
      toast({
        title: 'Error creating job',
        description: err.message || 'An error occurred while creating the job',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Suggest skills based on job description using AI
  const suggestSkills = async () => {
    if (!formData.requirements) {
      toast({
        title: 'Add job requirements first',
        description: 'Please add job requirements to get AI skill suggestions',
        status: 'warning',
        duration: 3000,
      });
      return;
    }
    
    setSuggestingSkills(true);
    
    try {
      // In a real app, this would be an API call to your AI backend
      // const response = await aiService.getSkillRecommendations(formData.requirements);
      
      // For demo, we'll use some predefined skills based on the requirements
      const requirementsText = formData.requirements.toLowerCase();
      
      // Simulate AI analysis
      setTimeout(() => {
        const suggestedSkills: string[] = [];
        
        if (requirementsText.includes('react')) suggestedSkills.push('React');
        if (requirementsText.includes('node')) suggestedSkills.push('Node.js');
        if (requirementsText.includes('javascript')) suggestedSkills.push('JavaScript');
        if (requirementsText.includes('typescript')) suggestedSkills.push('TypeScript');
        if (requirementsText.includes('aws')) suggestedSkills.push('AWS');
        if (requirementsText.includes('python')) suggestedSkills.push('Python');
        if (requirementsText.includes('database')) suggestedSkills.push('SQL');
        if (requirementsText.includes('sql')) suggestedSkills.push('PostgreSQL');
        if (requirementsText.includes('nosql')) suggestedSkills.push('MongoDB');
        if (requirementsText.includes('frontend')) suggestedSkills.push('HTML/CSS');
        if (requirementsText.includes('ui')) suggestedSkills.push('UI/UX');
        if (requirementsText.includes('agile')) suggestedSkills.push('Agile');
        if (requirementsText.includes('test')) suggestedSkills.push('Unit Testing');
        if (requirementsText.includes('api')) suggestedSkills.push('RESTful APIs');
        if (requirementsText.includes('docker')) suggestedSkills.push('Docker');
        if (requirementsText.includes('kubernetes')) suggestedSkills.push('Kubernetes');
        if (requirementsText.includes('ci/cd')) suggestedSkills.push('CI/CD');
        if (requirementsText.includes('devops')) suggestedSkills.push('DevOps');
        if (requirementsText.includes('cloud')) suggestedSkills.push('Cloud Computing');
        
        // Add some default skills based on experience level
        if (formData.experience_level === '5-7' || formData.experience_level === '7+') {
          suggestedSkills.push('Team Leadership');
          suggestedSkills.push('System Architecture');
        }
        
        // Filter out skills that are already added
        const filteredSuggestions = suggestedSkills
          .filter(skill => !formData.skills.includes(skill))
          // Limit to 10 suggestions
          .slice(0, 10);
        
        setSuggestedSkills(filteredSuggestions);
        
        if (filteredSuggestions.length > 0) {
          onOpen(); // Open the modal with suggestions
        } else {
          toast({
            title: 'No new skill suggestions',
            description: 'AI couldn\'t find additional relevant skills',
            status: 'info',
            duration: 3000,
          });
        }
        
        setSuggestingSkills(false);
      }, 1500);
    } catch (error: any) {
      console.error('Error suggesting skills:', error);
      toast({
        title: 'Error suggesting skills',
        description: error.message,
        status: 'error',
        duration: 3000,
      });
      setSuggestingSkills(false);
    }
  };
  
  // Add all suggested skills
  const addAllSuggestedSkills = () => {
    setFormData({
      ...formData,
      skills: [...formData.skills, ...suggestedSkills],
    });
    setSuggestedSkills([]);
    onClose();
  };
  
  // If still loading auth, show loading spinner
  if (authLoading) {
    return (
      <Container centerContent py={20}>
        <Spinner size="xl" color="blue.500" />
        <Text mt={4}>Checking authentication...</Text>
      </Container>
    );
  }

  // If not authenticated or not a recruiter, don't render the form
  if (!isAuthenticated || (!hasRole(UserRole.RECRUITER) && !hasRole(UserRole.ADMIN))) {
    return (
      <Container centerContent py={20}>
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          <Box>
            <Heading size="md">Access Denied</Heading>
            <Text mt={2}>You must be logged in as a recruiter to post jobs.</Text>
          </Box>
        </Alert>
        <Button 
          mt={6} 
          colorScheme="blue" 
          leftIcon={<FiLock />}
          onClick={() => router.push('/login')}
        >
          Log In
        </Button>
      </Container>
    );
  }

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  
  return (
    <Box p={8}>
      <Heading as="h1" size="xl" mb={6}>
        Post a New Job
      </Heading>
      
      <form onSubmit={handleSubmit}>
        <VStack spacing={6} align="stretch">
          {/* Basic Information */}
          <Box
            borderWidth="1px"
            borderRadius="lg"
            p={6}
            bg={bgColor}
            borderColor={borderColor}
          >
            <Heading size="md" mb={4}>
              Basic Information
            </Heading>
            
            <FormControl isRequired mb={4}>
              <FormLabel>Job Title</FormLabel>
              <Input
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g. Senior Software Engineer"
              />
            </FormControl>
            
            <HStack spacing={4} mb={4}>
              <FormControl isRequired flex={1}>
                <FormLabel>Company</FormLabel>
                <Input
                  name="company"
                  value={formData.company}
                  onChange={handleInputChange}
                  placeholder="Your Company Name"
                />
              </FormControl>
              
              <FormControl isRequired flex={1}>
                <FormLabel>Location</FormLabel>
                <Input
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g. New York, NY"
                />
              </FormControl>
            </HStack>
            
            <HStack spacing={4} mb={4}>
              <FormControl flex={1}>
                <FormLabel>Job Type</FormLabel>
                <Select
                  name="job_type"
                  value={formData.job_type}
                  onChange={handleInputChange}
                >
                  {jobTypeOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </FormControl>
              
              <FormControl flex={1}>
                <FormLabel>Experience Level</FormLabel>
                <Select
                  name="experience_level"
                  value={formData.experience_level}
                  onChange={handleInputChange}
                >
                  {experienceLevelOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </FormControl>
            </HStack>
            
            <FormControl mb={4}>
              <FormLabel>Salary Range</FormLabel>
              <Input
                name="salary_range"
                value={formData.salary_range}
                onChange={handleInputChange}
                placeholder="e.g. $80K - $120K"
              />
            </FormControl>
            
            <FormControl mb={4}>
              <Checkbox
                name="remote"
                isChecked={formData.remote}
                onChange={handleCheckboxChange}
              >
                Remote Position
              </Checkbox>
            </FormControl>
          </Box>
          
          {/* Job Details */}
          <Box
            borderWidth="1px"
            borderRadius="lg"
            p={6}
            bg={bgColor}
            borderColor={borderColor}
          >
            <Heading size="md" mb={4}>
              Job Details
            </Heading>
            
            <FormControl isRequired mb={4}>
              <FormLabel>Job Description</FormLabel>
              <Textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Provide a detailed description of the job..."
                minHeight="150px"
              />
            </FormControl>
            
            <FormControl isRequired mb={4}>
              <FormLabel>Requirements</FormLabel>
              <Textarea
                name="requirements"
                value={formData.requirements}
                onChange={handleInputChange}
                placeholder="List the skills, qualifications, and experience required..."
                minHeight="120px"
              />
              <FormHelperText>
                Add detailed requirements to get better AI skill suggestions
              </FormHelperText>
            </FormControl>
            
            <FormControl mb={4}>
              <FormLabel>Responsibilities</FormLabel>
              <Textarea
                name="responsibilities"
                value={formData.responsibilities}
                onChange={handleInputChange}
                placeholder="List the day-to-day responsibilities and tasks..."
                minHeight="120px"
              />
            </FormControl>
          </Box>
          
          {/* Skills */}
          <Box
            borderWidth="1px"
            borderRadius="lg"
            p={6}
            bg={bgColor}
            borderColor={borderColor}
          >
            <Flex justify="space-between" align="center" mb={4}>
              <Heading size="md">Skills Required</Heading>
              <Button
                leftIcon={suggestingSkills ? <Spinner size="sm" /> : <FiRefreshCw />}
                colorScheme="teal"
                variant="outline"
                size="sm"
                onClick={suggestSkills}
                isLoading={suggestingSkills}
                disabled={!formData.requirements}
              >
                AI Suggest Skills
              </Button>
            </Flex>
            
            <FormControl mb={4}>
              <InputGroup>
                <Input
                  placeholder="Add a skill..."
                  value={newSkill}
                  onChange={e => setNewSkill(e.target.value)}
                  onKeyPress={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill(newSkill);
                    }
                  }}
                />
                <InputRightElement width="4.5rem">
                  <Button 
                    h="1.75rem" 
                    size="sm" 
                    onClick={() => addSkill(newSkill)}
                    colorScheme="blue"
                  >
                    Add
                  </Button>
                </InputRightElement>
              </InputGroup>
              <FormHelperText>
                Press Enter to add a skill
              </FormHelperText>
            </FormControl>
            
            {formData.skills.length === 0 && (
              <Alert status="info" mb={4} borderRadius="md">
                <AlertIcon />
                <Text>Add skills to help candidates match with your job</Text>
              </Alert>
            )}
            
            <Flex flexWrap="wrap" gap={2} mb={4}>
              {formData.skills.map((skill, index) => (
                <Tag
                  key={index}
                  size="lg"
                  borderRadius="full"
                  variant="solid"
                  colorScheme="blue"
                >
                  <TagLabel>{skill}</TagLabel>
                  <TagCloseButton onClick={() => removeSkill(skill)} />
                </Tag>
              ))}
            </Flex>
          </Box>
          
          {/* Action Buttons */}
          <Flex justify="space-between">
            <Button
              variant="outline"
              onClick={() => router.push('/jobs')}
            >
              Cancel
            </Button>
            
            <Button
              colorScheme="blue"
              type="submit"
              isLoading={loading}
              loadingText="Creating..."
              leftIcon={<FiPlus />}
            >
              Create Job Posting
            </Button>
          </Flex>
        </VStack>
      </form>
      
      {/* Skill Suggestions Modal */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>AI Skill Suggestions</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text mb={4}>
              Based on your job requirements, our AI suggests the following skills:
            </Text>
            
            <Flex flexWrap="wrap" gap={2}>
              {suggestedSkills.map((skill, index) => (
                <Tag
                  key={index}
                  size="lg"
                  borderRadius="full"
                  variant="outline"
                  colorScheme="green"
                  cursor="pointer"
                  onClick={() => {
                    addSkill(skill);
                    setSuggestedSkills(suggestedSkills.filter(s => s !== skill));
                  }}
                >
                  <TagLabel>{skill}</TagLabel>
                  <Box as={FiPlus} ml={1} />
                </Tag>
              ))}
            </Flex>
          </ModalBody>
          
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>
              Close
            </Button>
            <Button colorScheme="blue" onClick={addAllSuggestedSkills}>
              Add All Skills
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
        <CreateJobPage />
      </RoleGuard>
    )
  ), 
  { ssr: false }
); 