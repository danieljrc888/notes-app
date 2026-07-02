"use client";

import { useState } from "react";
import Image from "next/image";
import { api, ApiError } from "@/lib/api";
import { EyeIcon } from "./icons";
import styles from "./AuthForm.module.css";

type Mode = "login" | "signup";

export default function AuthForm({ onAuthed }: { onAuthed: (token: string) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = isLogin ? await api.login(email, password) : await api.signup(email, password);
      onAuthed(res.token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the server. Try again.");
      setSubmitting(false);
    }
  }

  function toggleMode() {
    setMode(isLogin ? "signup" : "login");
    setError("");
  }

  return (
    <form className={styles.screen} onSubmit={submit}>
      <Image
        src="/assets/note-art.png"
        alt=""
        width={500}
        height={499}
        priority
        className={styles.art}
      />
      <h1 className={styles.title}>{isLogin ? "Yay, You're Back!" : "Yay, New Friend!"}</h1>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        className={styles.input}
        required
      />
      <div className={styles.pwWrap}>
        <input
          type={showPw ? "text" : "password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className={`${styles.input} ${styles.pwInput}`}
          required
        />
        <button
          type="button"
          className={styles.eye}
          onClick={() => setShowPw((v) => !v)}
          aria-label={showPw ? "Hide password" : "Show password"}
        >
          <EyeIcon />
        </button>
      </div>
      {error && <span className={styles.error}>{error}</span>}
      <button type="submit" className={styles.submit} disabled={submitting}>
        {isLogin ? "Login" : "Sign Up"}
      </button>
      <button type="button" className={styles.toggle} onClick={toggleMode}>
        {isLogin ? "Oops! I've never been here before" : "We're already friends!"}
      </button>
    </form>
  );
}
