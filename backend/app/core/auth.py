import os
from fastapi_clerk_auth import ClerkConfig, ClerkHTTPBearer
from dotenv import load_dotenv

load_dotenv()

clerk_config = ClerkConfig(jwks_url=os.getenv("CLERK_JWKS_URL"))
clerk_auth_guard = ClerkHTTPBearer(config=clerk_config)