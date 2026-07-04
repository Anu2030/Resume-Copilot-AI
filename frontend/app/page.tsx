"use client";
import { useEffect, useState } from "react";

export default function Home() {
  const [status, setStatus] = useState("loading...");

  useEffect(() => {
    fetch("http://localhost:8000/health")
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("backend not reachable"));
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-xl">Backend says: {status}</h1>
    </main>
  );
}