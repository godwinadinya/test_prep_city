"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { registerStudent, requestRegisterOtp } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { LoadingButton } from "@/components/loading";

const isEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const isPhone = (v: string) => /^\+?\d{10,14}$/.test(v);
const clean = (v: string) => {
  const t = v.trim();
  return t.includes("@") ? t.toLowerCase() : t.replace(/[\s-]/g, "");
};

const emptyForm = {
  name: "", dob: "", password: "", code: "",
  marketing: false, terms: false,
  guardianName: "", guardianContact: "", guardianConsent: false,
};

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useStore();

  const [step, setStep] = useState<"contact" | "details" | "pending">("contact");
  const [identifier, setIdentifier] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [f, setF] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const set = (k: keyof typeof emptyForm, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const minor = f.dob !== "" && (Date.now() - new Date(f.dob).getTime()) / (365.25 * 86400000) < 18;

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Start each page at the top, which helps on phones.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  // Page 1: just checks the address and moves on. Nothing is sent here.
  function goToDetails(e: React.FormEvent) {
    e.preventDefault();
    const id = clean(identifier);
    if (!isEmail(id) && !isPhone(id)) return setError("Enter a valid phone number or email address.");
    setError(null);
    setIdentifier(id);
    setStep("details");
  }

  function backToContact() {
    setStep("contact");
    setCodeSent(false);
    setCooldown(0);
    set("code", "");
    setError(null);
  }

  // Only runs when the person presses "Send code" or "Send the code again".
  async function sendCode() {
    setError(null);
    setSending(true);
    try {
      await requestRegisterOtp(identifier);
      setCodeSent(true);
      setCooldown(30);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send the code. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const guardianContact = clean(f.guardianContact);

    // Checked in the same order as the fields on the page.
    if (!f.name.trim()) return setError("Enter your full name.");
    if (!f.dob) return setError("Enter your date of birth.");
    if (minor && (!f.guardianName.trim() || !(isEmail(guardianContact) || isPhone(guardianContact)) || !f.guardianConsent))
      return setError("Students under 18 need a guardian's name, a valid phone or email, and consent.");
    if (f.password.length < 8) return setError("Password must be at least 8 characters.");
    if (!codeSent) return setError("Press “Send code” first, then enter the code we send you.");
    if (!/^\d{4,8}$/.test(f.code.trim())) return setError("Enter the code we sent you.");
    if (!f.terms) return setError("Please accept the terms to continue.");

    setError(null);
    setSubmitting(true);
    try {
      const { signedIn } = await registerStudent({
        identifier,
        code: f.code.trim(),
        name: f.name.trim(),
        dateOfBirth: f.dob,
        password: f.password,
        acceptTerms: f.terms,
        marketingOptIn: f.marketing,
        guardianName: minor ? f.guardianName.trim() : "",
        guardianContact: minor ? guardianContact : "",
      });

      if (signedIn) {
        // Keeps the existing onboarding screens working until they move to the API too.
        signup({
          name: f.name.trim(),
          email: identifier.includes("@") ? identifier : "",
          phone: identifier.includes("@") ? "" : identifier,
          dateOfBirth: f.dob,
          guardianEmail: minor && guardianContact.includes("@") ? guardianContact : "",
          guardianConsent: true,
        });
        router.push("/onboarding");
      } else {
        setStep("pending");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const label = "mb-1 block text-sm font-semibold";

  if (step === "pending") {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="text-3xl font-black text-navy-900 dark:text-white">Account created 🎉</h1>
        <p className="mt-3 text-sm text-neutral-700 dark:text-white/80">
          {minor
            ? "Because you are under 18, your parent or guardian needs to confirm consent first. We have sent them a message. You can log in as soon as they confirm."
            : "Your account is ready. Log in to continue."}
        </p>
        <Link href="/login" className="btn-primary mt-6 inline-block">Go to log in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-black text-navy-900 dark:text-white">Create your free account</h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-white/70">
        Free forever plan: diagnostic test, limited daily practice and sample lectures.
      </p>
      {error ? (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800" role="alert">⛔ {error}</p>
      ) : null}

      {step === "contact" ? (
        /* ---------- Page 1: just the email or phone ---------- */
        <form onSubmit={goToDetails} className="mt-6 space-y-4">
          <div>
            <label htmlFor="identifier" className={label}>Phone number or email</label>
            <input
              id="identifier"
              className="field"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="080... or you@example.com"
              autoComplete="username"
            />
            <p className="mt-1 text-xs text-neutral-500 dark:text-white/60">
              You&apos;ll verify it with a code at the end of the next page.
            </p>
          </div>
          <button type="submit" className="btn-primary w-full">Continue</button>
        </form>
      ) : (
        /* ---------- Page 2: details, then the code, then the terms ---------- */
        <form onSubmit={submit} className="mt-6 space-y-4">
          <p className="rounded-lg bg-navy-50 p-3 text-sm dark:bg-navy-900/60 dark:text-white">
            Signing up as <strong>{identifier}</strong>.{" "}
            <button type="button" className="underline" onClick={backToContact}>Change</button>
          </p>

          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" className="field" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} />
          </div>

          <div>
            <label htmlFor="dob" className={label}>Date of birth</label>
            <input id="dob" type="date" className="field" max={new Date().toISOString().slice(0, 10)} value={f.dob} onChange={(e) => set("dob", e.target.value)} />
          </div>

          {minor ? (
            <div className="rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-bold">⚠️ You are under 18, so guardian consent is required</p>
              <label htmlFor="guardianName" className="mb-1 mt-3 block font-semibold">Parent / guardian name</label>
              <input id="guardianName" className="field" value={f.guardianName} onChange={(e) => set("guardianName", e.target.value)} />
              <label htmlFor="guardianContact" className="mb-1 mt-3 block font-semibold">Parent / guardian phone or email</label>
              <input id="guardianContact" className="field" value={f.guardianContact} onChange={(e) => set("guardianContact", e.target.value)} />
              <label className="mt-3 flex items-start gap-2">
                <input type="checkbox" className="mt-1 h-4 w-4" checked={f.guardianConsent} onChange={(e) => set("guardianConsent", e.target.checked)} />
                <span>
                  My parent or guardian has read the <Link href="/privacy" className="underline">privacy policy</Link> and
                  consents to this account. We will contact them to confirm.
                </span>
              </label>
            </div>
          ) : null}

          <div>
            <label htmlFor="password" className={label}>Password (8+ characters)</label>
            <input id="password" type="password" className="field" autoComplete="new-password" value={f.password} onChange={(e) => set("password", e.target.value)} />
          </div>

          {/* Verification is last on purpose, because codes expire. Nothing is sent until "Send code" is pressed. */}
          <div className="rounded-xl bg-navy-50 p-4 dark:bg-navy-900/60">
            {!codeSent ? (
              <>
                <p className={label}>Verification code</p>
                <p className="mb-3 text-xs text-neutral-600 dark:text-white/70">
                  Finished the form above? Press <strong>Send code</strong> and we&apos;ll send it to <strong>{identifier}</strong>.
                </p>
                <LoadingButton type="button" loading={sending} loadingText="Sending…" onClick={sendCode} className="btn-navy w-full">
                  Send code
                </LoadingButton>
              </>
            ) : (
              <>
                <label htmlFor="code" className={label}>Verification code</label>
                <input
                  id="code"
                  className="field"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  value={f.code}
                  onChange={(e) => set("code", e.target.value)}
                />
                <p className="mt-1 text-xs text-neutral-600 dark:text-white/70">
                  Code sent to <strong>{identifier}</strong>. Check your inbox and spam folder.
                </p>
                <button type="button" disabled={cooldown > 0 || sending} onClick={sendCode} className="mt-1 text-xs underline disabled:no-underline disabled:opacity-60">
                  {cooldown > 0 ? `Send again in ${cooldown}s` : "Send the code again"}
                </button>
              </>
            )}
          </div>

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={f.marketing} onChange={(e) => set("marketing", e.target.checked)} />
            <span>Send me study tips and offers (optional).</span>
          </label>

          {/* Terms last, right above the button. */}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={f.terms} onChange={(e) => set("terms", e.target.checked)} />
            <span>I accept the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</span>
          </label>

          <LoadingButton type="submit" loading={submitting} loadingText="Creating account…" className="btn-primary w-full">
            Create account
          </LoadingButton>
        </form>
      )}

      <p className="mt-6 text-sm text-neutral-600 dark:text-white/70">
        Already have an account? <Link href="/login" className="font-semibold underline">Log in</Link>
      </p>
    </div>
  );
}