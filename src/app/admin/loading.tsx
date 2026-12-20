export default function Loading() {
  return (
    <div role="status" className="space-y-5 p-6 motion-safe:animate-pulse">
      <span className="sr-only">Loading studio</span>
      <div className="h-12 w-48 bg-muted" />
      <div className="h-32 bg-muted" />
      <div className="h-80 bg-muted" />
    </div>
  );
}
