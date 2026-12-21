export default function Loading() {
  return (
    <div role="status" className="space-y-6 motion-safe:animate-pulse">
      <p className="text-sm text-muted-foreground">Loading account…</p>
      <div className="h-9 w-1/2 max-w-xs bg-muted" />
      <div className="h-12 max-w-md bg-muted" />
      <div className="h-11 w-32 bg-muted" />
    </div>
  );
}
