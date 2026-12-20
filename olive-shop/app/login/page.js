"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }
      window.location.href = "/dashboard";
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main style={styles.main}>
      <div style={styles.card}>
        <h1 style={styles.title}>Admin Login</h1>
        <p style={styles.subtitle}>Sign in to view and manage orders</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              style={styles.input}
            />
          </label>
          <label style={styles.label}>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={styles.input}
            />
          </label>
          {error && <p style={styles.error}>{error}</p>}
          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}

const styles = {
  main: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f4f5f0",
    fontFamily: "system-ui, sans-serif",
    padding: "20px",
  },
  card: {
    width: "100%",
    maxWidth: "380px",
    background: "#fff",
    border: "1px solid #dcdfd0",
    borderRadius: "12px",
    padding: "28px",
    boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
  },
  title: {
    margin: "0 0 6px",
    fontSize: "1.5rem",
    color: "#222",
  },
  subtitle: {
    margin: "0 0 20px",
    fontSize: "0.92rem",
    color: "#555",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontSize: "0.9rem",
    fontWeight: 500,
    color: "#333",
  },
  input: {
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #cfd4c0",
    fontSize: "0.95rem",
    fontFamily: "inherit",
  },
  error: {
    margin: 0,
    padding: "8px 10px",
    borderRadius: "6px",
    background: "#fbe3e1",
    color: "#9e2a2b",
    fontSize: "0.88rem",
  },
  button: {
    marginTop: "4px",
    padding: "11px",
    borderRadius: "8px",
    border: "none",
    background: "#3d5a2b",
    color: "#fff",
    fontSize: "0.95rem",
    fontWeight: 600,
    cursor: "pointer",
  },
};
