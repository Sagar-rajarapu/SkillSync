import React from 'react';
import {
  Box,
  CloseButton,
  Flex,
  Icon,
  useColorModeValue,
  Text,
  BoxProps,
  Divider,
  VStack,
  HStack,
  Avatar,
  Heading,
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import {
  FiHome,
  FiBriefcase,
  FiUsers,
  FiFileText,
  FiMessageSquare,
  FiSettings,
  FiUser,
  FiBarChart2,
  FiSearch,
  FiUpload,
  FiBell,
  FiLogOut,
  FiGrid,
  FiDatabase,
  FiMonitor,
  FiTrendingUp,
  FiBookmark,
} from 'react-icons/fi';
import { IconType } from 'react-icons';
import { UserRole } from '../../types/user';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps extends BoxProps {
  onClose: () => void;
  userRole: UserRole;
}

interface LinkItemProps {
  name: string;
  icon: IconType;
  href: string;
  roleAccess: UserRole[];
}

// Define navigation items for different roles
const LinkItems: Array<LinkItemProps> = [
  // Common items
  { name: 'Dashboard', icon: FiHome, href: '/dashboard', roleAccess: [UserRole.ADMIN, UserRole.RECRUITER, UserRole.CANDIDATE] },
  { name: 'Profile', icon: FiUser, href: '/profile', roleAccess: [UserRole.ADMIN, UserRole.RECRUITER, UserRole.CANDIDATE] },
  { name: 'Settings', icon: FiSettings, href: '/settings', roleAccess: [UserRole.ADMIN, UserRole.RECRUITER, UserRole.CANDIDATE] },
  
  // Admin specific items
  { name: 'Users', icon: FiUsers, href: '/admin/users', roleAccess: [UserRole.ADMIN] },
  { name: 'Companies', icon: FiBriefcase, href: '/admin/companies', roleAccess: [UserRole.ADMIN] },
  { name: 'Analytics', icon: FiBarChart2, href: '/admin/analytics', roleAccess: [UserRole.ADMIN] },
  { name: 'System', icon: FiMonitor, href: '/admin/system', roleAccess: [UserRole.ADMIN] },
  
  // Recruiter specific items
  { name: 'Jobs', icon: FiBriefcase, href: '/recruiter/jobs', roleAccess: [UserRole.RECRUITER] },
  { name: 'Applications', icon: FiFileText, href: '/recruiter/applications', roleAccess: [UserRole.RECRUITER] },
  { name: 'Candidates', icon: FiUsers, href: '/recruiter/candidates', roleAccess: [UserRole.RECRUITER] },
  { name: 'Interviews', icon: FiMessageSquare, href: '/recruiter/interviews', roleAccess: [UserRole.RECRUITER] },
  { name: 'Company Profile', icon: FiGrid, href: '/recruiter/company', roleAccess: [UserRole.RECRUITER] },
  
  // Candidate specific items
  { name: 'Find Jobs', icon: FiSearch, href: '/candidate/jobs', roleAccess: [UserRole.CANDIDATE] },
  { name: 'My Applications', icon: FiFileText, href: '/candidate/applications', roleAccess: [UserRole.CANDIDATE] },
  { name: 'Resume', icon: FiUpload, href: '/candidate/resumes', roleAccess: [UserRole.CANDIDATE] },
  { name: 'Interviews', icon: FiMessageSquare, href: '/candidate/interviews', roleAccess: [UserRole.CANDIDATE] },
  { name: 'Saved Jobs', icon: FiBookmark, href: '/candidate/saved', roleAccess: [UserRole.CANDIDATE] },
];

export default function Sidebar({ onClose, userRole, ...rest }: SidebarProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  
  // Filter navigation items based on user role
  const filteredLinkItems = LinkItems.filter(item => item.roleAccess.includes(userRole));
  
  return (
    <Box
      bg={useColorModeValue('white', 'gray.900')}
      borderRight="1px"
      borderRightColor={useColorModeValue('gray.200', 'gray.700')}
      w={{ base: 'full', md: 60 }}
      pos="fixed"
      h="full"
      {...rest}
    >
      <Flex h="20" alignItems="center" mx="8" justifyContent="space-between">
        <Heading size="md" fontWeight="bold">SkillSync ATS</Heading>
        <CloseButton display={{ base: 'flex', md: 'none' }} onClick={onClose} />
      </Flex>
      
      {/* User profile section */}
      <Box px="8" py="4">
        <HStack spacing="3">
          <Avatar 
            size="sm" 
            name={user?.name || 'User'} 
            src={user?.avatar_url} 
          />
          <Box>
            <Text fontWeight="medium" fontSize="sm" noOfLines={1}>
              {user?.name || 'User'}
            </Text>
            <Text fontSize="xs" color="gray.500" noOfLines={1}>
              {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
            </Text>
          </Box>
        </HStack>
      </Box>
      
      <Divider borderColor={useColorModeValue('gray.200', 'gray.700')} />
      
      {/* Navigation items */}
      <VStack align="stretch" spacing="1" mt="4" px="3">
        {filteredLinkItems.map((link) => (
          <NavItem 
            key={link.name} 
            icon={link.icon} 
            href={link.href}
            isActive={router.pathname === link.href || router.pathname.startsWith(`${link.href}/`)}
          >
            {link.name}
          </NavItem>
        ))}
        
        <Divider my="3" borderColor={useColorModeValue('gray.200', 'gray.700')} />
        
        {/* Logout button */}
        <NavItem 
          icon={FiLogOut} 
          href="#"
          onClick={(e) => {
            e.preventDefault();
            logout();
          }}
        >
          Logout
        </NavItem>
      </VStack>
    </Box>
  );
}

interface NavItemProps {
  icon: IconType;
  href: string;
  children: React.ReactNode;
  isActive?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}

const NavItem = ({ icon, href, children, isActive, onClick }: NavItemProps) => {
  const activeColor = useColorModeValue('blue.500', 'blue.300');
  const inactiveColor = useColorModeValue('gray.600', 'gray.300');
  const activeBg = useColorModeValue('blue.50', 'blue.900');
  const hoverBg = useColorModeValue('gray.100', 'gray.700');
  const router = useRouter();
  
  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      onClick(e);
    } else if (href !== '#') {
      e.preventDefault();
      router.push(href);
    }
  };
  
  return (
    <Flex
      align="center"
      p="3"
      mx="1"
      borderRadius="md"
      role="group"
      cursor="pointer"
      onClick={handleClick}
      bg={isActive ? activeBg : 'transparent'}
      color={isActive ? activeColor : inactiveColor}
      fontWeight={isActive ? 'medium' : 'normal'}
      _hover={{
        bg: isActive ? activeBg : hoverBg,
      }}
    >
      <Icon
        mr="3"
        fontSize="16"
        as={icon}
        color={isActive ? activeColor : inactiveColor}
      />
      {children}
    </Flex>
  );
};
