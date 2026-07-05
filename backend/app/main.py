from app.core.llm_client import generate_cover_letter
from app.core.llm_client import generate_linkedin_suggestions
from app.core.llm_client import rewrite_resume_section
from app.core.llm_client import generate_roadmap
from app.core.scoring import calculate_role_match, calculate_ats_score
from app.core.llm_client import get_recruiter_feedback
from app.core.llm_client import recommend_projects
from app.core.resume_parser import extract_text
from app.core.llm_client import parse_resume_with_ai
from app.core.llm_client import generate_interview_questions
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
@app.get("/roles")
def get_roles():
    result = supabase.table("role_taxonomy").select("role_name").execute()
    return {"roles": [r["role_name"] for r in result.data]}
@app.post("/analysis/score/{resume_id}")
async def score_resume(resume_id: str, role_name: str, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    # Fetch resume
    resume_result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not resume_result.data:
        return {"error": "Resume not found or access denied"}

    parsed_resume = resume_result.data[0]["parsed_json"]
    if not parsed_resume:
        return {"error": "Resume not parsed yet. Call /resume/parse first."}

    # Fetch taxonomy for the role
    taxonomy_result = supabase.table("role_taxonomy").select("*").eq("role_name", role_name).execute()
    if not taxonomy_result.data:
        return {"error": f"Role '{role_name}' not found in taxonomy"}

    taxonomy = taxonomy_result.data[0]

    # Deterministic scoring
    role_match_data = calculate_role_match(parsed_resume, taxonomy)
    ats_score = calculate_ats_score(parsed_resume)

    # AI-based recruiter scoring
    recruiter_feedback = get_recruiter_feedback(parsed_resume, role_name)

    overall_score = round(
        (ats_score + role_match_data["role_match_percentage"] + recruiter_feedback.get("recruiter_score", 0)) / 3
    )

    analysis = {
        "resume_id": resume_id,
        "role": role_name,
        "ats_score": ats_score,
        "role_match_percentage": role_match_data["role_match_percentage"],
        "recruiter_score": recruiter_feedback.get("recruiter_score", 0),
        "overall_score": overall_score,
        "matched_skills": role_match_data["matched_skills"],
        "missing_skills": role_match_data["missing_skills"],
        "matched_certifications": role_match_data["matched_certifications"],
        "missing_certifications": role_match_data["missing_certifications"],
        "career_level": recruiter_feedback.get("career_level", ""),
        "strengths": recruiter_feedback.get("strengths", []),
        "weaknesses": recruiter_feedback.get("weaknesses", []),
        "resume_summary": recruiter_feedback.get("resume_summary", ""),
    }

    # Save analysis to DB
    supabase.table("analyses").insert(analysis).execute()

    return analysis
@app.post("/resume/rewrite/{resume_id}")
async def rewrite_resume(resume_id: str, role_name: str, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    resume_result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not resume_result.data:
        return {"error": "Resume not found or access denied"}

    parsed_resume = resume_result.data[0]["parsed_json"]
    if not parsed_resume:
        return {"error": "Resume not parsed yet. Call /resume/parse first."}

    rewritten = rewrite_resume_section(parsed_resume, role_name)

    return {"resume_id": resume_id, "role": role_name, "rewritten": rewritten}
@app.post("/roadmap/generate/{resume_id}")
async def create_roadmap(resume_id: str, role_name: str, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    resume_result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not resume_result.data:
        return {"error": "Resume not found or access denied"}

    parsed_resume = resume_result.data[0]["parsed_json"]
    if not parsed_resume:
        return {"error": "Resume not parsed yet."}

    # Get latest analysis for this resume to reuse missing skills/certs
    analysis_result = (
        supabase.table("analyses")
        .select("*")
        .eq("resume_id", resume_id)
        .eq("role", role_name)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    if not analysis_result.data:
        return {"error": "No analysis found. Run scoring first."}

    missing_skills = analysis_result.data[0]["missing_skills"]
    missing_certifications = analysis_result.data[0]["missing_certifications"]

    roadmap = generate_roadmap(parsed_resume, role_name, missing_skills, missing_certifications)

    return {"resume_id": resume_id, "role": role_name, "roadmap": roadmap}
@app.post("/projects/recommend/{resume_id}")
async def get_project_recommendations(resume_id: str, role_name: str, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    resume_result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not resume_result.data:
        return {"error": "Resume not found or access denied"}

    analysis_result = (
        supabase.table("analyses")
        .select("*")
        .eq("resume_id", resume_id)
        .eq("role", role_name)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    if not analysis_result.data:
        return {"error": "No analysis found. Run scoring first."}

    missing_skills = analysis_result.data[0]["missing_skills"]

    recommendations = recommend_projects(missing_skills, role_name)

    return {"resume_id": resume_id, "role": role_name, "recommendations": recommendations}
@app.post("/interview/questions/{resume_id}")
async def get_interview_questions(resume_id: str, role_name: str, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    resume_result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not resume_result.data:
        return {"error": "Resume not found or access denied"}

    parsed_resume = resume_result.data[0]["parsed_json"]
    if not parsed_resume:
        return {"error": "Resume not parsed yet."}

    questions = generate_interview_questions(parsed_resume, role_name)

    return {"resume_id": resume_id, "role": role_name, "questions": questions}
@app.post("/coverletter/generate/{resume_id}")
async def create_cover_letter(resume_id: str, role_name: str, company_name: str = "", creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    resume_result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not resume_result.data:
        return {"error": "Resume not found or access denied"}

    parsed_resume = resume_result.data[0]["parsed_json"]
    if not parsed_resume:
        return {"error": "Resume not parsed yet."}

    result = generate_cover_letter(parsed_resume, role_name, company_name)

    return {"resume_id": resume_id, "role": role_name, "company_name": company_name, "cover_letter": result.get("cover_letter", "")}

@app.post("/linkedin/suggest/{resume_id}")
async def get_linkedin_suggestions(resume_id: str, role_name: str, creds=Depends(clerk_auth_guard)):
    user_id = creds.decoded.get("sub")

    resume_result = supabase.table("resumes").select("*").eq("id", resume_id).eq("user_id", user_id).execute()
    if not resume_result.data:
        return {"error": "Resume not found or access denied"}

    parsed_resume = resume_result.data[0]["parsed_json"]
    if not parsed_resume:
        return {"error": "Resume not parsed yet. Call /resume/parse first."}

    suggestions = generate_linkedin_suggestions(parsed_resume, role_name)

    return {"resume_id": resume_id, "role": role_name, "suggestions": suggestions}