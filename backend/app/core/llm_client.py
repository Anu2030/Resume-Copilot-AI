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
def generate_roadmap(parsed_resume: dict, role_name: str, missing_skills: list, missing_certifications: list) -> dict:
    prompt = f"""
You are a career coach creating a personalized learning roadmap for a candidate targeting the role: {role_name}.

Candidate's current resume summary (JSON):
{json.dumps(parsed_resume, indent=2)}

Missing skills to address: {missing_skills}
Missing certifications to consider: {missing_certifications}

Create a realistic 30/60/90 day roadmap to help this candidate become interview-ready.
Be specific and actionable - name actual topics, tools, or resources to focus on each phase.
Assume the candidate can dedicate about 1-2 hours per day.

Return ONLY valid JSON (no markdown, no backticks) in this exact structure:

{{
  "day_30": {{
    "focus_area": "",
    "goals": [],
    "weekly_breakdown": [
      {{"week": 1, "tasks": []}},
      {{"week": 2, "tasks": []}},
      {{"week": 3, "tasks": []}},
      {{"week": 4, "tasks": []}}
    ]
  }},
  "day_60": {{
    "focus_area": "",
    "goals": [],
    "weekly_breakdown": [
      {{"week": 5, "tasks": []}},
      {{"week": 6, "tasks": []}},
      {{"week": 7, "tasks": []}},
      {{"week": 8, "tasks": []}}
    ]
  }},
  "day_90": {{
    "focus_area": "",
    "goals": [],
    "weekly_breakdown": [
      {{"week": 9, "tasks": []}},
      {{"week": 10, "tasks": []}},
      {{"week": 11, "tasks": []}},
      {{"week": 12, "tasks": []}}
    ]
  }}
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
def recommend_projects(missing_skills: list, role_name: str) -> dict:
    prompt = f"""
You are a career mentor recommending portfolio projects for a candidate targeting the role: {role_name}.

Their missing skills are: {missing_skills}

Recommend 3-5 specific, buildable projects that would help them demonstrate these missing skills.
Prioritize projects that are realistic to complete in 1-3 weeks and would look impressive on GitHub/resume.

Return ONLY valid JSON (no markdown, no backticks) in this exact structure:

{{
  "projects": [
    {{
      "title": "",
      "difficulty": "Beginner/Intermediate/Advanced",
      "technologies": [],
      "dataset": "",
      "learning_outcome": "",
      "github_description": ""
    }}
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
def generate_interview_questions(parsed_resume: dict, role_name: str) -> dict:
    prompt = f"""
You are an interview coach preparing a candidate for a {role_name} interview.

Candidate's resume data (JSON):
{json.dumps(parsed_resume, indent=2)}

Generate interview questions this candidate should prepare for, tailored to their specific background and the target role.

Return ONLY valid JSON (no markdown, no backticks) in this exact structure:

{{
  "hr_questions": [],
  "technical_questions": [],
  "resume_based_questions": [],
  "behavioral_questions": []
}}

Rules:
- hr_questions: 5 general HR/culture-fit questions
- technical_questions: 5-7 role-specific technical questions based on the skills/tools in their resume
- resume_based_questions: 5 questions that specifically probe details from their actual projects/experience (reference specific things they did)
- behavioral_questions: 5 STAR-format behavioral questions relevant to this role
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
def generate_cover_letter(parsed_resume: dict, role_name: str, company_name: str = "") -> dict:
    company_line = f"The candidate is applying to: {company_name}." if company_name else "No specific company was provided — write a general but still personalized letter."

    prompt = f"""
You are an expert cover letter writer helping a candidate apply for the role: {role_name}.

{company_line}

Candidate's resume data (JSON):
{json.dumps(parsed_resume, indent=2)}

Write a compelling, professional cover letter (300-400 words) that:
- Opens with genuine enthusiasm for the specific role
- Highlights 2-3 of their most relevant experiences/projects with concrete detail
- Connects their background directly to what this role likely needs
- Closes with a confident, professional call to action
- Uses a natural, non-generic tone (avoid cliches like "I am writing to express my interest")

Return ONLY valid JSON (no markdown, no backticks) in this exact structure:

{{
  "cover_letter": ""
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


def generate_linkedin_suggestions(parsed_resume: dict, role_name: str) -> dict:
    prompt = f"""
You are a LinkedIn profile optimization expert helping a candidate position themselves for the role: {role_name}.

Candidate's resume data (JSON):
{json.dumps(parsed_resume, indent=2)}

Generate comprehensive, copy-paste-ready LinkedIn profile suggestions tailored to this specific candidate and role.

Return ONLY valid JSON (no markdown, no backticks) in this exact structure:

{{
  "headline_options": ["", "", ""],
  "about_section": "",
  "experience_bullets": [
    {{
      "title": "",
      "company": "",
      "rewritten_bullets": []
    }}
  ],
  "skills_to_add": [],
  "featured_section_ideas": [],
  "networking_cta": ""
}}

Rules:
- headline_options: exactly 3 alternative LinkedIn headlines, each under 220 characters, ordered from most impactful to most conservative. Use the format: [Role] | [Key Differentiator] | [Value Prop or Skill Stack]
- about_section: a compelling 150-200 word first-person About/Summary section. Start with a hook (NOT "I am a..."). Reference 2-3 specific projects or achievements from their resume. End with what they are seeking.
- experience_bullets: for each experience entry in the resume, provide 3-4 rewritten bullets using strong action verbs and quantified impact where plausible (use reasonable estimates if not given). Bullets should start with a verb.
- skills_to_add: a list of exactly 15 skills the candidate should add or pin to their LinkedIn Skills section (mix of what they have + high-value missing skills for this role). Return as plain strings.
- featured_section_ideas: 3-5 specific ideas for what to pin in the LinkedIn Featured section (e.g., "Pin your [project name] GitHub repo", "Write a short article about [specific topic]"). Be concrete, not generic.
- networking_cta: a single concise sentence (under 100 chars) the candidate can use as a LinkedIn connection request message when reaching out to {role_name} professionals. Should feel human, not salesy.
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