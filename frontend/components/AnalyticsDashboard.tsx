import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Grid,
  Heading,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Select,
  VStack,
  HStack
} from '@chakra-ui/react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  CartesianGrid
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

interface TrendData {
  date: string;
  count: number;
}

interface StatusData {
  name: string;
  value: number;
  color: string;
}

interface MetricsData {
  total_applications: number;
  status_breakdown: Record<string, number>;
  time_to_hire: {
    average: number;
    median: number;
    min: number;
    max: number;
  };
  source_effectiveness: Record<string, {
    total: number;
    hired: number;
    conversion_rate: number;
  }>;
  trends: {
    daily: Array<{ date: string; count: number }>;
    weekly: TrendData[];
    forecast: TrendData[];
  };
  applicationsByStatus: StatusData[];
}

interface ChartDataPoint {
  name: string;
  value: number;
}

interface SourceDataPoint {
  name: string;
  total: number;
  hired: number;
  rate: number;
}

interface LabelProps {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  percent: number;
  value: number;
  name: string;
}

export default function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState('30');
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, [timeRange]);

  const fetchMetrics = async () => {
    try {
      setIsLoading(true);
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(timeRange));

      const response = await axios.get('/api/analytics/metrics', {
        params: {
          start_date: startDate.toISOString(),
          end_date: endDate.toISOString()
        }
      });
      setMetrics(response.data);
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !metrics) {
    return <Box>Loading analytics...</Box>;
  }

  const statusData: ChartDataPoint[] = Object.entries(metrics.status_breakdown).map(([name, value]) => ({
    name,
    value
  }));

  const sourceData: SourceDataPoint[] = Object.entries(metrics.source_effectiveness).map(([source, data]) => ({
    name: source,
    total: data.total,
    hired: data.hired,
    rate: Math.round(data.conversion_rate * 100)
  }));

  const renderCustomizedLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent
  }: LabelProps) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
    const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);
    return `${(percent * 100).toFixed(0)}%`;
  };

  return (
    <Box p={6}>
      <VStack spacing={6} align="stretch">
        {/* Time Range Selector */}
        <HStack justify="space-between">
          <Heading size="lg">Recruitment Analytics</Heading>
          <Select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            width="200px"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </Select>
        </HStack>

        {/* Key Metrics */}
        <SimpleGrid columns={4} spacing={4}>
          <Stat p={4} shadow="md" borderRadius="lg" bg="white">
            <StatLabel>Total Applications</StatLabel>
            <StatNumber>{metrics.total_applications}</StatNumber>
          </Stat>
          <Stat p={4} shadow="md" borderRadius="lg" bg="white">
            <StatLabel>Average Time to Hire</StatLabel>
            <StatNumber>{Math.round(metrics.time_to_hire.average)} days</StatNumber>
            <StatHelpText>Median: {Math.round(metrics.time_to_hire.median)} days</StatHelpText>
          </Stat>
          <Stat p={4} shadow="md" borderRadius="lg" bg="white">
            <StatLabel>Conversion Rate</StatLabel>
            <StatNumber>
              {Math.round((metrics.status_breakdown.hired || 0) / metrics.total_applications * 100)}%
            </StatNumber>
          </Stat>
          <Stat p={4} shadow="md" borderRadius="lg" bg="white">
            <StatLabel>Active Applications</StatLabel>
            <StatNumber>{metrics.status_breakdown.active || 0}</StatNumber>
          </Stat>
        </SimpleGrid>

        {/* Charts Grid */}
        <Grid templateColumns="repeat(2, 1fr)" gap={6}>
          {/* Application Trends */}
          <Box p={6} shadow="md" borderRadius="lg" bg="white">
            <Heading size="md" mb={4}>Application Trends</Heading>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={[...metrics.trends.weekly, ...metrics.trends.forecast]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#8884d8"
                    name="Applications"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Box>

          {/* Application Status */}
          <Box p={6} shadow="md" borderRadius="lg" bg="white">
            <Heading size="md" mb={4}>Application Status</Heading>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx={200}
                    cy={150}
                    labelLine={false}
                    label={({ name, value, percent }) => percent ? `${name} (${Math.round(percent * 100)}%)` : ''}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]} 
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Box>

          {/* Source Effectiveness */}
          <Box p={6} shadow="md" borderRadius="lg" bg="white">
            <Heading size="md" mb={4}>Source Effectiveness</Heading>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={sourceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" fill="#8884d8" name="Total" />
                  <Bar dataKey="hired" fill="#82ca9d" name="Hired" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Box>

          {/* Conversion Rates */}
          <Box p={6} shadow="md" borderRadius="lg" bg="white">
            <Heading size="md" mb={4}>Source Conversion Rates</Heading>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={sourceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis unit="%" />
                  <Tooltip />
                  <Bar dataKey="rate" fill="#8884d8" name="Conversion Rate" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Box>
        </Grid>
      </VStack>
    </Box>
  );
}
