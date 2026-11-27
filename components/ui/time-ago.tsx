import { format, formatDistanceToNowStrict } from "date-fns";

/**
 * "3 days ago", as a <time> element with the exact date on hover. The text depends on the moment it's rendered, so
 * the server's version and the browser's can differ by a few seconds: suppressHydrationWarning tells React that's
 * expected (it applies to this element's own text only).
 */
export function TimeAgo({ iso, prefix = "" }: { iso: string; prefix?: string }) {
  const date = new Date(iso);
  return (
    <time dateTime={iso} title={format(date, "MMM d, yyyy 'at' h:mm a")} suppressHydrationWarning>
      {prefix}
      {formatDistanceToNowStrict(date, { addSuffix: true })}
    </time>
  );
}
