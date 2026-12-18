export default function Loading() {
  return (
    <div
      role="status"
      className="min-h-[60vh] flex-1 bg-muted motion-safe:animate-pulse"
    >
      <span className="sr-only">Loading collection</span>
    </div>
  );
}
