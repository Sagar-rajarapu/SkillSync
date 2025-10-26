import React from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  useColorModeValue,
} from '@chakra-ui/react';
import { NextPage } from 'next';
import MainLayout from '../src/layout/MainLayout';
import ProfileContent from '../components/ProfileContent';
import { useAuth } from '../hooks/useAuth';

const ProfilePage: NextPage = () => {
  const { user, loading } = useAuth();
  const bgColor = useColorModeValue('gray.50', 'gray.900');

  return (
    <MainLayout>
      <Box bg={bgColor} minH="100vh" py={10}>
        <Container maxW="container.lg">
          <ProfileContent isEditable={true} />
        </Container>
      </Box>
    </MainLayout>
  );
};

export default ProfilePage; 