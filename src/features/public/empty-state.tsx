import { cn } from "@/shared/lib/utils";

/**
 * What a public page shows when there is nothing to show — an empty list, a page that is not
 * there, or data that would not load — instead of a blank space: a line saying why.
 */
export function EmptyState({
  message,
  tone = "muted",
  className,
}: {
  message: string;
  /** "error" when it failed rather than came back empty. */
  tone?: "muted" | "error";
  className?: string;
}) {
  return (
    <div className={cn("col-span-full flex flex-col items-center gap-3 py-10 text-center", className)} role="status">
      <p className={cn("max-w-md text-sm", tone === "error" ? "text-destructive" : "text-muted-foreground")}>{message}</p>
    </div>
  );
}
