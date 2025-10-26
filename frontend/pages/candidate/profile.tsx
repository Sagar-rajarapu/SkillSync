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
} from '@chakra-ui/react';
import { FiEdit2, FiPlus, FiX } from 'react-icons/fi';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types/user';
import dynamic from 'next/dynamic';

// Client-side only component
const ProfileContent = dynamic(() => import('../../components/ProfileContent'), { 
  ssr: false,
  loading: () => (
    <Center h="50vh">
      <Spinner size="xl" />
    </Center>
  )
});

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

const ProfilePage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await fetch('/api/candidate/profile');
      const data = await response.json();
      setProfile(data);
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
        title: 'Error updating profile',
        status: 'error',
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

  if (loading) {
    return (
      <Center h="50vh">
        <Spinner size="xl" />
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
                        <IconButton
                          aria-label="Add skill"
                          icon={<FiPlus />}
                          onClick={addSkill}
                        />
                      </HStack>
                      <Box>
                        {profile.skills.map((skill) => (
                          <Tag
                            key={skill}
                            size="lg"
                            borderRadius="full"
                            variant="solid"
                            colorScheme="blue"
                            m={1}
                          >
                            <Text>{skill}</Text>
                            <IconButton
                              size="xs"
                              ml={1}
                              icon={<FiX />}
                              aria-label="Remove skill"
                              variant="ghost"
                              onClick={() => removeSkill(skill)}
                            />
                          </Tag>
                        ))}
                      </Box>
                    </VStack>
                  </CardBody>
                </Card>

                {/* Experience */}
                <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <VStack spacing={4} align="stretch">
                      <Flex justify="space-between" align="center">
                        <Heading size="md">Experience</Heading>
                        <IconButton
                          aria-label="Add experience"
                          icon={<FiPlus />}
                          onClick={() =>
                            setProfile({
                              ...profile,
                              experience: [
                                ...profile.experience,
                                {
                                  title: '',
                                  company: '',
                                  startDate: '',
                                  description: '',
                                },
                              ],
                            })
                          }
                        />
                      </Flex>
                      {profile.experience.map((exp, index) => (
                        <Box key={index} p={4} borderWidth="1px" borderRadius="md">
                          <VStack spacing={4}>
                            <FormControl>
                              <FormLabel>Title</FormLabel>
                              <Input
                                value={exp.title}
                                onChange={(e) => {
                                  const newExp = [...profile.experience];
                                  newExp[index] = {
                                    ...exp,
                                    title: e.target.value,
                                  };
                                  setProfile({ ...profile, experience: newExp });
                                }}
                              />
                            </FormControl>
                            <FormControl>
                              <FormLabel>Company</FormLabel>
                              <Input
                                value={exp.company}
                                onChange={(e) => {
                                  const newExp = [...profile.experience];
                                  newExp[index] = {
                                    ...exp,
                                    company: e.target.value,
                                  };
                                  setProfile({ ...profile, experience: newExp });
                                }}
                              />
                            </FormControl>
                            <Grid templateColumns="1fr 1fr" gap={4}>
                              <FormControl>
                                <FormLabel>Start Date</FormLabel>
                                <Input
                                  type="date"
                                  value={exp.startDate}
                                  onChange={(e) => {
                                    const newExp = [...profile.experience];
                                    newExp[index] = {
                                      ...exp,
                                      startDate: e.target.value,
                                    };
                                    setProfile({ ...profile, experience: newExp });
                                  }}
                                />
                              </FormControl>
                              <FormControl>
                                <FormLabel>End Date</FormLabel>
                                <Input
                                  type="date"
                                  value={exp.endDate}
                                  onChange={(e) => {
                                    const newExp = [...profile.experience];
                                    newExp[index] = {
                                      ...exp,
                                      endDate: e.target.value,
                                    };
                                    setProfile({ ...profile, experience: newExp });
                                  }}
                                />
                              </FormControl>
                            </Grid>
                            <FormControl>
                              <FormLabel>Description</FormLabel>
                              <Textarea
                                value={exp.description}
                                onChange={(e) => {
                                  const newExp = [...profile.experience];
                                  newExp[index] = {
                                    ...exp,
                                    description: e.target.value,
                                  };
                                  setProfile({ ...profile, experience: newExp });
                                }}
                              />
                            </FormControl>
                            <Button
                              colorScheme="red"
                              size="sm"
                              onClick={() => {
                                const newExp = profile.experience.filter(
                                  (_, i) => i !== index
                                );
                                setProfile({ ...profile, experience: newExp });
                              }}
                            >
                              Remove
                            </Button>
                          </VStack>
                        </Box>
                      ))}
                    </VStack>
                  </CardBody>
                </Card>

                {/* Education */}
                <Card bg={bgColor} borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <VStack spacing={4} align="stretch">
                      <Flex justify="space-between" align="center">
                        <Heading size="md">Education</Heading>
                        <IconButton
                          aria-label="Add education"
                          icon={<FiPlus />}
                          onClick={() =>
                            setProfile({
                              ...profile,
                              education: [
                                ...profile.education,
                                {
                                  degree: '',
                                  institution: '',
                                  year: '',
                                },
                              ],
                            })
                          }
                        />
                      </Flex>
                      {profile.education.map((edu, index) => (
                        <Box key={index} p={4} borderWidth="1px" borderRadius="md">
                          <VStack spacing={4}>
                            <FormControl>
                              <FormLabel>Degree</FormLabel>
                              <Input
                                value={edu.degree}
                                onChange={(e) => {
                                  const newEdu = [...profile.education];
                                  newEdu[index] = {
                                    ...edu,
                                    degree: e.target.value,
                                  };
                                  setProfile({ ...profile, education: newEdu });
                                }}
                              />
                            </FormControl>
                            <FormControl>
                              <FormLabel>Institution</FormLabel>
                              <Input
                                value={edu.institution}
                                onChange={(e) => {
                                  const newEdu = [...profile.education];
                                  newEdu[index] = {
                                    ...edu,
                                    institution: e.target.value,
                                  };
                                  setProfile({ ...profile, education: newEdu });
                                }}
                              />
                            </FormControl>
                            <FormControl>
                              <FormLabel>Year</FormLabel>
                              <Input
                                type="number"
                                value={edu.year}
                                onChange={(e) => {
                                  const newEdu = [...profile.education];
                                  newEdu[index] = {
                                    ...edu,
                                    year: e.target.value,
                                  };
                                  setProfile({ ...profile, education: newEdu });
                                }}
                              />
                            </FormControl>
                            <Button
                              colorScheme="red"
                              size="sm"
                              onClick={() => {
                                const newEdu = profile.education.filter(
                                  (_, i) => i !== index
                                );
                                setProfile({ ...profile, education: newEdu });
                              }}
                            >
                              Remove
                            </Button>
                          </VStack>
                        </Box>
                      ))}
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

export default function ProtectedProfilePage() {
  return (
    <Box>
      <ProfileContent />
    </Box>
  );
}
