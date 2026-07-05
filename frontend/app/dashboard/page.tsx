"use client";
import { useState } from "react";
import { useAuth, UserButton } from "@clerk/nextjs";

type Analysis = {
  ats_score: number;
  role_match_percentage: number;
  recruiter_score: number;
  overall_score: number;
  matched_skills: string[];
  missing_skills: string[];
  matched_certifications: string[];
  missing_certifications: string[];
  career_level: string;
  strengths: string[];
  weaknesses: string[];
  resume_summary: string;
};

function ScoreCard({ label, value }: { label: string; value: number }) {
  const color =
    value >= 75 ? "bg-green-500" : value >= 50 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center gap-2 w-40">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function RoadmapPhase({ title, phase }: { title: string; phase: any }) {
  if (!phase) return null;
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <h4 className="font-semibold text-indigo-700 mb-2">{title}</h4>
      <p className="text-sm text-gray-600 mb-2">
        <span className="font-medium">Focus:</span> {phase.focus_area}
      </p>
      <ul className="list-disc list-inside text-sm text-gray-700 mb-3">
        {phase.goals?.map((g: string, i: number) => (
          <li key={i}>{g}</li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        {phase.weekly_breakdown?.map((w: any, i: number) => (
          <div key={i} className="text-xs bg-white p-2 rounded border">
            <p className="font-medium">Week {w.week}</p>
            <ul className="list-disc list-inside text-gray-600">
              {w.tasks?.map((t: string, j: number) => (
                <li key={j}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuestionList({ title, questions, color }: { title: string; questions: string[]; color: string }) {
  if (!questions || questions.length === 0) return null;
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <h4 className={`font-semibold mb-2 ${color}`}>{title}</h4>
      <ol className="list-decimal list-inside text-sm text-gray-700 space-y-2">
        {questions.map((q, i) => (
          <li key={i}>{q}</li>
        ))}
      </ol>
    </div>
  );
}

export default function Dashboard() {
  const { getToken } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [role, setRole] = useState("Data Analyst");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loadingStep, setLoadingStep] = useState("");
  const [rewrite, setRewrite] = useState<any>(null);
  const [rewriteLoading, setRewriteLoading] = useState(false);
  const [roadmap, setRoadmap] = useState<any>(null);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [projects, setProjects] = useState<any[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [interviewQuestions, setInterviewQuestions] = useState<any>(null);
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [coverLetterLoading, setCoverLetterLoading] = useState(false);
  const [linkedinSuggestions, setLinkedinSuggestions] = useState<any>(null);
  const [linkedinLoading, setLinkedinLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAbout, setCopiedAbout] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const runFullPipeline = async () => {
    if (!selectedFile) {
      alert("Choose a resume file first.");
      return;
    }

    setLoadingStep("Uploading resume...");
    const token1 = await getToken();
    const formData = new FormData();
    formData.append("file", selectedFile);
    const uploadRes = await fetch("http://localhost:8000/resume/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${token1}` },
      body: formData,
    });
    const uploadData = await uploadRes.json();

    if (!uploadData.data || uploadData.data.length === 0) {
      alert(`Upload failed: ${uploadData.error || uploadData.message || "Unknown error. Check that the backend is running and you are signed in."}`);
      setLoadingStep("");
      return;
    }

    const newResumeId = uploadData.data[0].id;
    setResumeId(newResumeId);

    setLoadingStep("Extracting resume details with AI...");
    const token2 = await getToken();
    await fetch(`http://localhost:8000/resume/parse/${newResumeId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token2}` },
    });

    setLoadingStep("Scoring resume against role requirements...");
    const token3 = await getToken();
    const scoreRes = await fetch(
      `http://localhost:8000/analysis/score/${newResumeId}?role_name=${encodeURIComponent(role)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token3}` },
      }
    );
    const scoreData = await scoreRes.json();
    setAnalysis(scoreData);
    setLoadingStep("");
  };

  const handleRewrite = async () => {
    if (!resumeId) {
      alert("Analyze a resume first.");
      return;
    }
    setRewriteLoading(true);
    const token = await getToken();
    const res = await fetch(
      `http://localhost:8000/resume/rewrite/${resumeId}?role_name=${encodeURIComponent(role)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const data = await res.json();
    setRewrite(data.rewritten);
    setRewriteLoading(false);
  };

  const handleRoadmap = async () => {
    if (!resumeId) {
      alert("Analyze a resume first.");
      return;
    }
    setRoadmapLoading(true);
    const token = await getToken();
    const res = await fetch(
      `http://localhost:8000/roadmap/generate/${resumeId}?role_name=${encodeURIComponent(role)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const data = await res.json();
    setRoadmap(data.roadmap);
    setRoadmapLoading(false);
  };

  const handleProjectRecommendations = async () => {
    if (!resumeId) {
      alert("Analyze a resume first.");
      return;
    }
    setProjectsLoading(true);
    const token = await getToken();
    const res = await fetch(
      `http://localhost:8000/projects/recommend/${resumeId}?role_name=${encodeURIComponent(role)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const data = await res.json();
    setProjects(data.recommendations?.projects || []);
    setProjectsLoading(false);
  };

  const handleInterviewQuestions = async () => {
    if (!resumeId) {
      alert("Analyze a resume first.");
      return;
    }
    setInterviewLoading(true);
    const token = await getToken();
    const res = await fetch(
      `http://localhost:8000/interview/questions/${resumeId}?role_name=${encodeURIComponent(role)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const data = await res.json();
    setInterviewQuestions(data.questions);
    setInterviewLoading(false);
  };

  const handleCoverLetter = async () => {
    if (!resumeId) {
      alert("Analyze a resume first.");
      return;
    }
    setCoverLetterLoading(true);
    const token = await getToken();
    const res = await fetch(
      `http://localhost:8000/coverletter/generate/${resumeId}?role_name=${encodeURIComponent(
        role
      )}&company_name=${encodeURIComponent(companyName)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const data = await res.json();
    setCoverLetter(data.cover_letter || "");
    setCoverLetterLoading(false);
  };

  const handleLinkedIn = async () => {
    if (!resumeId) {
      alert("Analyze a resume first.");
      return;
    }
    setLinkedinLoading(true);
    const token = await getToken();
    const res = await fetch(
      `http://localhost:8000/linkedin/suggest/${resumeId}?role_name=${encodeURIComponent(role)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const data = await res.json();
    setLinkedinSuggestions(data.suggestions || null);
    setLinkedinLoading(false);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyAbout = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAbout(true);
    setTimeout(() => setCopiedAbout(false), 2000);
  };

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Career Copilot AI — Dashboard</h1>
        <UserButton />
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6 flex flex-col gap-4 max-w-xl">
        <h2 className="font-semibold text-lg">Upload Your Resume</h2>
        <input type="file" accept=".pdf,.docx" onChange={handleFileChange} />

        <label className="text-sm text-gray-600">Target Role</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="border rounded px-3 py-2"
        >
          <option>Data Analyst</option>
          <option>Data Scientist</option>
          <option>ML Engineer</option>
          <option>Software Engineer</option>
          <option>Product Manager</option>
          <option>Business Analyst</option>
          <option>UI/UX Designer</option>
          <option>DevOps Engineer</option>
        </select>

        <button
          onClick={runFullPipeline}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Analyze Resume
        </button>

        {loadingStep && (
          <p className="text-sm text-blue-600 animate-pulse">{loadingStep}</p>
        )}
      </div>

      {analysis && (
        <div className="flex flex-col gap-6 max-w-4xl">
          <div className="flex gap-4 flex-wrap">
            <ScoreCard label="Overall" value={analysis.overall_score} />
            <ScoreCard label="ATS Score" value={analysis.ats_score} />
            <ScoreCard label="Role Match" value={analysis.role_match_percentage} />
            <ScoreCard label="Recruiter Score" value={analysis.recruiter_score} />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold mb-2">
              Recruiter's Take ({analysis.career_level})
            </h3>
            <p className="text-gray-700">{analysis.resume_summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold mb-2 text-green-700">Strengths</h3>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                {analysis.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold mb-2 text-red-700">Weaknesses</h3>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                {analysis.weaknesses.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold mb-4">Skill Gap Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">
                  Matched Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {analysis.matched_skills.map((s, i) => (
                    <span
                      key={i}
                      className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">
                  Missing Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {analysis.missing_skills.map((s, i) => (
                    <span
                      key={i}
                      className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {analysis.missing_certifications.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-600 mb-2">
                  Recommended Certifications
                </p>
                <div className="flex flex-wrap gap-2">
                  {analysis.missing_certifications.map((c, i) => (
                    <span
                      key={i}
                      className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Resume Rewrite */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">AI-Rewritten Resume</h3>
              <button
                onClick={handleRewrite}
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm"
              >
                {rewriteLoading ? "Rewriting..." : "Rewrite Resume"}
              </button>
            </div>

            {rewrite && (
              <div className="flex flex-col gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Rewritten Summary
                  </p>
                  <p className="text-gray-800 text-sm bg-gray-50 p-3 rounded">
                    {rewrite.rewritten_summary}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Rewritten Experience
                  </p>
                  {rewrite.rewritten_experience?.map((exp: any, i: number) => (
                    <div key={i} className="bg-gray-50 p-3 rounded mb-2 text-sm">
                      <p className="font-medium">
                        {exp.title} — {exp.company} ({exp.duration})
                      </p>
                      <p className="text-gray-700 whitespace-pre-line">
                        {exp.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Rewritten Skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {rewrite.rewritten_skills?.map((s: string, i: number) => (
                      <span
                        key={i}
                        className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Rewritten Projects
                  </p>
                  {rewrite.rewritten_projects?.map((proj: any, i: number) => (
                    <div key={i} className="bg-gray-50 p-3 rounded mb-2 text-sm">
                      <p className="font-medium">{proj.title}</p>
                      <p className="text-gray-700 whitespace-pre-line">
                        {proj.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Roadmap */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">30/60/90 Day Roadmap</h3>
              <button
                onClick={handleRoadmap}
                className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700 text-sm"
              >
                {roadmapLoading ? "Generating..." : "Generate Roadmap"}
              </button>
            </div>

            {roadmap && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <RoadmapPhase title="First 30 Days" phase={roadmap.day_30} />
                <RoadmapPhase title="Days 31-60" phase={roadmap.day_60} />
                <RoadmapPhase title="Days 61-90" phase={roadmap.day_90} />
              </div>
            )}
          </div>

          {/* Project Recommendations */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Recommended Projects</h3>
              <button
                onClick={handleProjectRecommendations}
                className="px-4 py-2 bg-pink-600 text-white rounded hover:bg-pink-700 text-sm"
              >
                {projectsLoading ? "Finding projects..." : "Recommend Projects"}
              </button>
            </div>

            {projects.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((p, i) => (
                  <div key={i} className="border rounded-lg p-4 flex flex-col gap-2">
                    <div className="flex justify-between items-start">
                      <h4 className="font-medium">{p.title}</h4>
                      <span className="text-xs bg-gray-200 px-2 py-1 rounded-full">
                        {p.difficulty}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {p.technologies?.map((t: string, j: number) => (
                        <span
                          key={j}
                          className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-gray-600">
                      <span className="font-medium">Dataset:</span> {p.dataset}
                    </p>
                    <p className="text-xs text-gray-600">
                      <span className="font-medium">Learning outcome:</span>{" "}
                      {p.learning_outcome}
                    </p>
                    <p className="text-sm text-gray-700 border-t pt-2 mt-1">
                      {p.github_description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interview Questions */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Interview Preparation</h3>
              <button
                onClick={handleInterviewQuestions}
                className="px-4 py-2 bg-cyan-600 text-white rounded hover:bg-cyan-700 text-sm"
              >
                {interviewLoading ? "Generating..." : "Generate Interview Questions"}
              </button>
            </div>

            {interviewQuestions && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <QuestionList
                  title="HR Questions"
                  questions={interviewQuestions.hr_questions}
                  color="text-blue-700"
                />
                <QuestionList
                  title="Technical Questions"
                  questions={interviewQuestions.technical_questions}
                  color="text-purple-700"
                />
                <QuestionList
                  title="Resume-Based Questions"
                  questions={interviewQuestions.resume_based_questions}
                  color="text-orange-700"
                />
                <QuestionList
                  title="Behavioral Questions"
                  questions={interviewQuestions.behavioral_questions}
                  color="text-green-700"
                />
              </div>
            )}
          </div>

          {/* Cover Letter */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
              <h3 className="font-semibold">Cover Letter Generator</h3>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="Company name (optional)"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="border rounded px-3 py-1.5 text-sm"
                />
                <button
                  onClick={handleCoverLetter}
                  className="px-4 py-2 bg-rose-600 text-white rounded hover:bg-rose-700 text-sm whitespace-nowrap"
                >
                  {coverLetterLoading ? "Writing..." : "Generate Cover Letter"}
                </button>
              </div>
            </div>

            {coverLetter && (
              <p className="text-gray-800 text-sm bg-gray-50 p-4 rounded whitespace-pre-line leading-relaxed">
                {coverLetter}
              </p>
            )}
          </div>

          {/* LinkedIn Optimizer */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-semibold">LinkedIn Profile Optimizer</h3>
                <p className="text-xs text-gray-500 mt-0.5">AI-generated, copy-paste ready suggestions for every LinkedIn section</p>
              </div>
              <button
                onClick={handleLinkedIn}
                className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm whitespace-nowrap flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                </svg>
                {linkedinLoading ? "Optimizing..." : "Optimize LinkedIn"}
              </button>
            </div>

            {linkedinSuggestions && (
              <div className="flex flex-col gap-6">

                {/* Headline Options */}
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2">🎯 Headline Options</p>
                  <p className="text-xs text-gray-400 mb-3">Click any headline to copy it to your clipboard</p>
                  <div className="flex flex-col gap-2">
                    {linkedinSuggestions.headline_options?.map((h: string, i: number) => (
                      <button
                        key={i}
                        onClick={() => copyToClipboard(h, i)}
                        className="text-left text-sm border rounded-lg px-4 py-3 hover:bg-blue-50 hover:border-blue-400 transition-colors flex justify-between items-center gap-3 group"
                      >
                        <span className="text-gray-800">{h}</span>
                        <span className="text-xs text-gray-400 group-hover:text-blue-600 shrink-0">
                          {copiedIndex === i ? "✅ Copied!" : "Copy"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* About Section */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-semibold text-gray-700">📝 About / Summary Section</p>
                    <button
                      onClick={() => copyAbout(linkedinSuggestions.about_section)}
                      className="text-xs px-3 py-1 border rounded hover:bg-gray-100 transition-colors"
                    >
                      {copiedAbout ? "✅ Copied!" : "Copy"}
                    </button>
                  </div>
                  <p className="text-sm text-gray-700 bg-gray-50 p-4 rounded-lg leading-relaxed whitespace-pre-line">
                    {linkedinSuggestions.about_section}
                  </p>
                </div>

                {/* Experience Bullets */}
                {linkedinSuggestions.experience_bullets?.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-3">💼 Experience Bullet Rewrites</p>
                    <div className="flex flex-col gap-3">
                      {linkedinSuggestions.experience_bullets.map((exp: any, i: number) => (
                        <div key={i} className="border rounded-lg p-4">
                          <p className="font-medium text-sm text-gray-800 mb-2">
                            {exp.title} <span className="text-gray-500">@ {exp.company}</span>
                          </p>
                          <ul className="list-disc list-inside space-y-1">
                            {exp.rewritten_bullets?.map((b: string, j: number) => (
                              <li key={j} className="text-sm text-gray-700">{b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Skills to Add */}
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2">🛠️ Skills to Add / Pin (Top 15)</p>
                  <div className="flex flex-wrap gap-2">
                    {linkedinSuggestions.skills_to_add?.map((s: string, i: number) => (
                      <span key={i} className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Featured Section Ideas */}
                {linkedinSuggestions.featured_section_ideas?.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">⭐ Featured Section Ideas</p>
                    <ul className="space-y-2">
                      {linkedinSuggestions.featured_section_ideas.map((idea: string, i: number) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                          <span className="text-blue-500 mt-0.5 shrink-0">→</span>
                          {idea}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Networking CTA */}
                {linkedinSuggestions.networking_cta && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm font-semibold text-blue-800 mb-1">🤝 Connection Request Message</p>
                    <p className="text-sm text-blue-700 italic">"{linkedinSuggestions.networking_cta}"</p>
                  </div>
                )}

              </div>
            )}
          </div>

        </div>
      )}
    </main>
  );
}