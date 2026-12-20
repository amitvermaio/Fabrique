export default function Loading() {
  return (
    <div
      role="status"
      className="grid grid-cols-2 gap-5 px-gutter py-10 motion-safe:animate-pulse lg:grid-cols-4"
    >
      <span className="sr-only">Loading collection</span>
      <div className="col-span-full mx-auto mb-6 h-12 w-1/2 bg-muted" />
      {Array.from({ length: 8 }, (_, i) => (
        <div className="aspect-[4/5] bg-muted" key={i} />
      ))}
    </div>
  );
}
