const DAY = 24 * 60 * 60 * 1000;

/** Whole months between an ISO date and `now`. Pass `now` in, so the caller decides when the clock is read. */
export function monthsSince(iso: string, now: number) {
  return Math.floor((now - Date.parse(iso)) / (30.44 * DAY));
}

export function formatAgo(iso: string, now: number) {
  const days = Math.floor((now - Date.parse(iso)) / DAY);
  if (days < 1) return "today";
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  const months = monthsSince(iso, now);
  if (months < 12) return `${months} ${months === 1 ? "month" : "months"} ago`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "year" : "years"} ago`;
}

export function shortDate(iso: string | Date) {
  const date = iso instanceof Date ? iso : new Date(iso);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** An ISO time as the value a <input type="datetime-local"> expects, in the browser's own time zone. */
export function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
