from starlette.authentication import AuthenticationBackend, AuthCredentials, SimpleUser
from starlette.requests import Request
from app.core.security import verify_token
from app.models.database import get_db
from app.models.models import UserModel
import logging

logger = logging.getLogger(__name__)

class AuthBackend(AuthenticationBackend):
    async def authenticate(self, request: Request):
        # Skip token verification for registration and login endpoints
        if request.url.path.endswith("/register") or request.url.path.endswith("/login"):
            logger.debug(f"Skipping authentication for auth endpoint: {request.url.path}")
            return None  # No credentials needed for auth endpoints
            
        if "Authorization" not in request.headers:
            return None  # No credentials provided, continue as unauthenticated

        auth = request.headers["Authorization"]
        try:
            scheme, credentials = auth.split()
            if scheme.lower() != 'bearer':
                logger.warning(f"Unsupported authentication scheme: {scheme}")
                return None
            
            # Verify token and get user
            if not credentials:
                logger.warning("Empty credentials provided")
                return None
                
            logger.debug(f"Authenticating token: {credentials[:10]}...")
            try:
                user_id = await verify_token(credentials)
                if not user_id:
                    logger.warning(f"Invalid token used for authentication")
                    return None
            except Exception as token_error:
                logger.error(f"Token verification error: {str(token_error)}")
                return None

            # Get user from database
            try:
                db = next(get_db())
                user = db.query(UserModel).filter(UserModel.id == user_id).first()
                
                if not user:
                    logger.warning(f"User not found for ID: {user_id}")
                    return None

                logger.debug(f"User authenticated: {user.email} with role {user.role}")
                return AuthCredentials([user.role]), SimpleUser(user.email)
            except Exception as db_error:
                logger.error(f"Database error during authentication: {str(db_error)}")
                return None
        except ValueError:
            logger.warning("Invalid authorization header format")
            return None
        except Exception as e:
            logger.error(f"Authentication error: {str(e)}")
            return None
