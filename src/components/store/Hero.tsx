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
import { CatalogImage } from "./CatalogImage";
import dynamic from "next/dynamic";
import { Pause, Play } from "lucide-react";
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
  const drag = useRef<number | null>(null);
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
    "grid size-11 shrink-0 place-items-center rounded-full border border-current/60 hover:bg-black/15 focus-visible:outline-current";
  return (
    <section
      ref={hero}
      aria-roledescription="carousel"
      aria-label="Seasonal collections"
      data-running={running}
      data-tone={slide.tone}
      data-layout={slide.layout}
      data-align={slide.alignment}
      className={`${styles.hero} relative isolate flex flex-col justify-end overflow-hidden px-gutter md:justify-center md:px-[8vw]`}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHover(true);
      }}
      onPointerLeave={() => setHover(false)}
      onPointerDown={(e) => {
        setKeyboard(false);
        if (
          e.pointerType !== "mouse" ||
          e.button !== 0 ||
          (e.target as Element).closest("button")
        )
          return;
        drag.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        if (drag.current === null) return;
        const dx = e.clientX - drag.current;
        drag.current = null;
        if (Math.abs(dx) > 48) move(dx < 0 ? 1 : -1);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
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
        className={styles.copy}
      >
        <div ref={copy}>
          <p className="mb-4 text-sm font-medium tracking-wide">
            {slide.label}
          </p>
          <h1 className={styles.headline}>{slide.title}</h1>
          <p className="mt-5 max-w-[30ch] text-base leading-relaxed text-pretty md:text-lg">
            {slide.text}
          </p>
        </div>
        <Button
          data-action={slide.action}
          className={styles.cta}
          onClick={() =>
            "collection" in slide
              ? open("catalog", slide.collection)
              : router.push(slide.href)
          }
        >
          {slide.cta}
        </Button>
      </div>
      <div className={styles.controls}>
        <span aria-hidden="true" className="text-sm tabular-nums">
          {String(index + 1).padStart(2, "0")} /{" "}
          {String(campaigns.length).padStart(2, "0")}
        </span>
        <div className="flex flex-1 gap-2 md:max-w-64">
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
    <div className={styles.photos}>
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
            data-photo={item.layout}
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
              <CatalogImage
                src={item.image}
                alt={item.alt}
                sizes={
                  item.layout === "split"
                    ? "(min-width: 768px) 54vw, 100vw"
                    : "100vw"
                }
                preload={i === 0}
                fetchPriority={i === 0 ? "high" : "auto"}
                loading={i === 0 ? undefined : "lazy"}
                style={{ objectPosition: item.focus }}
                className="object-cover"
                onSettled={() =>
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
