import { useState, FormEvent, ChangeEvent } from 'react';
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Input,
  Select,
  Heading,
  useToast,
  VStack,
  Container,
  Text,
  Card,
  CardBody,
  FormHelperText,
  Divider,
} from '@chakra-ui/react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/router';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';
import dynamic from 'next/dynamic';

const CreateUserPage = () => {
  const router = useRouter();
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'candidate',
    companyName: '',
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Get admin token
      const session = await supabase.auth.getSession();
      const token = session?.data?.session?.access_token;
      
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      // Create user via API endpoint (since client-side can't use admin functions)
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: formData.name,
          role: formData.role,
          company_name: formData.role === 'recruiter' ? formData.companyName : null
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create user');
      }

      toast({
        title: 'User created successfully',
        description: `${formData.name} has been added as a ${formData.role}`,
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

      // Reset form
      setFormData({
        email: '',
        password: '',
        name: '',
        role: 'candidate',
        companyName: '',
      });

    } catch (error: unknown) {
      console.error('Error creating user:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      toast({
        title: 'Error creating user',
        description: errorMessage || 'An error occurred while creating the user',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container maxW="container.md" py={8}>
      <Card>
        <CardBody>
          <Heading size="lg" mb={6}>Create New User</Heading>
          <Text mb={4} color="gray.600">
            As an admin, you can create new users with different roles in the system.
          </Text>
          
          <Divider my={6} />
          
          <form onSubmit={handleSubmit}>
            <VStack spacing={4} align="stretch">
              <FormControl isRequired>
                <FormLabel>Full Name</FormLabel>
                <Input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter user's full name"
                />
              </FormControl>
              
              <FormControl isRequired>
                <FormLabel>Email</FormLabel>
                <Input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter user's email"
                />
              </FormControl>
              
              <FormControl isRequired>
                <FormLabel>Password</FormLabel>
                <Input
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  minLength={8}
                />
                <FormHelperText>
                  Password must be at least 8 characters
                </FormHelperText>
              </FormControl>
              
              <FormControl isRequired>
                <FormLabel>Role</FormLabel>
                <Select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                >
                  <option value="candidate">Candidate</option>
                  <option value="recruiter">Recruiter</option>
                  <option value="admin">Admin</option>
                </Select>
              </FormControl>
              
              {formData.role === 'recruiter' && (
                <FormControl isRequired>
                  <FormLabel>Company Name</FormLabel>
                  <Input
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    placeholder="Enter company name"
                  />
                </FormControl>
              )}
              
              <Button
                mt={6}
                colorScheme="blue"
                type="submit"
                isLoading={isLoading}
                loadingText="Creating..."
              >
                Create User
              </Button>
            </VStack>
          </form>
        </CardBody>
      </Card>
    </Container>
  );
};

// Export with RoleGuard and make it client-side only to prevent hydration issues
export default dynamic(() => 
  Promise.resolve(
    () => (
      <RoleGuard allowedRoles={[UserRole.ADMIN]}>
        <CreateUserPage />
      </RoleGuard>
    )
  ), 
  { ssr: false }
); 