"use client";
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAnimate } from "framer-motion/mini";
import { campaigns } from "@/lib/campaigns";
import styles from "./Hero.module.css";
import { useRouter } from "next/navigation";
import Image from "next/image";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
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
  const panel = useShopping((s) => s.panel);
  const router = useRouter();
  const [announcement, announce] = useState("");
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(true);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [copy, animate] = useAnimate<HTMLDivElement>();
  const slide = campaigns[index];
  const running =
    visible && !panel && !paused && !hidden && !hover && !keyboard && !reduced;
  function select(i: number) {
    setIndex(i);
    announce(`${i + 1} of ${campaigns.length}. ${campaigns[i].title}`);
  }
  function move(direction: number) {
    select((index + direction + campaigns.length) % campaigns.length);
  }
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(motion.matches);
      setHidden(document.hidden);
    };
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controls = animate(
      copy.current,
      { opacity: [0.28, 1], transform: ["translateY(12px)", "translateY(0)"] },
      { duration: 0.52, ease: "easeOut" },
    );
    return () => controls.cancel();
  }, [index, animate, copy]);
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
  const cloth =
    index === 0 &&
    canAnimate &&
    visible &&
    !paused &&
    !hidden &&
    !panel &&
    !reduced;
  useEffect(() => {
    if (!cloth)
      hero.current?.querySelector("img")?.style.removeProperty("transform");
  }, [cloth]);
  const control =
    "grid size-11 shrink-0 place-items-center rounded-full hover:bg-black/15 focus-visible:outline-current";
  return (
    <section
      ref={hero}
      aria-roledescription="carousel"
      aria-label="Seasonal collections"
      data-running={running}
      className={`${styles.hero} relative isolate flex flex-col justify-end overflow-hidden px-gutter md:justify-center md:px-[8vw]`}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHover(true);
      }}
      onPointerLeave={() => setHover(false)}
      onPointerDown={() => setKeyboard(false)}
      onFocus={(e) => setKeyboard(e.target.matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setKeyboard(false);
      }}
      onKeyDown={(e) => {
        setKeyboard(true);
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touch.current =
          e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const t = e.changedTouches[0],
          dx = t.clientX - touch.current.x,
          dy = t.clientY - touch.current.y;
        touch.current = null;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5)
          move(dx < 0 ? 1 : -1);
      }}
    >
      <Photos index={index} running={running} />
      {cloth && (
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 -z-10 h-[32%] w-[60%] opacity-50"
        >
          <CanvasFallback>
            <Suspense fallback={<Skeleton />}>
              <Cloth hero={hero} />
            </Suspense>
          </CanvasFallback>
        </div>
      )}
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${campaigns.length}`}
        className="pt-12 pb-20 md:w-[46vw] md:pt-16 md:pb-28"
      >
        <div ref={copy}>
          <p className="mb-4 text-sm font-medium tracking-wide">
            {slide.label}
          </p>
          <h1 className="max-w-[4.7em] min-h-[2lh] font-display text-[clamp(3.25rem,13vw,5rem)] leading-[0.96] tracking-[-0.035em] text-balance md:text-[clamp(4rem,7.6vw,9rem)]">
            {slide.title}
          </h1>
          <p className="mt-5 min-h-[2lh] max-w-[28ch] text-base leading-relaxed text-pretty md:text-lg">
            {slide.text}
          </p>
        </div>
        <Button
          className="mt-6 h-12 w-48 bg-white px-6 text-ink hover:bg-slate-100 hover:text-ink md:bg-ink md:text-white md:hover:bg-slate-700 md:hover:text-white"
          onClick={() =>
            "collection" in slide
              ? open("catalog", slide.collection)
              : router.push(slide.href)
          }
        >
          {slide.cta}
        </Button>
      </div>
      <div className="absolute inset-x-gutter bottom-4 flex items-center gap-3 md:inset-x-[8vw] md:bottom-6">
        <div className="flex flex-1 gap-2 md:max-w-xs">
          {campaigns.map((item, i) => (
            <button
              key={item.image}
              type="button"
              className="group flex h-11 flex-1 items-center"
              aria-current={i === index ? "true" : undefined}
              aria-label={`Show ${item.title}, ${i + 1} of ${campaigns.length}`}
              onClick={() => select(i)}
            >
              <span className="block h-[3px] w-full bg-current/35 group-hover:bg-current/65">
                {i === index && (
                  <span
                    className={`${styles.progress} block size-full bg-current`}
                    onAnimationEnd={() => {
                      if (
                        !matchMedia("(prefers-reduced-motion: reduce)").matches
                      ) {
                        announce("");
                        setIndex((i) => (i + 1) % campaigns.length);
                      }
                    }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
        <button
          className={`${control} motion-reduce:hidden`}
          aria-label={paused ? "Play animation" : "Pause animation"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
        <div className="ml-auto hidden gap-2 rounded-full bg-white/85 p-1 text-ink md:flex">
          <button
            className={control}
            aria-label="Previous slide"
            onClick={() => move(-1)}
          >
            <ArrowLeft size={21} />
          </button>
          <button
            className={control}
            aria-label="Next slide"
            onClick={() => move(1)}
          >
            <ArrowRight size={21} />
          </button>
        </div>
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </section>
  );
}

function Photos({ index, running }: { index: number; running: boolean }) {
  const [requested, setRequested] = useState<number[]>([0]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [previous, setPrevious] = useState(0);
  const current = loaded.includes(index) ? index : previous;
  useEffect(() => {
    if (!running || !loaded.includes(index)) return;
    const next = (index + 1) % campaigns.length;
    if (requested.includes(next)) return;
    const timer = setTimeout(() => setRequested((old) => [...old, next]), 1800);
    return () => clearTimeout(timer);
  }, [running, index, loaded, requested]);
  useEffect(() => {
    if (current === previous) return;
    const timer = setTimeout(() => setPrevious(current), 850);
    return () => clearTimeout(timer);
  }, [current, previous]);
  return (
    <div className="pointer-events-none absolute inset-0 -z-20">
      {campaigns.map((item, i) => {
        if (
          !requested.includes(i) &&
          i !== index &&
          i !== previous &&
          !loaded.includes(i)
        )
          return null;
        const active = i === current;
        return (
          <div
            key={item.image}
            aria-hidden={i !== index}
            className={`absolute inset-0 motion-safe:transition-opacity motion-safe:duration-[800ms] ${active ? "z-10 opacity-100" : i === previous ? "opacity-100" : "opacity-0"}`}
          >
            <div
              className={`relative h-full ${active || i === previous ? styles.zoom : ""}`}
              style={{
                transformOrigin: item.focus,
                animationPlayState: active ? undefined : "paused",
              }}
            >
              <Image
                src={item.image}
                alt={item.alt}
                fill
                sizes="100vw"
                preload={i === 0}
                fetchPriority={i === 0 ? "high" : "auto"}
                loading={i === 0 ? undefined : "lazy"}
                style={{ objectPosition: item.focus }}
                className="object-cover"
                onLoad={() =>
                  setLoaded((old) => (old.includes(i) ? old : [...old, i]))
                }
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
