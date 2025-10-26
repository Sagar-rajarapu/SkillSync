import { useState, useEffect } from 'react';
import {
  Box,
  Text,
  Stack,
  Badge,
  Avatar,
  Flex,
  Button,
  Heading,
  Divider,
  useToast,
  useColorModeValue,
  IconButton,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Tooltip,
  Circle
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import axios from 'axios';
import { FiBell, FiEye, FiMessageSquare, FiMoreVertical, FiCheck, FiX, FiDownload, FiStar, FiCalendar } from 'react-icons/fi';
import { useAuth } from '../src/contexts/AuthContext';

interface Notification {
  id: string;
  type: 'new_application' | 'interview_scheduled' | 'application_status' | 'message';
  title: string;
  message: string;
  time: string;
  read: boolean;
  actionLink?: string;
  candidateId?: string;
  candidateName?: string;
  candidateAvatar?: string;
  jobId?: string;
  jobTitle?: string;
  applicationId?: string;
}

const RecruiterNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');

  useEffect(() => {
    if (isAuthenticated && user?.role === 'recruiter') {
      fetchNotifications();
      // Set up polling for new notifications
      const interval = setInterval(fetchNotifications, 60000); // Check every minute
      
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, user]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/notifications');
      
      if (response.data) {
        setNotifications(response.data);
        // Count unread notifications
        const unread = response.data.filter((n: Notification) => !n.read).length;
        setUnreadCount(unread);
      }
      setError(null);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await axios.put(`/api/notifications/${id}/read`);
      
      // Update local state
      setNotifications(prevNotifications => 
        prevNotifications.map(n => 
          n.id === id ? { ...n, read: true } : n
        )
      );
      
      // Update unread count
      setUnreadCount(prev => Math.max(0, prev - 1));
      
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read first
    if (!notification.read) {
      await markAsRead(notification.id);
    }
    
    // Navigate based on notification type
    if (notification.actionLink) {
      router.push(notification.actionLink);
    } else if (notification.type === 'new_application' && notification.applicationId) {
      router.push(`/recruiter/applications/${notification.applicationId}`);
    } else if (notification.type === 'message' && notification.candidateId) {
      router.push(`/messages/${notification.candidateId}`);
    }
  };

  const handleViewCandidate = (candidateId?: string) => {
    if (candidateId) {
      router.push(`/candidates/${candidateId}`);
    }
  };

  const handleViewJob = (jobId?: string) => {
    if (jobId) {
      router.push(`/jobs/${jobId}`);
    }
  };

  const handleScheduleInterview = (candidateId?: string, applicationId?: string) => {
    if (candidateId && applicationId) {
      router.push(`/recruiter/schedule-interview?candidateId=${candidateId}&applicationId=${applicationId}`);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_application':
        return <Circle size="10px" bg="blue.500" />;
      case 'interview_scheduled':
        return <Circle size="10px" bg="green.500" />;
      case 'application_status':
        return <Circle size="10px" bg="purple.500" />;
      case 'message':
        return <Circle size="10px" bg="orange.500" />;
      default:
        return <Circle size="10px" bg="gray.500" />;
    }
  };
  
  const markAllAsRead = async () => {
    try {
      await axios.put('/api/notifications/mark-all-read');
      
      // Update local state
      setNotifications(prevNotifications => 
        prevNotifications.map(n => ({ ...n, read: true }))
      );
      
      // Reset unread count
      setUnreadCount(0);
      
      toast({
        title: "All notifications marked as read",
        status: "success",
        duration: 2000,
        isClosable: true,
      });
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      toast({
        title: "Failed to mark notifications as read",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  // For menu dropdown
  const NotificationMenu = ({ notification }: { notification: Notification }) => (
    <Menu>
      <MenuButton
        as={IconButton}
        icon={<FiMoreVertical />}
        variant="ghost"
        size="sm"
        onClick={e => e.stopPropagation()}
        aria-label="More options"
      />
      <MenuList>
        {notification.type === 'new_application' && (
          <>
            <MenuItem icon={<FiEye />} onClick={(e) => {
              e.stopPropagation();
              handleViewCandidate(notification.candidateId);
            }}>
              View Candidate
            </MenuItem>
            <MenuItem icon={<FiCalendar />} onClick={(e) => {
              e.stopPropagation();
              handleScheduleInterview(notification.candidateId, notification.applicationId);
            }}>
              Schedule Interview
            </MenuItem>
          </>
        )}
        <MenuItem icon={<FiCheck />} onClick={(e) => {
          e.stopPropagation();
          markAsRead(notification.id);
        }}>
          Mark as {notification.read ? 'Unread' : 'Read'}
        </MenuItem>
      </MenuList>
    </Menu>
  );

  return (
    <Box>
      <Flex justify="space-between" align="center" mb={4}>
        <Heading size="md">Notifications</Heading>
        <Flex align="center">
          {unreadCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={markAllAsRead}
              mr={2}
            >
              Mark all as read
            </Button>
          )}
          <Tooltip label="Refresh notifications" placement="top">
            <IconButton
              aria-label="Refresh notifications"
              icon={<FiBell />}
              size="sm"
              variant="ghost"
              onClick={fetchNotifications}
              isLoading={loading}
            />
          </Tooltip>
        </Flex>
      </Flex>

      {error && (
        <Box p={4} bg="red.50" color="red.500" borderRadius="md" mb={4}>
          {error}
        </Box>
      )}

      {notifications.length === 0 && !loading && !error ? (
        <Box p={6} textAlign="center" borderWidth="1px" borderRadius="lg" borderColor={borderColor} bg={bgColor}>
          <Text color="gray.500">No notifications yet</Text>
        </Box>
      ) : (
        <Stack spacing={0} borderWidth="1px" borderRadius="lg" overflow="hidden" bg={bgColor}>
          {notifications.map((notification, index) => (
            <Box key={notification.id}>
              <Flex
                p={4}
                cursor="pointer"
                onClick={() => handleNotificationClick(notification)}
                borderBottomWidth={index < notifications.length - 1 ? "1px" : "0"}
                borderColor={borderColor}
                bg={notification.read ? bgColor : useColorModeValue('blue.50', 'rgba(66, 153, 225, 0.1)')}
                _hover={{ bg: hoverBg }}
                position="relative"
              >
                <Box mr={4} mt={1}>
                  {getNotificationIcon(notification.type)}
                </Box>
                
                <Box flex="1">
                  <Flex justify="space-between" align="start" mb={1}>
                    <Text fontWeight="bold" fontSize="sm">
                      {notification.title}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {notification.time}
                    </Text>
                  </Flex>
                  
                  <Text fontSize="sm" mb={2}>
                    {notification.message}
                  </Text>
                  
                  {notification.candidateName && (
                    <Flex align="center" mt={2}>
                      <Avatar 
                        size="xs" 
                        name={notification.candidateName} 
                        src={notification.candidateAvatar} 
                        mr={2}
                      />
                      <Text fontSize="xs" fontWeight="medium">{notification.candidateName}</Text>
                      
                      {notification.jobTitle && (
                        <>
                          <Text fontSize="xs" mx={2} color="gray.500">
                            •
                          </Text>
                          <Text fontSize="xs" color="gray.600" fontStyle="italic">
                            {notification.jobTitle}
                          </Text>
                        </>
                      )}
                    </Flex>
                  )}
                </Box>
                
                <Box ml={2}>
                  <NotificationMenu notification={notification} />
                </Box>
              </Flex>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
};

export default RecruiterNotifications; 