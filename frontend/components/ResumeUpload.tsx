import { useState, useEffect, useRef } from 'react';
import { 
  Box, 
  Button, 
  FormControl, 
  FormLabel, 
  Input, 
  Progress, 
  Text, 
  useToast, 
  VStack, 
  Heading,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Link,
  Divider,
  SimpleGrid,
  Badge,
  Flex,
  Spinner,
  HStack,
  Icon,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Card,
  CardBody,
  List,
  ListItem,
  ListIcon
} from '@chakra-ui/react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/router';
import axios, { AxiosError } from 'axios';
import { api } from '../services/api';
import NextLink from 'next/link';
import { useAuth } from '../src/contexts/AuthContext';
import { FiCheckCircle, FiUpload, FiBriefcase, FiBook, FiAward, FiUser, FiMail, FiPhone, FiMapPin } from 'react-icons/fi';
import React from 'react';

interface FormData {
  file: FileList;
  title: string;
}

interface ErrorResponse {
  detail?: string;
}

interface ContactInfo {
  name: string | null;
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  github: string | null;
}

interface Education {
  degree: string;
  institution: string | null;
  year: string | null;
}

interface Experience {
  title?: string;
  company?: string;
  duration?: string;
  years?: number;
  description?: string;
}

interface Analysis {
  skills?: string[];
  experience?: Experience | Experience[];
  education?: Education[];
  summary?: string;
  contact_info?: ContactInfo;
  parsed_data?: any;
  extracted_text?: string;
  job_match?: {
    score: number;
    matched_skills: string[];
    missing_skills: string[];
  }
}

const CHUNK_SIZE = 1024 * 1024; // 1MB chunks

const uploadInChunks = async (file: File, onProgress: (progress: number) => void, isAuthenticated: boolean) => {
  const chunks = Math.ceil(file.size / CHUNK_SIZE);
  const fileId = Date.now().toString(); // Generate a unique ID for this upload
  const formData = new FormData();
  
  for (let i = 0; i < chunks; i++) {
    const chunk = file.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    formData.set('chunk', chunk);
    formData.set('chunk_index', i.toString());
    formData.set('total_chunks', chunks.toString());
    formData.set('file_id', fileId);
    formData.set('filename', file.name); // Add filename for each chunk
    
    try {
      // Using consistent API endpoint structure
      const endpoint = isAuthenticated ? '/resumes/upload-chunk' : '/public/resume-extract-chunk';
      await api.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const totalProgress = ((i + (progressEvent.loaded / progressEvent.total)) / chunks) * 100;
            onProgress(Math.min(totalProgress, 99)); // Cap at 99% until fully complete
          }
        },
      });
    } catch (error) {
      console.error('Error uploading chunk:', error);
      throw error;
    }
  }
  
  // Complete the upload
  try {
    const endpoint = isAuthenticated ? '/resumes/complete-upload' : '/public/resume-extract';
    const body = isAuthenticated
      ? { total_chunks: chunks, filename: file.name, file_id: fileId }
      : { total_chunks: chunks, filename: file.name, file_id: fileId, title: file.name };
    const response = await api.post(endpoint, body);
    onProgress(100);
    return response.data;
  } catch (error) {
    console.error('Error completing upload:', error);
    throw error;
  }
};

const ResumeUpload = ({ jobId = '', previewMode = false, onUploadSuccess }: { jobId?: string, previewMode?: boolean, onUploadSuccess?: (resumeId: string) => void }) => {
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<FormData>();
  const resumeTitle = watch('title', '');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [processingJob, setProcessingJob] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropAreaRef = useRef<HTMLDivElement>(null);

  // Get supported file types
  const supportedFileTypes = ['.pdf', '.doc', '.docx', '.txt'];
  const acceptedFileTypes = supportedFileTypes.join(',');

  // Set up drag and drop handlers
  useEffect(() => {
    const dropArea = dropAreaRef.current;
    if (!dropArea) return;

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dropArea.classList.add('drag-active');
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dropArea.classList.remove('drag-active');
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dropArea.classList.remove('drag-active');
      
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        validateAndSetFile(file);
      }
    };

    dropArea.addEventListener('dragover', handleDragOver);
    dropArea.addEventListener('dragleave', handleDragLeave);
    dropArea.addEventListener('drop', handleDrop);

    return () => {
      dropArea.removeEventListener('dragover', handleDragOver);
      dropArea.removeEventListener('dragleave', handleDragLeave);
      dropArea.removeEventListener('drop', handleDrop);
    };
  }, []);

  const validateAndSetFile = (file: File) => {
    // Validate file type
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!supportedFileTypes.includes(fileExt)) {
      setUploadError(`Unsupported file type. Please upload a ${supportedFileTypes.join(', ')} file.`);
      setSelectedFile(null);
      return false;
    }
    
    // Validate file size (max 10 MB)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File is too large. Please upload a file smaller than 10MB.');
      setSelectedFile(null);
      return false;
    }
    
    setSelectedFile(file);
    setUploadError(null);
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      validateAndSetFile(files[0]);
    }
  };

  // Fallback to direct upload if chunking fails
  const uploadDirect = async (file: File, onProgress: (progress: number) => void, isAuthenticated: boolean) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('parse', 'true');  // Enable parsing by default
    
    if (jobId) {
      formData.append('job_id', jobId);
    }
    
    try {
      // Use backend resume upload endpoint
      const endpoint = '/api/v1/resumes/upload';
      
      console.log('Uploading resume to fixed endpoint:', endpoint);
      
      const response = await api.post('/resumes/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(progress);
          }
        },
        // Increase timeout for large files
        timeout: 120000 // 120 seconds
      });
      
      console.log('Upload response:', response.status);
      return response.data;
    } catch (error) {
      console.error('Error uploading directly:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          console.error('Response error data:', error.response.data);
          console.error('Response error status:', error.response.status);
          console.error('Response error headers:', error.response.headers);
        } else if (error.request) {
          // The request was made but no response was received
          console.error('No response received:', error.request);
        } else {
          // Something happened in setting up the request that triggered an Error
          console.error('Error message:', error.message);
        }
      }
      
      throw error;
    }
  };
  
  // If job ID is provided, match the resume against job after upload
  const matchResumeToJob = async (resumeId: string) => {
    if (!jobId) return null;
    
    setProcessingJob(true);
    try {
      // Use the new dedicated resume match endpoint
      const response = await api.get(`/resume-match`, {
        params: { 
          jobId: jobId,
          resumeId: resumeId
        }
      });
      setProcessingJob(false);
      return response.data;
    } catch (error) {
      console.error('Error matching resume to job:', error);
      setProcessingJob(false);
      return null;
    }
  };
  
  const onSubmit = async (data: FormData) => {
    // Use selected file or form data
    const file = selectedFile || (data.file && data.file.length > 0 ? data.file[0] : null);
    
    if (!file) {
      toast({
        title: 'No file selected',
        description: 'Please select a file to upload',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      return;
    }
    
    setUploading(true);
    setUploadProgress(0);
    
    try {
      // Try direct upload first (more reliable)
      let result;
      try {
        result = await uploadDirect(file, setUploadProgress, isAuthenticated);
      } catch (directError) {
        console.warn('Direct upload failed, trying chunked upload:', directError);
        toast({
          title: 'Switching upload method',
          description: 'Direct upload failed, trying chunked upload instead.',
          status: 'info',
          duration: 3000,
          isClosable: true,
        });
        result = await uploadInChunks(file, setUploadProgress, isAuthenticated);
      }
      
      if (result) {
        toast({
          title: 'Resume processed successfully',
          description: isAuthenticated ? 'Your resume has been analyzed and stored in your profile.' : 'Resume analysis complete.',
          status: 'success',
          duration: 5000,
          isClosable: true,
        });
        
        if (!isAuthenticated) {
          // For non-logged in users, show the extracted text and basic analysis
          setExtractedText(result.extracted_text || '');
          
          // Also show basic analysis if available
          if (result.parsed_data) {
            setAnalysis({
              skills: result.parsed_data.skills || [],
              summary: result.parsed_data.summary || '',
              contact_info: result.parsed_data.contact_info || {},
              extracted_text: result.extracted_text
            });
          }
        } else {
          // For logged in users, show full analysis
          let analysisData: Analysis = {
            skills: result.parsed_data?.skills || result.skills || [],
            experience: result.parsed_data?.experience || {
              years: result.experience?.years || 0
            },
            education: result.parsed_data?.education || result.education || [],
            summary: result.parsed_data?.summary || result.summary || '',
            contact_info: result.parsed_data?.contact_info || {},
            extracted_text: result.extracted_text
          };
          
          // If job ID provided, match resume to job
          if (jobId && result.resume_id) {
            const matchResult = await matchResumeToJob(result.resume_id);
            if (matchResult) {
              analysisData.job_match = {
                score: matchResult.match_score * 100,
                matched_skills: matchResult.skills_analysis?.matched || [],
                missing_skills: matchResult.skills_analysis?.missing || []
              };
            }
          }
          
          setAnalysis(analysisData);
          
          if (!previewMode) {
            // Redirect to profile page or job recommendations after a delay
            setTimeout(() => {
              router.push('/candidate/dashboard');
            }, 2000);
          }
        }
        
        // Call onUploadComplete if provided
        if (onUploadSuccess) {
          onUploadSuccess(result.resume_id);
        }
      }
    } catch (error) {
      console.error('Upload error:', error);
      let errorMessage = 'An unexpected error occurred during upload.';
      
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<ErrorResponse>;
        const detail = axiosError.response?.data?.detail;
        // Ensure error message is a string
        if (typeof detail === 'string') {
          errorMessage = detail;
        } else if (detail && typeof detail === 'object') {
          errorMessage = JSON.stringify(detail);
        }
      }
      
      toast({
        title: 'Upload failed',
        description: String(errorMessage),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setUploading(false);
    }
  };
  
  const resetForm = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    setAnalysis(null);
    setExtractedText('');
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Box p={6} borderWidth="1px" borderRadius="lg" boxShadow="md" bg="white">
      <VStack spacing={6} align="stretch">
        <Heading size="md" textAlign="center">
          {jobId ? 'Match Your Resume' : 'Upload Your Resume'}
        </Heading>
        
        {!isAuthenticated && (
          <Alert status="info" borderRadius="md">
            <AlertIcon />
            <Box>
              <AlertTitle mb={1}>Limited functionality</AlertTitle>
              <AlertDescription>
                You're using the basic resume parser. 
                <Link as={NextLink} href="/login" color="blue.500" ml={1}>
                  Log in
                </Link> for full features including job matching and profile storage.
              </AlertDescription>
            </Box>
          </Alert>
        )}
        
        <form onSubmit={handleSubmit(onSubmit)}>
          <VStack spacing={4}>
            {isAuthenticated && (
              <FormControl isInvalid={!!errors.title}>
                <FormLabel>Resume Title</FormLabel>
                <Input
                  placeholder="Give your resume a name (e.g. Software Engineer Resume 2023)"
                  {...register('title', { 
                    required: isAuthenticated ? 'Please provide a title for your resume' : false 
                  })}
                  disabled={uploading || processingJob}
                />
                {errors.title && (
                  <Text color="red.500" fontSize="sm">{errors.title.message}</Text>
                )}
                <Text fontSize="sm" color="gray.500" mt={1}>
                  This helps you identify different versions of your resume
                </Text>
              </FormControl>
            )}
            
            <FormControl isInvalid={!!errors.file || !!uploadError}>
              <FormLabel>Resume File</FormLabel>
              <Box
                ref={dropAreaRef}
                borderWidth="1px"
                borderRadius="md"
                borderColor={selectedFile ? "green.300" : "gray.200"}
                borderStyle="dashed"
                p={4}
                textAlign="center"
                bg={selectedFile ? "green.50" : "gray.50"}
                cursor="pointer"
                _hover={{ bg: selectedFile ? "green.50" : "gray.100" }}
                onClick={() => fileInputRef.current?.click()}
                className="drop-area"
                sx={{
                  '&.drag-active': {
                    borderColor: 'blue.400',
                    bg: 'blue.50',
                    boxShadow: '0 0 0 2px rgba(66, 153, 225, 0.3)'
                  }
                }}
              >
                {selectedFile ? (
                  <HStack justifyContent="center" spacing={2}>
                    <Icon as={FiCheckCircle} color="green.500" boxSize={5} />
                    <Text>{selectedFile.name}</Text>
                    <Badge colorScheme="green">Ready to upload</Badge>
                  </HStack>
                ) : (
                  <VStack spacing={2}>
                    <Icon as={FiUpload} boxSize={8} color="gray.400" />
                    <Text>
                      Drag &amp; drop your resume or <Box as="span" color="blue.500">browse files</Box>
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      Supported formats: PDF, DOC, DOCX, TXT (max 10MB)
                    </Text>
                  </VStack>
                )}
              </Box>
              
              <Input
                type="file"
                accept={acceptedFileTypes}
                {...register('file', { required: !selectedFile })}
                p={1}
                disabled={uploading || processingJob}
                opacity={0}
                position="absolute"
                top={0}
                ref={fileInputRef}
                onChange={handleFileChange}
              />
              
              {errors.file && <Text color="red.500">Please select a file</Text>}
              {uploadError && <Text color="red.500">{uploadError}</Text>}
            </FormControl>
            
            {uploading && (
              <Box w="100%">
                <Text mb={2}>Uploading: {uploadProgress.toFixed(0)}%</Text>
                <Progress 
                  value={uploadProgress} 
                  size="sm" 
                  colorScheme="blue" 
                  borderRadius="full" 
                  hasStripe={uploadProgress < 100}
                  isAnimated={uploadProgress < 100}
                />
              </Box>
            )}
            
            <HStack spacing={3}>
              <Button
                type="submit"
                colorScheme="blue"
                isLoading={uploading || processingJob}
                loadingText={uploading ? "Uploading..." : "Processing..."}
                w="full"
                leftIcon={<FiUpload />}
                disabled={!selectedFile || !!uploadError}
              >
                {jobId ? 'Upload & Match Resume' : 'Upload Resume'}
              </Button>
              
              {selectedFile && (
                <Button 
                  variant="outline" 
                  onClick={resetForm}
                  disabled={uploading || processingJob}
                >
                  Reset
                </Button>
              )}
            </HStack>
          </VStack>
        </form>
        
        {/* Results for non-logged in users */}
        {!isAuthenticated && analysis && (
          <Box mt={4}>
            <Card borderRadius="lg" overflow="hidden" boxShadow="md" mb={4}>
              <Box p={4} bg="blue.50" borderBottom="1px" borderColor="gray.200">
                <Heading size="md">Resume Analysis</Heading>
              </Box>
              
              <CardBody p={5}>
                {analysis.contact_info && (
                  <Box mb={4}>
                    <Heading size="sm" mb={3} color="blue.600">Contact Information</Heading>
                    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2} bg="gray.50" p={3} borderRadius="md">
                      {analysis.contact_info.name && (
                        <HStack>
                          <Icon as={FiUser} color="blue.500" />
                          <Text>{analysis.contact_info.name}</Text>
                        </HStack>
                      )}
                      {analysis.contact_info.email && (
                        <HStack>
                          <Icon as={FiMail} color="blue.500" />
                          <Text>{analysis.contact_info.email}</Text>
                        </HStack>
                      )}
                      {analysis.contact_info.phone && (
                        <HStack>
                          <Icon as={FiPhone} color="blue.500" />
                          <Text>{analysis.contact_info.phone}</Text>
                        </HStack>
                      )}
                    </SimpleGrid>
                  </Box>
                )}
                
                <Box mb={4}>
                  <Heading size="sm" mb={3} color="blue.600">Skills</Heading>
                  <Flex flexWrap="wrap" gap={2} mb={3} bg="gray.50" p={3} borderRadius="md">
                    {analysis.skills && analysis.skills.length > 0 ? (
                      analysis.skills.map((skill, i) => (
                        <Badge key={i} colorScheme="blue" fontSize="0.8em" px={2} py={1} borderRadius="full">
                          {skill}
                        </Badge>
                      ))
                    ) : (
                      <Text fontSize="sm" color="gray.500">No skills detected</Text>
                    )}
                  </Flex>
                </Box>
                
                <Divider my={4} />
                
                <Flex justifyContent="space-between" alignItems="center" bg="blue.50" p={3} borderRadius="md">
                  <Text fontSize="sm">
                    For full analysis, job matching, and profile storage
                  </Text>
                  <Button 
                    as={NextLink} 
                    href="/register" 
                    size="sm" 
                    colorScheme="blue"
                  >
                    Create Account
                  </Button>
                </Flex>
              </CardBody>
            </Card>
            
            <Accordion allowToggle>
              <AccordionItem border="1px solid" borderColor="gray.200" borderRadius="md">
                <AccordionButton bg="gray.50">
                  <Box flex="1" textAlign="left">
                    <Text fontWeight="medium">View Extracted Text</Text>
                  </Box>
                  <AccordionIcon />
                </AccordionButton>
                <AccordionPanel pb={4} maxH="300px" overflowY="auto">
                  <Text whiteSpace="pre-wrap" fontSize="sm">
                    {analysis.extracted_text || extractedText}
                  </Text>
                </AccordionPanel>
              </AccordionItem>
            </Accordion>
          </Box>
        )}
        
        {/* Results for logged in users */}
        {isAuthenticated && analysis && (
          <Box mt={4}>
            <VStack spacing={4} align="stretch">
              {analysis.job_match && (
                <Box p={4} borderWidth="1px" borderRadius="md" bg="blue.50">
                  <Heading size="md" mb={2}>Job Match Score</Heading>
                  <Box mb={3}>
                    <Text fontWeight="bold" fontSize="2xl">{Math.round(analysis.job_match.score)}%</Text>
                    <Progress 
                      value={analysis.job_match.score} 
                      size="lg" 
                      colorScheme={analysis.job_match.score > 75 ? "green" : analysis.job_match.score > 50 ? "blue" : "orange"} 
                      borderRadius="full" 
                      mb={2}
                    />
                  </Box>
                  
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                    <Box>
                      <Text fontWeight="medium" mb={2}>Matched Skills</Text>
                      <Flex flexWrap="wrap" gap={2}>
                        {analysis.job_match.matched_skills.map((skill, i) => (
                          <Badge key={i} colorScheme="green" fontSize="0.8em" px={2} py={1} borderRadius="full">
                            {skill}
                          </Badge>
                        ))}
                      </Flex>
                    </Box>
                    
                    <Box>
                      <Text fontWeight="medium" mb={2}>Missing Skills</Text>
                      <Flex flexWrap="wrap" gap={2}>
                        {analysis.job_match.missing_skills.map((skill, i) => (
                          <Badge key={i} colorScheme="red" fontSize="0.8em" px={2} py={1} borderRadius="full">
                            {skill}
                          </Badge>
                        ))}
                      </Flex>
                    </Box>
                  </SimpleGrid>
                  
                  <Box mt={4}>
                    <Button colorScheme="blue" size="md" width="full" onClick={() => router.push(`/jobs/${jobId}/apply`)}>
                      Apply For This Job
                    </Button>
                  </Box>
                </Box>
              )}
              
              <Card borderRadius="lg" overflow="hidden" boxShadow="md">
                <Box p={4} bg="blue.50" borderBottom="1px" borderColor="gray.200">
                  <Heading size="md">Resume Analysis</Heading>
                </Box>
                
                <CardBody p={5}>
                  {analysis.contact_info && (
                    <Box mb={5} bg="gray.50" p={4} borderRadius="md">
                      <Heading size="sm" mb={3} color="blue.600">Contact Information</Heading>
                      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                        {analysis.contact_info.name && (
                          <HStack>
                            <Icon as={FiUser} color="blue.500" />
                            <Text fontWeight="medium">{analysis.contact_info.name}</Text>
                          </HStack>
                        )}
                        {analysis.contact_info.email && (
                          <HStack>
                            <Icon as={FiMail} color="blue.500" />
                            <Text>{analysis.contact_info.email}</Text>
                          </HStack>
                        )}
                        {analysis.contact_info.phone && (
                          <HStack>
                            <Icon as={FiPhone} color="blue.500" />
                            <Text>{analysis.contact_info.phone}</Text>
                          </HStack>
                        )}
                        {analysis.contact_info.linkedin && (
                          <HStack>
                            <Icon as={FiUser} color="blue.500" />
                            <Link href={`https://${analysis.contact_info.linkedin}`} isExternal color="blue.500">
                              LinkedIn Profile
                            </Link>
                          </HStack>
                        )}
                      </SimpleGrid>
                    </Box>
                  )}
                  
                  <Box mb={5}>
                    <Heading size="sm" mb={3} color="blue.600">Professional Summary</Heading>
                    <Text bg="gray.50" p={3} borderRadius="md" fontSize="sm">
                      {analysis.summary || "No summary available"}
                    </Text>
                  </Box>
                  
                  <Box mb={5}>
                    <Heading size="sm" mb={3} color="blue.600">Skills</Heading>
                    <Flex flexWrap="wrap" gap={2} mb={4}>
                      {analysis.skills && analysis.skills.length > 0 ? (
                        analysis.skills.map((skill, i) => (
                          <Badge key={i} colorScheme="blue" fontSize="0.8em" px={2} py={1} borderRadius="full">
                            {skill}
                          </Badge>
                        ))
                      ) : (
                        <Text fontSize="sm" color="gray.500">No skills detected</Text>
                      )}
                    </Flex>
                  </Box>
                  
                  <Divider my={5} />
                  
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6} mt={4}>
                    <Box>
                      <Heading size="sm" mb={3} color="blue.600">
                        <HStack>
                          <Icon as={FiBriefcase} />
                          <Text>Work Experience</Text>
                        </HStack>
                      </Heading>
                      
                      {Array.isArray(analysis.experience) ? (
                        analysis.experience.length > 0 ? (
                          <VStack align="stretch" spacing={4} bg="gray.50" p={3} borderRadius="md">
                            {analysis.experience.map((exp, i) => (
                              <Box key={i} p={3} bg="white" borderRadius="md" boxShadow="sm">
                                <Text fontWeight="bold">{exp.title || 'Position'}</Text>
                                <Text fontSize="sm" color="gray.600">{exp.company || ''}</Text>
                                {exp.duration && <Text fontSize="xs" color="gray.500">{exp.duration}</Text>}
                                {exp.description && <Text fontSize="sm" mt={2}>{exp.description}</Text>}
                              </Box>
                            ))}
                          </VStack>
                        ) : (
                          <Text fontSize="sm" color="gray.500" p={3} bg="gray.50" borderRadius="md">
                            No experience details extracted
                          </Text>
                        )
                      ) : (
                        <Text p={3} bg="gray.50" borderRadius="md">
                          {analysis.experience?.years || 0} years of experience detected
                        </Text>
                      )}
                    </Box>
                    
                    <Box>
                      <Heading size="sm" mb={3} color="blue.600">
                        <HStack>
                          <Icon as={FiBook} />
                          <Text>Education</Text>
                        </HStack>
                      </Heading>
                      
                      {analysis.education && analysis.education.length > 0 ? (
                        <VStack align="stretch" spacing={4} bg="gray.50" p={3} borderRadius="md">
                          {analysis.education.map((edu, i) => (
                            <Box key={i} p={3} bg="white" borderRadius="md" boxShadow="sm">
                              <Text fontWeight="bold">{edu.degree}</Text>
                              {edu.institution && <Text fontSize="sm" color="gray.600">{edu.institution}</Text>}
                              {edu.year && <Text fontSize="xs" color="gray.500">{edu.year}</Text>}
                            </Box>
                          ))}
                        </VStack>
                      ) : (
                        <Text fontSize="sm" color="gray.500" p={3} bg="gray.50" borderRadius="md">
                          No education details extracted
                        </Text>
                      )}
                    </Box>
                  </SimpleGrid>
                  
                  <Accordion allowToggle mt={6}>
                    <AccordionItem border="none" bg="gray.50" borderRadius="md">
                      <AccordionButton>
                        <Box flex="1" textAlign="left">
                          <Text fontWeight="medium">View Extracted Text</Text>
                        </Box>
                        <AccordionIcon />
                      </AccordionButton>
                      <AccordionPanel pb={4} maxH="300px" overflowY="auto">
                        <Text whiteSpace="pre-wrap" fontSize="sm">
                          {analysis.extracted_text || extractedText}
                        </Text>
                      </AccordionPanel>
                    </AccordionItem>
                  </Accordion>
                </CardBody>
              </Card>
            </VStack>
          </Box>
        )}
        
        {processingJob && (
          <Flex direction="column" align="center" justify="center" py={6}>
            <Spinner size="lg" color="blue.500" mb={4} />
            <Text>Matching resume to job description...</Text>
          </Flex>
        )}
      </VStack>
    </Box>
  );
};

export default ResumeUpload;
