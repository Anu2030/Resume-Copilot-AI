"use client";
import { useEffect, useState } from "react";
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
  useAuth,
} from "@clerk/nextjs";

export default function Home() {
  const [status, setStatus] = useState("loading...");
  const [uploadMsg, setUploadMsg] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { getToken } = useAuth();

  useEffect(() => {
    fetch("http://localhost:8000/health")
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("backend not reachable"));
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadMsg("Please choose a file first.");
      return;
    }
    setUploadMsg("Uploading...");

    const token = await getToken();
    const formData = new FormData();
    formData.append("file", selectedFile);

    const res = await fetch("http://localhost:8000/resume/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    const data = await res.json();
    setUploadMsg(JSON.stringify(data));
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-xl">Backend says: {status}</h1>

      <Show when="signed-out">
        <div className="flex gap-4">
          <SignInButton mode="modal">
            <button className="px-4 py-2 bg-blue-600 text-white rounded">
              Sign In
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="px-4 py-2 bg-gray-600 text-white rounded">
              Sign Up
            </button>
          </SignUpButton>
        </div>
      </Show>

      <Show when="signed-in">
        <p>You are logged in!</p>
        <UserButton />

        <input type="file" accept=".pdf,.docx" onChange={handleFileChange} />
        <button
          onClick={handleUpload}
          className="px-4 py-2 bg-green-600 text-white rounded"
        >
          Upload Resume
        </button>
        {uploadMsg && <p className="max-w-md break-words text-sm">{uploadMsg}</p>}
      </Show>
    </main>
  );
}