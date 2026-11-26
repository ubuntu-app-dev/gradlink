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
