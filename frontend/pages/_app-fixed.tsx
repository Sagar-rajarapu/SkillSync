import { ChakraProvider, Box, ColorModeScript } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AppProps } from 'next/app';
import '../styles/globals.css';
import { AuthProviderFixed } from '../components/AuthProviderFixed';
import MainLayout from '../src/layout/MainLayout';
import { Inter } from 'next/font/google';
import { useEffect, useState } from 'react';
import { ThemeProvider } from 'next-themes';
import { AnimatePresence } from 'framer-motion';
import Head from 'next/head';
import { Toaster } from 'react-hot-toast';
import { useAuthPersist } from '../hooks/useAuthPersist';
import theme from '../src/theme';
import { SessionProvider } from 'next-auth/react';

// Initialize React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

// If loading a variable font, you don't need to specify the font weight
const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
});

// Log which AuthProvider is being used
console.log('Using fixed AuthProvider');

export default function App({ 
  Component, 
  pageProps,
  router
}: AppProps) {
  // Track if we're on the client to avoid hydration mismatch issues
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Set client-side flag to avoid hydration mismatches
      setIsClient(true);
    }
  }, []);

  return (
    <>
      <Head>
        <title>SkillSync ATS - Smart Recruitment Platform</title>
        <meta name="description" content="AI-powered Applicant Tracking System for modern recruitment" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="icon" href="/img/SkillSync_logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/img/SkillSync_logo.png" />
      </Head>
      
      <style jsx global>{`
        :root {
          --font-inter: ${inter.style.fontFamily};
        }
      `}</style>
      
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ChakraProvider theme={theme}>
            <ColorModeScript initialColorMode="system" />
            <SessionProvider session={pageProps.session}>
              <AuthProviderFixed>
                <main className={`${inter.className} antialiased`}>
                  {/* Only render auth persistence provider on client side */}
                  {isClient && <AuthPersistenceProvider />}
                  
                  {/* Use MainLayout with auth persistence */}
                  <MainLayout>
                    <AnimatePresence mode="wait" initial={false}>
                      {/* Only render the actual page content when on client side to avoid hydration issues */}
                      {isClient ? (
                        <Component {...pageProps} key={router?.pathname} />
                      ) : (
                        <div style={{ height: '100vh' }}></div>
                      )}
                    </AnimatePresence>
                    <Toaster 
                      position="top-right"
                      toastOptions={{
                        duration: 3000,
                        style: {
                          background: 'var(--chakra-colors-gray-800)',
                          color: 'var(--chakra-colors-white)',
                          borderRadius: '8px',
                          fontSize: '14px',
                        },
                      }}
                    />
                  </MainLayout>
                </main>
              </AuthProviderFixed>
            </SessionProvider>
          </ChakraProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </>
  );
}

// Simple component to handle auth persistence across tabs
function AuthPersistenceProvider() {
  // Use our custom hook for cross-tab auth state synchronization
  useAuthPersist();
  
  // This component doesn't render anything
  return null;
} 