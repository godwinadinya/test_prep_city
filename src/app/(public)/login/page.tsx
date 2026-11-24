"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { loginWithPassword } from "@/lib/auth";
import { clearSession } from "@/lib/auth-storage";
import { ApiError } from "@/lib/api";
import { LoadingButton } from "@/components/loading";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useStore();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const id = identifier.trim();
    if (!id || !password)
      return setError("Enter your email or phone and your password.");

    setLoading(true);
    try {
      const session = await loginWithPassword(
        id.includes("@") ? id.toLowerCase() : id,
        password,
      );
      const role = String(session.user.role ?? "")
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

      if (role === "super_admin") {
        router.push("/admin");
      } else if (role === "student") {
        login("student");
        router.push("/app");
      } else {
        clearSession();
        setError(
          `Signed in, but the role "${session.user.role}" isn't supported on this page yet.`,
        );
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-black text-navy-900 dark:text-white">
        Log in
      </h1>
      {error ? (
        <p
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800"
          role="alert"
        >
          ⛔ {error}
        </p>
      ) : null}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="identifier"
            className="mb-1 block text-sm font-semibold"
          >
            Email or phone
          </label>
          <input
            id="identifier"
            className="field"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
          />
        </div>
        {/* <div>
          <label htmlFor="password" className="mb-1 block text-sm font-semibold">Password</label>
          <input id="password" type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div> */}
        <div>
          <label
            htmlFor="password"
            className="mb-1 block text-sm font-semibold"
          >
            Password
          </label>

          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              className="field pr-12"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-3 flex items-center text-neutral-500 hover:text-neutral-800 dark:text-white/60 dark:hover:text-white"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>
        <LoadingButton
          type="submit"
          loading={loading}
          loadingText="Signing in…"
          className="btn-primary w-full"
        >
          Log in
        </LoadingButton>
      </form>
      <p className="mt-6 text-sm text-neutral-600 dark:text-white/70">
        New here?{" "}
        <Link href="/signup" className="font-semibold underline">
          Create a free account
        </Link>
      </p>
    </div>
  );
}
