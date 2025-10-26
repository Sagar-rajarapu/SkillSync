import React from 'react';
import { Box, Spinner, Text, Center, VStack } from '@chakra-ui/react';

interface LoadingScreenProps {
  message?: string;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ message = 'Loading...' }) => {
  return (
    <Box 
      width="100%" 
      height="100vh" 
      display="flex" 
      alignItems="center" 
      justifyContent="center" 
      bg="gray.50"
    >
      <Center>
        <VStack spacing={4}>
          <Spinner
            thickness="4px"
            speed="0.65s"
            emptyColor="gray.200"
            color="blue.500"
            size="xl"
          />
          <Text fontSize="lg" fontWeight="medium" color="gray.700">
            {message}
          </Text>
        </VStack>
      </Center>
    </Box>
  );
};

export default LoadingScreen; 