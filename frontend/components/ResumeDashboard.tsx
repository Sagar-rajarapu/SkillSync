import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Container,
  Flex,
  Heading,
  Icon,
  SimpleGrid,
  Skeleton,
  Stack,
  Tag,
  TagLabel,
  Text,
  useToast,
  HStack,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Select,
  Input,
  InputGroup,
  InputLeftElement,
} from '@chakra-ui/react';
import { FiDownload, FiFile, FiSearch, FiTrash2, FiChevronDown, FiCalendar, FiStar } from 'react-icons/fi';
import { useRouter } from 'next/router';

// Type definitions
type Resume = {
  id: string;
  title: string;
  filename: string;
  uploadDate: string;
  skills: string[];
  matchScore?: number;
  jobMatches?: number;
  status: 'active' | 'archived';
};

type ResumeDashboardProps = {
  candidateId?: string;
  isAuthenticated: boolean;
};

const ResumeDashboard: React.FC<ResumeDashboardProps> = ({ candidateId, isAuthenticated }) => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [filteredResumes, setFilteredResumes] = useState<Resume[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('uploadDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const toast = useToast();
  const router = useRouter();

  // Mock data - replace with actual API call in production
  useEffect(() => {
    // Simulate API fetch delay
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Replace with actual API call
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Mock data
        const mockResumes: Resume[] = [
          {
            id: '1',
            title: 'Software Engineer Resume',
            filename: 'john_doe_resume.pdf',
            uploadDate: '2023-11-15',
            skills: ['JavaScript', 'React', 'Node.js', 'TypeScript'],
            matchScore: 85,
            jobMatches: 4,
            status: 'active',
          },
          {
            id: '2',
            title: 'Frontend Developer CV',
            filename: 'frontend_resume_2023.pdf',
            uploadDate: '2023-10-22',
            skills: ['HTML', 'CSS', 'JavaScript', 'Vue.js'],
            matchScore: 72,
            jobMatches: 2,
            status: 'active',
          },
          {
            id: '3',
            title: 'Full Stack Developer',
            filename: 'fullstack_developer.pdf',
            uploadDate: '2023-09-05',
            skills: ['Python', 'Django', 'React', 'PostgreSQL'],
            matchScore: 90,
            jobMatches: 6,
            status: 'active',
          }
        ];
        
        setResumes(mockResumes);
        setFilteredResumes(mockResumes);
      } catch (error) {
        console.error('Error fetching resumes:', error);
        toast({
          title: 'Error fetching resumes',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [toast]);
  
  // Filter and sort resumes
  useEffect(() => {
    let result = [...resumes];
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        resume => 
          resume.title.toLowerCase().includes(query) || 
          resume.skills.some(skill => skill.toLowerCase().includes(query))
      );
    }
    
    // Apply sorting
    result.sort((a, b) => {
      let compareA, compareB;
      
      switch (sortBy) {
        case 'title':
          compareA = a.title;
          compareB = b.title;
          break;
        case 'matchScore':
          compareA = a.matchScore || 0;
          compareB = b.matchScore || 0;
          break;
        case 'jobMatches':
          compareA = a.jobMatches || 0;
          compareB = b.jobMatches || 0;
          break;
        case 'uploadDate':
        default:
          compareA = new Date(a.uploadDate).getTime();
          compareB = new Date(b.uploadDate).getTime();
          break;
      }
      
      if (sortOrder === 'asc') {
        return compareA > compareB ? 1 : -1;
      } else {
        return compareA < compareB ? 1 : -1;
      }
    });
    
    setFilteredResumes(result);
  }, [resumes, searchQuery, sortBy, sortOrder]);
  
  const handleDeleteResume = async (id: string) => {
    try {
      // Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Update local state
      setResumes(prevResumes => prevResumes.filter(resume => resume.id !== id));
      
      toast({
        title: 'Resume deleted',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: 'Error deleting resume',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };
  
  const handleDownloadResume = (id: string, filename: string) => {
    // Replace with actual download logic
    toast({
      title: 'Downloading resume',
      description: `Downloading ${filename}`,
      status: 'info',
      duration: 2000,
      isClosable: true,
    });
  };
  
  const handleViewMatches = (id: string) => {
    router.push(`/candidate/resumes/${id}/matches`);
  };

  return (
    <Box py={5}>
      <Container maxW="container.xl">
        <Heading mb={6} size="lg">Your Resumes</Heading>
        
        {/* Controls */}
        <Flex mb={6} direction={{ base: 'column', md: 'row' }} gap={4} align={{ md: 'center' }} justify="space-between">
          <InputGroup maxW={{ base: '100%', md: '300px' }}>
            <InputLeftElement pointerEvents="none">
              <Icon as={FiSearch} color="gray.400" />
            </InputLeftElement>
            <Input 
              placeholder="Search by title or skills" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </InputGroup>
          
          <HStack spacing={4}>
            <Select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              maxW="180px"
            >
              <option value="uploadDate">Date Uploaded</option>
              <option value="title">Title</option>
              <option value="matchScore">Match Score</option>
              <option value="jobMatches">Job Matches</option>
            </Select>
            
            <Select 
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
              maxW="120px"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </Select>
          </HStack>
        </Flex>
        
        {isLoading ? (
          <Stack spacing={4}>
            {[1, 2, 3].map(i => (
              <Skeleton key={i} height="150px" borderRadius="md" />
            ))}
          </Stack>
        ) : filteredResumes.length > 0 ? (
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
            {filteredResumes.map((resume) => (
              <Card key={resume.id} variant="outline" borderRadius="lg" boxShadow="md" overflow="hidden">
                <CardHeader bg="blue.50" py={3} px={4}>
                  <Flex justify="space-between" align="center">
                    <Heading size="md" noOfLines={1} title={resume.title}>
                      {resume.title}
                    </Heading>
                    <Menu>
                      <MenuButton as={Button} size="sm" variant="ghost" rightIcon={<FiChevronDown />}>
                        Actions
                      </MenuButton>
                      <MenuList>
                        <MenuItem 
                          icon={<FiDownload />} 
                          onClick={() => handleDownloadResume(resume.id, resume.filename)}
                        >
                          Download
                        </MenuItem>
                        <MenuItem 
                          icon={<FiTrash2 />} 
                          color="red.500"
                          onClick={() => handleDeleteResume(resume.id)}
                        >
                          Delete
                        </MenuItem>
                      </MenuList>
                    </Menu>
                  </Flex>
                </CardHeader>
                <CardBody px={4} py={3}>
                  <HStack fontSize="sm" color="gray.600" mb={3}>
                    <Icon as={FiFile} />
                    <Text>{resume.filename}</Text>
                  </HStack>
                  
                  <HStack fontSize="sm" color="gray.600" mb={4}>
                    <Icon as={FiCalendar} />
                    <Text>Uploaded on {new Date(resume.uploadDate).toLocaleDateString()}</Text>
                  </HStack>
                  
                  <Box mb={4}>
                    <Text fontWeight="medium" mb={2}>Skills</Text>
                    <Flex flexWrap="wrap" gap={2}>
                      {resume.skills.map((skill, idx) => (
                        <Tag size="sm" colorScheme="blue" borderRadius="full" key={idx}>
                          <TagLabel>{skill}</TagLabel>
                        </Tag>
                      ))}
                    </Flex>
                  </Box>
                  
                  {resume.matchScore !== undefined && (
                    <HStack mb={2} spacing={4}>
                      <HStack>
                        <Icon as={FiStar} color="yellow.400" />
                        <Text fontSize="sm" fontWeight="medium">
                          {resume.matchScore}% match
                        </Text>
                      </HStack>
                      
                      {resume.jobMatches && (
                        <Text fontSize="sm" color="blue.600">
                          {resume.jobMatches} potential job matches
                        </Text>
                      )}
                    </HStack>
                  )}
                  
                  <Flex justify="flex-end" mt={4}>
                    <Button 
                      size="sm" 
                      colorScheme="blue"
                      onClick={() => handleViewMatches(resume.id)}
                    >
                      View Matches
                    </Button>
                  </Flex>
                </CardBody>
              </Card>
            ))}
          </SimpleGrid>
        ) : (
          <Box textAlign="center" py={10}>
            <Icon as={FiFile} boxSize={10} color="gray.400" mb={3} />
            <Heading size="md" mb={2}>No resumes found</Heading>
            <Text color="gray.500">
              {searchQuery ? 
                "No resumes match your search criteria" : 
                "You haven't uploaded any resumes yet"}
            </Text>
            <Button 
              mt={4} 
              colorScheme="blue"
              onClick={() => router.push('/candidate/resumes/upload')}
            >
              Upload a Resume
            </Button>
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default ResumeDashboard; 