"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/ui";
import { signOut, useAuth } from "@/lib/use-auth";
import { AdminProviders } from "./providers";
import { PageLoader } from "@/components/loading";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import {
  Bell,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  Library,
  Map as MapIcon,
  Medal,
  Monitor,
  Settings,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { SUBJECTS } from "@/lib/content";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/content", label: "Content", icon: Library },
  { href: "/admin/syllabus", label: "Syllabus coverage", icon: MapIcon },
  { href: "/admin/exams", label: "Exams", icon: Monitor },
  { href: "/admin/gamification", label: "Gamification", icon: Medal },
  { href: "/admin/billing", label: "Billing", icon: CreditCard },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/reports", label: "Reports", icon: TrendingUp },
  { href: "/admin/system", label: "System", icon: Settings },
];

// These items open a list of subjects. Each subject link goes to `${href}?subject=${code}`.
const SUBJECT_MENUS = ["/admin/content", "/admin/syllabus"];

const isActive = (pathname: string, href: string) =>
  href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(href + "/");

function NavList({ pathname, mobile }: { pathname: string; mobile?: boolean }) {
  const params = useSearchParams();
  const [pinned, setPinned] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const current = params.get("subject") || SUBJECTS[0].code;

  // Close the subject list after any navigation (including picking a subject).
  const key = params.toString();
  useEffect(() => {
    setPinned(null);
    setHover(null);
  }, [pathname, key]);

  const colors = (active: boolean) =>
    mobile
      ? active
        ? "bg-gold-500 text-navy-900"
        : "text-white hover:bg-white/10"
      : active
        ? "bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-900"
        : "text-navy-900 hover:bg-navy-100 dark:text-white dark:hover:bg-navy-900";

  const pill = (active: boolean) =>
    "flex items-center rounded-xl text-sm font-semibold transition-colors " +
    colors(active);

  const linkInner =
    "flex flex-1 items-center gap-2 whitespace-nowrap px-3 " +
    (mobile ? "py-2.5" : "py-2");

  const subClass = (active: boolean) =>
    "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors " +
    (mobile
      ? active
        ? "bg-white/15 font-bold text-white"
        : "text-white/80 hover:bg-white/10"
      : active
        ? "bg-gold-500/25 font-bold text-navy-900 dark:text-gold-500"
        : "text-navy-900/80 hover:bg-navy-100 dark:text-white/80 dark:hover:bg-navy-900");

  return (
    <ul
      className={
        mobile
          ? "flex max-h-[calc(100vh-80px)] flex-col gap-1 overflow-y-auto px-4 pt-2"
          : "lg:sticky lg:top-24 lg:space-y-1"
      }
    >
      {NAV.map((n) => {
        const active = isActive(pathname, n.href);
        const Icon = n.icon;

        if (!SUBJECT_MENUS.includes(n.href)) {
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={pill(active) + " " + linkInner}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden />
                {n.label}
              </Link>
            </li>
          );
        }

        const show = pinned === n.href || hover === n.href;

        return (
          <li
            key={n.href}
            className="relative"
            onMouseEnter={() => {
              if (!mobile) setHover(n.href);
            }}
            onMouseLeave={() => setHover(null)}
          >
            <div className={pill(active)}>
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={linkInner}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden />
                {n.label}
              </Link>
              <button
                type="button"
                aria-expanded={show}
                aria-label={show ? "Hide subjects" : "Show subjects"}
                onClick={() => setPinned((p) => (p === n.href ? null : n.href))}
                className="mr-1 rounded-lg p-1.5 hover:bg-black/10"
              >
                <ChevronDown
                  size={16}
                  strokeWidth={2}
                  aria-hidden
                  className={
                    "transition-transform " + (show ? "rotate-180" : "")
                  }
                />
              </button>
            </div>

            {show ? (
              <ul
                className={
                  mobile
                    ? "ml-5 mt-1 space-y-0.5 border-l border-white/20 pl-2"
                    : "absolute left-12 right-[-2.5rem] top-full z-30 space-y-0.5 rounded-xl border border-neutral-200 bg-white p-1 shadow-lg dark:border-white/10 dark:bg-navy-900"
                }
              >
                {SUBJECTS.map((s) => {
                  const subActive = active && current === s.code;
                  return (
                    <li key={s.code}>
                      <Link
                        href={`${n.href}?subject=${s.code}`}
                        aria-current={subActive ? "page" : undefined}
                        className={subClass(subActive)}
                      >
                        <span aria-hidden>{s.icon}</span>
                        {s.name.replace(/\s+Language$/, "")}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const auth = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (auth.status === "anon") router.replace("/login");
    else if (auth.status === "authed" && auth.user?.role !== "super_admin")
      router.replace("/app");
  }, [auth.status, auth.user?.role, router]);

  if (auth.status === "error") {
    return (
      <div className="grid min-h-screen place-items-center px-4 text-center">
        <div>
          <p className="font-bold text-navy-900 dark:text-white">
            Couldn&apos;t reach the server.
          </p>
          <p className="mt-1 text-sm text-neutral-500">{auth.message}</p>
          <button
            type="button"
            onClick={auth.retry}
            className="btn-primary mt-4"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (auth.status !== "authed" || auth.user?.role !== "super_admin") {
    return <PageLoader fullScreen label="Loading admin…" />;
  }

  const label = auth.user.name?.trim() || auth.user.email || "";

  return (
    <AdminProviders>
      <div className="min-h-screen bg-neutral-50 dark:bg-surface-dark">
        <header className="sticky top-0 z-40 bg-navy-900 text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            {/* Left: Hamburger + Logo */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="-ml-2 rounded-lg p-2 hover:bg-white/10 lg:hidden"
                aria-label="Toggle navigation menu"
              >
                <svg
                  className="h-5 w-5 sm:h-6 sm:w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  {isMenuOpen ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  )}
                </svg>
              </button>
              <Link
                href="/admin"
                className="flex flex-col sm:flex-row sm:items-center text-sm sm:text-lg font-black leading-tight sm:leading-normal"
              >
                <span>Test Prep City</span>
                <span className="text-[10px] sm:text-base text-gold-500 sm:ml-1">
                  · Super Admin
                </span>
              </Link>
            </div>

            {/* Right: User Actions */}
            <div className="flex items-center gap-2 sm:gap-3 text-sm">
              <span className="hidden sm:inline">{label}</span>
              <ThemeToggle />
              <button
                type="button"
                onClick={() => {
                  signOut();
                  router.replace("/login");
                }}
                className="rounded-lg border border-white/30 px-2.5 py-1 text-xs sm:text-sm sm:px-3 sm:py-1 font-semibold hover:bg-white/10 transition-colors"
              >
                Log out
              </button>
            </div>
          </div>

          {/* Mobile Dropdown Menu */}
          {isMenuOpen && (
            <div className="border-t border-white/10 bg-navy-900 pb-4 lg:hidden">
              <Suspense fallback={null}>
                <NavList pathname={pathname} mobile />
              </Suspense>
            </div>
          )}
        </header>

        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row">
          {/* Desktop Sidebar (Hidden on Mobile) */}
          <nav
            aria-label="Admin sections"
            className="hidden lg:block lg:w-56 lg:shrink-0"
          >
            <Suspense fallback={null}>
              <NavList pathname={pathname} />
            </Suspense>
          </nav>

          <main id="main" className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
    </AdminProviders>
  );
}