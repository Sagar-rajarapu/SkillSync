import { useState } from 'react';
import {
  Box,
  Button,
  Container,
  Divider,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  GridItem,
  Heading,
  Input,
  Stack,
  Switch,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  useColorModeValue,
  useToast,
  VStack,
  Select,
} from '@chakra-ui/react';
import { useAuth } from '../../context/AuthContext';
import AuthGuard from '../../components/Auth/AuthGuard';

const SettingsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.800');

  const [generalSettings, setGeneralSettings] = useState({
    emailNotifications: true,
    applicationUpdates: true,
    marketingEmails: false,
    darkMode: false,
  });

  const [profileSettings, setProfileSettings] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    location: '',
    company: '',
    position: '',
  });

  const [securitySettings, setSecuritySettings] = useState({
    twoFactorEnabled: false,
    passwordLastChanged: 'Never',
  });

  // Admin-specific settings
  const [adminSettings, setAdminSettings] = useState({
    defaultApplicationStatus: 'pending',
    autoRejectAfterDays: '30',
    requireApprovalForJobs: true,
    maxActiveJobs: '10',
    aiMatchingEnabled: true,
  });

  const [loading, setLoading] = useState(false);

  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      // Save settings based on user role
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          general: generalSettings,
          profile: profileSettings,
          security: securitySettings,
          ...(user?.role === 'admin' && { admin: adminSettings }),
        }),
      });

      toast({
        title: 'Settings saved',
        status: 'success',
        duration: 3000,
      });
    } catch (error) {
      toast({
        title: 'Error saving settings',
        description: 'Please try again later',
        status: 'error',
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box p={8}>
      <Container maxW="container.xl">
        <Stack spacing={8}>
          <Heading size="lg">Settings</Heading>

          <Tabs variant="enclosed">
            <TabList>
              <Tab>General</Tab>
              <Tab>Profile</Tab>
              <Tab>Security</Tab>
              {user?.role === 'admin' && <Tab>System</Tab>}
            </TabList>

            <TabPanels>
              <TabPanel>
                <Box bg={bgColor} p={6} borderRadius="lg" boxShadow="sm">
                  <VStack spacing={6} align="stretch">
                    <Heading size="md" mb={4}>Notifications</Heading>
                    <FormControl display="flex" alignItems="center">
                      <Switch
                        id="email-notifications"
                        isChecked={generalSettings.emailNotifications}
                        onChange={(e) =>
                          setGeneralSettings({
                            ...generalSettings,
                            emailNotifications: e.target.checked,
                          })
                        }
                        mr={3}
                      />
                      <FormLabel htmlFor="email-notifications" mb={0}>
                        Email Notifications
                      </FormLabel>
                    </FormControl>

                    <FormControl display="flex" alignItems="center">
                      <Switch
                        id="application-updates"
                        isChecked={generalSettings.applicationUpdates}
                        onChange={(e) =>
                          setGeneralSettings({
                            ...generalSettings,
                            applicationUpdates: e.target.checked,
                          })
                        }
                        mr={3}
                      />
                      <FormLabel htmlFor="application-updates" mb={0}>
                        Application Status Updates
                      </FormLabel>
                    </FormControl>

                    <FormControl display="flex" alignItems="center">
                      <Switch
                        id="marketing-emails"
                        isChecked={generalSettings.marketingEmails}
                        onChange={(e) =>
                          setGeneralSettings({
                            ...generalSettings,
                            marketingEmails: e.target.checked,
                          })
                        }
                        mr={3}
                      />
                      <FormLabel htmlFor="marketing-emails" mb={0}>
                        Marketing Emails
                      </FormLabel>
                    </FormControl>
                  </VStack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box bg={bgColor} p={6} borderRadius="lg" boxShadow="sm">
                  <VStack spacing={6} align="stretch">
                    <Grid templateColumns="repeat(2, 1fr)" gap={6}>
                      <GridItem>
                        <FormControl>
                          <FormLabel>Full Name</FormLabel>
                          <Input
                            value={profileSettings.name}
                            onChange={(e) =>
                              setProfileSettings({
                                ...profileSettings,
                                name: e.target.value,
                              })
                            }
                          />
                        </FormControl>
                      </GridItem>

                      <GridItem>
                        <FormControl>
                          <FormLabel>Email</FormLabel>
                          <Input
                            value={profileSettings.email}
                            onChange={(e) =>
                              setProfileSettings({
                                ...profileSettings,
                                email: e.target.value,
                              })
                            }
                          />
                        </FormControl>
                      </GridItem>

                      <GridItem>
                        <FormControl>
                          <FormLabel>Phone</FormLabel>
                          <Input
                            value={profileSettings.phone}
                            onChange={(e) =>
                              setProfileSettings({
                                ...profileSettings,
                                phone: e.target.value,
                              })
                            }
                          />
                        </FormControl>
                      </GridItem>

                      <GridItem>
                        <FormControl>
                          <FormLabel>Location</FormLabel>
                          <Input
                            value={profileSettings.location}
                            onChange={(e) =>
                              setProfileSettings({
                                ...profileSettings,
                                location: e.target.value,
                              })
                            }
                          />
                        </FormControl>
                      </GridItem>

                      {user?.role !== 'candidate' && (
                        <>
                          <GridItem>
                            <FormControl>
                              <FormLabel>Company</FormLabel>
                              <Input
                                value={profileSettings.company}
                                onChange={(e) =>
                                  setProfileSettings({
                                    ...profileSettings,
                                    company: e.target.value,
                                  })
                                }
                              />
                            </FormControl>
                          </GridItem>

                          <GridItem>
                            <FormControl>
                              <FormLabel>Position</FormLabel>
                              <Input
                                value={profileSettings.position}
                                onChange={(e) =>
                                  setProfileSettings({
                                    ...profileSettings,
                                    position: e.target.value,
                                  })
                                }
                              />
                            </FormControl>
                          </GridItem>
                        </>
                      )}
                    </Grid>
                  </VStack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box bg={bgColor} p={6} borderRadius="lg" boxShadow="sm">
                  <VStack spacing={6} align="stretch">
                    <FormControl display="flex" alignItems="center">
                      <Switch
                        id="two-factor"
                        isChecked={securitySettings.twoFactorEnabled}
                        onChange={(e) =>
                          setSecuritySettings({
                            ...securitySettings,
                            twoFactorEnabled: e.target.checked,
                          })
                        }
                        mr={3}
                      />
                      <FormLabel htmlFor="two-factor" mb={0}>
                        Two-Factor Authentication
                      </FormLabel>
                    </FormControl>

                    <Box>
                      <Text fontWeight="medium">Password</Text>
                      <Text color="gray.500" fontSize="sm">
                        Last changed: {securitySettings.passwordLastChanged}
                      </Text>
                      <Button size="sm" mt={2} variant="outline">
                        Change Password
                      </Button>
                    </Box>

                    <Box>
                      <Text fontWeight="medium">Sessions</Text>
                      <Button size="sm" mt={2} colorScheme="red" variant="outline">
                        Log Out All Devices
                      </Button>
                    </Box>
                  </VStack>
                </Box>
              </TabPanel>

              {user?.role === 'admin' && (
                <TabPanel>
                  <Box bg={bgColor} p={6} borderRadius="lg" boxShadow="sm">
                    <VStack spacing={6} align="stretch">
                      <FormControl>
                        <FormLabel>Default Application Status</FormLabel>
                        <Select
                          value={adminSettings.defaultApplicationStatus}
                          onChange={(e) =>
                            setAdminSettings({
                              ...adminSettings,
                              defaultApplicationStatus: e.target.value,
                            })
                          }
                        >
                          <option value="pending">Pending</option>
                          <option value="review">Under Review</option>
                          <option value="shortlisted">Shortlisted</option>
                        </Select>
                      </FormControl>

                      <FormControl>
                        <FormLabel>Auto-reject Applications After (days)</FormLabel>
                        <Input
                          type="number"
                          value={adminSettings.autoRejectAfterDays}
                          onChange={(e) =>
                            setAdminSettings({
                              ...adminSettings,
                              autoRejectAfterDays: e.target.value,
                            })
                          }
                        />
                      </FormControl>

                      <FormControl display="flex" alignItems="center">
                        <Switch
                          id="require-approval"
                          isChecked={adminSettings.requireApprovalForJobs}
                          onChange={(e) =>
                            setAdminSettings({
                              ...adminSettings,
                              requireApprovalForJobs: e.target.checked,
                            })
                          }
                          mr={3}
                        />
                        <FormLabel htmlFor="require-approval" mb={0}>
                          Require Admin Approval for Job Postings
                        </FormLabel>
                      </FormControl>

                      <FormControl>
                        <FormLabel>Maximum Active Jobs per Recruiter</FormLabel>
                        <Input
                          type="number"
                          value={adminSettings.maxActiveJobs}
                          onChange={(e) =>
                            setAdminSettings({
                              ...adminSettings,
                              maxActiveJobs: e.target.value,
                            })
                          }
                        />
                      </FormControl>

                      <FormControl display="flex" alignItems="center">
                        <Switch
                          id="ai-matching"
                          isChecked={adminSettings.aiMatchingEnabled}
                          onChange={(e) =>
                            setAdminSettings({
                              ...adminSettings,
                              aiMatchingEnabled: e.target.checked,
                            })
                          }
                          mr={3}
                        />
                        <FormLabel htmlFor="ai-matching" mb={0}>
                          Enable AI Matching Features
                        </FormLabel>
                      </FormControl>
                    </VStack>
                  </Box>
                </TabPanel>
              )}
            </TabPanels>
          </Tabs>

          <Flex justify="flex-end">
            <Button
              colorScheme="blue"
              isLoading={loading}
              onClick={handleSaveSettings}
            >
              Save Changes
            </Button>
          </Flex>
        </Stack>
      </Container>
    </Box>
  );
};

// Wrap the component with AuthGuard
export default function ProtectedSettingsPage() {
  return (
    <AuthGuard>
      <SettingsPage />
    </AuthGuard>
  );
}
