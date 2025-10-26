import { extendTheme, ThemeConfig } from '@chakra-ui/react';
import { mode } from '@chakra-ui/theme-tools';

// Color mode config
const config: ThemeConfig = {
  initialColorMode: 'system',
  useSystemColorMode: true,
};

// Custom colors that extend the default Chakra UI theme
const colors = {
  brand: {
    50: '#e6e8ff',
    100: '#c3c9ff',
    200: '#a0a9ff',
    300: '#7d8aff',
    400: '#5a6bff',
    500: '#4c51bf', // Primary brand color
    600: '#3c429d',
    700: '#2c327b',
    800: '#1d235a',
    900: '#0e1339',
  },
  accent: {
    50: '#f5e9ff',
    100: '#dac2ff',
    200: '#c09aff',
    300: '#a573ff',
    400: '#8b5cf6', // Primary accent color
    500: '#7e46e2',
    600: '#6234b0',
    700: '#47257f',
    800: '#2c174f',
    900: '#130a21',
  },
};

// Custom fonts
const fonts = {
  heading: 'var(--font-inter), system-ui, sans-serif',
  body: 'var(--font-inter), system-ui, sans-serif',
};

// Custom component styles
const components = {
  Button: {
    baseStyle: {
      fontWeight: 'medium',
      borderRadius: 'md',
    },
    variants: {
      solid: (props: any) => ({
        bg: props.colorScheme === 'brand' ? 'brand.500' : `${props.colorScheme}.500`,
        color: 'white',
        _hover: {
          bg: props.colorScheme === 'brand' ? 'brand.600' : `${props.colorScheme}.600`,
          transform: 'translateY(-2px)',
          boxShadow: 'md',
        },
        _active: {
          bg: props.colorScheme === 'brand' ? 'brand.700' : `${props.colorScheme}.700`,
          transform: 'translateY(0)',
        },
        transition: 'all 0.2s',
      }),
      outline: (props: any) => ({
        borderColor: props.colorScheme === 'brand' ? 'brand.500' : `${props.colorScheme}.500`,
        color: mode(
          props.colorScheme === 'brand' ? 'brand.500' : `${props.colorScheme}.500`,
          props.colorScheme === 'brand' ? 'brand.300' : `${props.colorScheme}.300`
        )(props),
        _hover: {
          bg: mode(
            props.colorScheme === 'brand' ? 'brand.50' : `${props.colorScheme}.50`,
            props.colorScheme === 'brand' ? 'rgba(76, 81, 191, 0.12)' : `rgba(var(--chakra-colors-${props.colorScheme}-500-raw), 0.12)`
          )(props),
          borderColor: props.colorScheme === 'brand' ? 'brand.600' : `${props.colorScheme}.600`,
          transform: 'translateY(-2px)',
          boxShadow: 'sm',
        },
        _active: {
          bg: mode(
            props.colorScheme === 'brand' ? 'brand.100' : `${props.colorScheme}.100`,
            props.colorScheme === 'brand' ? 'rgba(76, 81, 191, 0.24)' : `rgba(var(--chakra-colors-${props.colorScheme}-500-raw), 0.24)`
          )(props),
          transform: 'translateY(0)',
        },
        transition: 'all 0.2s',
      }),
      ghost: (props: any) => ({
        color: mode(
          props.colorScheme === 'brand' ? 'brand.500' : `${props.colorScheme}.500`,
          props.colorScheme === 'brand' ? 'brand.300' : `${props.colorScheme}.300`
        )(props),
        _hover: {
          bg: mode(
            props.colorScheme === 'brand' ? 'brand.50' : `${props.colorScheme}.50`,
            props.colorScheme === 'brand' ? 'rgba(76, 81, 191, 0.12)' : `rgba(var(--chakra-colors-${props.colorScheme}-500-raw), 0.12)`
          )(props),
          transform: 'translateY(-2px)',
        },
        _active: {
          bg: mode(
            props.colorScheme === 'brand' ? 'brand.100' : `${props.colorScheme}.100`,
            props.colorScheme === 'brand' ? 'rgba(76, 81, 191, 0.24)' : `rgba(var(--chakra-colors-${props.colorScheme}-500-raw), 0.24)`
          )(props),
          transform: 'translateY(0)',
        },
        transition: 'all 0.2s',
      }),
      gradient: {
        bgGradient: 'linear(to-r, brand.500, accent.500)',
        color: 'white',
        _hover: {
          bgGradient: 'linear(to-r, brand.600, accent.600)',
          transform: 'translateY(-2px)',
          boxShadow: 'md',
        },
        _active: {
          bgGradient: 'linear(to-r, brand.700, accent.700)',
          transform: 'translateY(0)',
        },
        transition: 'all 0.2s',
      },
    },
    defaultProps: {
      colorScheme: 'brand',
    },
  },
  Card: {
    baseStyle: (props: any) => ({
      container: {
        bg: mode('white', 'gray.800')(props),
        boxShadow: 'md',
        borderRadius: 'lg',
        overflow: 'hidden',
        transition: 'all 0.2s ease-in-out',
        _hover: {
          boxShadow: 'lg',
          transform: 'translateY(-4px)',
        },
      },
      header: {
        py: 4,
        px: 6,
      },
      body: {
        py: 4,
        px: 6,
      },
      footer: {
        py: 4,
        px: 6,
      },
    }),
  },
  Badge: {
    baseStyle: {
      textTransform: 'normal',
      fontWeight: 'medium',
    },
  },
  Input: {
    variants: {
      filled: (props: any) => ({
        field: {
          bg: mode('gray.100', 'whiteAlpha.100')(props),
          _hover: {
            bg: mode('gray.200', 'whiteAlpha.200')(props),
          },
          _focus: {
            bg: mode('white', 'whiteAlpha.100')(props),
            borderColor: 'brand.500',
          },
        },
      }),
    },
    defaultProps: {
      variant: 'filled',
    },
  },
  Heading: {
    baseStyle: {
      fontWeight: 'bold',
    },
  },
  Modal: {
    baseStyle: (props: any) => ({
      dialog: {
        bg: mode('white', 'gray.800')(props),
        borderRadius: 'xl',
        boxShadow: '2xl',
      },
    }),
  },
  Tabs: {
    variants: {
      'soft-rounded': (props: any) => ({
        tab: {
          borderRadius: 'full',
          fontWeight: 'medium',
          color: mode('gray.600', 'gray.400')(props),
          _selected: {
            color: mode('white', 'white')(props),
            bg: mode('brand.500', 'brand.500')(props),
          },
        },
      }),
      enclosed: (props: any) => ({
        tab: {
          _selected: {
            color: mode('brand.500', 'brand.400')(props),
          },
        },
      }),
    },
  },
  Tooltip: {
    baseStyle: (props: any) => ({
      bg: mode('gray.800', 'gray.200')(props),
      color: mode('white', 'gray.800')(props),
      borderRadius: 'md',
      px: 3,
      py: 2,
      fontSize: 'sm',
      boxShadow: 'md',
    }),
  },
};

// Custom styles
const styles = {
  global: (props: any) => ({
    body: {
      bg: mode('gray.50', 'gray.900')(props),
      color: mode('gray.800', 'whiteAlpha.900')(props),
    },
    '::-webkit-scrollbar': {
      width: '8px',
      height: '8px',
    },
    '::-webkit-scrollbar-track': {
      background: 'transparent',
    },
    '::-webkit-scrollbar-thumb': {
      background: mode('rgba(0, 0, 0, 0.2)', 'rgba(255, 255, 255, 0.2)')(props),
      borderRadius: '20px',
    },
    '::-webkit-scrollbar-thumb:hover': {
      background: mode('rgba(0, 0, 0, 0.3)', 'rgba(255, 255, 255, 0.3)')(props),
    },
  }),
};

// Create the theme configuration
const theme = extendTheme({
  colors,
  fonts,
  components,
  styles,
  config,
  shadows: {
    outline: '0 0 0 3px rgba(76, 81, 191, 0.6)',
  },
  radii: {
    sm: '0.25rem',
    md: '0.5rem',
    lg: '0.75rem',
    xl: '1rem',
    '2xl': '1.5rem',
  },
  breakpoints: {
    sm: '30em',
    md: '48em',
    lg: '62em',
    xl: '80em',
    '2xl': '96em',
  },
});

export default theme; 