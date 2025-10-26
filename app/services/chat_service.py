from typing import Dict, List, Optional
import openai
from core.config import settings

class ChatbotService:
    def __init__(self):
        openai.api_key = settings.OPENAI_API_KEY
        self.conversation_history = {}

    async def get_response(self, 
                          user_id: str, 
                          message: str, 
                          context: Optional[Dict] = None) -> Dict:
        """Generate chatbot response using GPT"""
        try:
            # Initialize conversation history if not exists
            if user_id not in self.conversation_history:
                self.conversation_history[user_id] = []

            # Prepare conversation context
            conversation = self._prepare_conversation(user_id, message, context)
            
            # Generate response
            response = await openai.ChatCompletion.acreate(
                model="gpt-3.5-turbo",
                messages=conversation,
                temperature=0.7,
                max_tokens=150
            )

            # Extract and process response
            bot_message = response.choices[0].message.content
            
            # Update conversation history
            self._update_history(user_id, message, bot_message)

            return {
                "message": bot_message,
                "type": self._determine_response_type(bot_message),
                "next_steps": self._suggest_next_steps(bot_message, context)
            }

        except Exception as e:
            raise Exception(f"Chatbot response generation failed: {str(e)}")

    def _prepare_conversation(self, 
                            user_id: str, 
                            message: str, 
                            context: Optional[Dict]) -> List[Dict]:
        """Prepare conversation context for GPT"""
        conversation = [
            {"role": "system", "content": self._get_system_prompt(context)}
        ]

        # Add conversation history
        for msg in self.conversation_history.get(user_id, []):
            conversation.append(msg)

        # Add current message
        conversation.append({"role": "user", "content": message})
        
        return conversation

    def _get_system_prompt(self, context: Optional[Dict]) -> str:
        """Generate system prompt based on context"""
        base_prompt = """You are an AI assistant for the ATS (Applicant Tracking System).
        Your role is to help candidates with their job applications and provide relevant information.
        Be professional, helpful, and concise in your responses."""

        if context:
            if "job_title" in context:
                base_prompt += f"\nThe candidate is applying for: {context['job_title']}"
            if "required_skills" in context:
                base_prompt += f"\nRequired skills: {', '.join(context['required_skills'])}"

        return base_prompt

    def _update_history(self, user_id: str, user_message: str, bot_message: str):
        """Update conversation history"""
        if len(self.conversation_history.get(user_id, [])) >= 10:
            self.conversation_history[user_id] = self.conversation_history[user_id][2:]
        
        self.conversation_history[user_id].extend([
            {"role": "user", "content": user_message},
            {"role": "assistant", "content": bot_message}
        ])

    def _determine_response_type(self, message: str) -> str:
        """Determine the type of response for UI handling"""
        if "?" in message:
            return "question"
        if any(word in message.lower() for word in ["next", "step", "proceed", "continue"]):
            return "next_step"
        return "information"

    def _suggest_next_steps(self, message: str, context: Optional[Dict]) -> List[str]:
        """Generate suggested next steps based on conversation"""
        next_steps = []
        
        if context and "application_status" in context:
            if context["application_status"] == "incomplete":
                next_steps.append("Complete your application")
            elif context["application_status"] == "submitted":
                next_steps.append("Track your application status")
                next_steps.append("Browse more job opportunities")

        if "question" in self._determine_response_type(message):
            next_steps.append("Ask for clarification")
            
        return next_steps

    def clear_history(self, user_id: str):
        """Clear conversation history for a user"""
        if user_id in self.conversation_history:
            del self.conversation_history[user_id]

def get_chat():
    return {"message": "Chat data from services"}