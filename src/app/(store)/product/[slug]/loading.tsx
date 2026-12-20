export default function Loading() {
  return (
    <div
      role="status"
      className="grid gap-10 px-gutter py-section motion-safe:animate-pulse md:grid-cols-2"
    >
      <span className="sr-only">Loading product</span>
      <div className="aspect-[4/5] bg-muted" />
      <div className="space-y-6">
        <div className="h-16 bg-muted" />
        <div className="h-6 w-1/2 bg-muted" />
        <div className="h-44 bg-muted" />
      </div>
    </div>
  );
}
