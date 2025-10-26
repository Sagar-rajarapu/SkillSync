import {
  Box,
  Heading,
  Text,
  Button,
  Center,
  VStack,
  Container,
  useColorModeValue,
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import { FiArrowLeft } from 'react-icons/fi';

export default function Custom404() {
  const router = useRouter();
  const bgColor = useColorModeValue('gray.50', 'gray.900');

  return (
    <Box minH="100vh" bg={bgColor}>
      <Container maxW="container.md" py={20}>
        <Center>
          <VStack spacing={6} textAlign="center">
            <Heading size="4xl">404</Heading>
            <Heading size="xl">Page Not Found</Heading>
            <Text fontSize="lg" color="gray.500">
              The page you're looking for doesn't exist or has been moved.
            </Text>
            <Button
              leftIcon={<FiArrowLeft />}
              colorScheme="blue"
              size="lg"
              onClick={() => router.back()}
            >
              Go Back
            </Button>
          </VStack>
        </Center>
      </Container>
    </Box>
  );
}
