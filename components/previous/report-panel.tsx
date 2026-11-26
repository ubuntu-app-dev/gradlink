import { reportPreview as r } from "@/data/previews";

export function ReportPanel() {
  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-base font-semibold">{r.title}</p>
        <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
          {r.formats}
        </span>
      </div>
      <ul className="m-0 list-none space-y-3.5 p-0 text-[12.5px]">
        {r.rows.map((row, i) => (
          <li key={row.program}>
            <div className="mb-1 flex justify-between">
              <span>{row.program}</span>
              <span className="tabular-nums">{row.rate}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted">
              <div
                className="h-full origin-left scale-x-0 rounded-full bg-primary transition-transform duration-1000 ease-out group-data-[shown=true]/reveal:scale-x-100 motion-reduce:scale-x-100 motion-reduce:transition-none"
                style={{
                  width: `${row.rate}%`,
                  transitionDelay: `${300 + i * 150}ms`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
