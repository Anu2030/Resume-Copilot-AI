import os
import json
from google import genai
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))


def call_llm(prompt: str, model: str = "gemini") -> str:
    """Single entrypoint for all LLM calls. Swap providers here only."""
    try:
        if model == "gemini":
            response = gemini_client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
            )
            return response.text
        else:
            resp = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
            )
            return resp.choices[0].message.content
    except Exception as e:
        if model == "gemini":
            return call_llm(prompt, model="groq")
        raise e


def parse_resume_with_ai(raw_text: str) -> dict:
    prompt = f"""
You are an expert resume parser. Extract structured information from the resume text below.

Return ONLY valid JSON (no markdown, no explanation, no backticks) in this exact structure:

{{
  "name": "",
  "email": "",
  "phone": "",
  "summary": "",
  "education": [
    {{"degree": "", "institution": "", "year": ""}}
  ],
  "experience": [
    {{"title": "", "company": "", "duration": "", "description": ""}}
  ],
  "skills": [],
  "projects": [
    {{"title": "", "description": "", "technologies": []}}
  ],
  "certifications": []
}}

Resume text:
\"\"\"
{raw_text}
\"\"\"
"""
    response_text = call_llm(prompt, model="gemini")

    cleaned = response_text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        cleaned = cleaned.replace("json\n", "", 1).replace("json", "", 1)

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return {"error": "Failed to parse AI response", "raw_response": response_text}


def get_recruiter_feedback(parsed_resume: dict, role_name: str) -> dict:
    prompt = f"""
You are an experienced technical recruiter reviewing a resume for the role: {role_name}.

Resume data (JSON):
{json.dumps(parsed_resume, indent=2)}

Give your assessment. Return ONLY valid JSON (no markdown, no backticks) in this exact structure:

{{
  "recruiter_score": 0,
  "career_level": "",
  "strengths": [],
  "weaknesses": [],
  "resume_summary": ""
}}

Rules:
- recruiter_score is 0-100, reflecting overall resume quality, clarity, and impact (not just keyword match)
- career_level should be one of: "Entry-level", "Mid-level", "Senior"
- strengths and weaknesses should be 3-5 specific, actionable bullet points each
- resume_summary is a 2-3 sentence recruiter's take on this candidate
"""
    response_text = call_llm(prompt, model="gemini")
    cleaned = response_text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        cleaned = cleaned.replace("json\n", "", 1).replace("json", "", 1)

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return {"error": "Failed to parse AI response", "raw_response": response_text}
def rewrite_resume_section(parsed_resume: dict, role_name: str) -> dict:
    prompt = f"""
You are an expert resume writer helping a candidate target the role: {role_name}.

Here is their current parsed resume data (JSON):
{json.dumps(parsed_resume, indent=2)}

Rewrite the resume to be more professional, quantified, and recruiter-friendly.
Use strong action verbs, quantify impact wherever plausible, and keep it concise.
Do NOT invent fake companies or degrees — only rephrase and strengthen what's already there.

Return ONLY valid JSON (no markdown, no backticks) in this exact structure:

{{
  "rewritten_summary": "",
  "rewritten_experience": [
    {{"title": "", "company": "", "duration": "", "description": ""}}
  ],
  "rewritten_skills": [],
  "rewritten_projects": [
    {{"title": "", "description": "", "technologies": []}}
  ]
}}
"""
    response_text = call_llm(prompt, model="gemini")
    cleaned = response_text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        cleaned = cleaned.replace("json\n", "", 1).replace("json", "", 1)

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return {"error": "Failed to parse AI response", "raw_response": response_text}