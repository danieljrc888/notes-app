"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getToken, setToken } from "@/lib/auth";

export default function AuthPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (getToken()) router.replace("/notes");
    else setReady(true);
  }, [router]);

  if (!ready) return null;

  return (
    <AuthForm
      onAuthed={(token) => {
        setToken(token);
        router.replace("/notes");
      }}
    />
  );
}
