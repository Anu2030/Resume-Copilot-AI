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
  const [protectedMsg, setProtectedMsg] = useState("");
  const { getToken, isSignedIn } = useAuth();

  useEffect(() => {
    fetch("http://localhost:8000/health")
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("backend not reachable"));
  }, []);

  const callProtectedRoute = async () => {
    const token = await getToken();
    const res = await fetch("http://localhost:8000/protected", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setProtectedMsg(JSON.stringify(data));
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
        <button
          onClick={callProtectedRoute}
          className="px-4 py-2 bg-green-600 text-white rounded"
        >
          Call Protected Route
        </button>
        {protectedMsg && <p>{protectedMsg}</p>}
      </Show>
    </main>
  );
}