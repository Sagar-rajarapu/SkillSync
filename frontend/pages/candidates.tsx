import { useState, useEffect } from 'react';
import {
  Box,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Button,
  Input,
  Stack,
  Heading,
  useToast,
  Tag,
  HStack,
  Select,
  IconButton,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  InputGroup,
  InputLeftElement
} from '@chakra-ui/react';
import { FiSearch } from '@react-icons/all-files/fi/FiSearch';
import { FiFilter } from '@react-icons/all-files/fi/FiFilter';
import { FiMoreVertical } from '@react-icons/all-files/fi/FiMoreVertical';
import { searchResumes } from '../services/api/search';
import ProtectedRoute from '../src/components/ProtectedRoute';

interface Candidate {
  id: string;
  name: string;
  email: string;
  skills: string[];
  experience: string;
  status: string;
  match_score: number;
}

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const toast = useToast();

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      setIsLoading(true);
      const response = await searchResumes(searchQuery);
      setCandidates(response.results.map(result => ({
        id: result.id,
        name: result.metadata?.name || 'Unknown',
        email: result.metadata?.email || 'No email',
        skills: result.skills || [],
        experience: result.experience?.years || '0',
        status: result.metadata?.status || 'New',
        match_score: result.score || 0
      })));
    } catch (error) {
      toast({
        title: 'Error fetching candidates',
        description: error instanceof Error ? error.message : 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredCandidates = candidates.filter(candidate => 
    statusFilter === 'all' || candidate.status.toLowerCase() === statusFilter
  );

  return (
    <ProtectedRoute>
      <Box p={8}>
        <Stack spacing={8}>
          <Heading size="lg">Candidates</Heading>

          <HStack spacing={4}>
            <InputGroup width="300px">
              <InputLeftElement pointerEvents='none'>
                <FiSearch />
              </InputLeftElement>
              <Input
                placeholder="Search candidates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </InputGroup>
            <InputGroup width="200px">
              <InputLeftElement pointerEvents='none'>
                <FiFilter />
              </InputLeftElement>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="new">New</option>
                <option value="screening">Screening</option>
                <option value="interviewed">Interviewed</option>
                <option value="offered">Offered</option>
                <option value="hired">Hired</option>
                <option value="rejected">Rejected</option>
              </Select>
            </InputGroup>
            <Button
              colorScheme="blue"
              onClick={fetchCandidates}
              isLoading={isLoading}
            >
              Search
            </Button>
          </HStack>

          <Box overflowX="auto">
            <Table variant="simple">
              <Thead>
                <Tr>
                  <Th>Name</Th>
                  <Th>Skills</Th>
                  <Th>Experience</Th>
                  <Th>Status</Th>
                  <Th>Match Score</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {filteredCandidates.map((candidate) => (
                  <Tr key={candidate.id}>
                    <Td>
                      <Box>
                        <Box fontWeight="medium">{candidate.name}</Box>
                        <Box fontSize="sm" color="gray.600">{candidate.email}</Box>
                      </Box>
                    </Td>
                    <Td>
                      <HStack spacing={2}>
                        {candidate.skills.slice(0, 3).map((skill, index) => (
                          <Tag key={index} size="sm">{skill}</Tag>
                        ))}
                        {candidate.skills.length > 3 && (
                          <Tag size="sm">+{candidate.skills.length - 3}</Tag>
                        )}
                      </HStack>
                    </Td>
                    <Td>{candidate.experience} years</Td>
                    <Td>
                      <Tag
                        colorScheme={
                          candidate.status === 'Hired' ? 'green' :
                          candidate.status === 'Rejected' ? 'red' :
                          'blue'
                        }
                      >
                        {candidate.status}
                      </Tag>
                    </Td>
                    <Td>{Math.round(candidate.match_score * 100)}%</Td>
                    <Td>
                      <Menu>
                        <MenuButton
                          as={IconButton}
                          icon={<FiMoreVertical />}
                          variant="ghost"
                          size="sm"
                        />
                        <MenuList>
                          <MenuItem>View Profile</MenuItem>
                          <MenuItem>Schedule Interview</MenuItem>
                          <MenuItem>Send Email</MenuItem>
                          <MenuItem color="red.500">Remove</MenuItem>
                        </MenuList>
                      </Menu>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
        </Stack>
      </Box>
    </ProtectedRoute>
  );
}
