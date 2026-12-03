"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { loginWithOtp, loginWithPassword, requestLoginOtp } from "@/lib/auth";
import { clearSession } from "@/lib/auth-storage";
import { ApiError } from "@/lib/api";
import { LoadingButton } from "@/components/loading";

type Mode = "password" | "code";

const isEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const isPhone = (v: string) => /^\+?\d{10,14}$/.test(v);
const clean = (v: string) => {
  const t = v.trim();
  return t.includes("@") ? t.toLowerCase() : t.replace(/[\s-]/g, "");
};

export default function LoginPage() {
  const router = useRouter();
  const { login } = useStore();
  const [mode, setMode] = useState<Mode>("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setCode("");
    setCodeSent(false);
    setCooldown(0);
  }

  function route(role: string) {
    const r = String(role ?? "").toLowerCase().replace(/[\s-]+/g, "_");
    if (r === "super_admin") {
      router.push("/admin");
    } else if (r === "student") {
      login("student"); // keeps the student side working until it moves off the old store
      router.push("/app");
    } else {
      clearSession();
      setError(`Signed in, but the role "${role}" isn't supported on this page yet.`);
    }
  }
  

  async function sendCode() {
    const id = clean(identifier);
    if (!isEmail(id) && !isPhone(id)) return setError("Enter a valid email address or phone number.");
    setError(null);
    setLoading(true);
    try {
      await requestLoginOtp(id);
      setIdentifier(id);
      setCodeSent(true);
      setCooldown(30);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send the code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const id = clean(identifier);
    if (!id) return setError("Enter your email or phone.");

    if (mode === "code" && !codeSent) return sendCode();

    if (mode === "password" && !password) return setError("Enter your password.");
    if (mode === "code" && !/^\d{4,8}$/.test(code.trim())) return setError("Enter the code we sent you.");

    setLoading(true);
    try {
      const session = mode === "password" ? await loginWithPassword(id, password) : await loginWithOtp(id, code.trim());
      route(session.user.role);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const tab = (m: Mode) =>
    "flex-1 rounded-lg px-3 py-2 text-sm font-semibold " +
    (mode === m
      ? "bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-900"
      : "border border-navy-900 text-navy-900 dark:border-gold-500 dark:text-gold-500");

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-black text-navy-900 dark:text-white">Log in</h1>

      <div className="mt-5 flex gap-2" role="group" aria-label="Log in method">
        <button type="button" aria-pressed={mode === "password"} onClick={() => switchMode("password")} className={tab("password")}>Password</button>
        <button type="button" aria-pressed={mode === "code"} onClick={() => switchMode("code")} className={tab("code")}>One-time code</button>
      </div>

      {error ? (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800" role="alert">⛔ {error}</p>
      ) : null}

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="identifier" className="mb-1 block text-sm font-semibold">Email or phone</label>
          <input
            id="identifier"
            className="field"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            disabled={mode === "code" && codeSent}
            autoComplete="username"
          />
        </div>

        {mode === "password" ? (
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-semibold">Password</label>
            <input id="password" type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
        ) : codeSent ? (
          <div>
            <p className="mb-3 rounded-lg bg-navy-50 p-3 text-sm dark:bg-navy-900/60 dark:text-white">
              If an account exists for <strong>{identifier}</strong>, we&apos;ve sent it a code.{" "}
              <button type="button" className="underline" onClick={() => { setCodeSent(false); setCode(""); setError(null); }}>Change</button>
            </p>
            <label htmlFor="code" className="mb-1 block text-sm font-semibold">Code</label>
            <input id="code" className="field" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button type="button" disabled={cooldown > 0 || loading} onClick={sendCode} className="mt-1 text-xs underline disabled:no-underline disabled:opacity-60">
              {cooldown > 0 ? `Send again in ${cooldown}s` : "Send the code again"}
            </button>
          </div>
        ) : null}

        <LoadingButton
          type="submit"
          loading={loading}
          loadingText={mode === "code" && !codeSent ? "Sending code…" : "Signing in…"}
          className="btn-primary w-full"
        >
          {mode === "code" && !codeSent ? "Send code" : "Log in"}
        </LoadingButton>
      </form>

      <p className="mt-6 text-sm text-neutral-600 dark:text-white/70">
        New here? <Link href="/signup" className="font-semibold underline">Create a free account</Link>
      </p>
    </div>
  );
}