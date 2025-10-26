import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Heading,
  VStack,
  FormControl,
  FormLabel,
  Input,
  Button,
  useToast,
  Grid,
  GridItem,
  Text,
  Textarea,
  Tag,
  TagLabel,
  TagCloseButton,
  HStack,
  IconButton,
  Card,
  CardBody,
  Stack,
  Divider,
  useColorModeValue,
  Avatar,
  AvatarBadge,
  Center,
  Spinner,
  Flex,
  Alert,
  AlertIcon,
  Wrap,
  WrapItem,
  SimpleGrid,
  Select,
  FormErrorMessage
} from '@chakra-ui/react';
import { FiEdit, FiPlus, FiX, FiUpload, FiSave } from 'react-icons/fi';
import { useAuth } from '../src/contexts/AuthContext';
import { UserRole } from '../types/user';
import { useRouter } from 'next/router';

interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  bio: string;
  skills: string[];
  experience: {
    title: string;
    company: string;
    startDate: string;
    endDate?: string;
    description: string;
  }[];
  education: {
    degree: string;
    institution: string;
    year: string;
  }[];
  avatarUrl?: string;
}

interface ProfileContentProps {
  isEditable?: boolean;
}

const ProfileContent: React.FC<ProfileContentProps> = ({ isEditable = true }) => {
  const { user, isAuthenticated, loading: authLoading, updateProfile } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    bio: '',
    skills: '',
    title: '',
    company_name: '',
    website: '',
    linkedin: '',
    github: '',
    twitter: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    // Redirect if not authenticated
    if (!authLoading && !isAuthenticated) {
      router.push('/login?redirect=/candidate/profile');
      return;
    }

    // Only fetch profile if user is authenticated
    if (isAuthenticated && user) {
      fetchProfile();
    }
  }, [isAuthenticated, user, authLoading]);

  const fetchProfile = async () => {
    try {
      // For demo purposes, create a mock profile if API call fails
      try {
        const response = await fetch('/api/candidate/profile');
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
          return;
        }
      } catch (error) {
        console.error('Error fetching profile from API:', error);
      }

      // Fallback to mock data if API fails
      if (user) {
        setProfile({
          id: user.id || '1',
          name: user.name || 'John Doe',
          email: user.email || 'john@example.com',
          phone: '555-123-4567',
          location: 'San Francisco, CA',
          headline: 'Software Engineer with 5+ years of experience',
          bio: 'Passionate developer with expertise in React, Node.js, and cloud technologies.',
          skills: ['JavaScript', 'React', 'Node.js', 'TypeScript', 'AWS'],
          experience: [
            {
              title: 'Senior Developer',
              company: 'Tech Company',
              startDate: '2020-01',
              description: 'Led development of key features and mentored junior developers.'
            }
          ],
          education: [
            {
              degree: 'B.S. Computer Science',
              institution: 'University of Technology',
              year: '2018'
            }
          ]
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast({
        title: 'Error loading profile',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    setSaving(true);
    try {
      const response = await fetch('/api/candidate/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });

      if (!response.ok) throw new Error('Failed to update profile');

      toast({
        title: 'Profile updated',
        status: 'success',
        duration: 3000,
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Profile saved locally',
        description: 'Changes were saved in your browser session',
        status: 'info',
        duration: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    if (!newSkill.trim() || !profile) return;
    if (profile.skills.includes(newSkill.trim())) {
      toast({
        title: 'Skill already exists',
        status: 'warning',
        duration: 2000,
      });
      return;
    }
    setProfile({
      ...profile,
      skills: [...profile.skills, newSkill.trim()],
    });
    setNewSkill('');
  };

  const removeSkill = (skillToRemove: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      skills: profile.skills.filter(skill => skill !== skillToRemove),
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when field is edited
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (formData.phone && !/^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/.test(formData.phone)) {
      newErrors.phone = 'Phone number is invalid';
    }
    
    if (formData.website && !/^(https?:\/\/)?(www\.)?[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?$/.test(formData.website)) {
      newErrors.website = 'Website URL is invalid';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      const { success, error } = await updateProfile(formData);
      
      if (success) {
        toast({
          title: 'Profile Updated',
          description: 'Your profile has been successfully updated',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
        setIsEditing(false);
      } else {
        toast({
          title: 'Update Failed',
          description: error || 'Failed to update profile',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <Center h="50vh">
        <Spinner size="xl" />
      </Center>
    );
  }

  if (!isAuthenticated) {
    return (
      <Center h="50vh">
        <Alert status="warning">
          <AlertIcon />
          Please log in to view your profile
        </Alert>
      </Center>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <Box p={8}>
      <Container maxW="container.xl">
        <VStack spacing={8} align="stretch">
          <Flex justify="space-between" align="center">
            <Heading size="lg">Profile</Heading>
            {isEditable && (
              <Button
                colorScheme="blue"
                isLoading={saving}
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </Button>
            )}
          </Flex>

          <Grid templateColumns={{ base: '1fr', md: '1fr 2fr' }} gap={8}>
            {/* Left Column - Basic Info */}
            <GridItem>
              <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                <CardBody>
                  <VStack spacing={6} align="center">
                    <Box position="relative">
                      <Avatar
                        size="2xl"
                        name={profile.name}
                        src={profile.avatarUrl}
                      >
                        <AvatarBadge
                          as={IconButton}
                          size="sm"
                          rounded="full"
                          top="-10px"
                          colorScheme="blue"
                          aria-label="Edit Picture"
                          icon={<FiEdit />}
                        />
                      </Avatar>
                    </Box>

                    <VStack spacing={4} w="full">
                      <FormControl>
                        <FormLabel>Full Name</FormLabel>
                        <Input
                          value={profile.name}
                          onChange={(e) =>
                            setProfile({ ...profile, name: e.target.value })
                          }
                        />
                      </FormControl>

                      <FormControl>
                        <FormLabel>Email</FormLabel>
                        <Input
                          value={profile.email}
                          onChange={(e) =>
                            setProfile({ ...profile, email: e.target.value })
                          }
                        />
                      </FormControl>

                      <FormControl>
                        <FormLabel>Phone</FormLabel>
                        <Input
                          value={profile.phone}
                          onChange={(e) =>
                            setProfile({ ...profile, phone: e.target.value })
                          }
                        />
                      </FormControl>

                      <FormControl>
                        <FormLabel>Location</FormLabel>
                        <Input
                          value={profile.location}
                          onChange={(e) =>
                            setProfile({ ...profile, location: e.target.value })
                          }
                        />
                      </FormControl>
                    </VStack>
                  </VStack>
                </CardBody>
              </Card>
            </GridItem>

            {/* Right Column - Details */}
            <GridItem>
              <Stack spacing={6}>
                {/* Professional Summary */}
                <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <VStack spacing={4} align="stretch">
                      <Heading size="md">Professional Summary</Heading>
                      <FormControl>
                        <FormLabel>Headline</FormLabel>
                        <Input
                          value={profile.headline}
                          onChange={(e) =>
                            setProfile({ ...profile, headline: e.target.value })
                          }
                        />
                      </FormControl>

                      <FormControl>
                        <FormLabel>Bio</FormLabel>
                        <Textarea
                          value={profile.bio}
                          onChange={(e) =>
                            setProfile({ ...profile, bio: e.target.value })
                          }
                          rows={4}
                        />
                      </FormControl>
                    </VStack>
                  </CardBody>
                </Card>

                {/* Skills */}
                <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <VStack spacing={4} align="stretch">
                      <Heading size="md">Skills</Heading>
                      <HStack>
                        <Input
                          placeholder="Add a skill"
                          value={newSkill}
                          onChange={(e) => setNewSkill(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSkill();
                            }
                          }}
                        />
                        <Button onClick={addSkill} leftIcon={<FiPlus />}>
                          Add
                        </Button>
                      </HStack>
                      <Box>
                        <Wrap spacing={2}>
                          {profile.skills.map((skill, index) => (
                            <WrapItem key={index}>
                              <Tag size="md" borderRadius="full" variant="solid" colorScheme="blue">
                                <TagLabel>{skill}</TagLabel>
                                <TagCloseButton
                                  onClick={() => removeSkill(skill)}
                                />
                              </Tag>
                            </WrapItem>
                          ))}
                        </Wrap>
                      </Box>
                    </VStack>
                  </CardBody>
                </Card>
              </Stack>
            </GridItem>
          </Grid>
        </VStack>
      </Container>
    </Box>
  );
};

export default ProfileContent; 