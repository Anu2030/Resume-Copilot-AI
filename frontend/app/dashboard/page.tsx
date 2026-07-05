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

export default function Dashboard() {
  const { getToken } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [role, setRole] = useState("Data Analyst");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loadingStep, setLoadingStep] = useState("");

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

    // 1. Upload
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
    const newResumeId = uploadData.data[0].id;
    setResumeId(newResumeId);

    // 2. Parse
    setLoadingStep("Extracting resume details with AI...");
    const token2 = await getToken();
    await fetch(`http://localhost:8000/resume/parse/${newResumeId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token2}` },
    });

    // 3. Score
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

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Career Copilot AI — Dashboard</h1>
        <UserButton />
      </div>

      {/* Upload Section */}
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

      {/* Results Section */}
      {analysis && (
        <div className="flex flex-col gap-6 max-w-4xl">
          {/* Score Cards */}
          <div className="flex gap-4 flex-wrap">
            <ScoreCard label="Overall" value={analysis.overall_score} />
            <ScoreCard label="ATS Score" value={analysis.ats_score} />
            <ScoreCard label="Role Match" value={analysis.role_match_percentage} />
            <ScoreCard label="Recruiter Score" value={analysis.recruiter_score} />
          </div>

          {/* Summary */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold mb-2">
              Recruiter's Take ({analysis.career_level})
            </h3>
            <p className="text-gray-700">{analysis.resume_summary}</p>
          </div>

          {/* Strengths & Weaknesses */}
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

          {/* Skill Gap Analysis */}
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
        </div>
      )}
    </main>
  );
}