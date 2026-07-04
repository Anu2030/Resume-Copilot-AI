from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from app.core.auth import clerk_auth_guard

app = FastAPI(title="Career Copilot AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "backend is alive"}

@app.get("/protected")
def protected_route(request: Request, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")
    return {"message": f"Hello, authenticated user {user_id}!"}