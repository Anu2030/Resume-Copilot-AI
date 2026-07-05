from app.core.resume_parser import extract_text
from app.core.llm_client import parse_resume_with_ai

from fastapi import FastAPI, Depends, Request, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from app.core.auth import clerk_auth_guard
from app.core.supabase_client import supabase
import uuid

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

@app.post("/resume/upload")
async def upload_resume(
    file: UploadFile = File(...),
    creds=Depends(clerk_auth_guard),
):
    user_id = creds.decoded.get("sub")

    # Read file content
    file_bytes = await file.read()

    # Create a unique file path: userid/uuid_filename
    unique_name = f"{user_id}/{uuid.uuid4()}_{file.filename}"

    # Upload to Supabase Storage
    supabase.storage.from_("resumes").upload(unique_name, file_bytes)

    # Get public/signed URL (bucket is private, so we create a signed URL)
    signed_url_response = supabase.storage.from_("resumes").create_signed_url(
        unique_name, 3600  # valid for 1 hour
    )
    file_url = signed_url_response.get("signedURL") or signed_url_response.get("signedUrl")

    # Insert record into database
    result = supabase.table("resumes").insert({
        "user_id": user_id,
        "file_name": file.filename,
        "file_url": file_url,
    }).execute()

    return {"message": "Resume uploaded successfully", "data": result.data}
@app.post("/resume/parse/{resume_id}")
async def parse_resume(resume_id: str, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    # Fetch resume record from DB
    result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not result.data:
        return {"error": "Resume not found or access denied"}

    resume_record = result.data[0]
    file_name = resume_record["file_name"]

    # Re-download the file from storage using its stored path
    # (we stored it as user_id/uuid_filename during upload)
    storage_path = f"{user_id}/" + resume_record["file_url"].split(f"{user_id}/")[1].split("?")[0]

    file_bytes = supabase.storage.from_("resumes").download(storage_path)

    # Extract raw text
    raw_text = extract_text(file_bytes, file_name)

    # Parse with AI
    parsed_json = parse_resume_with_ai(raw_text)

    # Update DB record
    supabase.table("resumes").update({
        "raw_text": raw_text,
        "parsed_json": parsed_json,
    }).eq("id", resume_id).execute()

    return {"message": "Resume parsed successfully", "parsed_json": parsed_json}