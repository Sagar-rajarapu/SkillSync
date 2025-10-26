import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { 
  Box, Button, FormControl, FormLabel, Input, 
  Heading, Text, VStack, HStack, FormErrorMessage,
  useToast, Select, useColorModeValue, 
  InputGroup, InputRightElement, Icon,
  Divider, Alert, AlertIcon, FormHelperText,
  Modal, ModalOverlay, ModalContent, ModalHeader,
  ModalBody, ModalCloseButton, useDisclosure
} from '@chakra-ui/react';
import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';
import NextLink from 'next/link';
import { UserRole, RegisterData } from '../types/user';
import { useAuth, getDashboardPathForRole } from '../lib/auth';
import { FaUser, FaEnvelope, FaLock, FaBuilding } from 'react-icons/fa';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.CANDIDATE);
  const [companyId, setCompanyId] = useState<string>('');
  const [companyName, setCompanyName] = useState<string>('');
  const [newCompanyName, setNewCompanyName] = useState<string>('');
  const [newCompanyIndustry, setNewCompanyIndustry] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({});
  const [isNewCompany, setIsNewCompany] = useState(false);
  const [companies, setCompanies] = useState<{id: string, name: string}[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const router = useRouter();
  const toast = useToast();
  const { register } = useAuth();
  const { isOpen, onOpen, onClose } = useDisclosure();
  
  const bgColor = useColorModeValue('white', 'gray.700');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  
  // Fetch companies if needed
  useEffect(() => {
    // You would typically fetch companies from an API
    // For now, let's use a placeholder
    setCompanies([
      { id: '1', name: 'Acme Inc.' },
      { id: '2', name: 'TechCorp' },
      { id: '3', name: 'Global Systems' }
    ]);
  }, []);
  
  const validateForm = () => {
    const errors: {[key: string]: string} = {};
    
    if (!name.trim()) {
      errors.name = 'Name is required';
    }
    
    if (!email.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Email is invalid';
    }
    
    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }
    
    // Validate company selection for recruiters
    if (role === UserRole.RECRUITER) {
      if (isNewCompany) {
        if (!newCompanyName.trim()) {
          errors.newCompanyName = 'Company name is required';
        }
        if (!newCompanyIndustry.trim()) {
          errors.newCompanyIndustry = 'Industry is required';
        }
      } else if (!companyId && companies.length > 0) {
        errors.companyId = 'Please select a company';
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Starting registration process');
      
      // For recruiters with new company, we'll use the company name for now
      const finalCompanyName = isNewCompany ? newCompanyName : 
                              companyId ? companies.find(c => c.id === companyId)?.name : null;
      
      // Create the registration data object that matches the required RegisterData interface
      const registrationData: RegisterData = {
        email,
        password,
        name,
        role: role as UserRole,
        company_name: finalCompanyName || undefined
      };
      
      // Add any custom fields needed for the registration process
      const customData: any = {
        ...registrationData
      };
      
      if (role === UserRole.RECRUITER) {
        if (isNewCompany) {
          customData.newCompany = true;
          customData.companyIndustry = newCompanyIndustry;
        } else {
          customData.companyId = companyId;
        }
      }
      
      // Call the register function from auth context
      await register(customData);
      
      toast({
        title: 'Registration successful',
        description: role === UserRole.RECRUITER && isNewCompany
          ? 'Your account has been created. An admin will review your company information.'
          : 'Your account has been created successfully.',
        status: 'success',
        duration: 5000,
        isClosable: true,
      });
      
      // Navigate directly to the dashboard
      const targetPath = getDashboardPathForRole(role);
      console.log('Redirecting to:', targetPath);
      window.location.href = targetPath;
    } catch (err: any) {
      console.error('Registration error:', err);
      
      // Set the error message
      setError(err.message || 'An error occurred during registration');
      
      toast({
        title: 'Registration failed',
        description: err.message || 'An error occurred during registration',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Reset company selection when role changes
  useEffect(() => {
    if (role !== UserRole.RECRUITER) {
      setCompanyId('');
      setIsNewCompany(false);
    }
  }, [role]);
  
  return (
    <Box 
      p={8} 
      maxWidth="500px" 
      borderWidth={1} 
      borderRadius={8} 
      boxShadow="lg" 
      bg={bgColor}
      borderColor={borderColor}
      mx="auto"
      mt={10}
    >
      <VStack spacing={4} align="flex-start" w="full">
        <Heading as="h1" size="lg">Create an Account</Heading>
        
        <Text>Join our community and start your journey</Text>
        
        {error && (
          <Box w="full" p={3} bg="red.50" color="red.500" borderRadius="md">
            {error}
          </Box>
        )}
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <VStack spacing={4} align="flex-start" w="full">
            <FormControl isInvalid={!!formErrors.name}>
              <FormLabel>Full Name</FormLabel>
              <InputGroup>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </InputGroup>
              <FormErrorMessage>{formErrors.name}</FormErrorMessage>
            </FormControl>
            
            <FormControl isInvalid={!!formErrors.email}>
              <FormLabel>Email Address</FormLabel>
              <InputGroup>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                />
              </InputGroup>
              <FormErrorMessage>{formErrors.email}</FormErrorMessage>
            </FormControl>
            
            <FormControl isInvalid={!!formErrors.password}>
              <FormLabel>Password</FormLabel>
              <InputGroup>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                />
                <InputRightElement width="3rem">
                  <Button
                    h="1.5rem"
                    size="sm"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <ViewOffIcon /> : <ViewIcon />}
                  </Button>
                </InputRightElement>
              </InputGroup>
              <FormErrorMessage>{formErrors.password}</FormErrorMessage>
            </FormControl>
            
            <FormControl>
              <FormLabel>I am a</FormLabel>
              <Select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                <option value={UserRole.CANDIDATE}>Job Seeker</option>
                <option value={UserRole.RECRUITER}>Employer/Recruiter</option>
              </Select>
            </FormControl>
            
            {/* Company selection for recruiters */}
            {role === UserRole.RECRUITER && (
              <>
                <Divider my={2} />
                
                <Text fontWeight="medium">Company Information</Text>
                
                {/* Option to select existing or create new company */}
                <FormControl>
                  <Select
                    value={isNewCompany ? "new" : "existing"}
                    onChange={(e) => setIsNewCompany(e.target.value === "new")}
                  >
                    <option value="existing">Select from verified companies</option>
                    <option value="new">Register a new company</option>
                  </Select>
                  <FormHelperText>
                    {isNewCompany 
                      ? "New companies require admin approval before posting jobs" 
                      : "Select your company from the list of verified partners"}
                  </FormHelperText>
                </FormControl>
                
                {/* Existing company selection */}
                {!isNewCompany && (
                  <FormControl isInvalid={!!formErrors.companyId}>
                    <FormLabel>Select Your Company</FormLabel>
                    <Select
                      placeholder="Select company"
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                    >
                      {companies.map((company: { id: string; name: string }) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </Select>
                    {companies.length === 0 && (
                      <FormHelperText>
                        No verified companies available. Please register a new company.
                      </FormHelperText>
                    )}
                    <FormErrorMessage>{formErrors.companyId}</FormErrorMessage>
                  </FormControl>
                )}
                
                {/* New company form */}
                {isNewCompany && (
                  <>
                    <FormControl isInvalid={!!formErrors.newCompanyName}>
                      <FormLabel>Company Name</FormLabel>
                      <Input
                        value={newCompanyName}
                        onChange={(e) => setNewCompanyName(e.target.value)}
                        placeholder="Enter company name"
                      />
                      <FormErrorMessage>{formErrors.newCompanyName}</FormErrorMessage>
                    </FormControl>
                    
                    <FormControl isInvalid={!!formErrors.newCompanyIndustry}>
                      <FormLabel>Industry</FormLabel>
                      <Select
                        placeholder="Select industry"
                        value={newCompanyIndustry}
                        onChange={(e) => setNewCompanyIndustry(e.target.value)}
                      >
                        <option value="Technology">Technology</option>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Finance">Finance</option>
                        <option value="Education">Education</option>
                        <option value="Manufacturing">Manufacturing</option>
                        <option value="Retail">Retail</option>
                        <option value="Services">Services</option>
                        <option value="Other">Other</option>
                      </Select>
                      <FormErrorMessage>{formErrors.newCompanyIndustry}</FormErrorMessage>
                    </FormControl>
                    
                    <Alert status="info" borderRadius="md">
                      <AlertIcon />
                      <Text fontSize="sm">
                        Your company will need to be verified by an admin before you can post jobs.
                      </Text>
                    </Alert>
                  </>
                )}
              </>
            )}
            
            <Button
              type="submit"
              colorScheme="blue"
              width="full"
              isLoading={isLoading}
              loadingText="Creating account..."
              mt={4}
            >
              Sign Up
            </Button>
          </VStack>
        </form>
        
        <HStack w="full" justify="center" pt={4}>
          <Text>Already have an account?</Text>
          <Button
            as={NextLink}
            href="/login"
            variant="link"
            color="blue.500"
          >
            Log in
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
} 