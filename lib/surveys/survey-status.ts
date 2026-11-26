import type { SurveyStatus } from "@/types/graduate";

type DbStatus = "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED" | "CLOSED";

/** What the graduate sees. A survey past its closing date is "Closed" unless it was submitted. */
export function surveyStatusLabel(
  status: DbStatus,
  closesAt: Date,
  now: Date,
): SurveyStatus {
  if (status === "SUBMITTED") return "Submitted";
  if (status === "CLOSED" || closesAt < now) return "Closed";
  return status === "IN_PROGRESS" ? "In Progress" : "Not Started";
}

const TIME_ZONE = "Asia/Manila";
export const shortDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: TIME_ZONE,
  }).format(d);
export const eventDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: TIME_ZONE,
  }).format(d);
export const eventTime = (d: Date) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(d);
