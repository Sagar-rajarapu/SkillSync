import React from 'react';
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
  HStack,
  VStack,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Badge,
  useColorMode,
  Tooltip,
} from '@chakra-ui/react';
import {
  HamburgerIcon,
  CloseIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  MoonIcon,
  SunIcon,
  BellIcon,
  SearchIcon,
} from '@chakra-ui/icons';
import { FiChevronDown } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/router';
import Link from 'next/link';

interface NavbarProps {
  onOpen: () => void;
}

export default function Navbar({ onOpen }: NavbarProps) {
  const { user, logout } = useAuth();
  const { colorMode, toggleColorMode } = useColorMode();
  const router = useRouter();

  return (
    <Box
      px={4}
      height="20"
      borderBottom={1}
      borderStyle={'solid'}
      borderColor={useColorModeValue('gray.200', 'gray.700')}
      bg={useColorModeValue('white', 'gray.900')}
      position="sticky"
      top="0"
      zIndex="1"
    >
      <Flex h={16} alignItems={'center'} justifyContent={'space-between'}>
        <IconButton
          display={{ base: 'flex', md: 'none' }}
          onClick={onOpen}
          variant="outline"
          aria-label="open menu"
          icon={<HamburgerIcon />}
        />

        <Text
          display={{ base: 'none', md: 'flex' }}
          fontSize="lg"
          fontWeight="bold"
          color={useColorModeValue('gray.800', 'white')}
        >
          {getPageTitle(router.pathname)}
        </Text>

        <HStack spacing={3}>
          {/* Search button */}
          <Tooltip label="Search">
            <IconButton
              size="md"
              variant="ghost"
              aria-label="Search"
              icon={<SearchIcon />}
            />
          </Tooltip>

          {/* Theme toggle */}
          <Tooltip label={colorMode === 'light' ? 'Dark mode' : 'Light mode'}>
            <IconButton
              size="md"
              variant="ghost"
              aria-label="Toggle color mode"
              icon={colorMode === 'light' ? <MoonIcon /> : <SunIcon />}
              onClick={toggleColorMode}
            />
          </Tooltip>

          {/* Notifications */}
          <Menu>
            <Tooltip label="Notifications">
              <MenuButton
                as={IconButton}
                size="md"
                variant="ghost"
                aria-label="Notifications"
                icon={
                  <>
                    <BellIcon />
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
                      3
                    </Badge>
                  </>
                }
              />
            </Tooltip>
            <MenuList>
              <MenuItem>New Job Application</MenuItem>
              <MenuItem>Interview Scheduled</MenuItem>
              <MenuItem>Profile Update Required</MenuItem>
              <MenuDivider />
              <MenuItem>View All Notifications</MenuItem>
            </MenuList>
          </Menu>

          {/* Profile dropdown */}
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
                  src={user?.avatar_url || ''}
                  name={user?.name || 'User'}
                />
                <VStack
                  display={{ base: 'none', md: 'flex' }}
                  alignItems="flex-start"
                  spacing="1px"
                  ml="2"
                >
                  <Text fontSize="sm">{user?.name}</Text>
                  <Text fontSize="xs" color="gray.600">
                    {user?.role.charAt(0).toUpperCase() + user?.role.slice(1)}
                  </Text>
                </VStack>
                <Box display={{ base: 'none', md: 'flex' }}>
                  <FiChevronDown />
                </Box>
              </HStack>
            </MenuButton>
            <MenuList>
              <MenuItem as={Link} href="/profile">
                Profile
              </MenuItem>
              <MenuItem as={Link} href="/settings">
                Settings
              </MenuItem>
              <MenuDivider />
              <MenuItem onClick={() => logout()}>Sign Out</MenuItem>
            </MenuList>
          </Menu>
        </HStack>
      </Flex>
    </Box>
  );
}

// Helper function to get the current page title
function getPageTitle(pathname: string): string {
  // Extract the last part of the path and capitalize it
  const parts = pathname.split('/').filter(Boolean);
  const lastPart = parts[parts.length - 1];
  
  if (!lastPart) return 'Dashboard';
  
  // Handle special cases
  if (lastPart === 'dashboard') return 'Dashboard';
  
  // Convert kebab-case or snake_case to Title Case
  return lastPart
    .replace(/[-_]/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
