"use client";
import {
  Component,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { Box, ZoomIn, ZoomOut } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { ProductPhoto } from "./CatalogImage";
import { Modal } from "./Modal";
const Garment = dynamic(() => import("@/components/3d/Garment"), {
  ssr: false,
  loading: () => <div className="h-full bg-muted motion-safe:animate-pulse" />,
});
class ViewerBoundary extends Component<{
  children: ReactNode;
  fallback: ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
export function Gallery({
  product: p,
  model,
}: {
  product: Product;
  model: boolean;
}) {
  const [current, setCurrent] = useState(0);
  const [zoom, setZoom] = useState(true);
  const [canView, setCanView] = useState(false);
  useEffect(() => {
    if (!model) return;
    const mq = matchMedia(
      "(min-width:1024px) and (prefers-reduced-motion:no-preference) and (pointer:fine)",
    );
    const check = () =>
      setCanView(
        mq.matches &&
          (navigator.hardwareConcurrency || 8) >= 4 &&
          !!document
            .createElement("canvas")
            .getContext("webgl2", { failIfMajorPerformanceCaveat: true }),
      );
    check();
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, [model]);
  const images = p.images?.length ? p.images : [p.image];
  const selected = {
    ...p,
    image: images[current],
    demoPhoto: current === 0 ? p.demoPhoto : undefined,
  };
  return (
    <div>
      <Modal
        title={p.name}
        wide
        trigger={
          <button
            aria-label="Zoom image"
            className="relative block aspect-[4/5] w-full cursor-zoom-in bg-muted"
          >
            <ProductPhoto lead key={current} product={selected} />
            <span className="absolute right-4 bottom-4 rounded-full bg-background p-3">
              <ZoomIn size={18} />
            </span>
          </button>
        }
      >
        <div className="max-h-[68dvh] overflow-auto">
          <button
            aria-label="Toggle magnification"
            onClick={() => setZoom(!zoom)}
            className={
              "relative block aspect-[4/5] bg-muted " +
              (zoom ? "w-[170%] cursor-zoom-out" : "w-full cursor-zoom-in")
            }
          >
            <ProductPhoto product={selected} />
          </button>
        </div>
        <button className="mt-4 flex gap-2" onClick={() => setZoom(!zoom)}>
          {zoom ? <ZoomOut /> : <ZoomIn />}
          {zoom ? "Fit image" : "Zoom in"}
        </button>
      </Modal>
      <div className="mt-3 flex flex-wrap gap-3">
        {images.length > 1 &&
          images.map((image, i) => (
            <button
              key={i}
              className="relative aspect-[4/5] w-16 aria-pressed:outline"
              aria-label={"Image " + (i + 1)}
              aria-pressed={current === i}
              onClick={() => setCurrent(i)}
            >
              <ProductPhoto
                product={{
                  ...p,
                  image,
                  demoPhoto: i === 0 ? p.demoPhoto : undefined,
                }}
              />
            </button>
          ))}
        {canView && (
          <Modal
            title="Explore in 3D"
            wide
            trigger={
              <button className="flex items-center gap-2 border px-5 py-3">
                <Box />
                View in 3D
              </button>
            }
          >
            <div className="relative h-[60vh]">
              <ViewerBoundary fallback={<ProductPhoto product={p} />}>
                <Suspense
                  fallback={
                    <div className="h-full bg-muted motion-safe:animate-pulse" />
                  }
                >
                  <Garment url={p.model || "/models/" + p.slug + ".glb"} />
                </Suspense>
              </ViewerBoundary>
            </div>
            <p>Drag to rotate. Scroll to zoom.</p>
          </Modal>
        )}
      </div>
    </div>
  );
}
