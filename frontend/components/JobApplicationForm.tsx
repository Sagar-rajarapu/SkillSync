import { useState, useEffect } from 'react';
import { 
  Box, 
  Button, 
  FormControl, 
  FormLabel, 
  Textarea,
  useToast,
  VStack,
  Heading,
  Text,
  Flex,
  Divider,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Badge,
  Stack,
  useColorModeValue,
  HStack,
  Select,
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { useAuth } from '../src/contexts/AuthContext';
import ResumeUpload from './ResumeUpload';

interface FormData {
  coverLetter: string;
  resumeId: string;
  availableStartDate: string;
  references: string;
  source: string;
  relocation: string;
}

interface JobApplicationFormProps {
  jobId: string;
  jobTitle: string;
  companyName: string;
}

const JobApplicationForm = ({ jobId, jobTitle, companyName }: JobApplicationFormProps) => {
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>();
  const [submitting, setSubmitting] = useState(false);
  const [resumeSelected, setResumeSelected] = useState(false);
  const [availableResumes, setAvailableResumes] = useState<any[]>([]);
  const [useExistingResume, setUseExistingResume] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');
  const [applicationComplete, setApplicationComplete] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const cardBg = useColorModeValue('white', 'gray.800');

  // Fetch user's existing resumes
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchResumes();
    }
  }, [isAuthenticated, user]);

  const fetchResumes = async () => {
    try {
      const response = await axios.get('/api/resumes');
      if (response.data && Array.isArray(response.data)) {
        setAvailableResumes(response.data);
      }
    } catch (error) {
      console.error('Error fetching resumes:', error);
    }
  };

  const handleResumeUploaded = (resumeId: string) => {
    setResumeSelected(true);
    setSelectedResumeId(resumeId);
    setValue('resumeId', resumeId);
  };

  const handleResumeSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const resumeId = e.target.value;
    setSelectedResumeId(resumeId);
    setValue('resumeId', resumeId);
    setResumeSelected(resumeId !== '');
  };

  const onSubmit = async (data: FormData) => {
    if (!resumeSelected && !useExistingResume) {
      toast({
        title: 'Resume required',
        description: 'Please upload a resume or select an existing one',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      return;
    }

    setSubmitting(true);

    try {
      const applicationData = {
        jobId,
        resumeId: useExistingResume ? selectedResumeId : data.resumeId,
        coverLetter: data.coverLetter,
        availableStartDate: data.availableStartDate,
        references: data.references,
        source: data.source,
        relocation: data.relocation === 'yes'
      };

      const response = await axios.post('/api/applications', applicationData);

      if (response.data) {
        setApplicationComplete(true);
        toast({
          title: 'Application submitted',
          description: 'Your job application has been successfully submitted.',
          status: 'success',
          duration: 5000,
          isClosable: true,
        });

        // Redirect after a short delay
        setTimeout(() => {
          router.push('/candidate/applications');
        }, 3000);
      }
    } catch (error: any) {
      console.error('Application error:', error);
      toast({
        title: 'Application failed',
        description: error.response?.data?.detail || 'Something went wrong with your application. Please try again.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Box p={6} borderWidth="1px" borderRadius="lg" boxShadow="md" bg={cardBg}>
        <Alert status="warning" borderRadius="md">
          <AlertIcon />
          <Box>
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              You need to log in before applying to jobs.
            </AlertDescription>
          </Box>
        </Alert>
        <Button mt={4} colorScheme="blue" onClick={() => router.push(`/login?returnUrl=/jobs/${jobId}`)}>
          Log In to Apply
        </Button>
      </Box>
    );
  }

  if (applicationComplete) {
    return (
      <Box p={6} borderWidth="1px" borderRadius="lg" boxShadow="md" bg={cardBg}>
        <Alert status="success" borderRadius="md">
          <AlertIcon />
          <Box>
            <AlertTitle>Application Submitted!</AlertTitle>
            <AlertDescription>
              Thank you for applying to {jobTitle} at {companyName}. The recruiter will be notified of your application.
            </AlertDescription>
          </Box>
        </Alert>
        <HStack mt={4} spacing={4} justify="center">
          <Button variant="outline" onClick={() => router.push('/jobs')}>
            Browse More Jobs
          </Button>
          <Button colorScheme="blue" onClick={() => router.push('/candidate/applications')}>
            View My Applications
          </Button>
        </HStack>
      </Box>
    );
  }

  return (
    <Box p={6} borderWidth="1px" borderRadius="lg" boxShadow="md" bg={cardBg}>
      <VStack spacing={6} align="stretch">
        <Box>
          <Heading size="md" mb={2}>Apply for {jobTitle}</Heading>
          <Text color="gray.500">{companyName}</Text>
        </Box>

        <Divider />

        {availableResumes.length > 0 && (
          <Box>
            <FormControl mb={4}>
              <FormLabel>Resume Selection</FormLabel>
              <Stack spacing={4}>
                <Button 
                  onClick={() => setUseExistingResume(false)} 
                  colorScheme={!useExistingResume ? "blue" : "gray"}
                  variant={!useExistingResume ? "solid" : "outline"}
                >
                  Upload New Resume
                </Button>
                <Button 
                  onClick={() => setUseExistingResume(true)} 
                  colorScheme={useExistingResume ? "blue" : "gray"}
                  variant={useExistingResume ? "solid" : "outline"}
                >
                  Use Existing Resume
                </Button>
              </Stack>
            </FormControl>

            {useExistingResume && (
              <FormControl mb={4} isRequired>
                <FormLabel>Select Resume</FormLabel>
                <Select 
                  placeholder="Select a resume" 
                  onChange={handleResumeSelect}
                >
                  {availableResumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resume.filename || `Resume uploaded on ${new Date(resume.created_at).toLocaleDateString()}`}
                    </option>
                  ))}
                </Select>
              </FormControl>
            )}
          </Box>
        )}

        {!useExistingResume && (
          <Box>
            <Text mb={2} fontWeight="medium">Upload Resume</Text>
            <ResumeUpload jobId={jobId} previewMode={true} />
          </Box>
        )}

        <form onSubmit={handleSubmit(onSubmit)}>
          <VStack spacing={4} align="stretch">
            <FormControl isInvalid={!!errors.coverLetter}>
              <FormLabel>Cover Letter</FormLabel>
              <Textarea
                placeholder="Tell us why you're a good fit for this position..."
                {...register('coverLetter')}
                rows={5}
              />
            </FormControl>

            <FormControl isRequired isInvalid={!!errors.availableStartDate}>
              <FormLabel>Available Start Date</FormLabel>
              <input
                type="date"
                className="chakra-input css-1kmmpw5"
                {...register('availableStartDate', { required: true })}
              />
              {errors.availableStartDate && (
                <Text color="red.500">Please select when you can start</Text>
              )}
            </FormControl>

            <FormControl>
              <FormLabel>References (optional)</FormLabel>
              <Textarea
                placeholder="List any references you'd like to provide"
                {...register('references')}
                rows={3}
              />
            </FormControl>

            <FormControl isRequired isInvalid={!!errors.source}>
              <FormLabel>How did you hear about this position?</FormLabel>
              <Select
                placeholder="Select option"
                {...register('source', { required: true })}
              >
                <option value="company_website">Company Website</option>
                <option value="job_board">Job Board</option>
                <option value="social_media">Social Media</option>
                <option value="referral">Referral</option>
                <option value="other">Other</option>
              </Select>
              {errors.source && (
                <Text color="red.500">Please select an option</Text>
              )}
            </FormControl>

            <FormControl isRequired isInvalid={!!errors.relocation}>
              <FormLabel>Willing to relocate if required?</FormLabel>
              <Select
                placeholder="Select option"
                {...register('relocation', { required: true })}
              >
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </Select>
              {errors.relocation && (
                <Text color="red.500">Please select an option</Text>
              )}
            </FormControl>

            <Button
              mt={4}
              colorScheme="blue"
              isLoading={submitting}
              type="submit"
              size="lg"
            >
              Submit Application
            </Button>
          </VStack>
        </form>
      </VStack>
    </Box>
  );
};

export default JobApplicationForm; 