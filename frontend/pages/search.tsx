import { useState } from 'react';
import {
  Box,
  Heading,
  Input,
  VStack,
  HStack,
  Button,
  Select,
  Text,
  SimpleGrid,
  Card,
  CardBody,
  Badge,
  Spinner,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  useToast
} from '@chakra-ui/react';
import { searchJobs, searchResumes, getRelatedSkills } from '../services/api/search';
import { SearchResponse } from '../services/api/types';

export default function Search() {
  const [searchType, setSearchType] = useState<'resumes' | 'jobs'>('resumes');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const toast = useToast();

  const handleSearch = async () => {
    if (!query.trim()) return;

    try {
      setIsLoading(true);
      const searchFunction = searchType === 'resumes' ? searchResumes : searchJobs;
      const response = await searchFunction(query, filters, page);
      setResults(response);

      if (response.results.length === 0) {
        toast({
          title: 'No results found',
          status: 'info',
          duration: 3000,
          isClosable: true,
        });
      }
    } catch (error) {
      toast({
        title: 'Search failed',
        description: error instanceof Error ? error.message : 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const renderFilters = () => (
    <HStack spacing={4}>
      <Select
        placeholder="Experience Level"
        onChange={(e) => handleFilterChange('experience_level', e.target.value)}
      >
        <option value="entry">Entry Level</option>
        <option value="mid">Mid Level</option>
        <option value="senior">Senior Level</option>
      </Select>
      
      {searchType === 'jobs' && (
        <Select
          placeholder="Job Type"
          onChange={(e) => handleFilterChange('job_type', e.target.value)}
        >
          <option value="full-time">Full Time</option>
          <option value="part-time">Part Time</option>
          <option value="contract">Contract</option>
        </Select>
      )}

      <Select
        placeholder="Sort By"
        onChange={(e) => handleFilterChange('sort', e.target.value)}
      >
        <option value="relevance">Relevance</option>
        <option value="date">Date</option>
        {searchType === 'resumes' && <option value="match_score">Match Score</option>}
      </Select>
    </HStack>
  );

  const renderResults = () => {
    if (!results) return null;

    return (
      <VStack spacing={4} align="stretch">
        {results.results.map((item) => (
          <Card key={item.id}>
            <CardBody>
              <VStack align="stretch" spacing={2}>
                <HStack justify="space-between">
                  <Heading size="md">{item.title || 'Candidate Resume'}</Heading>
                  {item.score && (
                    <Badge colorScheme={item.score > 0.7 ? 'green' : 'orange'}>
                      Match: {Math.round(item.score * 100)}%
                    </Badge>
                  )}
                </HStack>
                
                {item.skills && (
                  <HStack wrap="wrap" spacing={2}>
                    {item.skills.map((skill, index) => (
                      <Badge key={index} colorScheme="blue">
                        {skill}
                      </Badge>
                    ))}
                  </HStack>
                )}

                {item.description && (
                  <Text noOfLines={3}>{item.description}</Text>
                )}

                {item.experience && (
                  <Text color="gray.600">
                    Experience: {item.experience.years} years
                  </Text>
                )}

                <Text fontSize="sm" color="gray.500">
                  Created: {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </VStack>
            </CardBody>
          </Card>
        ))}

        {results.total > results.per_page && (
          <HStack justify="center" spacing={2}>
            <Button
              isDisabled={page === 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Text>
              Page {page} of {Math.ceil(results.total / results.per_page)}
            </Text>
            <Button
              isDisabled={page * results.per_page >= results.total}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </Button>
          </HStack>
        )}
      </VStack>
    );
  };

  return (
    <Box p={8}>
      <VStack spacing={6} align="stretch">
        <Heading>Search</Heading>

        <Tabs onChange={(index) => setSearchType(index === 0 ? 'resumes' : 'jobs')}>
          <TabList>
            <Tab>Search Resumes</Tab>
            <Tab>Search Jobs</Tab>
          </TabList>

          <TabPanels>
            <TabPanel>
              <VStack spacing={4} align="stretch">
                <HStack>
                  <Input
                    placeholder="Search resumes by skills, experience, or keywords..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <Button
                    colorScheme="blue"
                    onClick={handleSearch}
                    isLoading={isLoading}
                  >
                    Search
                  </Button>
                </HStack>
                {renderFilters()}
              </VStack>
            </TabPanel>

            <TabPanel>
              <VStack spacing={4} align="stretch">
                <HStack>
                  <Input
                    placeholder="Search jobs by title, skills, or keywords..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <Button
                    colorScheme="blue"
                    onClick={handleSearch}
                    isLoading={isLoading}
                  >
                    Search
                  </Button>
                </HStack>
                {renderFilters()}
              </VStack>
            </TabPanel>
          </TabPanels>
        </Tabs>

        {isLoading ? (
          <Box textAlign="center">
            <Spinner />
          </Box>
        ) : (
          renderResults()
        )}
      </VStack>
    </Box>
  );
}
