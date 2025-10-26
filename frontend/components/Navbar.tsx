import { ReactNode } from 'react';
import {
  Box,
  Flex,
  Avatar,
  HStack,
  Link,
  IconButton,
  Button,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  useDisclosure,
  useColorModeValue,
  Stack,
  useColorMode,
  Text,
  Icon,
} from '@chakra-ui/react';
import { 
  FiMenu, 
  FiX, 
  FiMoon, 
  FiSun, 
  FiBell, 
  FiUser, 
  FiLogOut, 
  FiSettings,
  FiHome
} from 'react-icons/fi';
import { useRouter } from 'next/router';
import { useAuth } from '../hooks/useAuth';
import { UserRole } from '../types/user';
import NextLink from 'next/link';

interface NavbarProps {
  onOpenSidebar?: () => void;
}

export default function Navbar({ onOpenSidebar }: NavbarProps) {
  const { isAuthenticated, user, logout } = useAuth();
  const { colorMode, toggleColorMode } = useColorMode();
  const router = useRouter();
  
  const bgColor = useColorModeValue('white', 'gray.900');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const userDisplayName = user?.name || user?.email?.split('@')[0] || 'User';
  const userRole = user?.role || 'guest';
  
  return (
    <Box
      bg={bgColor}
      px={4}
      borderBottom='1px'
      borderColor={borderColor}
      position='fixed'
      w='100%'
      zIndex={100}
    >
      <Flex h={16} alignItems={'center'} justifyContent={'space-between'}>
        <HStack spacing={8} alignItems={'center'}>
          {isAuthenticated && onOpenSidebar && (
            <IconButton
              size={'md'}
              icon={<FiMenu />}
              aria-label={'Open Menu'}
              display={{ lg: 'none' }}
              onClick={onOpenSidebar}
            />
          )}
          <Box fontWeight='bold' fontSize='xl'>
            <NextLink href='/' passHref>
              <Link _hover={{ textDecoration: 'none' }}>
                SkillSync ATS
              </Link>
            </NextLink>
          </Box>
          
          {/* Desktop Navigation Links */}
          <HStack
            as={'nav'}
            spacing={4}
            display={{ base: 'none', md: 'flex' }}
          >
            {!isAuthenticated && (
              <>
                <NextLink href='/' passHref>
                  <Link px={2} py={1} rounded={'md'} _hover={{ textDecoration: 'none', bg: 'gray.100' }}>
                    Home
                  </Link>
                </NextLink>
                <NextLink href='/jobs' passHref>
                  <Link px={2} py={1} rounded={'md'} _hover={{ textDecoration: 'none', bg: 'gray.100' }}>
                    Jobs
                  </Link>
                </NextLink>
              </>
            )}
          </HStack>
        </HStack>

        <Flex alignItems={'center'}>
          <IconButton
            mr={4}
            aria-label='Toggle dark mode'
            icon={colorMode === 'light' ? <FiMoon /> : <FiSun />}
            onClick={toggleColorMode}
          />
          
          {isAuthenticated ? (
            <>
              <IconButton
                mr={4}
                aria-label='Notifications'
                icon={<FiBell />}
                variant='ghost'
              />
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
                      name={userDisplayName}
                      src={user?.avatar_url}
                    />
                    <Box display={{ base: 'none', md: 'block' }}>
                      <Text fontWeight='medium'>{userDisplayName}</Text>
                      <Text fontSize='xs' color='gray.500' textTransform='capitalize'>
                        {userRole}
                      </Text>
                    </Box>
                  </HStack>
                </MenuButton>
                <MenuList>
                  <MenuItem icon={<FiUser />} onClick={() => router.push('/profile')}>
                    Profile
                  </MenuItem>
                  <MenuItem icon={<FiSettings />} onClick={() => router.push('/settings')}>
                    Settings
                  </MenuItem>
                  <MenuDivider />
                  <MenuItem icon={<FiLogOut />} onClick={handleLogout}>
                    Logout
                  </MenuItem>
                </MenuList>
              </Menu>
            </>
          ) : (
            <HStack spacing={4}>
              <NextLink href='/login' passHref>
                <Button variant='ghost'>Login</Button>
              </NextLink>
              <NextLink href='/register' passHref>
                <Button colorScheme='blue'>Register</Button>
              </NextLink>
            </HStack>
          )}
        </Flex>
      </Flex>
    </Box>
  );
} 