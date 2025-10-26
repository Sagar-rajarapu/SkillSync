import React from 'react';
import { Box, Button, Container, Flex, Heading, Text } from '@chakra-ui/react';
import { useRouter } from 'next/router';
import CandidateLayout from '../../components/layouts/CandidateLayout';
import ResumeDashboard from '../../components/ResumeDashboard';
import { useAuth } from '../../hooks/useAuth';

const CandidateResumesPage = () => {
  const router = useRouter();
  const { user, isAuthenticated, loading } = useAuth();

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login?redirect=/candidate/resumes');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return (
      <CandidateLayout>
        <Container maxW="container.xl" pt={8}>
          <Text>Loading...</Text>
        </Container>
      </CandidateLayout>
    );
  }

  return (
    <CandidateLayout>
      <Container maxW="container.xl" pt={5}>
        <Flex justify="space-between" align="center" mb={6}>
          <Heading size="lg">My Resumes</Heading>
          <Button 
            colorScheme="blue" 
            onClick={() => router.push('/candidate/resumes/upload')}
          >
            Upload New Resume
          </Button>
        </Flex>
        
        <ResumeDashboard 
          candidateId={user?.id} 
          isAuthenticated={isAuthenticated}
        />
      </Container>
    </CandidateLayout>
  );
};

export default CandidateResumesPage;
