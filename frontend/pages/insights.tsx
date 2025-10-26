import React, { useState } from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Card,
  CardBody,
  Stack,
  Flex,
  Icon,
  Select,
  useColorModeValue,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
} from '@chakra-ui/react';
import { useAuth } from '../src/contexts/AuthContext';
import { FiBarChart2, FiTrendingUp, FiUsers, FiBriefcase, FiCalendar } from 'react-icons/fi';
import { UserRole } from '../types/user';
import RoleGuard from '../src/components/RoleGuard';

// Mock data for charts (in a real app, this would come from an API)
const mockTimeToHire = [
  { month: 'Jan', days: 32 },
  { month: 'Feb', days: 28 },
  { month: 'Mar', days: 24 },
  { month: 'Apr', days: 22 },
  { month: 'May', days: 26 },
  { month: 'Jun', days: 20 },
];

const mockApplicationSources = [
  { source: 'LinkedIn', count: 45 },
  { source: 'Indeed', count: 30 },
  { source: 'Company Website', count: 15 },
  { source: 'Referrals', count: 10 },
];

const mockTopSkills = [
  { skill: 'JavaScript', count: 120 },
  { skill: 'React', count: 95 },
  { skill: 'TypeScript', count: 85 },
  { skill: 'Node.js', count: 75 },
  { skill: 'Python', count: 60 },
];

const InsightsPage = () => {
  const { user } = useAuth();
  const [timeRange, setTimeRange] = useState('last30days');
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  // Stats for the page
  const stats = {
    totalApplications: 247,
    applicationGrowth: 12.5,
    averageTimeToHire: 24,
    timeToHireChange: -8.3,
    offerAcceptanceRate: 78,
    offerAcceptanceChange: 5.2,
    activeJobs: 8,
  };

  return (
    <RoleGuard allowedRoles={[UserRole.RECRUITER, UserRole.ADMIN]}>
      <Container maxW="container.xl" py={8}>
        <Flex justifyContent="space-between" alignItems="center" mb={8}>
          <Box>
            <Heading size="lg">Recruitment Insights</Heading>
            <Text color="gray.500">Analytics and metrics to optimize your hiring process</Text>
          </Box>
          <Select 
            width="200px" 
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <option value="last7days">Last 7 Days</option>
            <option value="last30days">Last 30 Days</option>
            <option value="last90days">Last 90 Days</option>
            <option value="lastYear">Last Year</option>
          </Select>
        </Flex>

        {/* Key Stats */}
        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6} mb={8}>
          <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
            <CardBody>
              <Flex justifyContent="space-between">
                <Box>
                  <StatLabel>Total Applications</StatLabel>
                  <StatNumber>{stats.totalApplications}</StatNumber>
                  <StatHelpText>
                    <StatArrow type="increase" />
                    {stats.applicationGrowth}%
                  </StatHelpText>
                </Box>
                <Icon as={FiUsers} boxSize={10} color="blue.500" opacity={0.8} />
              </Flex>
            </CardBody>
          </Card>

          <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
            <CardBody>
              <Flex justifyContent="space-between">
                <Box>
                  <StatLabel>Time to Hire (Days)</StatLabel>
                  <StatNumber>{stats.averageTimeToHire}</StatNumber>
                  <StatHelpText>
                    <StatArrow type="decrease" />
                    {Math.abs(stats.timeToHireChange)}%
                  </StatHelpText>
                </Box>
                <Icon as={FiCalendar} boxSize={10} color="green.500" opacity={0.8} />
              </Flex>
            </CardBody>
          </Card>

          <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
            <CardBody>
              <Flex justifyContent="space-between">
                <Box>
                  <StatLabel>Offer Acceptance Rate</StatLabel>
                  <StatNumber>{stats.offerAcceptanceRate}%</StatNumber>
                  <StatHelpText>
                    <StatArrow type="increase" />
                    {stats.offerAcceptanceChange}%
                  </StatHelpText>
                </Box>
                <Icon as={FiTrendingUp} boxSize={10} color="purple.500" opacity={0.8} />
              </Flex>
            </CardBody>
          </Card>

          <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
            <CardBody>
              <Flex justifyContent="space-between">
                <Box>
                  <StatLabel>Active Jobs</StatLabel>
                  <StatNumber>{stats.activeJobs}</StatNumber>
                  <StatHelpText>
                    Across all departments
                  </StatHelpText>
                </Box>
                <Icon as={FiBriefcase} boxSize={10} color="orange.500" opacity={0.8} />
              </Flex>
            </CardBody>
          </Card>
        </SimpleGrid>

        {/* Tabs for different insights */}
        <Tabs colorScheme="blue" isLazy>
          <TabList>
            <Tab>Performance</Tab>
            <Tab>Sources</Tab>
            <Tab>Skills</Tab>
            <Tab>Demographics</Tab>
          </TabList>

          <TabPanels>
            {/* Performance Tab */}
            <TabPanel>
              <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Time to Hire Trend</Heading>
                    <Box height="300px" position="relative">
                      {/* This would be a chart in a real app */}
                      <Box 
                        position="absolute" 
                        bottom="0" 
                        left="0" 
                        right="0" 
                        height="200px" 
                        display="flex" 
                        alignItems="flex-end"
                      >
                        {mockTimeToHire.map((item, index) => (
                          <Flex 
                            key={item.month} 
                            direction="column" 
                            alignItems="center" 
                            flex="1" 
                            height="100%"
                          >
                            <Box 
                              height={`${(item.days / 35) * 100}%`} 
                              width="70%" 
                              bg="blue.500" 
                              borderRadius="md"
                              position="relative"
                            >
                              <Text 
                                position="absolute" 
                                top="-25px" 
                                left="50%" 
                                transform="translateX(-50%)" 
                                fontSize="sm"
                              >
                                {item.days}d
                              </Text>
                            </Box>
                            <Text mt={2} fontSize="sm">{item.month}</Text>
                          </Flex>
                        ))}
                      </Box>
                    </Box>
                  </CardBody>
                </Card>

                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Hiring Funnel</Heading>
                    <Stack spacing={4}>
                      <Box>
                        <Flex justify="space-between" mb={1}>
                          <Text fontSize="sm">Applications (247)</Text>
                          <Text fontSize="sm" fontWeight="bold">100%</Text>
                        </Flex>
                        <Box bg="blue.500" h="8px" w="100%" borderRadius="full" />
                      </Box>
                      
                      <Box>
                        <Flex justify="space-between" mb={1}>
                          <Text fontSize="sm">Screened (185)</Text>
                          <Text fontSize="sm" fontWeight="bold">75%</Text>
                        </Flex>
                        <Box bg="blue.400" h="8px" w="75%" borderRadius="full" />
                      </Box>
                      
                      <Box>
                        <Flex justify="space-between" mb={1}>
                          <Text fontSize="sm">Interviewed (92)</Text>
                          <Text fontSize="sm" fontWeight="bold">37%</Text>
                        </Flex>
                        <Box bg="blue.300" h="8px" w="37%" borderRadius="full" />
                      </Box>
                      
                      <Box>
                        <Flex justify="space-between" mb={1}>
                          <Text fontSize="sm">Offers (28)</Text>
                          <Text fontSize="sm" fontWeight="bold">11%</Text>
                        </Flex>
                        <Box bg="blue.200" h="8px" w="11%" borderRadius="full" />
                      </Box>
                      
                      <Box>
                        <Flex justify="space-between" mb={1}>
                          <Text fontSize="sm">Hired (22)</Text>
                          <Text fontSize="sm" fontWeight="bold">9%</Text>
                        </Flex>
                        <Box bg="green.500" h="8px" w="9%" borderRadius="full" />
                      </Box>
                    </Stack>
                  </CardBody>
                </Card>
              </SimpleGrid>
            </TabPanel>

            {/* Sources Tab */}
            <TabPanel>
              <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Application Sources</Heading>
                    <Box height="300px" position="relative">
                      {/* This would be a chart in a real app */}
                      <Box 
                        position="absolute" 
                        bottom="0" 
                        left="0" 
                        right="0" 
                        height="200px" 
                        display="flex" 
                        alignItems="flex-end"
                      >
                        {mockApplicationSources.map((item, index) => (
                          <Flex 
                            key={item.source} 
                            direction="column" 
                            alignItems="center" 
                            flex="1" 
                            height="100%"
                          >
                            <Box 
                              height={`${(item.count / 50) * 100}%`} 
                              width="70%" 
                              bg={`purple.${600 - index * 100}`} 
                              borderRadius="md"
                              position="relative"
                            >
                              <Text 
                                position="absolute" 
                                top="-25px" 
                                left="50%" 
                                transform="translateX(-50%)" 
                                fontSize="sm"
                              >
                                {item.count}
                              </Text>
                            </Box>
                            <Text mt={2} fontSize="sm" textAlign="center">{item.source}</Text>
                          </Flex>
                        ))}
                      </Box>
                    </Box>
                  </CardBody>
                </Card>

                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Source Quality</Heading>
                    <Table variant="simple" size="sm">
                      <Thead>
                        <Tr>
                          <Th>Source</Th>
                          <Th isNumeric>Applications</Th>
                          <Th isNumeric>Interviews</Th>
                          <Th isNumeric>Hires</Th>
                          <Th isNumeric>Conversion</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        <Tr>
                          <Td>LinkedIn</Td>
                          <Td isNumeric>45</Td>
                          <Td isNumeric>18</Td>
                          <Td isNumeric>8</Td>
                          <Td isNumeric>17.8%</Td>
                        </Tr>
                        <Tr>
                          <Td>Indeed</Td>
                          <Td isNumeric>30</Td>
                          <Td isNumeric>12</Td>
                          <Td isNumeric>4</Td>
                          <Td isNumeric>13.3%</Td>
                        </Tr>
                        <Tr>
                          <Td>Company Website</Td>
                          <Td isNumeric>15</Td>
                          <Td isNumeric>8</Td>
                          <Td isNumeric>3</Td>
                          <Td isNumeric>20.0%</Td>
                        </Tr>
                        <Tr>
                          <Td>Referrals</Td>
                          <Td isNumeric>10</Td>
                          <Td isNumeric>7</Td>
                          <Td isNumeric>5</Td>
                          <Td isNumeric>50.0%</Td>
                        </Tr>
                      </Tbody>
                    </Table>
                  </CardBody>
                </Card>
              </SimpleGrid>
            </TabPanel>

            {/* Skills Tab */}
            <TabPanel>
              <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Top Skills in Demand</Heading>
                    <Box height="300px" position="relative">
                      {/* This would be a chart in a real app */}
                      <Box 
                        position="absolute" 
                        bottom="0" 
                        left="0" 
                        right="0" 
                        height="200px" 
                        display="flex" 
                        alignItems="flex-end"
                      >
                        {mockTopSkills.map((item, index) => (
                          <Flex 
                            key={item.skill} 
                            direction="column" 
                            alignItems="center" 
                            flex="1" 
                            height="100%"
                          >
                            <Box 
                              height={`${(item.count / 130) * 100}%`} 
                              width="70%" 
                              bg={`teal.${500 - index * 100}`} 
                              borderRadius="md"
                              position="relative"
                            >
                              <Text 
                                position="absolute" 
                                top="-25px" 
                                left="50%" 
                                transform="translateX(-50%)" 
                                fontSize="sm"
                              >
                                {item.count}
                              </Text>
                            </Box>
                            <Text mt={2} fontSize="sm">{item.skill}</Text>
                          </Flex>
                        ))}
                      </Box>
                    </Box>
                  </CardBody>
                </Card>

                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Skills Gap Analysis</Heading>
                    <Table variant="simple" size="sm">
                      <Thead>
                        <Tr>
                          <Th>Skill</Th>
                          <Th isNumeric>Required</Th>
                          <Th isNumeric>Available</Th>
                          <Th isNumeric>Gap</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        <Tr>
                          <Td>React Native</Td>
                          <Td isNumeric>15</Td>
                          <Td isNumeric>6</Td>
                          <Td isNumeric color="red.500">-9</Td>
                        </Tr>
                        <Tr>
                          <Td>DevOps</Td>
                          <Td isNumeric>12</Td>
                          <Td isNumeric>5</Td>
                          <Td isNumeric color="red.500">-7</Td>
                        </Tr>
                        <Tr>
                          <Td>Data Science</Td>
                          <Td isNumeric>8</Td>
                          <Td isNumeric>3</Td>
                          <Td isNumeric color="red.500">-5</Td>
                        </Tr>
                        <Tr>
                          <Td>JavaScript</Td>
                          <Td isNumeric>20</Td>
                          <Td isNumeric>28</Td>
                          <Td isNumeric color="green.500">+8</Td>
                        </Tr>
                      </Tbody>
                    </Table>
                    <Button mt={4} colorScheme="blue" size="sm">Generate Full Report</Button>
                  </CardBody>
                </Card>
              </SimpleGrid>
            </TabPanel>

            {/* Demographics Tab */}
            <TabPanel>
              <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Gender Distribution</Heading>
                    <Flex height="200px" alignItems="center" justifyContent="center">
                      {/* This would be a pie chart in a real app */}
                      <Flex 
                        width="200px" 
                        height="200px" 
                        borderRadius="full" 
                        position="relative" 
                        overflow="hidden"
                      >
                        <Box bg="blue.400" width="55%" height="100%" />
                        <Box bg="pink.400" width="45%" height="100%" ml="auto" />
                        <Flex 
                          position="absolute" 
                          top="0" 
                          left="0" 
                          width="100%" 
                          height="100%" 
                          alignItems="center" 
                          justifyContent="center"
                          direction="column"
                        >
                          <Text fontSize="sm" fontWeight="bold">Applicants</Text>
                          <Text fontSize="xs">247 total</Text>
                        </Flex>
                      </Flex>
                      <Stack ml={8} spacing={2}>
                        <Flex alignItems="center">
                          <Box width="12px" height="12px" bg="blue.400" mr={2} borderRadius="sm" />
                          <Text fontSize="sm">Male (55%)</Text>
                        </Flex>
                        <Flex alignItems="center">
                          <Box width="12px" height="12px" bg="pink.400" mr={2} borderRadius="sm" />
                          <Text fontSize="sm">Female (45%)</Text>
                        </Flex>
                      </Stack>
                    </Flex>
                  </CardBody>
                </Card>

                <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                  <CardBody>
                    <Heading size="md" mb={4}>Experience Level</Heading>
                    <Flex height="200px" alignItems="center" justifyContent="center">
                      {/* This would be a pie chart in a real app */}
                      <Flex 
                        width="200px" 
                        height="200px" 
                        borderRadius="full" 
                        position="relative" 
                        overflow="hidden"
                      >
                        <Box bg="green.300" width="25%" height="100%" />
                        <Box bg="green.500" width="40%" height="100%" />
                        <Box bg="green.700" width="35%" height="100%" />
                        <Flex 
                          position="absolute" 
                          top="0" 
                          left="0" 
                          width="100%" 
                          height="100%" 
                          alignItems="center" 
                          justifyContent="center"
                          direction="column"
                        >
                          <Text fontSize="sm" fontWeight="bold">Experience</Text>
                          <Text fontSize="xs">247 total</Text>
                        </Flex>
                      </Flex>
                      <Stack ml={8} spacing={2}>
                        <Flex alignItems="center">
                          <Box width="12px" height="12px" bg="green.300" mr={2} borderRadius="sm" />
                          <Text fontSize="sm">Junior (25%)</Text>
                        </Flex>
                        <Flex alignItems="center">
                          <Box width="12px" height="12px" bg="green.500" mr={2} borderRadius="sm" />
                          <Text fontSize="sm">Mid-level (40%)</Text>
                        </Flex>
                        <Flex alignItems="center">
                          <Box width="12px" height="12px" bg="green.700" mr={2} borderRadius="sm" />
                          <Text fontSize="sm">Senior (35%)</Text>
                        </Flex>
                      </Stack>
                    </Flex>
                  </CardBody>
                </Card>
              </SimpleGrid>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </Container>
    </RoleGuard>
  );
};

export default InsightsPage; 