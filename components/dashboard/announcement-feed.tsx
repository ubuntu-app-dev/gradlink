import { Megaphone } from "lucide-react";
import type { Announcement } from "@/types/graduate";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Panel } from "./panel";

/** The latest announcements, as graduates see them. `href` is the coordinator's own announcements page. */
export function AnnouncementFeed({
  announcements,
  href,
  title = "What graduates see",
}: {
  announcements: Announcement[];
  href: string;
  title?: string;
}) {
  return (
    <Panel title={title} description="Latest published announcements" action={{ label: "Manage", href }}>
      {announcements.length === 0 ? (
        <EmptyState compact icon={Megaphone} title="No announcements yet" />
      ) : (
        <ul className="-my-3 divide-y">
          {announcements.map((a) => (
            <li key={a.id} className="py-3.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge tone={a.source === "University" ? "info" : "brand"}>{a.source}</Badge>
                <span>{a.dateLabel}</span>
              </div>
              <p className="mt-2 leading-snug font-medium">{a.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-body">{a.excerpt}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
