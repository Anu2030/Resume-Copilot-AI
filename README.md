# Career Copilot AI

Career Copilot AI is an end-to-end, AI-powered web application designed to be much more than a simple ATS resume checker. It acts as a personal career mentor by analyzing your resume, comparing it against real-world role taxonomies, and generating highly personalized, actionable career artifacts.

## 🚀 Features

- **Resume Parsing:** Extracts structured data (skills, experience, education, projects) from uploaded PDFs or DOCX files using AI.
- **Role-Based Scoring:** Generates deterministic ATS scores and AI-powered Recruiter scores by comparing the resume to a target role (e.g., Data Analyst, Software Engineer).
- **Skill Gap Analysis:** Identifies matched and missing skills/certifications for the target role.
- **Resume Rewriter:** Re-writes the summary and experience bullets with strong action verbs and quantified impacts.
- **30/60/90 Day Roadmap:** Generates a personalized learning roadmap to bridge skill gaps.
- **Project Recommendations:** Suggests 3-5 buildable portfolio projects specifically tailored to the user's missing skills.
- **Interview Preparation:** Generates role-specific, resume-based, technical, and behavioral (STAR) interview questions.
- **Cover Letter Generator:** Drafts a highly personalized cover letter connecting the user's background to a specific role/company.
- **LinkedIn Optimizer:** Provides copy-paste ready suggestions for LinkedIn headlines, about sections, featured content, and networking connection requests.

## 🛠️ Tech Stack

The project is structured as a monorepo with distinct frontend and backend environments:

### Frontend
- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Authentication:** Clerk
- **Deployment Strategy:** Vercel (Ready)

### Backend
- **Framework:** FastAPI (Python)
- **AI / LLMs:** Google Gemini (Primary) & Groq Llama-3 (Fallback)
- **Database:** Supabase PostgreSQL
- **Storage:** Supabase Storage (for resume files)
- **Deployment Strategy:** Render (Ready)

## 💻 Running Locally

### Prerequisites
- Node.js & npm
- Python 3.9+
- Clerk API Keys
- Gemini / Groq API Keys
- Supabase URL & Key

### 1. Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1   # On Windows
pip install -r requirements.txt
```
Create a `.env` file in the `backend/` directory with:
```env
GEMINI_API_KEY=your_key
GROQ_API_KEY=your_key
SUPABASE_URL=your_url
SUPABASE_KEY=your_key
```
Start the backend server:
```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```
Create a `.env.local` file in the `frontend/` directory with:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_key
CLERK_SECRET_KEY=your_key
```
Start the frontend development server:
```bash
npm run dev
```

Your app will be running at `http://localhost:3000` (or 3001 depending on port availability), and the API is accessible at `http://localhost:8000`.

## 📈 Architecture Note
To prevent AI hallucinations, scoring and skill matching rely heavily on a deterministic Database Taxonomy (`role_taxonomy`) rather than relying entirely on LLM world-knowledge. The AI is utilized selectively for extraction, natural language generation, and subjective feedback.