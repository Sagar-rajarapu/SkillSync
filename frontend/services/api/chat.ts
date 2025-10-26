import axios from 'axios';
import { ChatResponse, ErrorResponse } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const sendChatMessage = async (
  message: string,
  userId: string,
  context?: Record<string, any>
): Promise<ChatResponse> => {
  try {
    const response = await axios.post<ChatResponse>(
      `${API_BASE_URL}/api/v1/chat`,
      {
        message,
        user_id: userId,
        context
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const errorResponse = error.response.data as ErrorResponse;
      throw new Error(errorResponse.detail || 'Failed to get chatbot response');
    }
    throw new Error('Failed to get chatbot response');
  }
};

export const clearChatHistory = async (userId: string): Promise<void> => {
  try {
    await axios.post(`${API_BASE_URL}/api/v1/chat/clear`, {
      user_id: userId
    });
  } catch (error) {
    console.error('Failed to clear chat history:', error);
  }
};