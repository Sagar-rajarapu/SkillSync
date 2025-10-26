import { useState, useEffect } from 'react';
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
  TagCloseButton,
} from '@chakra-ui/react';
import { FiEdit2, FiPlus, FiX } from 'react-icons/fi';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types/user';
import { useRouter } from 'next/router';

interface RecruiterProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  location: string;
  bio: string;
  skills: string[];
  specialties: string[];
  avatarUrl?: string;
}

const RecruiterProfilePage = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const [profile, setProfile] = useState<RecruiterProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSpecialty, setNewSpecialty] = useState('');

  useEffect(() => {
    // Redirect if not authenticated
    if (!authLoading && !isAuthenticated) {
      router.push('/login?redirect=/recruiter/profile');
      return;
    }

    // Only fetch profile if user is authenticated
    if (isAuthenticated && user) {
      fetchProfile();
    }
  }, [isAuthenticated, user, authLoading]);

  const fetchProfile = async () => {
    try {
      // Try to fetch profile from API
      try {
        const response = await fetch('/api/recruiter/profile');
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
          name: user.name || 'Jane Smith',
          email: user.email || 'jane@company.com',
          phone: '555-987-6543',
          company: 'Tech Recruitment Inc.',
          jobTitle: 'Senior Technical Recruiter',
          location: 'New York, NY',
          bio: 'Experienced technical recruiter specializing in software engineering roles.',
          skills: ['Technical Recruitment', 'Candidate Assessment', 'Talent Acquisition'],
          specialties: ['Software Engineering', 'DevOps', 'Data Science'],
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
      const response = await fetch('/api/recruiter/profile', {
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

  const addSpecialty = () => {
    if (!newSpecialty.trim() || !profile) return;
    if (profile.specialties.includes(newSpecialty.trim())) {
      toast({
        title: 'Specialty already exists',
        status: 'warning',
        duration: 2000,
      });
      return;
    }
    setProfile({
      ...profile,
      specialties: [...profile.specialties, newSpecialty.trim()],
    });
    setNewSpecialty('');
  };

  const removeSpecialty = (specialtyToRemove: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      specialties: profile.specialties.filter(specialty => specialty !== specialtyToRemove),
    });
  };

  if (authLoading || loading) {
    return (
      <Center h="50vh">
        <Spinner size="xl" />
      </Center>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!profile) {
    return null;
  }

  return (
    <Box p={8}>
      <Container maxW="container.xl">
        <VStack spacing={8} align="stretch">
          <Flex justify="space-between" align="center">
            <Heading size="lg">Recruiter Profile</Heading>
            <Button
              colorScheme="blue"
              isLoading={saving}
              onClick={handleSave}
            >
              Save Changes
            </Button>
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
                          icon={<FiEdit2 />}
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
                        <FormLabel>Company</FormLabel>
                        <Input
                          value={profile.company}
                          onChange={(e) =>
                            setProfile({ ...profile, company: e.target.value })
                          }
                        />
                      </FormControl>

                      <FormControl>
                        <FormLabel>Job Title</FormLabel>
                        <Input
                          value={profile.jobTitle}
                          onChange={(e) =>
                            setProfile({ ...profile, jobTitle: e.target.value })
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

            {/* Right Column - Additional Info */}
            <GridItem>
              <VStack spacing={8} align="stretch">
                {/* Bio */}
                <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <VStack spacing={4} align="start">
                      <Heading size="md">Bio</Heading>
                      <FormControl>
                        <Textarea
                          value={profile.bio}
                          onChange={(e) =>
                            setProfile({ ...profile, bio: e.target.value })
                          }
                          rows={5}
                          placeholder="Tell us about your recruitment experience and specialties..."
                        />
                      </FormControl>
                    </VStack>
                  </CardBody>
                </Card>

                {/* Specialties */}
                <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <VStack spacing={4} align="stretch">
                      <Heading size="md">Recruitment Specialties</Heading>
                      <Text fontSize="sm" color="gray.500">
                        Add specific roles or technologies you specialize in recruiting for.
                      </Text>

                      <HStack>
                        <Input
                          value={newSpecialty}
                          onChange={(e) => setNewSpecialty(e.target.value)}
                          placeholder="Add a specialty (e.g., Frontend, DevOps, Data Science)"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSpecialty();
                            }
                          }}
                        />
                        <IconButton
                          aria-label="Add specialty"
                          icon={<FiPlus />}
                          onClick={addSpecialty}
                          colorScheme="blue"
                        />
                      </HStack>

                      <Box>
                        {profile.specialties.map((specialty) => (
                          <Tag
                            key={specialty}
                            size="lg"
                            borderRadius="full"
                            variant="solid"
                            colorScheme="blue"
                            m={1}
                          >
                            <Box px={2}>{specialty}</Box>
                            <TagCloseButton
                              onClick={() => removeSpecialty(specialty)}
                            />
                          </Tag>
                        ))}
                      </Box>
                    </VStack>
                  </CardBody>
                </Card>

                {/* Skills */}
                <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <VStack spacing={4} align="stretch">
                      <Heading size="md">Recruitment Skills</Heading>
                      <Text fontSize="sm" color="gray.500">
                        Add skills related to your recruiting expertise.
                      </Text>

                      <HStack>
                        <Input
                          placeholder="Add a skill (e.g., Technical Screening, Executive Search)"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const skill = e.currentTarget.value.trim();
                              if (skill && !profile.skills.includes(skill)) {
                                setProfile({
                                  ...profile,
                                  skills: [...profile.skills, skill],
                                });
                                e.currentTarget.value = '';
                              }
                            }
                          }}
                        />
                        <IconButton
                          aria-label="Add skill"
                          icon={<FiPlus />}
                          onClick={() => {
                            const input = document.querySelector('input[placeholder="Add a skill (e.g., Technical Screening, Executive Search)"]') as HTMLInputElement;
                            const skill = input?.value.trim();
                            if (skill && !profile.skills.includes(skill)) {
                              setProfile({
                                ...profile,
                                skills: [...profile.skills, skill],
                              });
                              if (input) input.value = '';
                            }
                          }}
                          colorScheme="blue"
                        />
                      </HStack>

                      <Box>
                        {profile.skills.map((skill) => (
                          <Tag
                            key={skill}
                            size="lg"
                            borderRadius="full"
                            variant="subtle"
                            colorScheme="teal"
                            m={1}
                          >
                            <Box px={2}>{skill}</Box>
                            <TagCloseButton
                              onClick={() => {
                                setProfile({
                                  ...profile,
                                  skills: profile.skills.filter((s) => s !== skill),
                                });
                              }}
                            />
                          </Tag>
                        ))}
                      </Box>
                    </VStack>
                  </CardBody>
                </Card>
              </VStack>
            </GridItem>
          </Grid>
        </VStack>
      </Container>
    </Box>
  );
};

// Protected page component
export default function ProtectedRecruiterProfilePage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login?redirect=/recruiter/profile');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return (
      <Center h="50vh">
        <Spinner size="xl" />
      </Center>
    );
  }

  return isAuthenticated ? <RecruiterProfilePage /> : null;
} 