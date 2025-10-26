import React, { useState, useEffect } from 'react';
import {
  Box,
  Flex,
  Text,
  IconButton,
  Button,
  Stack,
  Collapse,
  Icon,
  Popover,
  PopoverTrigger,
  PopoverContent,
  useColorModeValue,
  useBreakpointValue,
  useDisclosure,
  Avatar,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  Badge,
  HStack,
} from '@chakra-ui/react';
import {
  HamburgerIcon,
  CloseIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  BellIcon,
} from '@chakra-ui/icons';
import NextLink from 'next/link';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/router';
import { UserRole } from '../types/user';
import { motion } from 'framer-motion';
import { 
  FiHome, 
  FiBriefcase, 
  FiUsers, 
  FiBarChart2, 
  FiSettings, 
  FiUser,
  FiLogOut,
  FiChevronDown,
  FiMenu,
  FiX,
  FiBell,
  FiLogIn
} from 'react-icons/fi';

// Define types for navigation items
interface NavItem {
  label: string;
  href?: string;
  children?: Array<NavItem>;
  subLabel?: string;
}

interface NavProps {
  isAuthenticated: boolean;
  userRole?: UserRole;
  dashboardPath: string;
}

interface SubNavProps {
  label: string;
  href?: string;
  subLabel?: string;
}

const Navbar: React.FC = () => {
  const { isOpen, onToggle } = useDisclosure();
  const { user, logout, isAuthenticated } = useAuth();
  const router = useRouter();
  const logoTextAlign = useBreakpointValue({ base: 'center', md: 'left' });
  const navBgColor = useColorModeValue('white', 'gray.800');
  const navTextColor = useColorModeValue('gray.600', 'white');
  const logoColor = useColorModeValue('blue.600', 'blue.200');
  const borderColor = useColorModeValue('gray.200', 'gray.900');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [notifications, setNotifications] = useState<{id: string, message: string}[]>([
    { id: '1', message: 'New job match found for your profile' },
    { id: '2', message: 'Application status updated' }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Set mounted state after component mounts to prevent hydration issues
  useEffect(() => {
    setMounted(true);
  }, []);

  // Track scroll position for navbar transparency effect
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const getProfilePath = (): string => {
    if (!user) return '/profile';
    
    switch (user.role) {
      case UserRole.RECRUITER:
        return '/recruiter/profile';
      case UserRole.CANDIDATE:
        return '/candidate/profile';
      case UserRole.ADMIN:
        return '/admin/profile';
      default:
        return '/profile';
    }
  };

  const getDashboardPath = (): string => {
    if (!user) return '/dashboard';
    
    switch (user.role) {
      case UserRole.RECRUITER:
        return '/recruiter/dashboard';
      case UserRole.CANDIDATE:
        return '/candidate/dashboard';
      case UserRole.ADMIN:
        return '/admin/dashboard';
      default:
        return '/dashboard';
    }
  };

  // Don't render anything during server-side rendering or initial hydration
  // to prevent hydration mismatch errors
  if (!mounted) {
    return (
      <motion.nav 
        className={`fixed w-full z-50 transition-all duration-300 ${
          isScrolled 
            ? 'bg-white/80 dark:bg-gray-900/80 backdrop-blur-md shadow-lg' 
            : 'bg-white dark:bg-gray-900'
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <Button 
                as={NextLink} 
                href="/" 
                variant="unstyled" 
                className="flex-shrink-0 flex items-center"
              >
                <motion.div
                  className="text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent"
                  whileHover={{ scale: 1.05 }}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                >
                  SkillSync ATS
                </motion.div>
              </Button>
            </div>
          </div>
        </div>
      </motion.nav>
    );
  }

  return (
    <Box>
      <Flex
        bg={navBgColor}
        color={navTextColor}
        minH={'60px'}
        py={{ base: 2 }}
        px={{ base: 4 }}
        borderBottom={1}
        borderStyle={'solid'}
        borderColor={borderColor}
        align={'center'}
        position="fixed"
        top={0}
        width="full"
        zIndex={1000}
        boxShadow="sm"
        backdropFilter={isScrolled ? "blur(10px)" : "none"}
        transition="all 0.3s ease"
      >
        <Flex
          flex={{ base: 1, md: 'auto' }}
          ml={{ base: -2 }}
          display={{ base: 'flex', md: 'none' }}
        >
          <IconButton
            onClick={onToggle}
            icon={
              isOpen ? <CloseIcon w={3} h={3} /> : <HamburgerIcon w={5} h={5} />
            }
            variant={'ghost'}
            aria-label={'Toggle Navigation'}
          />
        </Flex>
        <Flex 
          flex={{ base: 1 }} 
          justify={{ base: 'center', md: 'start' }}
          align={'center'}
        >
          <Text
            textAlign={logoTextAlign}
            fontFamily={'heading'}
            fontWeight={600}
            fontSize="xl"
            color={logoColor}
            as={NextLink}
            href={'/'}
            _hover={{
              textDecoration: 'none',
            }}
          >
            SkillSync ATS
          </Text>

          <Flex display={{ base: 'none', md: 'flex' }} ml={10}>
            <DesktopNav 
              isAuthenticated={isAuthenticated} 
              userRole={user?.role} 
              dashboardPath={getDashboardPath()} 
            />
          </Flex>
        </Flex>

        <Stack
          flex={{ base: 1, md: 0 }}
          justify={'flex-end'}
          direction={'row'}
          spacing={6}
          align={'center'}
        >
          {isAuthenticated ? (
            <>
              {/* Notifications Menu */}
              <Menu>
                <MenuButton
                  as={IconButton}
                  aria-label={'Notifications'}
                  icon={
                    <>
                      <BellIcon />
                      {notifications.length > 0 && (
                        <Badge
                          colorScheme="red"
                          position="absolute"
                          top="0"
                          right="0"
                          transform="translate(30%, -30%)"
                          borderRadius="full"
                          fontSize="xs"
                          padding="1px"
                          minW="1.2em"
                        >
                          {notifications.length}
                        </Badge>
                      )}
                    </>
                  }
                  variant="ghost"
                />
                <MenuList zIndex={1001}>
                  {notifications.length > 0 ? (
                    <>
                      {notifications.map(notification => (
                        <MenuItem key={notification.id}>
                          {notification.message}
                        </MenuItem>
                      ))}
                      <MenuDivider />
                      <MenuItem>View all notifications</MenuItem>
                    </>
                  ) : (
                    <MenuItem>No new notifications</MenuItem>
                  )}
                </MenuList>
              </Menu>

              {/* User Profile Menu */}
              <Menu>
                <MenuButton
                  as={Button}
                  variant={'ghost'}
                  size={'sm'}
                  rightIcon={<FiChevronDown />}
                  aria-label="Open user menu"
                  _hover={{ bg: 'transparent' }}
                >
                  <Avatar
                    size={'sm'}
                    name={user?.name || 'User'}
                    bg="blue.500"
                  />
                </MenuButton>
                <MenuList zIndex={1001}>
                  <HStack px={3} py={2}>
                    <Avatar size="sm" name={user?.name || 'User'} />
                    <Box>
                      <Text fontWeight="medium">{user?.name}</Text>
                      <Text fontSize="xs" color="gray.500">
                        {user?.email}
                      </Text>
                    </Box>
                  </HStack>
                  <MenuDivider />
                  <MenuItem as={NextLink} href={getDashboardPath()}>
                    Dashboard
                  </MenuItem>
                  <MenuItem as={NextLink} href={getProfilePath()}>
                    Profile
                  </MenuItem>
                  <MenuItem as={NextLink} href="/settings">
                    Settings
                  </MenuItem>
                  <MenuDivider />
                  <MenuItem onClick={handleLogout}>Sign Out</MenuItem>
                </MenuList>
              </Menu>
            </>
          ) : (
            <>
              <Button
                as={NextLink}
                href="/login"
                fontSize={'sm'}
                fontWeight={400}
                variant={'link'}
              >
                Sign In
              </Button>
              <Button
                as={NextLink}
                href="/register"
                display={{ base: 'none', md: 'inline-flex' }}
                fontSize={'sm'}
                fontWeight={600}
                color={'white'}
                bg={'blue.500'}
                _hover={{
                  bg: 'blue.400',
                }}
              >
                Sign Up
              </Button>
            </>
          )}
        </Stack>
      </Flex>

      <Collapse in={isOpen} animateOpacity>
        <MobileNav isAuthenticated={isAuthenticated} userRole={user?.role} dashboardPath={getDashboardPath()} />
      </Collapse>
    </Box>
  );
};

const DesktopNav: React.FC<NavProps> = ({ isAuthenticated, userRole, dashboardPath }) => {
  const linkColor = useColorModeValue('gray.600', 'gray.200');
  const linkHoverColor = useColorModeValue('blue.600', 'blue.300');
  const popoverContentBgColor = useColorModeValue('white', 'gray.800');

  // Define navigation items based on authentication and role
  const NAV_ITEMS = getNavItems(isAuthenticated, userRole);

  return (
    <Stack direction={'row'} spacing={4}>
      {NAV_ITEMS.map((navItem) => (
        <Box key={navItem.label}>
          <Popover trigger={'hover'} placement={'bottom-start'}>
            <PopoverTrigger>
              <Button
                as={NextLink}
                href={navItem.href || '#'}
                p={2}
                fontSize={'sm'}
                fontWeight={500}
                color={linkColor}
                variant="ghost"
                _hover={{
                  textDecoration: 'none',
                  color: linkHoverColor,
                }}
              >
                {navItem.label}
                {navItem.children && (
                  <Icon
                    as={ChevronDownIcon}
                    w={4}
                    h={4}
                    ml={1}
                    transform={'translateY(-2px)'}
                  />
                )}
              </Button>
            </PopoverTrigger>

            {navItem.children && (
              <PopoverContent
                border={0}
                boxShadow={'xl'}
                bg={popoverContentBgColor}
                p={4}
                rounded={'xl'}
                minW={'sm'}
              >
                <Stack>
                  {navItem.children.map((child) => (
                    <DesktopSubNav key={child.label} {...child} />
                  ))}
                </Stack>
              </PopoverContent>
            )}
          </Popover>
        </Box>
      ))}
    </Stack>
  );
};

const DesktopSubNav: React.FC<SubNavProps> = ({ label, href, subLabel }) => {
  const hoverBg = useColorModeValue('blue.50', 'gray.900');
  
  return (
    <Button
      as={NextLink}
      href={href || '#'}
      role={'group'}
      display={'block'}
      p={2}
      rounded={'md'}
      width="100%"
      justifyContent="flex-start"
      variant="ghost"
      _hover={{ bg: hoverBg }}
    >
      <Stack direction={'row'} align={'center'}>
        <Box>
          <Text
            transition={'all .3s ease'}
            _groupHover={{ color: 'blue.500' }}
            fontWeight={500}
          >
            {label}
          </Text>
          <Text fontSize={'sm'}>{subLabel}</Text>
        </Box>
        <Flex
          transition={'all .3s ease'}
          transform={'translateX(-10px)'}
          opacity={0}
          _groupHover={{ opacity: '100%', transform: 'translateX(0)' }}
          justify={'flex-end'}
          align={'center'}
          flex={1}
        >
          <Icon color={'blue.500'} w={5} h={5} as={ChevronRightIcon} />
        </Flex>
      </Stack>
    </Button>
  );
};

const MobileNav: React.FC<NavProps> = ({ isAuthenticated, userRole, dashboardPath }) => {
  const NAV_ITEMS = getNavItems(isAuthenticated, userRole);
  const bgColor = useColorModeValue('white', 'gray.800');
  
  return (
    <Stack
      bg={bgColor}
      p={4}
      display={{ md: 'none' }}
      zIndex={999}
      position="relative"
      boxShadow="md"
    >
      {NAV_ITEMS.map((navItem) => (
        <MobileNavItem key={navItem.label} {...navItem} />
      ))}
      
      {isAuthenticated && (
        <Stack spacing={4} pt={4}>
          <Box>
            <Button
              as={NextLink}
              href={dashboardPath}
              py={2}
              width="100%"
              justifyContent="flex-start"
              fontSize={'sm'}
              fontWeight={600}
              color={'white'}
              bg={'blue.500'}
              _hover={{
                bg: 'blue.600',
              }}
              leftIcon={<FiUser />}
            >
              My Dashboard
            </Button>
          </Box>
        </Stack>
      )}
    </Stack>
  );
};

const MobileNavItem: React.FC<NavItem> = ({ label, children, href }) => {
  const { isOpen, onToggle } = useDisclosure();
  const hasChildren = children && children.length > 0;
  const router = useRouter();

  return (
    <Stack spacing={4} onClick={children && onToggle}>
      <Flex
        py={2}
        as={NextLink}
        href={hasChildren ? '#' : href ?? '#'}
        justify={'space-between'}
        align={'center'}
        _hover={{
          textDecoration: 'none',
        }}
        onClick={(e) => {
          if (hasChildren) {
            e.preventDefault();
          }
        }}
      >
        <Text
          fontWeight={600}
          color={useColorModeValue('gray.600', 'gray.200')}
        >
          {label}
        </Text>
        {hasChildren && (
          <Icon
            as={ChevronDownIcon}
            transition={'all .25s ease-in-out'}
            transform={isOpen ? 'rotate(180deg)' : ''}
            w={6}
            h={6}
          />
        )}
      </Flex>

      <Collapse in={isOpen} animateOpacity style={{ marginTop: '0!important' }}>
        <Stack
          mt={2}
          pl={4}
          borderLeft={1}
          borderStyle={'solid'}
          borderColor={useColorModeValue('gray.200', 'gray.700')}
          align={'start'}
        >
          {children &&
            children.map((child) => (
              <Button
                key={child.label}
                as={NextLink}
                href={child.href ?? '#'}
                py={2}
                variant="ghost"
                justifyContent="flex-start"
              >
                {child.label}
              </Button>
            ))}
        </Stack>
      </Collapse>
    </Stack>
  );
};

// Helper function to get navigation items based on authentication status and user role
function getNavItems(isAuthenticated: boolean, userRole?: UserRole): NavItem[] {
  // Basic nav items for all users
  const items: NavItem[] = [
    {
      label: 'Home',
      href: '/',
    },
    {
      label: 'About',
      href: '/about',
    },
    {
      label: 'Features',
      children: [
        {
          label: 'AI Matching',
          subLabel: 'Match candidates to jobs with AI',
          href: '/features/ai-matching',
        },
        {
          label: 'Resume Parsing',
          subLabel: 'Automated skill extraction',
          href: '/features/resume-parsing',
        },
        {
          label: 'Analytics',
          subLabel: 'Track your recruitment metrics',
          href: '/features/analytics',
        },
      ],
    },
    {
      label: 'Pricing',
      href: '/pricing',
    },
  ];

  // Add authenticated user-specific nav items
  if (isAuthenticated) {
    if (userRole === UserRole.ADMIN) {
      items.push({
        label: 'Admin',
        children: [
          {
            label: 'Dashboard',
            href: '/admin/dashboard',
          },
          {
            label: 'Users',
            href: '/admin/users',
          },
          {
            label: 'Settings',
            href: '/admin/settings',
          },
        ],
      });
    } else if (userRole === UserRole.RECRUITER) {
      items.push({
        label: 'Jobs',
        children: [
          {
            label: 'My Jobs',
            href: '/recruiter/jobs',
          },
          {
            label: 'Post a Job',
            href: '/jobs/create',
          },
          {
            label: 'Applications',
            href: '/recruiter/applications',
          },
        ],
      });
      items.push({
        label: 'Candidates',
        href: '/recruiter/candidates',
      });
    } else if (userRole === UserRole.CANDIDATE) {
      items.push({
        label: 'Jobs',
        href: '/candidate/jobs',
      });
      items.push({
        label: 'My Applications',
        href: '/candidate/applications',
      });
      items.push({
        label: 'My Resumes',
        href: '/candidate/resumes',
      });
    }
  }

  return items;
}

export default Navbar; 