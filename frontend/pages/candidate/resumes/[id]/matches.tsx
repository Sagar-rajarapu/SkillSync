import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  SimpleGrid,
  Card,
  CardBody,
  Badge,
  Progress,
  HStack,
  VStack,
  Icon,
  Flex,
  Divider,
  Breadcrumb, 
  BreadcrumbItem, 
  BreadcrumbLink,
  Skeleton,
  SkeletonText,
  Tag,
  useToast
} from '@chakra-ui/react';
import { ChevronRightIcon } from '@chakra-ui/icons';
import { FiBriefcase, FiMapPin, FiDollarSign, FiCalendar, FiClock } from 'react-icons/fi';
import CandidateLayout from '../../../../components/layouts/CandidateLayout';
import { useAuth } from '../../../../hooks/useAuth';

// Type definitions
type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Freelance' | 'Internship';
  salary: string;
  matchScore: number;
  postedDate: string;
  description: string;
  matchedSkills: string[];
  missingSkills: string[];
};

type ResumeData = {
  id: string;
  title: string;
  filename: string;
  uploadDate: string;
};

const ResumeMatchesPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isAuthenticated, loading } = useAuth();
  const toast = useToast();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login?redirect=' + router.asPath);
    }
  }, [isAuthenticated, loading, router]);

  // Fetch resume and job matches
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      
      setIsLoading(true);
      try {
        // Simulate API call for resume details
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Mock resume data
        setResume({
          id: id as string,
          title: 'Software Developer Resume',
          filename: 'dev_resume_2023.pdf',
          uploadDate: '2023-11-10'
        });
        
        // Simulate API call for job matches
        await new Promise(resolve => setTimeout(resolve, 400));
        
        // Mock job matches
        const mockJobs: Job[] = [
          {
            id: '101',
            title: 'Senior Software Engineer',
            company: 'TechCorp Inc.',
            location: 'New York, NY',
            type: 'Full-time',
            salary: '$120,000 - $150,000',
            matchScore: 92,
            postedDate: '2023-11-20',
            description: 'We are looking for a senior software engineer with experience in React, Node.js and cloud architecture...',
            matchedSkills: ['JavaScript', 'React', 'Node.js', 'TypeScript', 'AWS'],
            missingSkills: ['Docker', 'Kubernetes']
          },
          {
            id: '102',
            title: 'Full Stack Developer',
            company: 'WebSolutions Ltd.',
            location: 'Remote',
            type: 'Contract',
            salary: '$90,000 - $110,000',
            matchScore: 85,
            postedDate: '2023-11-22',
            description: 'Join our team building modern web applications with React and Express...',
            matchedSkills: ['JavaScript', 'React', 'Express', 'MongoDB'],
            missingSkills: ['Vue.js', 'GraphQL']
          },
          {
            id: '103',
            title: 'Frontend Engineer',
            company: 'UX Innovations',
            location: 'San Francisco, CA',
            type: 'Full-time',
            salary: '$110,000 - $130,000',
            matchScore: 78,
            postedDate: '2023-11-18',
            description: 'Looking for an experienced frontend developer to create beautiful and responsive user interfaces...',
            matchedSkills: ['JavaScript', 'React', 'CSS', 'HTML5'],
            missingSkills: ['Angular', 'Vue.js', 'SCSS']
          },
        ];
        
        // Sort by match score
        const sortedJobs = mockJobs.sort((a, b) => b.matchScore - a.matchScore);
        setJobs(sortedJobs);
        
      } catch (error) {
        console.error('Error fetching data:', error);
        toast({
          title: 'Error loading data',
          status: 'error',
          duration: 3000,
          isClosable: true
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [id, toast]);

  const handleApply = (jobId: string) => {
    router.push(`/jobs/${jobId}/applications/create?resume=${id}`);
  };

  return (
    <CandidateLayout>
      <Container maxW="container.xl" py={5}>
        <Breadcrumb separator={<ChevronRightIcon color="gray.500" />} mb={4}>
          <BreadcrumbItem>
            <Link href="/candidate/dashboard" passHref>
              <BreadcrumbLink>Dashboard</BreadcrumbLink>
            </Link>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <Link href="/candidate/resumes" passHref>
              <BreadcrumbLink>Resumes</BreadcrumbLink>
            </Link>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink href="#">Job Matches</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>
        
        {isLoading ? (
          <Box>
            <Skeleton height="40px" width="300px" mb={6} />
            <Skeleton height="100px" mb={8} />
            
            <Skeleton height="30px" width="200px" mb={4} />
            <VStack spacing={6} align="stretch">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} height="250px" />
              ))}
            </VStack>
          </Box>
        ) : (
          <>
            <Heading mb={3} size="lg">
              Job Matches for {resume?.title}
            </Heading>
            
            <Box mb={8} p={4} bg="blue.50" borderRadius="md">
              <Text>
                We've found {jobs.length} potential job matches for your resume. Jobs are sorted by match percentage.
              </Text>
            </Box>
            
            <Heading size="md" mb={6}>Recommended Jobs</Heading>
            
            {jobs.length > 0 ? (
              <VStack spacing={6} align="stretch">
                {jobs.map(job => (
                  <Card key={job.id} variant="outline" borderRadius="lg" boxShadow="md" overflow="hidden">
                    <CardBody p={0}>
                      <Flex direction={{ base: 'column', md: 'row' }}>
                        <Box 
                          p={6} 
                          flex="1"
                          borderRightWidth={{ base: 0, md: '1px' }}
                          borderBottomWidth={{ base: '1px', md: 0 }}
                          borderColor="gray.200"
                        >
                          <HStack justify="space-between" mb={3}>
                            <Heading size="md" noOfLines={1}>
                              {job.title}
                            </Heading>
                            <Badge 
                              colorScheme={
                                job.matchScore >= 90 ? 'green' : 
                                job.matchScore >= 80 ? 'blue' : 
                                job.matchScore >= 70 ? 'yellow' : 'gray'
                              }
                              fontSize="sm"
                              px={2}
                              py={1}
                              borderRadius="md"
                            >
                              {job.matchScore}% Match
                            </Badge>
                          </HStack>
                          
                          <VStack align="start" spacing={2} mb={4}>
                            <HStack>
                              <Icon as={FiBriefcase} color="gray.500" />
                              <Text>{job.company}</Text>
                            </HStack>
                            <HStack>
                              <Icon as={FiMapPin} color="gray.500" />
                              <Text>{job.location}</Text>
                            </HStack>
                            <HStack>
                              <Icon as={FiDollarSign} color="gray.500" />
                              <Text>{job.salary}</Text>
                            </HStack>
                            <HStack>
                              <Icon as={FiCalendar} color="gray.500" />
                              <Text fontSize="sm">Posted {new Date(job.postedDate).toLocaleDateString()}</Text>
                            </HStack>
                          </VStack>
                          
                          <Text noOfLines={3} mb={4}>
                            {job.description}
                          </Text>
                          
                          <Button 
                            colorScheme="blue" 
                            onClick={() => handleApply(job.id)}
                          >
                            Apply with this Resume
                          </Button>
                        </Box>
                        
                        <Box p={6} width={{ base: '100%', md: '320px' }} bg="gray.50">
                          <Text fontWeight="medium" mb={3}>Skills Analysis</Text>
                          
                          <Box mb={4}>
                            <HStack mb={2} justify="space-between">
                              <Text fontSize="sm">Match Percentage</Text>
                              <Text fontSize="sm" fontWeight="bold">{job.matchScore}%</Text>
                            </HStack>
                            <Progress 
                              value={job.matchScore} 
                              colorScheme={
                                job.matchScore >= 90 ? 'green' : 
                                job.matchScore >= 80 ? 'blue' : 
                                job.matchScore >= 70 ? 'yellow' : 'gray'
                              } 
                              borderRadius="full"
                              size="sm"
                            />
                          </Box>
                          
                          <VStack align="start" spacing={4}>
                            <Box width="100%">
                              <Text fontSize="sm" fontWeight="medium" mb={2} color="green.600">
                                Matched Skills ({job.matchedSkills.length})
                              </Text>
                              <Flex flexWrap="wrap" gap={2}>
                                {job.matchedSkills.map((skill, idx) => (
                                  <Tag key={idx} size="sm" colorScheme="green" borderRadius="full">
                                    {skill}
                                  </Tag>
                                ))}
                              </Flex>
                            </Box>
                            
                            {job.missingSkills.length > 0 && (
                              <Box width="100%">
                                <Text fontSize="sm" fontWeight="medium" mb={2} color="orange.600">
                                  Missing Skills ({job.missingSkills.length})
                                </Text>
                                <Flex flexWrap="wrap" gap={2}>
                                  {job.missingSkills.map((skill, idx) => (
                                    <Tag key={idx} size="sm" colorScheme="orange" borderRadius="full">
                                      {skill}
                                    </Tag>
                                  ))}
                                </Flex>
                              </Box>
                            )}
                          </VStack>
                        </Box>
                      </Flex>
                    </CardBody>
                  </Card>
                ))}
              </VStack>
            ) : (
              <Box textAlign="center" py={10} borderRadius="md" bg="gray.50">
                <Heading size="md" mb={2}>No job matches found</Heading>
                <Text mb={4}>We couldn't find any job matches for your resume.</Text>
                <Button 
                  colorScheme="blue"
                  onClick={() => router.push('/jobs')}
                >
                  Browse All Jobs
                </Button>
              </Box>
            )}
          </>
        )}
      </Container>
    </CandidateLayout>
  );
};

export default ResumeMatchesPage; 