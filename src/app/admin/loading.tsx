export default function Loading() {
  return (
    <div role="status" className="space-y-5 motion-safe:animate-pulse">
      <span className="sr-only">Loading studio</span>
      <div className="h-12 w-48 bg-muted" />
      <div className="h-32 bg-muted" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex justify-between gap-6 border-b py-4">
          <div className="h-5 w-1/2 bg-muted" />
          <div className="h-5 w-20 bg-muted" />
        </div>
      ))}
    </div>
  );
}
