"use client";
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { useShopping } from "@/store/shopping";
import { Button } from "@/components/ui/button";

function Skeleton() {
  return (
    <div className="h-full bg-linear-to-t from-white/15 to-transparent motion-safe:animate-pulse" />
  );
}
const Cloth = dynamic(() => import("@/components/3d/Cloth"), {
  ssr: false,
  loading: Skeleton,
});
class CanvasFallback extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function Hero() {
  const hero = useRef<HTMLElement>(null);
  const [canAnimate, setCanAnimate] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const open = useShopping((s) => s.open);
  useEffect(() => {
    const el = hero.current!;
    const policy = matchMedia(
      "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const device = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    function check() {
      setCanAnimate(
        policy.matches &&
          !device.connection?.saveData &&
          (device.deviceMemory ?? 8) >= 4 &&
          (device.hardwareConcurrency || 8) >= 4 &&
          !!document
            .createElement("canvas")
            .getContext("webgl2", { failIfMajorPerformanceCaveat: true }),
      );
    }
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(el);
    const timer = setTimeout(() => {
      if ("requestIdleCallback" in window)
        idle = window.requestIdleCallback(check, { timeout: 2000 });
      else check();
    }, 900);
    let idle: number | undefined;
    policy.addEventListener("change", check);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      policy.removeEventListener("change", check);
    };
  }, []);
  const active = canAnimate && visible && !paused;
  useEffect(() => {
    if (!active)
      hero.current?.querySelector("img")?.style.removeProperty("transform");
  }, [active]);
  return (
    <section
      ref={hero}
      aria-labelledby="campaign"
      className="relative isolate flex min-h-[min(76svh,47rem)] flex-col justify-end overflow-hidden bg-[#cbd7e2] text-ink md:min-h-[clamp(32rem,44vw,56rem)] md:justify-center"
    >
      <Image
        src="/coast.webp"
        alt="A model by the sea wearing a camel trench over an ivory knit"
        fill
        preload
        fetchPriority="high"
        unoptimized
        className="-z-20 object-cover object-[77%_top] md:object-[56%_top]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/45 via-45% to-transparent to-80% md:hidden" />
      {active && (
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 -z-10 h-[42%] w-[72%]"
        >
          <CanvasFallback>
            <Suspense fallback={<Skeleton />}>
              <Cloth hero={hero} />
            </Suspense>
          </CanvasFallback>
        </div>
      )}
      <div className="px-gutter py-10 text-white md:pl-[8vw] md:text-ink">
        <p className="flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.24em]">
          <span className="h-px w-10 bg-current" />
          Collection No. 01
        </p>
        <h1
          id="campaign"
          className="mt-5 mb-8 font-display text-[clamp(3.75rem,8vw,10rem)] leading-[0.91] tracking-[-0.045em]"
        >
          The Coastal
          <br />
          Edit
        </h1>
        <Button
          onClick={() => open("catalog", "coastal")}
          className="h-13 gap-7 bg-white px-7 text-ink hover:bg-slate-100 hover:text-ink md:bg-ink md:text-white md:hover:bg-slate-700 md:hover:text-white"
        >
          Shop the edit <ArrowUpRight aria-hidden />
        </Button>
      </div>
      {canAnimate && (
        <button
          aria-label={paused ? "Play animation" : "Pause animation"}
          className="absolute right-gutter bottom-6 grid size-11 place-items-center rounded-full border border-white/60 bg-black/45 text-white hover:bg-black/70"
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      )}
    </section>
  );
}
