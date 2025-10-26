import React from 'react';
import { Box, Container, Flex, Heading, Button, Breadcrumb, BreadcrumbItem, BreadcrumbLink } from '@chakra-ui/react';
import { ChevronRightIcon } from '@chakra-ui/icons';
import { useRouter } from 'next/router';
import Link from 'next/link';
import CandidateLayout from '../../../components/layouts/CandidateLayout';
import ResumeUpload from '../../../components/ResumeUpload';
import { useAuth } from '../../../hooks/useAuth';

const ResumeUploadPage = () => {
  const router = useRouter();
  const { user, isAuthenticated, loading } = useAuth();

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login?redirect=/candidate/resumes/upload');
    }
  }, [isAuthenticated, loading, router]);

  const handleUploadSuccess = (resumeId: string) => {
    // Navigate back to resumes page after successful upload
    router.push('/candidate/resumes');
  };

  return (
    <CandidateLayout>
      <Container maxW="container.xl" pt={5}>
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
            <BreadcrumbLink href="/candidate/resumes/upload">Upload Resume</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>
        
        <Heading size="lg" mb={6}>Upload Resume</Heading>
        
        <Box 
          bg="white" 
          borderRadius="lg" 
          p={6} 
          boxShadow="md"
          mb={8}
        >
          <ResumeUpload 
            onUploadSuccess={handleUploadSuccess} 
            isAuthenticated={isAuthenticated} 
          />
        </Box>
      </Container>
    </CandidateLayout>
  );
};

export default ResumeUploadPage; 