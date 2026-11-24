import type { LucideIcon } from "lucide-react";

export function SubjectIcon({ subject, className = "h-6 w-6" }: { subject: { icon: LucideIcon }; className?: string }) {
  const Icon = subject.icon;
  return <Icon aria-hidden strokeWidth={1.7} className={className} />;
}