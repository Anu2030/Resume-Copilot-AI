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