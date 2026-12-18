import Image from "next/image";
import { Story } from "@/components/store/Story";

export default function Home() {
  return (
    <section
      aria-labelledby="campaign"
      className="relative isolate flex flex-1 flex-col justify-center overflow-hidden bg-[#cbd7e2] text-ink md:min-h-[max(33rem,44vw)]"
    >
      <div className="relative h-[52svh] min-h-80 md:absolute md:inset-0 md:-z-10 md:h-auto">
        <Image
          src="/coast.png"
          alt="A model by the sea wearing a camel trench over an ivory knit"
          fill
          preload
          sizes="100vw"
          className="object-cover object-[76%_top] md:object-[56%_top]"
        />
      </div>
      <div className="px-gutter py-section md:pl-[8vw]">
        <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.22em]">
          <span className="h-px w-10 bg-current" /> Collection No. 01
        </p>
        <h1
          id="campaign"
          className="mt-6 mb-9 font-display text-[clamp(4rem,8.2vw,10rem)] leading-[0.91] tracking-[-0.045em]"
        >
          The Coastal
          <br />
          Edit
        </h1>
        <Story name="Collection" featured />
      </div>
    </section>
  );
}
