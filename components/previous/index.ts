import type { PreviewKey } from "@/types/landing";
import { ReportPanel } from "./report-panel";
import { SurveyPanel } from "./survey-panel";
import { TimelinePanel } from "./timeline-panel";

export { DashboardPreview } from "./dashboard-preview";
export { NavPanel } from "./nav-panel";

/** Maps a feature's `preview` key (see data/features.ts) to its illustration. */
export const previewPanels: Record<PreviewKey, React.ComponentType> = {
  timeline: TimelinePanel,
  survey: SurveyPanel,
  report: ReportPanel,
};
