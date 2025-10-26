import { useState, useRef, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Input,
  IconButton,
  Text,
  useToast,
  Avatar,
  Spinner,
  Button
} from '@chakra-ui/react';
import { FiSend } from '@react-icons/all-files/fi/FiSend';
import { FiRefreshCcw } from '@react-icons/all-files/fi/FiRefreshCcw';
import { useAuth } from '../src/contexts/AuthContext';
import axios from 'axios';

interface Message {
  id: string; 
  text: string;
  sender: 'user' | 'bot';
  type?: string;
  nextSteps?: string[];
  timestamp: Date;
}

export default function ChatInterface({ jobContext = {} }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const { user } = useAuth();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await axios.post('/api/chat', {
        message: input,
        userId: user?.id,
        context: jobContext
      });

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.data.message,
        sender: 'bot',
        type: response.data.type,
        nextSteps: response.data.next_steps,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to get response from chatbot',
        status: 'error',
        duration: 5000,
        isClosable: true
      });
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    axios.post('/api/chat/clear', { userId: user?.id })
      .catch(error => console.error('Failed to clear chat history:', error));
  };

  return (
    <Box h="600px" border="1px" borderColor="gray.200" borderRadius="lg">
      <VStack h="full" spacing={0}>
        {/* Header */}
        <HStack 
          w="full" 
          p={4} 
          borderBottom="1px" 
          borderColor="gray.200"
          justify="space-between"
        >
          <Text fontWeight="bold">AI Assistant</Text>
          <IconButton
            aria-label="Clear chat"
            icon={<FiRefreshCcw />}
            size="sm"
            variant="ghost"
            onClick={clearChat}
          />
        </HStack>

        {/* Messages Area */}
        <VStack
          flex={1}
          w="full"
          p={4}
          overflowY="auto"
          spacing={4}
          align="stretch"
        >
          {messages.map((message) => (
            <HStack
              key={message.id}
              align="start"
              justify={message.sender === 'user' ? 'flex-end' : 'flex-start'}
            >
              {message.sender === 'bot' && (
                <Avatar size="sm" name="AI Assistant" bg="blue.500" />
              )}
              <Box
                maxW="80%"
                bg={message.sender === 'user' ? 'blue.500' : 'gray.100'}
                color={message.sender === 'user' ? 'white' : 'black'}
                py={2}
                px={4}
                borderRadius="lg"
              >
                <Text>{message.text}</Text>
                {message.nextSteps && message.nextSteps.length > 0 && (
                  <VStack mt={2} align="start">
                    {message.nextSteps.map((step, index) => (
                      <Button
                        key={index}
                        size="sm"
                        variant="outline"
                        colorScheme={message.sender === 'user' ? 'white' : 'blue'}
                        onClick={() => setInput(step)}
                      >
                        {step}
                      </Button>
                    ))}
                  </VStack>
                )}
              </Box>
              {message.sender === 'user' && (
                <Avatar 
                  size="sm" 
                  name={user?.name} 
                  src={user?.avatar}
                />
              )}
            </HStack>
          ))}
          {isLoading && (
            <HStack>
              <Avatar size="sm" name="AI Assistant" bg="blue.500" />
              <Spinner size="sm" />
            </HStack>
          )}
          <div ref={messagesEndRef} />
        </VStack>

        {/* Input Area */}
        <Box w="full" p={4} borderTop="1px" borderColor="gray.200">
          <form onSubmit={handleSubmit}>
            <HStack>
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                disabled={isLoading}
              />
              <IconButton
                type="submit"
                aria-label="Send message"
                icon={<FiSend />}
                colorScheme="blue"
                disabled={isLoading}
              />
            </HStack>
          </form>
        </Box>
      </VStack>
    </Box>
  );
}