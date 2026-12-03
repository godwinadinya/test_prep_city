import { api } from "./api";

export type ProfileInput = {
  state?: string;
  school?: string;
  examYear?: number;
  examDate?: string; // YYYY-MM-DD
  hoursPerWeek?: number;
  nickname?: string;
};

// PATCH /api/v1/students/profile/. Only the fields you pass are sent.
export function saveStudentProfile(p: ProfileInput) {
  const body: Record<string, unknown> = {};
  if (p.state !== undefined) body.state = p.state;
  if (p.school !== undefined) body.school = p.school;
  if (p.examYear !== undefined) body.exam_year = p.examYear;
  if (p.examDate !== undefined) body.exam_date = p.examDate;
  if (p.hoursPerWeek !== undefined) body.hours_per_week = p.hoursPerWeek;
  if (p.nickname !== undefined) body.nickname = p.nickname;
  return api("/api/v1/students/profile/", { method: "PATCH", body: JSON.stringify(body) });
}