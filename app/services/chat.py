from typing import Optional, Dict, List
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

class ChatService:
    def __init__(self):
        self.chat_history: Dict[str, List[Dict]] = {}
        self.logger = logging.getLogger(__name__)

    async def process_message(
        self,
        message: str,
        user_id: str,
        context: Optional[Dict] = None
    ) -> Dict:
        """Process incoming chat message and generate response"""
        try:
            # Store message in history
            if user_id not in self.chat_history:
                self.chat_history[user_id] = []
            
            self.chat_history[user_id].append({
                "role": "user",
                "content": message
            })

            # Generate response based on context
            response = await self._generate_response(message, context)
            
            # Store response in history
            self.chat_history[user_id].append({
                "role": "assistant",
                "content": response["message"]
            })

            return response

        except Exception as e:
            self.logger.error(f"Chat processing error: {str(e)}")
            raise

    async def _generate_response(
        self,
        message: str,
        context: Optional[Dict] = None
    ) -> Dict:
        """Generate response using local ML model"""
        try:
            # For now, return simple responses based on keywords
            response = {
                "message": "I understand you're asking about the application process.",
                "type": "information",
                "next_steps": [
                    "Upload your resume",
                    "Search for jobs",
                    "Check application status"
                ]
            }

            if "resume" in message.lower():
                response = {
                    "message": "To submit your resume, go to the upload section and follow the instructions.",
                    "type": "next_step",
                    "next_steps": [
                        "Go to resume upload",
                        "Check resume guidelines",
                        "View supported formats"
                    ]
                }
            elif "status" in message.lower():
                response = {
                    "message": "You can check your application status in the dashboard.",
                    "type": "information",
                    "next_steps": [
                        "View applications",
                        "Check recent updates",
                        "Contact recruiter"
                    ]
                }

            return response

        except Exception as e:
            self.logger.error(f"Response generation error: {str(e)}")
            return {
                "message": "I apologize, but I'm having trouble processing your request.",
                "type": "error"
            }

    async def clear_history(self, user_id: str) -> None:
        """Clear chat history for a user"""
        if user_id in self.chat_history:
            del self.chat_history[user_id]

chat_service = ChatService()

# Export for main.py
async def get_chat_service():
    return chat_service
