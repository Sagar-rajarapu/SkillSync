import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  Box,
  VStack,
  Heading,
  Text,
  Button,
  Code,
  useToast
} from '@chakra-ui/react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    this.setState({
      error,
      errorInfo
    });

    // Here you could send the error to your error reporting service
    // e.g., Sentry, LogRocket, etc.
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <Box p={8}>
          <VStack spacing={4} align="start">
            <Heading size="lg" color="red.500">
              Something went wrong
            </Heading>
            
            <Text>
              An error occurred in this component. Try refreshing the page or contact support if the problem persists.
            </Text>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <Box 
                mt={4} 
                p={4} 
                bg="gray.50" 
                borderRadius="md" 
                w="full"
                overflow="auto"
              >
                <Text fontWeight="bold" mb={2}>
                  Error Details:
                </Text>
                <Code display="block" whiteSpace="pre-wrap">
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack}
                </Code>
              </Box>
            )}

            <Button
              colorScheme="blue"
              onClick={this.handleRetry}
              mt={4}
            >
              Try Again
            </Button>
          </VStack>
        </Box>
      );
    }

    return this.props.children;
  }
}