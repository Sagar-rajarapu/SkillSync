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
import { useAuth } from '../hooks/useAuth';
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
import Image from 'next/image';
import dynamic from 'next/dynamic';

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

// Create the actual Navbar component that will be rendered only on client-side
const NavbarContent: React.FC = () => {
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
          <Flex 
            as={NextLink}
            href={'/'}
            align={'center'}
            _hover={{
              textDecoration: 'none',
            }}
          >
            <Box width="40px" height="40px" mr={2} position="relative">
              <Image
                src="/img/SkillSync_logo.png"
                alt="SkillSync Logo"
                width={80}
                height={80}
                priority
              />
            </Box>
            <Text
              textAlign={logoTextAlign as any}
              fontFamily={'heading'}
              fontWeight={600}
              fontSize="xl"
              color={logoColor}
            >
              SkillSync ATS
            </Text>
          </Flex>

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
              {/* Notification Bell */}
              <Box position="relative">
                <IconButton
                  aria-label="Notifications"
                  icon={<BellIcon />}
                  variant="ghost"
                  onClick={() => setShowNotifications(!showNotifications)}
                />
                {notifications.length > 0 && (
                  <Badge
                    position="absolute"
                    top="-5px"
                    right="-5px"
                    colorScheme="red"
                    borderRadius="full"
                    size="sm"
                  >
                    {notifications.length}
                  </Badge>
                )}
                
                {/* Notification Dropdown */}
                {showNotifications && (
                  <Box
                    position="absolute"
                    right="0"
                    mt="2"
                    w="300px"
                    bg={navBgColor}
                    boxShadow="md"
                    borderRadius="md"
                    p="3"
                    zIndex={1001}
                  >
                    <Text fontWeight="bold" mb="2">Notifications</Text>
                    {notifications.map((notification) => (
                      <Box 
                        key={notification.id}
                        p="2"
                        mb="1"
                        borderRadius="md"
                        _hover={{ bg: useColorModeValue('gray.100', 'gray.700') }}
                        cursor="pointer"
                      >
                        {notification.message}
                      </Box>
                    ))}
                  </Box>
                )}
              </Box>
              
              {/* User Menu */}
              <Menu>
                <MenuButton
                  as={Button}
                  rounded={'full'}
                  variant={'link'}
                  cursor={'pointer'}
                  minW={0}
                >
                  <HStack>
                    <Avatar
                      size={'sm'}
                      name={user?.name || 'User'}
                      bg={useColorModeValue('blue.500', 'blue.300')}
                      color="white"
                    />
                    <Text display={{ base: 'none', md: 'flex' }}>
                      {user?.name}
                    </Text>
                    <Icon as={ChevronDownIcon} />
                  </HStack>
                </MenuButton>
                <MenuList>
                  <MenuItem as={NextLink} href={getProfilePath()}>
                    Profile
                  </MenuItem>
                  <MenuItem as={NextLink} href={getDashboardPath()}>
                    Dashboard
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
        <MobileNav 
          isAuthenticated={isAuthenticated} 
          userRole={user?.role} 
          dashboardPath={getDashboardPath()}
        />
      </Collapse>
    </Box>
  );
};

// Create a simple placeholder for server-side rendering
const NavbarPlaceholder: React.FC = () => {
  const navBgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.900');
  const logoColor = useColorModeValue('blue.600', 'blue.200');
  
  return (
    <Box>
      <Flex
        bg={navBgColor}
        minH={'60px'}
        py={2}
        px={4}
        borderBottom={1}
        borderStyle={'solid'}
        borderColor={borderColor}
        align={'center'}
        position="fixed"
        top={0}
        width="full"
        zIndex={1000}
        boxShadow="sm"
      >
        <Flex flex={1} justify="center" align="center">
          <Flex align="center">
            <Box width="40px" height="40px" mr={2} position="relative">
              <Image
                src="/img/SkillSync_logo.png"
                alt="SkillSync Logo"
                width={80}
                height={80}
                priority
              />
            </Box>
            <Text
              fontFamily="heading"
              fontWeight={600}
              fontSize="xl"
              color={logoColor}
            >
              SkillSync ATS
            </Text>
          </Flex>
        </Flex>
      </Flex>
      <Box height="60px" /> {/* Spacer to prevent content from being hidden under navbar */}
    </Box>
  );
};

// Create a wrapper component that dynamically loads the Navbar only on client-side
const Navbar: React.FC = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted ? <NavbarContent /> : <NavbarPlaceholder />;
};

// Export the component with dynamic loading and no SSR
export default dynamic(() => Promise.resolve(Navbar), { ssr: false });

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
  const textColor = useColorModeValue('gray.600', 'gray.200');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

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
          color={textColor}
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
          borderColor={borderColor}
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