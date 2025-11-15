from datetime import datetime, timedelta
from passlib.context import CryptContext
from jose import jwt, JWTError
import os
import bcrypt

# ------------------------------
# Password Hashing
# ------------------------------

pwd_context = CryptContext(
    schemes=["bcrypt", "pbkdf2_sha256", "django_pbkdf2_sha256"],  # Support multiple hash formats
    deprecated="auto"
)

def hash_password_direct(password: str) -> str:
    """Hash password using bcrypt directly (fallback)"""
    if isinstance(password, str):
        password = password.encode('utf-8')
    if len(password) > 72:
        password = password[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password, salt).decode('utf-8')

def verify_password_direct(plain_password: str, hashed_password: str) -> bool:
    """Verify password using bcrypt directly (fallback)"""
    if isinstance(plain_password, str):
        plain_password = plain_password.encode('utf-8')
    if isinstance(hashed_password, str):
        hashed_password = hashed_password.encode('utf-8')
    if len(plain_password) > 72:
        plain_password = plain_password[:72]
    return bcrypt.checkpw(plain_password, hashed_password)

def verify_password(plain_password: str, hashed_password: str):
    try:
        # Try passlib first (handles multiple hash formats including pbkdf2)
        return pwd_context.verify(plain_password, hashed_password)
    except (AttributeError, ValueError, Exception) as e:
        # Fallback to direct bcrypt if passlib has issues
        try:
            # Only try bcrypt if it looks like a bcrypt hash
            if hashed_password.startswith('$2b$') or hashed_password.startswith('$2a$'):
                return verify_password_direct(plain_password, hashed_password)
            else:
                # For other formats (like pbkdf2), try passlib again with different context
                print(f"Password hash format not recognized: {hashed_password[:20]}...")
                return False
        except Exception:
            print(f"Password verification error: {e}")
            return False


def get_password_hash(password: str):
    try:
        return pwd_context.hash(password)
    except (AttributeError, ValueError, Exception):
        # Fallback to direct bcrypt if passlib has issues
        return hash_password_direct(password)


# ------------------------------
# JWT Token Generation
# ------------------------------

SECRET_KEY = os.getenv("JWT_SECRET", "your-secret-key-change-this-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 1 day
REFRESH_TOKEN_EXPIRE_DAYS = 7


def create_access_token(user_id: str, expires_delta: timedelta = None):
    """
    Creates a JWT access token from a user_id (string).
    """
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode = {
        "sub": user_id,
        "type": "access",
        "exp": expire
    }

    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def create_refresh_token(user_id: str):
    """
    Creates a JWT refresh token from a user_id (string).
    """
    expire = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)

    to_encode = {
        "sub": user_id,
        "type": "refresh",
        "exp": expire
    }

    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_token(token: str):
    """
    Decodes and validates a JWT token.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None